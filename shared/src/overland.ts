import type {
  CombatEvent,
  DungeonLocationNode,
  Enemy,
  Hero,
  HexTile,
  OverlandState,
  RegionId,
  SettlementNode,
  TerrainType,
  TimeOfDay,
  WorldRegionDef,
} from './types.js';
import { defaultRng, tickDarkCursesOnHexMove, uid, type RngFn } from './rules.js';
import {
  buildInitialLandmarks,
  buildInitialRoamingBosses,
  buildRoamingBossEnemies,
  digBuriedTreasure,
  rollOverlandD100,
  triggerLandmarkDiscovery,
} from './overlandEvents.js';
import { getAverageGearScore, getAveragePartyLevel, scaleEncounterForParty } from './scaling.js';
import { advanceQuestsOnHexMove, buildInitialGhostQuests } from './blueFeatherInn.js';
import { buildInitialBounties } from './bounties.js';
import { unlockCodex } from './lore.js';
import { buildInitialPathLairs } from './paths.js';
import { buildThemedOverlandPack, createEnemyFromBestiary } from './bestiary.js';
import {
  BLEAKMOOR_NPCS,
  buildBloodAltarEncounter,
  buildCrackedPitEncounter,
  buildInitialBleakmoorState,
  buildWitchWellBossEncounter,
  partyHasWitchHunterGear,
} from './bleakmoor.js';

export const OVERLAND_COLS = 32;
export const OVERLAND_ROWS = 26;
export const NORTH_OFFSET = 4;
export const WEST_OFFSET = 4;
export const HUB_COL = 9 + WEST_OFFSET; // 13 (Wick Hub)
export const HUB_ROW = 10 + NORTH_OFFSET; // 14 (Wick Hub)

export const WORLD_REGIONS: WorldRegionDef[] = [
  {
    id: 'ALDERHOLD_HEARTLANDS',
    name: 'Wick Heartlands',
    subtitle: 'Walled Lake-Roads & Sanctuary',
    centerCol: 14,
    centerRow: 14,
    dangerTier: 1,
    accentColor: '#86efac',
  },
  {
    id: 'BLEAKMOOR_WITCHFELLS',
    name: 'The Bleakmoor',
    subtitle: 'Pendle Witch-Fells & Coven Stones',
    centerCol: 11,
    centerRow: 1.5,
    dangerTier: 4,
    accentColor: '#c084fc',
  },
  {
    id: 'FROSTPEAK_DEEP_DELVE',
    name: 'Frostpeak & Deep Delve',
    subtitle: 'Jagged Crags & Monster Caverns',
    centerCol: 16,
    centerRow: 6,
    dangerTier: 4,
    accentColor: '#7dd3fc',
  },
  {
    id: 'SYLVANREACH_ELVEN_RUINS',
    name: 'Sylvanreach',
    subtitle: 'Ancient Starlit Elven Ruins',
    centerCol: 5,
    centerRow: 16,
    dangerTier: 4,
    accentColor: '#34d399',
  },
  {
    id: 'SUNKEN_MIRE',
    name: 'The Sunken Mire',
    subtitle: 'Drowned Fens & Tide-Vaults',
    centerCol: 15,
    centerRow: 21,
    dangerTier: 3,
    accentColor: '#a3e635',
  },
  {
    id: 'ASHENFELL_BADLANDS',
    name: 'Ashenfell Badlands',
    subtitle: 'Scorched Wastes & Border Keeps',
    centerCol: 24,
    centerRow: 16,
    dangerTier: 3,
    accentColor: '#fb923c',
  },
  {
    id: 'EMBER_CALDERA',
    name: 'Ember Caldera',
    subtitle: 'Volcanic Frontier of the Ember Lord',
    centerCol: 27,
    centerRow: 7,
    dangerTier: 5,
    accentColor: '#f87171',
  },
];

export function getHexDistance(colA: number, rowA: number, colB: number, rowB: number): number {
  const x1 = colA;
  const z1 = rowA - (colA - (colA & 1)) / 2;
  const y1 = -x1 - z1;
  const x2 = colB;
  const z2 = rowB - (colB - (colB & 1)) / 2;
  const y2 = -x2 - z2;
  return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2), Math.abs(z1 - z2));
}

export function getDangerRingFromHub(col: number, row: number): 1 | 2 | 3 | 4 | 5 {
  const dist = getHexDistance(col, row, HUB_COL, HUB_ROW);
  if (dist <= 4) return 1;
  if (dist <= 8) return 2;
  if (dist <= 11) return 3;
  if (dist <= 14) return 4;
  return 5;
}

export function getRegionForHex(col: number, row: number): RegionId {
  if (row < NORTH_OFFSET) {
    if (col >= 24) return 'EMBER_CALDERA';
    return 'BLEAKMOOR_WITCHFELLS';
  }
  if (col >= 23 && row <= 11) return 'EMBER_CALDERA';
  if (row >= 4 && row <= 9 && col >= 9 && col <= 22) return 'FROSTPEAK_DEEP_DELVE';
  if (col <= 8 && row >= 8) return 'SYLVANREACH_ELVEN_RUINS';
  if (row >= 18 && col >= 9 && col <= 22) return 'SUNKEN_MIRE';
  if (col >= 21) return 'ASHENFELL_BADLANDS';
  return 'ALDERHOLD_HEARTLANDS';
}

function shiftHexToVast(id: string, deltaCol = WEST_OFFSET, deltaRow = NORTH_OFFSET): string {
  const [cStr, rStr] = id.split(',');
  return hexId(Number(cStr) + deltaCol, Number(rStr) + deltaRow);
}

export function hexId(col: number, row: number): string {
  return `${col},${row}`;
}

