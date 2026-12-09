import type {
  CombatEvent,
  DungeonLocationNode,
  Enemy,
  Hero,
  HexTile,
  OverlandState,
  SettlementNode,
  StatKey,
  TerrainType,
  TimeOfDay,
  WeatherType,
} from './types.js';
import { defaultRng, rollDie, uid, type RngFn } from './rules.js';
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

export const OVERLAND_COLS = 24;
export const OVERLAND_ROWS = 16;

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
  // Matched directly to world-map.jpg (24x16)
  // Western Sundering Sea & Bays
  if (col <= 1) return 'SEA';
  if (col === 2 && (row <= 4 || row === 8 || row >= 11)) return 'SEA';
  if (col === 3 && (row <= 2 || row >= 13)) return 'SEA';
  if (col === 4 && row >= 14) return 'SEA';

  // Northeastern Volcano
  if (col >= 18 && col <= 22 && row >= 1 && row <= 4) return 'VOLCANO';

  // Northern Mountain Range
  if (row <= 2 && col >= 5 && col <= 16) return 'MOUNTAIN';
  if (row === 3 && col >= 8 && col <= 15) return 'MOUNTAIN';

  // Central Lake
  if (col >= 9 && col <= 13 && row >= 8 && row <= 10) {
    if (!(col === 9 && row === 10) && !(col === 13 && row === 8)) {
      return 'LAKE';
    }
  }

  // Central Silverflow River (mountains -> lake -> south sea)
  if ((col === 11 || col === 12) && row >= 3 && row <= 7) return 'RIVER';
  if ((col === 12 || col === 13) && row >= 11 && row <= 15) return 'RIVER';

  // Winding Roads
  if (row === 2 && col >= 3 && col <= 5) return 'ROAD';
  if (row === 7 && col >= 5 && col <= 9) return 'ROAD';
  if (row === 10 && col >= 6 && col <= 13) return 'ROAD';
  if (row === 6 && col >= 13 && col <= 18) return 'ROAD';
  if (col === 5 && row >= 5 && row <= 13) return 'ROAD';

  // Southern Swamp
  if (row >= 12 && row <= 15 && col >= 8 && col <= 16) return 'SWAMP';

  // Western-Central Forests & Pine Groves
  if (col >= 4 && col <= 9 && row >= 4 && row <= 10) return 'FOREST';
  if (col >= 5 && col <= 8 && row === 3) return 'FOREST';
  if (col >= 14 && col <= 16 && row >= 4 && row <= 5) return 'FOREST';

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
    dungeons[d.id] = d;
    if (hexes[d.hexId]) {
      hexes[d.hexId].dungeonId = d.id;
      hexes[d.hexId].passable = true;
    }
  }

  const startHexId = hexId(9, 10); // Alderhold Hub Town
  revealAroundHex({ cols, rows, hexes }, startHexId, 2);

  const landmarks = buildInitialLandmarks();
  for (const lm of Object.values(landmarks)) {
    if (hexes[lm.hexId]) {
      hexes[lm.hexId].landmarkId = lm.id;
      hexes[lm.hexId].passable = true;
    }
  }

  const crookedRavenHexId = hexId(8, 7);
  if (hexes[crookedRavenHexId]) {
    hexes[crookedRavenHexId].passable = true;
  }

  const roamingBosses = buildInitialRoamingBosses();
  for (const boss of Object.values(roamingBosses)) {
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
      'Your party gathers in Alderhold, the walled hub town of the realm. Only the local countryside is visible—march outward across the 24×16 realm to chart the wilds!',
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
  gearScore = 0
): { title: string; targetNumber: number; enemies: Enemy[] } {
  const raw: Enemy[] =
    terrain === 'SWAMP'
      ? [
          {
            id: uid('enemy'),
            name: 'Bog Lurker',
            zone: 'ENEMY_FRONTLINE',
            hearts: 2,
            maxHp: 12,
            hp: 12,
            attackBonus: 3,
            attackKind: 'MELEE',
            effortDie: 6,
            damageBonus: 1,
            intent: 'Mire Claw (d6+1)',
          },
          {
            id: uid('enemy'),
            name: 'Mire Spitter',
            zone: 'ENEMY_BACKLINE',
            hearts: 1,
            maxHp: 8,
            hp: 8,
            attackBonus: 3,
            attackKind: 'BALLISTIC',
            effortDie: 4,
            damageBonus: 1,
            intent: 'Venom Glob (d4+1)',
          },
        ]
      : terrain === 'MOUNTAIN' || terrain === 'VOLCANO' || terrain === 'BARREN'
        ? [
            {
              id: uid('enemy'),
              name: 'Crag Ravager',
              zone: 'ENEMY_FRONTLINE',
              hearts: 2,
              maxHp: 14,
              hp: 14,
              attackBonus: 4,
              attackKind: 'MELEE',
              effortDie: 6,
              damageBonus: 2,
              intent: 'Stone Maul (d6+2)',
            },
            {
              id: uid('enemy'),
              name: 'Ash Cultist',
              zone: 'ENEMY_BACKLINE',
              hearts: 1,
              maxHp: 9,
              hp: 9,
              attackBonus: 3,
              attackKind: 'RANGED_SPELL',
              effortDie: 6,
              damageBonus: 1,
              intent: 'Cinder Bolt (d6+1)',
            },
          ]
        : [
            {
              id: uid('enemy'),
              name: 'Bandit Cutthroat',
              zone: 'ENEMY_FRONTLINE',
              hearts: 1,
              maxHp: 9,
              hp: 9,
              attackBonus: 2,
              attackKind: 'MELEE',
              effortDie: 6,
              damageBonus: 1,
              intent: 'Shortblade (d6+1)',
            },
            {
              id: uid('enemy'),
              name: 'Road Brigand',
              zone: 'ENEMY_FRONTLINE',
              hearts: 1,
              maxHp: 10,
              hp: 10,
              attackBonus: 2,
              attackKind: 'MELEE',
              effortDie: 6,
              damageBonus: 0,
              intent: 'Club (d6)',
            },
            {
              id: uid('enemy'),
              name: 'Highway Archer',
              zone: 'ENEMY_BACKLINE',
              hearts: 1,
              maxHp: 7,
              hp: 7,
              attackBonus: 3,
              attackKind: 'BALLISTIC',
              effortDie: 4,
              damageBonus: 1,
              intent: 'Hunting Bow (d4+1)',
            },
          ];

  const baseTN = terrain === 'VOLCANO' ? 14 : terrain === 'SWAMP' || terrain === 'MOUNTAIN' ? 12 : 11;
  const scaled = scaleEncounterForParty(raw, baseTN, partyLevel, partySize, gearScore);
  return {
    title: `${terrain} Ambush`,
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
  const d100 = rollOverlandD100({
    terrain: target.terrain,
    partyLevel,
    heroes,
    turnCount: overland.turnCount,
    seenEventIds: overland.seenEventIds,
    scouted: wasScouted,
    rng,
  });

  const summary = d100.summary;
  const xpGain = d100.xpGain;
  const goldGain = d100.goldGain;
  const ambush = d100.isAmbush
    ? buildOverlandAmbush(
        target.terrain,
        partyLevel,
        heroes.length,
        getAverageGearScore(heroes)
      )
    : null;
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
