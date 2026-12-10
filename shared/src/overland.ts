import type {
  CombatEvent,
  DungeonLocationNode,
  Enemy,
  Hero,
  HexTile,
  OverlandState,
  SettlementNode,
  TerrainType,
  TimeOfDay,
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
import { buildThemedOverlandPack } from './bestiary.js';
import {
  BLEAKMOOR_NPCS,
  buildBloodAltarEncounter,
  buildCrackedPitEncounter,
  buildInitialBleakmoorState,
  buildWitchWellBossEncounter,
  partyHasWitchHunterGear,
} from './bleakmoor.js';

export const OVERLAND_COLS = 24;
export const OVERLAND_ROWS = 20;
export const NORTH_OFFSET = 4;

function shiftHexSouth(id: string, deltaRow = NORTH_OFFSET): string {
  const [cStr, rStr] = id.split(',');
  return hexId(Number(cStr), Number(rStr) + deltaRow);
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
  // === NORTHERN FRONTIER: THE BLEAKMOOR (WITCH-FELLS), rows 0..3 ===
  if (row < NORTH_OFFSET) {
    if (col <= 2) return 'SEA';
    if (col >= 18) return 'BARREN';
    // Winding Witch-Pass Road linking Stonehelm Hold north into the Bleakmoor
    if (col === 8 && row === 3) return 'ROAD';
    if (row === 2 && col >= 7 && col <= 11) return 'ROAD';
    // Craggy borders around the Witch-Fells
    if (row === 0 && (col === 4 || col === 5 || col === 16 || col === 17)) return 'MOUNTAIN';
    if (row === 1 && col === 17) return 'MOUNTAIN';
    return 'WITCHMOOR';
  }

  // Mountain Pass Road climbing north out of Stonehelm Hold (8,6) into Bleakmoor (8,3)
  if (col === 8 && (row === 4 || row === 5)) return 'ROAD';

  const baseRow = row - NORTH_OFFSET;
  // Matched directly to world-map.jpg (24x16) shifted south by NORTH_OFFSET
  // Western Sundering Sea & Bays
  if (col <= 1) return 'SEA';
  if (col === 2 && (baseRow <= 4 || baseRow === 8 || baseRow >= 11)) return 'SEA';
  if (col === 3 && (baseRow <= 2 || baseRow >= 13)) return 'SEA';
  if (col === 4 && baseRow >= 14) return 'SEA';

  // Northeastern Volcano
  if (col >= 18 && col <= 22 && baseRow >= 1 && baseRow <= 4) return 'VOLCANO';

  // Northern Mountain Range
  if (baseRow <= 2 && col >= 5 && col <= 16) return 'MOUNTAIN';
  if (baseRow === 3 && col >= 8 && col <= 15) return 'MOUNTAIN';

  // Central Lake
  if (col >= 9 && col <= 13 && baseRow >= 8 && baseRow <= 10) {
    if (!(col === 9 && baseRow === 10) && !(col === 13 && baseRow === 8)) {
      return 'LAKE';
    }
  }

  // Central Silverflow River (mountains -> lake -> south sea)
  if ((col === 11 || col === 12) && baseRow >= 3 && baseRow <= 7) return 'RIVER';
  if ((col === 12 || col === 13) && baseRow >= 11 && baseRow <= 15) return 'RIVER';

  // Winding Roads
  if (baseRow === 2 && col >= 3 && col <= 5) return 'ROAD';
  if (baseRow === 7 && col >= 5 && col <= 9) return 'ROAD';
  if (baseRow === 10 && col >= 6 && col <= 13) return 'ROAD';
  if (baseRow === 6 && col >= 13 && col <= 18) return 'ROAD';
  if (col === 5 && baseRow >= 5 && baseRow <= 13) return 'ROAD';

  // Southern Swamp
  if (baseRow >= 12 && baseRow <= 15 && col >= 8 && col <= 16) return 'SWAMP';

  // Western-Central Forests & Pine Groves
  if (col >= 4 && col <= 9 && baseRow >= 4 && baseRow <= 10) return 'FOREST';
  if (col >= 5 && col <= 8 && baseRow === 3) return 'FOREST';
  if (col >= 14 && col <= 16 && baseRow >= 4 && baseRow <= 5) return 'FOREST';

  // Eastern Barren Badlands
  if (col >= 17) return 'BARREN';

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
        passable: terrain !== 'SEA',
        visited: false,
      };
    }
  }

  // 1 Large Hub Town + 10 Regional Settlements matched to world-map.jpg
  const settlementsList: SettlementNode[] = [
    {
      id: 'alderhold',
      name: 'Alderhold (Hub Town)',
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
    s.hexId = shiftHexSouth(s.hexId);
    settlements[s.id] = s;
    if (hexes[s.hexId]) {
      hexes[s.hexId].settlementId = s.id;
      hexes[s.hexId].passable = true;
    }
  }

  // 4 Distinct Multi-Room Dungeons matched to world-map.jpg
  const dungeonsList: DungeonLocationNode[] = [
    {
      id: 'ashenfell',
      name: 'Watchtower Ashenfell',
      subtitle: 'Cursed Dawnwatch Keep (Lv 1+)',
      hexId: hexId(13, 3),
      recommendedLevel: 1,
      cleared: false,
    },
    {
      id: 'mirehold',
      name: 'Sunken Vault of Mirehold',
      subtitle: 'Flooded Marsh Catacombs (Lv 3+)',
      hexId: hexId(11, 14),
      recommendedLevel: 3,
      cleared: false,
    },
    {
      id: 'frostpeak',
      name: 'Frostpeak Caverns',
      subtitle: 'Frozen Dwarven Mines (Lv 6+)',
      hexId: hexId(10, 1),
      recommendedLevel: 6,
      cleared: false,
    },
    {
      id: 'caldera',
      name: 'Caldera of the Ember Lord',
      subtitle: 'Volcanic Obsidian Citadel (Lv 10+)',
      hexId: hexId(20, 3),
      recommendedLevel: 10,
      cleared: false,
    },
  ];

  const dungeons: Record<string, DungeonLocationNode> = {};
  for (const d of dungeonsList) {
    d.hexId = shiftHexSouth(d.hexId);
    dungeons[d.id] = d;
    if (hexes[d.hexId]) {
      hexes[d.hexId].dungeonId = d.id;
      hexes[d.hexId].passable = true;
    }
  }

  const startHexId = shiftHexSouth(hexId(9, 10)); // Alderhold Hub Town
  revealAroundHex({ cols, rows, hexes }, startHexId, 2);

  const landmarks = buildInitialLandmarks();
  for (const lm of Object.values(landmarks)) {
    lm.hexId = shiftHexSouth(lm.hexId);
    if (hexes[lm.hexId]) {
      hexes[lm.hexId].landmarkId = lm.id;
      hexes[lm.hexId].passable = true;
    }
  }

  const crookedRavenHexId = shiftHexSouth(hexId(8, 7));
  if (hexes[crookedRavenHexId]) {
    hexes[crookedRavenHexId].passable = true;
  }

  const roamingBosses = buildInitialRoamingBosses();
  for (const boss of Object.values(roamingBosses)) {
    boss.hexId = shiftHexSouth(boss.hexId);
    if (hexes[boss.hexId]) {
      hexes[boss.hexId].passable = true;
    }
  }

  const pathLairs = buildInitialPathLairs();
  for (const lair of Object.values(pathLairs)) {
    lair.hexId = shiftHexSouth(lair.hexId);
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
      'Your party gathers in Alderhold, the walled hub town of the realm. March outward to chart the wilds — or head north past Stonehelm Hold into the haunted Witch-Fells of The Bleakmoor!',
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
  rng: RngFn = defaultRng
): { title: string; targetNumber: number; enemies: Enemy[] } {
  const pack = buildThemedOverlandPack(terrain, timeOfDay, rng);
  const baseTN = terrain === 'VOLCANO' ? 14 : terrain === 'SWAMP' || terrain === 'MOUNTAIN' ? 12 : 11;
  const scaled = scaleEncounterForParty(pack.enemies, baseTN, partyLevel, partySize, gearScore);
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
  let ambush = d100.isAmbush
    ? buildOverlandAmbush(
        target.terrain,
        partyLevel,
        heroes.length,
        getAverageGearScore(heroes),
        overland.timeOfDay,
        rng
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