export function getHexNeighbors(
  col: number,
  row: number,
  cols = OVERLAND_COLS,
  rows = OVERLAND_ROWS
): string[] {
  const even = col % 2 === 0;
  const deltas = even
    ? [
        [0, -1],
        [1, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
        [-1, -1],
      ]
    : [
        [0, -1],
        [1, 0],
        [1, 1],
        [0, 1],
        [-1, 1],
        [-1, 0],
      ];

  const out: string[] = [];
  for (const [dc, dr] of deltas) {
    const nc = col + dc;
    const nr = row + dr;
    if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) {
      out.push(hexId(nc, nr));
    }
  }
  return out;
}

function terrainAt(col: number, row: number): TerrainType {
  // === NORTHERN FRONTIER: THE BLEAKMOOR (PENDLE WITCH-FELLS), rows 0..3 ===
  if (row < NORTH_OFFSET) {
    if (col <= 2) return 'SEA';
    if (col >= 25) return 'VOLCANO';
    if (col >= 22) return 'BARREN';
    if (col === 12 && row === 3) return 'ROAD';
    if (row === 2 && col >= 7 && col <= 13) return 'ROAD';
    if (row === 0 && (col === 4 || col === 5 || col === 18 || col === 19)) return 'MOUNTAIN';
    if (row === 1 && col === 19) return 'MOUNTAIN';
    return 'WITCHMOOR';
  }

  // Mountain Pass Road climbing north out of Stonehelm Hold into Bleakmoor
  if (col === 12 && (row === 4 || row === 5)) return 'ROAD';

  // === FAR WEST FRONTIER: SYLVANREACH (ANCIENT ELVEN FOREST RUINS) ===
  if (col <= 1) return 'SEA';
  if (col === 2 && (row <= 7 || row >= 22)) return 'SEA';
  if (col >= 2 && col <= 7 && row >= 10 && row <= 22) {
    if (col === 7 && row >= 13 && row <= 17) return 'FOREST';
    return 'ELVEN_WOODS';
  }

  // === FAR NORTH-CENTRAL: FROSTPEAK & THE DEEP DELVE (MOUNTAIN CAVES) ===
  if (row >= 4 && row <= 8 && col >= 13 && col <= 21) {
    if ((col + row) % 2 === 0 || (col >= 15 && col <= 18 && row <= 6)) return 'CAVE_PEAKS';
    return 'MOUNTAIN';
  }

  // === FAR NORTHEAST: EMBER CALDERA ===
  if (col >= 24 && col <= 30 && row >= 4 && row <= 10) return 'VOLCANO';
  if (col >= 28 && row >= 11 && row <= 23) return 'BARREN';

  const baseCol = col - WEST_OFFSET;
  const baseRow = row - NORTH_OFFSET;

  // Northern Mountain Range
  if (baseRow <= 2 && baseCol >= 5 && baseCol <= 16) return 'MOUNTAIN';
  if (baseRow === 3 && baseCol >= 8 && baseCol <= 15) return 'MOUNTAIN';

  // Central Lake
  if (baseCol >= 9 && baseCol <= 13 && baseRow >= 8 && baseRow <= 10) {
    if (!(baseCol === 9 && baseRow === 10) && !(baseCol === 13 && baseRow === 8)) {
      return 'LAKE';
    }
  }

  // Central Silverflow River (mountains -> lake -> south sea)
  if ((baseCol === 11 || baseCol === 12) && baseRow >= 3 && baseRow <= 7) return 'RIVER';
  if ((baseCol === 12 || baseCol === 13) && baseRow >= 11 && baseRow <= 18) return 'RIVER';

  // Winding Roads radiating from Alderhold
  if (baseRow === 2 && baseCol >= 3 && baseCol <= 5) return 'ROAD';
  if (baseRow === 7 && baseCol >= 5 && baseCol <= 9) return 'ROAD';
  if (baseRow === 10 && baseCol >= 6 && baseCol <= 13) return 'ROAD';
  if (baseRow === 6 && baseCol >= 13 && baseCol <= 18) return 'ROAD';
  if (baseCol === 5 && baseRow >= 5 && baseRow <= 13) return 'ROAD';

  // Southern Swamp (The Sunken Mire)
  if (row >= 18 && row <= 24 && col >= 10 && col <= 21) return 'SWAMP';
  if (row === 25) return 'SEA';

  // Western-Central Forests & Pine Groves
  if (baseCol >= 4 && baseCol <= 9 && baseRow >= 4 && baseRow <= 10) return 'FOREST';
  if (baseCol >= 5 && baseCol <= 8 && baseRow === 3) return 'FOREST';
  if (baseCol >= 14 && baseCol <= 16 && baseRow >= 4 && baseRow <= 5) return 'FOREST';

  // Eastern Barren Badlands (Ashenfell)
  if (col >= 21) return 'BARREN';

  return 'GRASSLAND';
}

export function revealAroundHex(
  overland: Pick<OverlandState, 'cols' | 'rows' | 'hexes'>,
  centerHexId: string,
  radius = 2
): void {
  const queue: Array<{ id: string; dist: number }> = [{ id: centerHexId, dist: 0 }];
  const seen = new Set<string>([centerHexId]);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const hex = overland.hexes[cur.id];
    if (!hex) continue;
    hex.visited = true;
    if (cur.dist >= radius) continue;
    for (const nId of getHexNeighbors(hex.col, hex.row, overland.cols, overland.rows)) {
      if (!seen.has(nId)) {
        seen.add(nId);
        queue.push({ id: nId, dist: cur.dist + 1 });
      }
    }
  }
}

export const SOOTFALL_SETTLEMENT: SettlementNode = {
  id: 'sootfall',
  name: 'Sootfall',
  hexId: hexId(26, 15),
  isHub: false,
  hasShrine: true,
  description:
    'A dingy, soot-choked shantytown of ash-miners and desperate sellswords huddled three leagues west of The Black Spire of Mor-Kael.',
  localStory:
    '“Keep your lanterns trimmed and your steel blessed. Nobody climbs past Floor 2 of Mor-Kael’s Spire without limping back to Sootfall first.”',
};

export const MOR_KAEL_DUNGEON: DungeonLocationNode = {
  id: 'mor_kael',
  name: 'The Black Spire of Mor-Kael',
  subtitle: '5-Floor Haunted Mega-Dungeon (Lv 6→15+)',
  hexId: hexId(29, 15),
  recommendedLevel: 6,
  cleared: false,
};

export const VAEL_RIME_DUNGEON: DungeonLocationNode = {
  id: 'vael_rime',
  name: 'The Frostbound Citadel of Vael-Rime',
  subtitle: '7-Floor Icy Northern Mega-Dungeon (Lv 5→17+)',
  hexId: hexId(16, 1),
  recommendedLevel: 5,
  cleared: false,
};

export function buildOverlandState(): OverlandState {
  const cols = OVERLAND_COLS;
  const rows = OVERLAND_ROWS;
  const hexes: Record<string, HexTile> = {};

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const terrain = terrainAt(c, r);
      const id = hexId(c, r);
      hexes[id] = {
        id,
        col: c,
        row: r,
        terrain,
        regionId: getRegionForHex(c, r),
        dangerRing: getDangerRingFromHub(c, r),
        passable: terrain !== 'SEA',
        visited: false,
      };
    }
  }

  // 1 Large Hub Town + 10 Regional Settlements matched to world-map.jpg
  const settlementsList: SettlementNode[] = [
    {
      id: 'alderhold',
      name: 'Wick (Hub Town)',
      isHub: true,
      hexId: hexId(9, 10),
      description:
        'The walled trade-heart on the central lake. Home to The Gilded Tankard, Temple of the Dawn, Ironwright Merchant, and Hedge Wizard.',
      localStory:
        'At The Gilded Tankard, merchants whisper that the First Seal beneath Ashenfell is cracking—yet the old Dawnwatch wardens have vanished.',
      hasShrine: true,
    },
    {
      id: 'saltwatch',
      name: 'Saltwatch Port',
      isHub: false,
      hexId: hexId(3, 7),
      description: 'A fog-swept western harbor watching the Sundering Sea.',
      localStory:
        'Sailors at the Barnacle & Rope swear ghostly blue lanterns now drift along the eastern forest-lake shore on moonless nights.',
      hasShrine: false,
    },
    {
      id: 'briarwood',
      name: 'Briarwood Hamlet',
      isHub: false,
      hexId: hexId(5, 5),
      description: 'Timber-walled loggers’ village beneath the western pines.',
      localStory:
        'Loggers at the Pine & Axe say the ancient oaks are bleeding sap since the Ash-Sealed Warden stirred in the north.',
      hasShrine: true,
    },
    {
      id: 'stonehelm',
      name: 'Stonehelm Hold',
      isHub: false,
      hexId: hexId(8, 2),
      description: 'A fortified human gatehouse guarding the northern passes.',
      localStory:
        'Ale-keepers here warn that Frostpeak’s ice-tunnels are thawing from within—and exiled dwarven clans from the far crags have been spotted patrolling the passes.',
      hasShrine: true,
    },
    {
      id: 'reedford',
      name: 'Reedford Crossing',
      isHub: false,
      hexId: hexId(12, 7),
      description: 'Toll-bridge village spanning the Silverflow River.',
      localStory:
        'Bridge-wardens trade tales of goblin scouts slipping south from the crags, bearing blackened iron stamped with four broken rings.',
      hasShrine: false,
    },
    {
      id: 'oakhaven',
      name: 'Oakhaven',
      isHub: false,
      hexId: hexId(14, 8),
      description: 'Quiet crossroads market on the eastern shore of the lake.',
      localStory:
        'Travelers at the Oakhaven Rest speak of a crooked tavern hidden across the western lake-woods where dead heroes still pour ale.',
      hasShrine: true,
    },
    {
      id: 'highcrag',
      name: 'Highcrag Outpost',
      isHub: false,
      hexId: hexId(15, 5),
      description: 'Wind-battered watchpost overlooking the eastern wastes.',
      localStory:
        'Scouts huddled by the hearth say ash-storms blow straight from the Caldera, carrying voices in an older tongue.',
      hasShrine: false,
    },
    {
      id: 'mirecross',
      name: 'Mirecross',
      isHub: false,
      hexId: hexId(12, 12),
      description: 'Stilt-built bog village on the edge of the southern Mire.',
      localStory:
        'Bog-fishers refuse to pole near Mirehold Keep; even the frogs fall silent when the drowned bell tolls.',
      hasShrine: true,
    },
    {
      id: 'duskport',
      name: 'Duskport',
      isHub: false,
      hexId: hexId(5, 13),
      description: 'Southern fishing cove near the marshlands.',
      localStory:
        'Old smugglers tell of Dawnwatch knights who sailed south decades ago and never returned from the sunken vaults.',
      hasShrine: false,
    },
    {
      id: 'ashford',
      name: 'Ashford',
      isHub: false,
      hexId: hexId(17, 9),
      description: 'Border town nestled beside the eastern badlands.',
      localStory:
        'Caravan guards drink to forget the red glow on the eastern horizon—the Fourth Seal’s wardens are waking.',
      hasShrine: false,
    },
    {
      id: 'emberwatch',
      name: 'Emberwatch',
      isHub: false,
      hexId: hexId(18, 5),
      description: 'Obsidian bastion facing the smoking Caldera.',
      localStory:
        'Templar smiths tend the Last Brazier here, blessing blades before heroes march into the Caldera Throne.',
      hasShrine: true,
    },
  ];

  const settlements: Record<string, SettlementNode> = {};
  for (const s of settlementsList) {
    s.hexId = shiftHexToVast(s.hexId);
    settlements[s.id] = s;
    if (hexes[s.hexId]) {
      hexes[s.hexId].settlementId = s.id;
      hexes[s.hexId].passable = true;
    }
  }
  // Dingy eastern frontier refuge village near The Black Spire of Mor-Kael (already in 32x26 coords)
  settlements[SOOTFALL_SETTLEMENT.id] = { ...SOOTFALL_SETTLEMENT };
  if (hexes[SOOTFALL_SETTLEMENT.hexId]) {
    hexes[SOOTFALL_SETTLEMENT.hexId].settlementId = SOOTFALL_SETTLEMENT.id;
    hexes[SOOTFALL_SETTLEMENT.hexId].passable = true;
  }

  // 6 Standard Multi-Room Dungeons + 2 Flagship Mega-Dungeons across the 7 Named Regions (Tier 1–4)
  const dungeonsList: DungeonLocationNode[] = [
    {
      id: 'ashenfell',
      name: 'Watchtower Ashenfell',
      subtitle: 'Cursed Dawnwatch Keep (Tier 1)',
      hexId: shiftHexToVast(hexId(13, 3)),
      recommendedLevel: 1,
      cleared: false,
    },
    {
      id: 'mirehold',
      name: 'Sunken Vault of Mirehold',
      subtitle: 'Flooded Marsh Catacombs (Tier 1–2)',
      hexId: shiftHexToVast(hexId(11, 14)),
      recommendedLevel: 2,
      cleared: false,
    },
    {
      id: 'frostpeak',
      name: 'Frostpeak Caverns',
      subtitle: 'Frozen Dwarven Mines (Tier 2)',
      hexId: shiftHexToVast(hexId(10, 1)),
      recommendedLevel: 2,
      cleared: false,
    },
    {
      id: 'starlit_sanctum',
      name: 'The Starlit Sanctum',
      subtitle: 'Sylvanreach Elven Ruins (Tier 3)',
      hexId: hexId(4, 17),
      recommendedLevel: 3,
      cleared: false,
    },
    {
      id: 'deep_delve',
      name: 'The Deep Delve Caverns',
      subtitle: 'Frostpeak Monster Lairs (Tier 3)',
      hexId: hexId(18, 6),
      recommendedLevel: 3,
      cleared: false,
    },
    {
      id: 'caldera',
      name: 'Caldera of the Ember Lord',
      subtitle: 'Volcanic Obsidian Citadel (Tier 4)',
      hexId: hexId(27, 7),
      recommendedLevel: 4,
      cleared: false,
    },
    { ...MOR_KAEL_DUNGEON },
    { ...VAEL_RIME_DUNGEON },
  ];

  const dungeons: Record<string, DungeonLocationNode> = {};
  for (const d of dungeonsList) {
    dungeons[d.id] = d;
    if (hexes[d.hexId]) {
      hexes[d.hexId].dungeonId = d.id;
      hexes[d.hexId].passable = true;
      if (d.id === 'mor_kael') {
        hexes[d.hexId].terrain = 'VOLCANO';
      } else if (d.id === 'vael_rime') {
        hexes[d.hexId].terrain = 'MOUNTAIN';
      }
    }
  }

  const startHexId = hexId(HUB_COL, HUB_ROW); // Alderhold Hub Town (13, 14)
  revealAroundHex({ cols, rows, hexes }, startHexId, 2);

  const landmarks = buildInitialLandmarks();
  for (const lm of Object.values(landmarks)) {
    lm.hexId = shiftHexToVast(lm.hexId);
    if (hexes[lm.hexId]) {
      hexes[lm.hexId].landmarkId = lm.id;
      hexes[lm.hexId].passable = true;
    }
  }
  const frontierLandmarks = [
    {
      id: 'lm_pendle_gibbet',
      name: 'Pendle Gibbet Ridge',
      subtitle: 'Wind-swept witch-trial cairn of the northern moor',
      hexId: hexId(15, 2),
      history: 'Iron-bound hawthorn stakes mark where seven coven-kin swore their final oath under a red moon.',
      rewardKind: 'HERO_COINS' as const,
      discovered: false,
    },
    {
      id: 'lm_silver_moon_arch',
      name: 'The Silver Moon-Arch',
      subtitle: 'Vanished Elvish Way-Gate of Sylvanreach',
      hexId: hexId(5, 13),
      history: 'A slender arch of pale moonstone hums with starlight; elvish glyphs still bless worthy travellers.',
      rewardKind: 'STAT_BLESSING' as const,
      discovered: false,
    },
    {
      id: 'lm_howling_chasm',
      name: 'The Howling Chasm',
      subtitle: 'Subterranean rift beneath Frostpeak',
      hexId: hexId(16, 7),
      history: 'Ancient mining cranes dangle above violet crystal veins where blind cave predators stalk the dark.',
      rewardKind: 'EXPLODING_LOOT' as const,
      discovered: false,
    },
  ];
  for (const fl of frontierLandmarks) {
    landmarks[fl.id] = fl;
    if (hexes[fl.hexId]) {
      hexes[fl.hexId].landmarkId = fl.id;
      hexes[fl.hexId].passable = true;
    }
  }

  const crookedRavenHexId = shiftHexToVast(hexId(8, 7));
  if (hexes[crookedRavenHexId]) {
    hexes[crookedRavenHexId].passable = true;
  }

  const roamingBosses = buildInitialRoamingBosses();
  for (const boss of Object.values(roamingBosses)) {
    boss.hexId = shiftHexToVast(boss.hexId);
    if (hexes[boss.hexId]) {
      hexes[boss.hexId].passable = true;
    }
  }

  const pathLairs = buildInitialPathLairs();
  for (const lair of Object.values(pathLairs)) {
    if (hexes[lair.hexId]) {
      hexes[lair.hexId].passable = true;
    }
  }

  const bleakmoor = buildInitialBleakmoorState();
  for (const id of [
    bleakmoor.npcHexes.alden_grime,
    bleakmoor.npcHexes.morwenna_blackshoe,
    bleakmoor.siteHexes.crackedPit,
    bleakmoor.siteHexes.bloodAltar,
    bleakmoor.siteHexes.witchWell,
  ]) {
    if (hexes[id]) hexes[id].passable = true;
  }

  return {
    cols,
    rows,
    currentHexId: startHexId,
    hexes,
    settlements,
    dungeons,
    landmarks,
    roamingBosses,
    pathLairs,
    activePathLairId: null,
    treasureHexIds: [],
    scoutedHexId: null,
    activeRoamingBossId: null,
    seenEventIds: [],
    overlandLog: [
      'Your party gathers in Wick, the walled hub town of the realm. March outward to chart the wilds — or head north past Stonehelm Hold into the haunted Witch-Fells of The Bleakmoor!',
    ],
    activeSettlementId: null,
    pendingEvent: null,
    crookedRavenHexId,
    crookedRavenDiscovered: false,
    inCrookedRaven: false,
    pendingCombatReturnPhase: 'OVERLAND',
    quests: buildInitialGhostQuests(),
    bounties: buildInitialBounties(),
    unlockedCodexIds: ['history_sundering', 'settlement_alderhold'],
    bestiaryKills: {},
    bleakmoor,
    turnCount: 0,
    timeOfDay: 'DAWN',
    weather: 'CLEAR',
    waystones: 0,
    expeditionStreak: 0,
    supplies: 6,
  };
}

/**
 * Bank an active Expedition Streak safely upon arriving at a Town!
 * Awards Safe Extraction Bonus: streak * 15g (split across party) + streak * 5 Cinder Dust per hero.
 */
export function bankExpeditionStreakAtTown(
  overland: OverlandState,
  heroes: Hero[]
): { goldBonus: number; dustPerHero: number; summary: string } | null {
  const streak = overland.expeditionStreak ?? 0;
  if (streak <= 0) return null;
  overland.expeditionStreak = 0;

  const goldBonus = streak * 15;
  const dustPerHero = streak * 5;
  const living = heroes.filter((h) => !h.isDead);
  const targets = living.length > 0 ? living : heroes;
  if (targets.length > 0) {
    const share = Math.floor(goldBonus / targets.length);
    const rem = goldBonus - share * targets.length;
    targets.forEach((h, idx) => {
      h.gold = (h.gold ?? 0) + share + (idx === 0 ? rem : 0);
      h.cinderDust = (h.cinderDust ?? 0) + dustPerHero;
    });
  }
  const summary = `🔥 Safe Extraction! Banked Streak ${streak}/5 at Town: +${goldBonus}g & +${dustPerHero} Cinder Dust per hero!`;
  overland.overlandLog.push(summary);
  if (overland.overlandLog.length > 30) overland.overlandLog.shift();
  return { goldBonus, dustPerHero, summary };
}

/**
 * Emergency Escape Item: Waystone of Return.
 * Usable ONLY on the Overland map (server blocks Combat & Dungeon usage).
 * Teleports the whole party back to the nearest settlement!
 */
export function useWaystoneOfReturn(
  overland: OverlandState,
  rng: RngFn = defaultRng
): { ok: true; settlement: SettlementNode; event: CombatEvent } | { ok: false; reason: string } {
  const count = overland.waystones ?? 0;
  if (count <= 0) {
    return {
      ok: false,
      reason: 'No Waystones of Return in your satchel. Buy one at a Town (120g) or win one from Bosses & Elites.',
    };
  }
  const cur = overland.hexes[overland.currentHexId];
  if (!cur) return { ok: false, reason: 'Invalid overland position.' };

  const allSettlements = Object.values(overland.settlements);
  if (allSettlements.length === 0) return { ok: false, reason: 'No settlements found.' };

  let nearest = allSettlements[0];
  let bestDist = Infinity;
  for (const s of allSettlements) {
    const sh = overland.hexes[s.hexId];
    if (!sh) continue;
    const d = getHexDistance(cur.col, cur.row, sh.col, sh.row);
    if (d < bestDist) {
      bestDist = d;
      nearest = s;
    }
  }

  overland.waystones = count - 1;
  overland.currentHexId = nearest.hexId;
  overland.scoutedHexId = null;
  overland.activeRoamingBossId = null;
  overland.safeTravelHexes = 2;
  revealAroundHex(overland, nearest.hexId, 2);

  const summary = `✨ The Waystone of Return shatters in silver light — warping the party safely to ${nearest.name}! (${overland.waystones} Waystone(s) left)`;
  overland.overlandLog.push(summary);
  if (overland.overlandLog.length > 30) overland.overlandLog.shift();

  return {
    ok: true,
    settlement: nearest,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round: 1,
      actorName: 'Waystone of Return',
      actorSide: 'GM',
      summary,
    },
  };
}

export function canMoveToHex(
  overland: OverlandState,
  targetHexId: string
): { ok: true } | { ok: false; reason: string } {
  const cur = overland.hexes[overland.currentHexId];
  const target = overland.hexes[targetHexId];
  if (!cur || !target) return { ok: false, reason: 'Invalid hex.' };
  if (cur.id === target.id) return { ok: false, reason: 'Already on this hex.' };
  if (!target.passable) return { ok: false, reason: 'Cannot march across open Sea.' };
  const neighbors = getHexNeighbors(cur.col, cur.row, overland.cols, overland.rows);
  if (!neighbors.includes(targetHexId)) {
    return { ok: false, reason: 'You can only travel to an adjacent hex.' };
  }
  return { ok: true };
}

export function buildOverlandAmbush(
  terrain: TerrainType,
  partyLevel: number,
  partySize: number,
  gearScore = 0,
  timeOfDay: TimeOfDay = 'DAY',
  rng: RngFn = defaultRng,
  dangerRing = 1
): { title: string; targetNumber: number; enemies: Enemy[] } {
  const pack = buildThemedOverlandPack(terrain, timeOfDay, rng);
  const enemies = [...pack.enemies];
  if (partySize >= 4 && dangerRing >= 2 && enemies.length < 4) {
    const extraId = enemies[enemies.length - 1]?.bestiaryId ?? 'goblin_skitterer';
    enemies.push(createEnemyFromBestiary(extraId, rng));
  }
  const baseTN =
    terrain === 'VOLCANO'
      ? 14
      : terrain === 'ELVEN_WOODS' || terrain === 'CAVE_PEAKS' || terrain === 'WITCHMOOR'
        ? 13
        : terrain === 'SWAMP' || terrain === 'MOUNTAIN'
          ? 12
          : 11;
  const scaled = scaleEncounterForParty(enemies, baseTN, partyLevel, partySize, gearScore, dangerRing);
  return {
    title: pack.title,
    targetNumber: scaled.targetNumber,
    enemies: scaled.enemies,
  };
}

export function movePartyToHex(params: {
  overland: OverlandState;
  targetHexId: string;
  heroes: Hero[];
  rng?: RngFn;
}):
  | {
      ok: true;
      event: CombatEvent;
      xpGain: number;
      goldGain: number;
      ambush: { title: string; targetNumber: number; enemies: Enemy[] } | null;
    }
  | { ok: false; reason: string } {
  const { overland, targetHexId, heroes } = params;
  const rng = params.rng ?? defaultRng;

  const check = canMoveToHex(overland, targetHexId);
  if (!check.ok) return check;

  const target = overland.hexes[targetHexId];
  const wasScouted = overland.scoutedHexId === overland.currentHexId;
  overland.currentHexId = targetHexId;
  overland.scoutedHexId = null;
  overland.activeRoamingBossId = null;
  revealAroundHex(overland, targetHexId, 2);

  // Advance Realm Clock & Dynamic Weather
  overland.turnCount = (overland.turnCount ?? 0) + 1;
  const times: TimeOfDay[] = ['DAWN', 'DAY', 'DUSK', 'NIGHT'];
  overland.timeOfDay = times[overland.turnCount % times.length];
  if (target.terrain === 'VOLCANO' || target.terrain === 'BARREN') {
    overland.weather = 'ASHFALL';
  } else if (target.terrain === 'SWAMP' || target.terrain === 'LAKE') {
    overland.weather = 'MIST';
  } else if (overland.turnCount % 4 === 3) {
    overland.weather = 'STORM';
  } else {
    overland.weather = 'CLEAR';
  }

  // Burn 1 Supply/Torchlight every 2 turns when marching at NIGHT or into harsh dark frontiers
  const isHarshMarch =
    overland.timeOfDay === 'NIGHT' ||
    target.terrain === 'CAVE_PEAKS' ||
    target.terrain === 'WITCHMOOR' ||
    target.terrain === 'VOLCANO';
  if (isHarshMarch && overland.turnCount % 2 === 0 && (overland.supplies ?? 0) > 0) {
    overland.supplies = Math.max(0, (overland.supplies ?? 0) - 1);
    if (overland.supplies === 0) {
      overland.overlandLog.push('🕯 Your last torch & ration pack ran out! Pitch Darkness (-2 Atk in combat) & Wilds Starvation (-1 HP/hex) until restocked in Town.');
    } else if (overland.supplies === 1) {
      overland.overlandLog.push('🕯 Low Supplies: only 1 Torch & Ration Pack left!');
    }
  } else if ((overland.supplies ?? 0) <= 0 && !target.settlementId) {
    // 0 Provisions in the Wilds: drain 1 HP per hex moved (clamped at 1 HP, never lethal)
    let drainedCount = 0;
    for (const h of heroes) {
      if (!h.isDead && h.hp > 1) {
        h.hp = Math.max(1, h.hp - 1);
        drainedCount += 1;
      }
    }
    if (drainedCount > 0) {
      overland.overlandLog.push('🍞 Out of Provisions! Marching hungry drains 1 HP (min 1 HP) — restock at Wick or Sootfall.');
    }
  }

  // Patrol Roaming Mini-Bosses every 2 turns
  if (overland.roamingBosses && overland.turnCount % 2 === 0) {
    for (const boss of Object.values(overland.roamingBosses)) {
      if (boss.defeated) continue;
      if (boss.hexId === targetHexId) continue; // Wait for party clash if stepped on
      const curBossHex = overland.hexes[boss.hexId];
      if (!curBossHex) continue;
      const neighbors = getHexNeighbors(curBossHex.col, curBossHex.row, overland.cols, overland.rows);
      const validMoves = neighbors.filter((nId) => {
        const h = overland.hexes[nId];
        if (!h || !h.passable || h.settlementId || h.dungeonId) return false;
        if (nId === overland.crookedRavenHexId || nId === targetHexId) return false;
        return boss.homeTerrains.includes(h.terrain);
      });
      if (validMoves.length > 0) {
        boss.hexId = validMoves[Math.floor(rng() * validMoves.length)];
      }
    }
  }

  const questUpdates = advanceQuestsOnHexMove(overland, target);
  if (questUpdates.length > 0) {
    overland.overlandLog.push(...questUpdates);
  }
  const curseNotes = tickDarkCursesOnHexMove(heroes);
  if (curseNotes.length > 0) {
    overland.overlandLog.push(...curseNotes);
  }

  overland.inCrookedRaven = false;
  overland.pendingEvent = null;

  const partyLevel = getAveragePartyLevel(heroes);

  // Roaming Mini-Boss Encounter!
  if (overland.roamingBosses) {
    const matchedBoss = Object.values(overland.roamingBosses).find(
      (b) => !b.defeated && b.hexId === target.id
    );
    if (matchedBoss) {
      overland.activeRoamingBossId = matchedBoss.id;
      const msg = `ROAMING TERROR! ${matchedBoss.name} (${matchedBoss.title}) blocks your path!`;
      overland.overlandLog.push(msg);
      return {
        ok: true,
        xpGain: 0,
        goldGain: 0,
        ambush: buildRoamingBossEnemies(matchedBoss, partyLevel, heroes.length),
        event: {
          id: uid('evt', rng),
          timestamp: Date.now(),
          round: 1,
          actorName: matchedBoss.name,
          actorSide: 'GM',
          summary: msg,
        },
      };
    }
  }

  // Buried Treasure Dig!
  if (overland.treasureHexIds?.includes(target.id)) {
    const tr = digBuriedTreasure({
      overland,
      hexId: target.id,
      heroes,
      partyLevel,
      rng,
    });
    overland.pendingEvent = tr.event;
    overland.overlandLog.push(tr.logSummary);
    return {
      ok: true,
      xpGain: tr.xpGain,
      goldGain: tr.goldGain,
      ambush: null,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round: 1,
        actorName: 'Buried Treasure',
        actorSide: 'GM',
        summary: tr.logSummary,
      },
    };
  }

  if (target.landmarkId && overland.landmarks?.[target.landmarkId]) {
    const lm = overland.landmarks[target.landmarkId];
    if (!lm.discovered) {
      const disc = triggerLandmarkDiscovery({ landmark: lm, heroes, partyLevel, rng });
      overland.pendingEvent = disc.event;
      overland.overlandLog.push(disc.logSummary);
      return {
        ok: true,
        xpGain: disc.xpGain,
        goldGain: disc.goldGain,
        ambush: null,
        event: {
          id: uid('evt', rng),
          timestamp: Date.now(),
          round: 1,
          actorName: lm.name,
          actorSide: 'GM',
          summary: disc.logSummary,
        },
      };
    }
  }

  // === THE BLEAKMOOR (NORTHERN WITCH-FELLS) NPCs & 3-ACT STORY SITES ===
  if (overland.bleakmoor) {
    const bm = overland.bleakmoor;
    if (target.terrain === 'WITCHMOOR') {
      unlockCodex(overland, 'bleakmoor_fells');
    }

    // Friendly NPC 1: Master Alden Grime (Rowan-Hedge Cottage)
    if (target.id === bm.npcHexes.alden_grime) {
      const firstTime = !bm.metAlden;
      bm.metAlden = true;
      bm.activeNpcId = 'alden_grime';
      if (bm.storyStage === 0) {
        bm.storyStage = 1;
        revealAroundHex(overland, bm.siteHexes.crackedPit, 1);
      }
      unlockCodex(overland, 'alden_grime');
      unlockCodex(overland, 'bleakmoor_fells');
      unlockCodex(overland, 'thirteen_pits');
      const npc = BLEAKMOOR_NPCS.alden_grime;
      const msg = firstTime
        ? `SANCTUARY: You step inside the warded ${npc.locationName} and meet ${npc.name} (${npc.title}).`
        : `${npc.name} nods from beneath his black hood as you enter ${npc.locationName}.`;
      overland.overlandLog.push(msg);
      return {
        ok: true,
        xpGain: firstTime ? 30 : 0,
        goldGain: 0,
        ambush: null,
        event: {
          id: uid('evt', rng),
          timestamp: Date.now(),
          round: 1,
          actorName: npc.name,
          actorSide: 'GM',
          summary: msg,
        },
      };
    }

    // Friendly NPC 2: Morwenna Blackshoe (Malkin Standing Stones)
    if (target.id === bm.npcHexes.morwenna_blackshoe) {
      const firstTime = !bm.metMorwenna;
      bm.metMorwenna = true;
      bm.activeNpcId = 'morwenna_blackshoe';
      unlockCodex(overland, 'morwenna_blackshoe');
      unlockCodex(overland, 'bleakmoor_fells');
      const npc = BLEAKMOOR_NPCS.morwenna_blackshoe;
      const msg = firstTime
        ? `ALLY MET: Beside the ${npc.locationName}, ${npc.name} (${npc.title}) steps out of the moor-mist.`
        : `${npc.name} watches the northern ridge from the ${npc.locationName}.`;
      overland.overlandLog.push(msg);
      return {
        ok: true,
        xpGain: firstTime ? 30 : 0,
        goldGain: 0,
        ambush: null,
        event: {
          id: uid('evt', rng),
          timestamp: Date.now(),
          round: 1,
          actorName: npc.name,
          actorSide: 'GM',
          summary: msg,
        },
      };
    }

    // Act I: The Cracked Witch-Pit
    if (target.id === bm.siteHexes.crackedPit && !bm.pitCleared) {
      bm.pendingBleakmoorSite = 'CRACKED_PIT';
      const gearScore = getAverageGearScore(heroes);
      const msg = 'THE CRACKED WITCH-PIT! The thirteenth iron lid lies shattered — a Stone-Ripper Boggart and Blood-Jar Witch lunges from the pit!';
      overland.overlandLog.push(msg);
      return {
        ok: true,
        xpGain: 0,
        goldGain: 0,
        ambush: buildCrackedPitEncounter(partyLevel, heroes.length, gearScore, rng),
        event: {
          id: uid('evt', rng),
          timestamp: Date.now(),
          round: 1,
          actorName: 'The Cracked Witch-Pit',
          actorSide: 'GM',
          summary: msg,
        },
      };
    }

    // Act II: The Malkin Blood-Altar
    if (target.id === bm.siteHexes.bloodAltar && !bm.altarCleared) {
      bm.pendingBleakmoorSite = 'BLOOD_ALTAR';
      const gearScore = getAverageGearScore(heroes);
      const msg = 'THE MALKIN BLOOD-ALTAR! The Shear-Sister drops from the standing stones while Malkin Crones weave binding hexes!';
      overland.overlandLog.push(msg);
      return {
        ok: true,
        xpGain: 0,
        goldGain: 0,
        ambush: buildBloodAltarEncounter(partyLevel, heroes.length, gearScore, rng),
        event: {
          id: uid('evt', rng),
          timestamp: Date.now(),
          round: 1,
          actorName: 'Malkin Blood-Altar',
          actorSide: 'GM',
          summary: msg,
        },
      };
    }

    // Act III: The Pendle Witch-Well (Mother Griselda Boss)
    if (target.id === bm.siteHexes.witchWell && !bm.griseldaBound) {
      bm.pendingBleakmoorSite = 'WITCH_WELL';
      const gearScore = getAverageGearScore(heroes);
      const saltWeakened = partyHasWitchHunterGear(heroes);
      const msg = saltWeakened
        ? 'THE PENDLE WITCH-WELL! Your Salt, Rowan & Silver wards sear Mother Griselda (-6 HP) as she rises in rusted chains!'
        : 'THE PENDLE WITCH-WELL! Mother Griselda of the Thirteen Pits rises from the black water in rattling iron chains!';
      overland.overlandLog.push(msg);
      return {
        ok: true,
        xpGain: 0,
        goldGain: 0,
        ambush: buildWitchWellBossEncounter(partyLevel, heroes.length, gearScore, saltWeakened, rng),
        event: {
          id: uid('evt', rng),
          timestamp: Date.now(),
          round: 1,
          actorName: 'Mother Griselda',
          actorSide: 'GM',
          summary: msg,
        },
      };
    }
  }

  if (target.id === overland.crookedRavenHexId) {
    const firstTime = !overland.crookedRavenDiscovered;
    overland.crookedRavenDiscovered = true;
    overland.inCrookedRaven = true;
    const msg = firstTime
      ? 'DISCOVERED: THE CROOKED RAVEN! Through the lakeside pines stands a crooked timber tavern lit by spectral blue lanterns!'
      : 'You push open the creaking oak door of The Crooked Raven. The ghosts raise their tankards in greeting.';
    overland.overlandLog.push(msg);
    return {
      ok: true,
      xpGain: firstTime ? 40 : 0,
      goldGain: 0,
      ambush: null,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round: 1,
        actorName: 'The Crooked Raven',
        actorSide: 'GM',
        summary: msg,
      },
    };
  }

  if (target.settlementId) {
    const s = overland.settlements[target.settlementId];
    const unlocked = unlockCodex(overland, `settlement_${target.settlementId}`);
    if (unlocked) {
      overland.overlandLog.push(`Codex Unlocked: ${unlocked.title}`);
    }
    const msg = `Arrived safely at ${s.name}.`;
    overland.overlandLog.push(msg);
    return {
      ok: true,
      xpGain: 0,
      goldGain: 0,
      ambush: null,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round: 1,
        actorName: 'Overland Travel',
        actorSide: 'GM',
        summary: msg,
      },
    };
  }

  if (!overland.seenEventIds) overland.seenEventIds = [];
  const inSafeBreather = (overland.safeTravelHexes ?? 0) > 0;
  const d100 = rollOverlandD100({
    terrain: target.terrain,
    partyLevel,
    heroes,
    turnCount: overland.turnCount,
    timeOfDay: overland.timeOfDay,
    seenEventIds: overland.seenEventIds,
    scouted: wasScouted,
    safeBreather: inSafeBreather,
    rng,
  });
  if (d100.isAmbush) {
    overland.safeTravelHexes = 2;
  } else if (inSafeBreather) {
    overland.safeTravelHexes = Math.max(0, (overland.safeTravelHexes ?? 0) - 1);
  }

  const summary = d100.summary;
  const xpGain = d100.xpGain;
  const goldGain = d100.goldGain;
  const targetRing = target.dangerRing ?? getDangerRingFromHub(target.col, target.row);
  let ambush = d100.isAmbush
    ? buildOverlandAmbush(
        target.terrain,
        partyLevel,
        Math.max(1, heroes.filter((h) => !h.isDead).length),
        getAverageGearScore(heroes),
        overland.timeOfDay,
        rng,
        targetRing
      )
    : null;
  if (ambush && d100.isEliteAmbush && ambush.enemies[0]) {
    const champ = ambush.enemies[0];
    const affixes: Array<'ENRAGED' | 'ARMORED' | 'THORNS'> = [
      'ENRAGED',
      'ARMORED',
      'THORNS',
    ];
    champ.name = `Elite ${champ.name}`;
    champ.isBoss = true;
    champ.affix = affixes[(overland.turnCount + d100.roll) % affixes.length];
    const boostedHp = Math.round(champ.maxHp * 1.45);
    champ.maxHp = boostedHp;
    champ.hp = boostedHp;
    champ.hearts = Math.max(2, Math.ceil(boostedHp / 10));
    champ.damageBonus += 1;
    ambush = {
      ...ambush,
      title: `☠ Critical Peril: ${champ.name}`,
      targetNumber: Math.min(18, ambush.targetNumber + 1),
    };
  }
  overland.pendingEvent = d100.pendingEvent;

  overland.overlandLog.push(summary);
  if (overland.overlandLog.length > 60) {
    overland.overlandLog = overland.overlandLog.slice(-60);
  }

  return {
    ok: true,
    xpGain,
    goldGain,
    ambush,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round: 1,
      actorName: 'Overland Table',
      actorSide: 'GM',
      summary,
    },
  };
}
