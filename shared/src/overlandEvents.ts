import type {
  CampRole,
  Enemy,
  Hero,
  HeroClassId,
  LandmarkNode,
  LootRarity,
  OverlandEventState,
  OverlandState,
  PathItem,
  RoamingBossNode,
  StatKey,
  TerrainType,
  TimeOfDay,
  TravellingMerchantOffer,
} from './types.js';
import { getActiveRealmBlessings } from './progression.js';
import { restoreHeroSpells } from './spellbook.js';
import { rechargeHeroUtilityRelics } from './utilityRelics.js';
import {
  addPotionToHero,
  applyLootToHero,
  cleanseHeroAilments,
  defaultRng,
  getHeroStat,
  inflictHeroAilment,
  normalizeHeroVitals,
  rollDie,
  uid,
  type RngFn,
} from './rules.js';
import { generateProceduralLoot, rollExplodingRarity } from './lootGenerator.js';
import { rollUnownedPathItem } from './paths.js';
import {
  ATMOSPHERIC_FLAVOR_BY_TERRAIN,
  GOTHIC_CURIOSITY_EVENTS,
  JACKPOT_EVENTS,
  NIGHT_ATMOSPHERIC_LINES,
  SKILL_DILEMMA_EVENTS,
  STORY_AND_OMEN_EVENTS,
  type OverlandTableTemplate,
} from './overlandTableData.js';

export function buildInitialLandmarks(): Record<string, LandmarkNode> {
  const list: LandmarkNode[] = [
    {
      id: 'weeping_colossus',
      name: 'The Weeping Colossus',
      subtitle: 'Ancient Dawnwatch Titan Statue',
      hexId: '6,6',
      history:
        'Carved before the Sundering, this moss-draped stone sentinel still weeps rainwater from its visor. Dawnwatch recruits once swore their oaths at its feet.',
      rewardKind: 'HERO_COINS',
      discovered: false,
    },
    {
      id: 'sunken_dawn_arch',
      name: 'Sunken Dawn-Arch',
      subtitle: 'Half-Submerged Sun-Crown Waygate',
      hexId: '11,9',
      history:
        'Golden runes still shimmer beneath the clear lake shallows. Pilgrims say the Sun-Crown itself was carried through this arch on the eve of the Sundering.',
      rewardKind: 'FULL_HEAL_CLEANSE',
      discovered: false,
    },
    {
      id: 'whispering_stones',
      name: 'Whispering Standing Stones',
      subtitle: 'Ring of Pre-Sundering Monoliths',
      hexId: '11,5',
      history:
        'Seven basalt monoliths hum in the prairie wind, echoing fragments of forgotten human ballads from the First Age.',
      rewardKind: 'STAT_BLESSING',
      discovered: false,
    },
    {
      id: 'giants_ribcage',
      name: "Giant's Ribcage",
      subtitle: 'Fossilized Titan Bones in the High Pass',
      hexId: '11,2',
      history:
        'Towering ivory ribs arch over the mountain trail—remains of a primordial beast felled when the Four Wardens first claimed the peaks.',
      rewardKind: 'EXPLODING_LOOT',
      discovered: false,
    },
    {
      id: 'drowned_belltower',
      name: 'The Drowned Belltower',
      subtitle: 'Sinking Spire of the Old Marsh Abbey',
      hexId: '10,13',
      history:
        'Only the bronze belfry breaks the bog’s surface. Its tolling once warned travelers away from Mirehold’s rising waters.',
      rewardKind: 'GOLD_XP',
      discovered: false,
    },
    {
      id: 'cinder_glass_crater',
      name: 'Cinder-Glass Crater',
      subtitle: 'Vitrified Impact Basin of the Fourth Seal',
      hexId: '18,7',
      history:
        'A shard of the shattered Sun-Crown struck the eastern barrens here, fusing the sand into black mirror-glass that still radiates faint warmth.',
      rewardKind: 'STAT_BLESSING',
      discovered: false,
    },
    {
      id: 'sea_kings_cairn',
      name: "Sea-King's Cairn",
      subtitle: 'Salt-Crusted Barrow on the Western Cliffs',
      hexId: '4,10',
      history:
        'Human mariners raised this cairn for the last admiral who broke the elven blockade of Saltwatch Port.',
      rewardKind: 'EXPLODING_LOOT',
      discovered: false,
    },
    {
      id: 'forgotten_watchfire',
      name: 'Forgotten Watchfire',
      subtitle: 'Undying Beacon of the Northern Crags',
      hexId: '16,3',
      history:
        'Though its garrison vanished a century ago, the oil-soaked brazier still burns pale gold against the eastern ash-wind.',
      rewardKind: 'HERO_COINS',
      discovered: false,
    },
  ];
  const map: Record<string, LandmarkNode> = {};
  for (const lm of list) map[lm.id] = lm;
  return map;
}

export function buildInitialRoamingBosses(): Record<string, RoamingBossNode> {
  const list: RoamingBossNode[] = [
    {
      id: 'grimfang',
      name: 'Grimfang',
      title: 'The Dire Bear of the Western Pines',
      hexId: '5,7',
      homeTerrains: ['FOREST', 'GRASSLAND'],
      defeated: false,
    },
    {
      id: 'mire_hydra',
      name: 'Silt-Back Hydra',
      title: 'Three-Headed Terror of the Southern Mire',
      hexId: '11,13',
      homeTerrains: ['SWAMP', 'RIVER'],
      defeated: false,
    },
    {
      id: 'cinder_drake',
      name: 'Cinder-Wing Drake',
      title: 'Ash-Breathing Scourge of the Eastern Wastes',
      hexId: '19,6',
      homeTerrains: ['BARREN', 'VOLCANO', 'MOUNTAIN'],
      defeated: false,
    },
  ];
  const map: Record<string, RoamingBossNode> = {};
  for (const b of list) map[b.id] = b;
  return map;
}

export function buildRoamingBossEnemies(
  boss: RoamingBossNode,
  partyLevel: number,
  partySize: number
): { title: string; targetNumber: number; enemies: Enemy[] } {
  const hpScale = Math.max(1, partySize);
  const bossHp = Math.round((16 + partyLevel * 5) * (0.75 + hpScale * 0.25));
  const minionHp = Math.max(6, Math.round(7 + partyLevel * 2));
  const tn = Math.min(18, 12 + Math.floor(partyLevel / 3));

  const main: Enemy = {
    id: uid('rboss'),
    name: boss.name,
    zone: 'ENEMY_FRONTLINE',
    hearts: Math.max(2, Math.ceil(bossHp / 10)),
    maxHp: bossHp,
    hp: bossHp,
    attackBonus: 3 + Math.floor(partyLevel / 2),
    attackKind: boss.id === 'cinder_drake' ? 'RANGED_SPELL' : 'MELEE',
    effortDie: 10,
    damageBonus: 2 + Math.floor(partyLevel / 4),
    isBoss: true,
    affix: boss.id === 'grimfang' ? 'ENRAGED' : boss.id === 'mire_hydra' ? 'THORNS' : 'ARMORED',
    intent: boss.title,
  };

  const enemies: Enemy[] = [main];
  if (partySize >= 2) {
    enemies.push({
      id: uid('rmin'),
      name:
        boss.id === 'grimfang'
          ? 'Briar Wolf'
          : boss.id === 'mire_hydra'
            ? 'Bog Stalker'
            : 'Ash Imp',
      zone: boss.id === 'cinder_drake' ? 'ENEMY_BACKLINE' : 'ENEMY_FRONTLINE',
      hearts: 1,
      maxHp: minionHp,
      hp: minionHp,
      attackBonus: 1 + Math.floor(partyLevel / 3),
      attackKind: boss.id === 'cinder_drake' ? 'RANGED_SPELL' : 'MELEE',
      effortDie: 6,
      damageBonus: Math.floor(partyLevel / 5),
      intent: 'Flanking',
    });
  }

  return {
    title: `Roaming Terror: ${boss.name}`,
    targetNumber: tn,
    enemies,
  };
}

export function grantTreasureMap(
  overland: OverlandState,
  rng: RngFn = defaultRng
): string | null {
  if (!overland.treasureHexIds) overland.treasureHexIds = [];
  const cur = overland.hexes[overland.currentHexId];
  const candidates = Object.values(overland.hexes).filter((h) => {
    if (!h.passable || h.settlementId || h.dungeonId || h.landmarkId) return false;
    if (h.id === overland.currentHexId || h.id === overland.crookedRavenHexId) return false;
    if (overland.treasureHexIds.includes(h.id)) return false;
    const dist = cur ? Math.abs(h.col - cur.col) + Math.abs(h.row - cur.row) : 5;
    return dist >= 3 && dist <= 9;
  });
  if (candidates.length === 0) return null;
  const pick = candidates[Math.floor(rng() * candidates.length)];
  overland.treasureHexIds.push(pick.id);
  pick.visited = true; // Reveal the X on the map!
  return pick.id;
}

export function digBuriedTreasure(params: {
  overland: OverlandState;
  hexId: string;
  heroes: Hero[];
  partyLevel: number;
  rng?: RngFn;
}): { event: OverlandEventState; goldGain: number; xpGain: number; logSummary: string } {
  const { overland, hexId, heroes, partyLevel, rng = defaultRng } = params;
  overland.treasureHexIds = (overland.treasureHexIds ?? []).filter((id) => id !== hexId);

  const goldGain = 40 + partyLevel * 10;
  const xpGain = 45;
  const recipient = heroes[Math.floor(rng() * Math.max(1, heroes.length))];
  const { rarity, exploded } = rollExplodingRarity(partyLevel + 2, true, rng);
  const relic = generateProceduralLoot(rarity, exploded, rng);
  const placement = recipient ? applyLootToHero(recipient, relic) : 'BACKPACK';

  const outcomeText = `Unearthed ${relic.name} (${relic.rarity ?? 'BLUE'}${exploded ? ' • EXPLODED!' : ''}) for ${recipient?.name ?? 'party'} (${placement === 'EQUIPPED' ? 'Equipped' : 'Backpack'}), plus +${goldGain}g & +${xpGain} XP!`;

  return {
    event: {
      id: uid('tr', rng),
      kind: 'LANDMARK',
      title: 'Buried Treasure Unearthed!',
      subtitle: 'X Marks the Spot',
      prose:
        'Your spades strike an ironbound Dawnwatch strongbox wrapped in oiled canvas. Inside gleams old realm coin and a finely forged relic!',
      outcomeText,
      resolved: true,
    },
    goldGain,
    xpGain,
    logSummary: `Buried Treasure! ${outcomeText}`,
  };
}

const CAMPFIRE_BANTER = [
  'Around the crackling embers, the party shares dried rations and swaps tales of Wick.',
  'Sparks drift into the violet night sky as blades are whetted and wounds bound.',
  'Someone hums a tavern tune from The Crooked Raven; even the wilds seem to quiet for an hour.',
  'The night watch passes peacefully under a pale crescent moon. Dawn breaks crisp and clear.',
];

export function scoutWildHex(params: {
  overland: OverlandState;
  heroes: Hero[];
  revealFn: (hexId: string, radius: number) => void;
  rng?: RngFn;
}): { ok: true; success: boolean; xpGain: number; summary: string } | { ok: false; reason: string } {
  const { overland, heroes, revealFn, rng = defaultRng } = params;
  if (overland.scoutedHexId === overland.currentHexId) {
    return { ok: false, reason: 'Already scouted this area.' };
  }
  const scout = [...heroes].sort(
    (a, b) =>
      Math.max(getHeroStat(b, 'WIS'), getHeroStat(b, 'DEX')) -
      Math.max(getHeroStat(a, 'WIS'), getHeroStat(a, 'DEX'))
  )[0];
  const bonus = scout ? Math.max(getHeroStat(scout, 'WIS'), getHeroStat(scout, 'DEX')) : 1;
  const roll = rollDie(20, rng);
  const total = roll + bonus;
  const success = total >= 11;

  const blessings = getActiveRealmBlessings(overland);
  overland.scoutedHexId = overland.currentHexId;
  revealFn(overland.currentHexId, (success ? 2 : 1) + blessings.scoutBonusRadius);

  const summary = success
    ? `${scout?.name ?? 'Scout'} surveys the ridge (d20 ${roll}+${bonus}=${total} vs TN 11): 2-hex radius charted & camp secured against night ambushes!`
    : `${scout?.name ?? 'Scout'} checks the perimeter (d20 ${roll}+${bonus}=${total} vs TN 11): local tracks spotted & camp secured.`;

  overland.overlandLog.push(summary);
  return { ok: true, success, xpGain: success ? 15 : 5, summary };
}

export interface CampRoleMeta {
  id: CampRole;
  label: string;
  icon: string;
  shortEffect: string;
  description: string;
}

export const CAMP_ROLE_META: Record<CampRole, CampRoleMeta> = {
  WATCH: {
    id: 'WATCH',
    label: 'Stand Watch',
    icon: '🛡️',
    shortEffect: '-15% Ambush • +1 Momentum',
    description: 'Cuts night-ambush risk by 15% per watcher & starts the next battle with +1 Party Momentum.',
  },
  COOK: {
    id: 'COOK',
    label: 'Cook Hearth-Stew',
    icon: '🍲',
    shortEffect: '+3 Party HP • Cleanse',
    description: 'Warms the whole party for +3 extra HP each and cleanses Wild Ailments.',
  },
  SHARPEN: {
    id: 'SHARPEN',
    label: 'Sharpen & Mend',
    icon: '🔨',
    shortEffect: '+1 Effort (2 Fights)',
    description: 'Hones blades and staves — grants +1 Effort Bonus across the next 2 combats.',
  },
  MEDITATE: {
    id: 'MEDITATE',
    label: 'Meditate & Restore',
    icon: '🔮',
    shortEffect: '+1 Hero Coin • Spells',
    description: 'Deepens focus at the hearth — grants +1 Hero Coin (max 1) to this character.',
  },
  SCOUT: {
    id: 'SCOUT',
    label: 'Chart the Stars',
    icon: '🗺️',
    shortEffect: 'Reveal Map • +15 XP',
    description: 'Maps nearby hexes (radius 2) from the night sky and earns +15 XP for the party.',
  },
};

export const ALL_CAMP_ROLES: CampRole[] = ['WATCH', 'COOK', 'SHARPEN', 'MEDITATE', 'SCOUT'];

export function getDefaultCampRoleForClass(classId: HeroClassId): CampRole {
  switch (classId) {
    case 'WARRIOR':
      return 'WATCH';
    case 'CLERIC':
      return 'COOK';
    case 'MAGE':
      return 'MEDITATE';
    case 'RANGER':
      return 'SCOUT';
  }
}

export function makeWildCamp(params: {
  overland: OverlandState;
  heroes: Hero[];
  campRoles?: Record<string, CampRole>;
  rng?: RngFn;
}): { ambushed: boolean; summary: string; bonusXp: number; roleNotes: string[] } {
  const { overland, heroes, campRoles, rng = defaultRng } = params;
  const isSecured = overland.scoutedHexId === overland.currentHexId;
  const curSupplies = overland.supplies ?? 6;
  const hasSupplies = curSupplies > 0;

  const living = heroes.filter((h) => !h.isDead);
  const resolvedRoles: Record<string, CampRole> = {};
  if (campRoles) {
    for (const h of living) {
      resolvedRoles[h.id] = campRoles[h.id] ?? getDefaultCampRoleForClass(h.classId);
    }
  }

  const watchers = Object.values(resolvedRoles).filter((r) => r === 'WATCH').length;
  const baseAmbushChance = hasSupplies ? 0.25 : 0.45;
  const ambushChance = Math.max(0, baseAmbushChance - watchers * 0.15);
  const ambushRoll = rng();

  if (hasSupplies) {
    overland.supplies = Math.max(0, curSupplies - 1);
  }

  if (!isSecured && ambushChance > 0 && ambushRoll < ambushChance) {
    const summary = hasSupplies
      ? 'NIGHT-WATCH AMBUSH! Shadows burst from the treeline while the party tries to make camp! (-1 Supply)'
      : 'COLD CAMP AMBUSH! With no torches left, predators strike your dark camp!';
    overland.overlandLog.push(summary);
    return { ambushed: true, summary, bonusXp: 0, roleNotes: [] };
  }

  const blessings = getActiveRealmBlessings(overland);
  const cooks = Object.values(resolvedRoles).filter((r) => r === 'COOK').length;
  const sharpeners = Object.values(resolvedRoles).filter((r) => r === 'SHARPEN').length;
  const scouts = Object.values(resolvedRoles).filter((r) => r === 'SCOUT').length;
  const healAmt = (hasSupplies ? blessings.warmCampHeal : 2) + cooks * 3;
  const roleNotes: string[] = [];

  for (const h of living) {
    h.hp = Math.min(h.maxHp, h.hp + healAmt);
    h.dyingTimer = null;
    h.isUnconscious = false;
    if (resolvedRoles[h.id] === 'MEDITATE' && h.heroCoins < 1) {
      h.heroCoins = Math.min(1, h.heroCoins + 1);
      roleNotes.push(`🔮 ${h.name} meditated (+1 Hero Coin)`);
    }
  }

  if (cooks > 0) {
    const cleansed = cleanseHeroAilments(living);
    roleNotes.push(`🍲 Hearth-Stew (+${cooks * 3} bonus HP${cleansed > 0 ? `, cleansed ${cleansed} ailment(s)` : ''})`);
  }
  if (watchers > 0) {
    overland.campWatchMomentum = true;
    roleNotes.push(`🛡️ Stand Watch (+1 starting Momentum next fight)`);
  }
  if (sharpeners > 0) {
    overland.campSharpenedFights = Math.max(overland.campSharpenedFights ?? 0, 2);
    let mendedCount = 0;
    for (const h of heroes) {
      if (h.crackedArmor) {
        h.crackedArmor = false;
        mendedCount += 1;
      }
    }
    roleNotes.push(
      `🔨 Sharpen & Mend (+1 Effort for next 2 fights${mendedCount > 0 ? ` • Repaired ${mendedCount} Cracked Armor` : ''})`
    );
  }

  let bonusXp = 0;
  if (scouts > 0) {
    const curHex = overland.hexes[overland.currentHexId];
    let revealed = 0;
    if (curHex) {
      for (const hex of Object.values(overland.hexes)) {
        const dist = Math.max(Math.abs(hex.col - curHex.col), Math.abs(hex.row - curHex.row));
        if (dist <= 2 && !hex.visited) {
          hex.visited = true;
          revealed += 1;
        }
      }
    }
    bonusXp = scouts * 15;
    roleNotes.push(`🗺️ Charted the Stars (+${bonusXp} XP${revealed > 0 ? `, mapped ${revealed} hexes` : ''})`);
  }

  normalizeHeroVitals(heroes);
  const restoredSpells = restoreHeroSpells(heroes);
  const rechargedRelics = rechargeHeroUtilityRelics(heroes);
  overland.timeOfDay = 'DAWN';
  overland.scoutedHexId = null;
  const banter = CAMPFIRE_BANTER[overland.turnCount % CAMPFIRE_BANTER.length];
  const spellNote = restoredSpells > 0 ? ` ✨ ${restoredSpells} lost spell/prayer(s) restored!` : '';
  const relicNote = rechargedRelics > 0 ? ` 🪝 Utility Relics recharged!` : '';
  const rolesText = roleNotes.length > 0 ? ` [${roleNotes.join(' • ')}]` : '';
  const summary = hasSupplies
    ? `Made Warm Camp (-1 Supply, ${overland.supplies} left): ${banter} (+${healAmt} HP to all heroes, Dawn breaks!)${rolesText}${spellNote}${relicNote}`
    : `Cold Camp (0 Supplies): Shivering in the dark without torches (+${healAmt} HP, Dawn breaks).${rolesText}${spellNote}${relicNote} Restock Supplies in Town!`;
  overland.overlandLog.push(summary);
  return { ambushed: false, summary, bonusXp, roleNotes };
}

export function triggerLandmarkDiscovery(params: {
  landmark: LandmarkNode;
  heroes: Hero[];
  partyLevel: number;
  rng?: RngFn;
}): { event: OverlandEventState; goldGain: number; xpGain: number; logSummary: string } {
  const { landmark, heroes, partyLevel, rng = defaultRng } = params;
  landmark.discovered = true;

  let goldGain = 0;
  let xpGain = 35;
  let outcomeText = '';

  if (landmark.rewardKind === 'HERO_COINS') {
    for (const h of heroes) {
      h.heroCoins = Math.min(1, h.heroCoins + 1);
    }
    outcomeText = 'Inspired by the monument, every hero gains +1 Hero Coin and +35 XP!';
  } else if (landmark.rewardKind === 'FULL_HEAL_CLEANSE') {
    for (const h of heroes) {
      h.hp = h.maxHp;
      h.dyingTimer = null;
    }
    const cleansed = cleanseHeroAilments(heroes);
    outcomeText = `Radiant waters restore every hero to Full HP${cleansed > 0 ? ` and cleanse ${cleansed} Wild Ailment(s)` : ''} (+35 XP)!`;
  } else if (landmark.rewardKind === 'STAT_BLESSING') {
    const blessed = heroes[Math.floor(rng() * Math.max(1, heroes.length))];
    if (blessed) {
      blessed.hp = blessed.maxHp;
      blessed.sanity = blessed.maxSanity ?? 10;
      blessed.heroCoins = Math.min(1, (blessed.heroCoins ?? 0) + 1);
      outcomeText = `Ancient light restores ${blessed.name} to Full HP & Sanity and grants +1 Hero Coin!`;
    }
  } else if (landmark.rewardKind === 'EXPLODING_LOOT') {
    const recipient = heroes[Math.floor(rng() * Math.max(1, heroes.length))];
    const { rarity, exploded } = rollExplodingRarity(partyLevel, false, rng);
    const relic = generateProceduralLoot(rarity, exploded, rng);
    if (recipient) {
      const placement = applyLootToHero(recipient, relic);
      outcomeText = `${recipient.name} unearths ${relic.name} (${relic.rarity ?? 'GREEN'}) — placed in ${placement === 'EQUIPPED' ? 'Equipped Gear' : 'Backpack'} (+35 XP)!`;
    }
  } else {
    goldGain = 45 + partyLevel * 5;
    xpGain = 40;
    outcomeText = `Among the weathered stones you recover an antique coffer: +${goldGain}g & +${xpGain} XP!`;
  }

  const event: OverlandEventState = {
    id: uid('lm', rng),
    kind: 'LANDMARK',
    title: `Landmark Discovered: ${landmark.name}`,
    subtitle: landmark.subtitle,
    prose: landmark.history,
    outcomeText,
    resolved: true,
  };

  return {
    event,
    goldGain,
    xpGain,
    logSummary: `Discovered ${landmark.name}! ${outcomeText}`,
  };
}

function buildTravellingMerchantEvent(
  partyLevel: number,
  roll: number,
  terrain: TerrainType,
  timeOfDay: TimeOfDay,
  rng: RngFn
): OverlandEventState {
  // Choose among 5 distinct Travelling NPCs, weighted by biome & time of day
  type MerchantPersona = 'BARNABY' | 'VESPERA' | 'OONA' | 'THRAIN' | 'CORVUS';
  let persona: MerchantPersona;
  const pickRoll = rng();
  if (terrain === 'WITCHMOOR' && pickRoll < 0.65) {
    persona = 'CORVUS';
  } else if ((terrain === 'MOUNTAIN' || terrain === 'VOLCANO' || terrain === 'BARREN') && pickRoll < 0.55) {
    persona = 'THRAIN';
  } else if (timeOfDay === 'NIGHT' && pickRoll < 0.5) {
    persona = rng() < 0.55 ? 'VESPERA' : 'CORVUS';
  } else {
    const all: MerchantPersona[] = ['BARNABY', 'VESPERA', 'OONA', 'THRAIN', 'CORVUS'];
    persona = all[Math.floor(rng() * all.length)];
  }

  const r1 = rollExplodingRarity(partyLevel, false, rng);
  const r2 = rollExplodingRarity(partyLevel + 2, persona === 'VESPERA', rng);
  const relic1 = generateProceduralLoot(r1.rarity, r1.exploded, rng);
  const relic2 = generateProceduralLoot(r2.rarity, r2.exploded, rng);
  const price1 = Math.max(24, 26 + partyLevel * 8);
  const price2 = Math.max(38, 42 + partyLevel * 10);

  if (persona === 'VESPERA') {
    const r3 = rollExplodingRarity(partyLevel + 3, true, rng);
    const relic3 = generateProceduralLoot(r3.rarity, r3.exploded, rng);
    return {
      id: uid('oe', rng),
      kind: 'MERCHANT',
      d100Roll: roll,
      title: 'Vespera the Relic Peddler',
      subtitle: 'Travelling Curio Broker',
      prose:
        'A hooded figure sits beside a lantern of pale violet glass, velvet trays glittering with salvaged curios. "No common iron here, wanderers — only relics pulled from forgotten seals."',
      merchantOffers: [
        {
          id: uid('mo', rng),
          name: 'Torn Treasure Map (Marks ✕)',
          cost: 18,
          description: 'Reveals a hidden Buried Treasure hex (✕) with guaranteed Exploding Loot & Gold!',
          kind: 'TREASURE_MAP',
        },
        {
          id: uid('mo', rng),
          name: relic2.name,
          cost: price2,
          description: `[${relic2.rarity ?? 'BLUE'}] ${relic2.description}`,
          kind: 'LOOT',
          loot: relic2,
        },
        {
          id: uid('mo', rng),
          name: relic3.name,
          cost: Math.max(50, price2 + 16),
          description: `[${relic3.rarity ?? 'PURPLE'}] ${relic3.description}`,
          kind: 'LOOT',
          loot: relic3,
        },
      ],
      resolved: false,
    };
  }

  if (persona === 'OONA') {
    return {
      id: uid('oe', rng),
      kind: 'MERCHANT',
      d100Roll: roll,
      title: 'Sister Oona, Wandering Dawn-Healer',
      subtitle: 'Pilgrim Herbalist',
      prose:
        'A silver-haired temple sister tends a kettle of steaming rosemary broth beside a milestone. "The wilds bite deep, children of the Dawn. Let me mend your wounds before dusk."',
      merchantOffers: [
        {
          id: uid('mo', rng),
          name: 'Sanctuary Herb-Draft',
          cost: 12,
          description: 'Restores +8 HP and cleanses all Wild Ailments for one hero.',
          kind: 'POTION',
          healAmount: 8,
        },
        {
          id: uid('mo', rng),
          name: 'Sun-Crown Elixir',
          cost: 22,
          description: 'Restores +16 HP (Full Mend for most heroes) and cleanses all Wild Ailments.',
          kind: 'POTION',
          healAmount: 16,
        },
        {
          id: uid('mo', rng),
          name: relic1.name,
          cost: price1,
          description: `[${relic1.rarity ?? 'GREEN'}] ${relic1.description}`,
          kind: 'LOOT',
          loot: relic1,
        },
      ],
      resolved: false,
    };
  }

  if (persona === 'THRAIN') {
    const forgedWeapon = {
      ...relic2,
      slot: 'WEAPON' as const,
      name: `Thrain’s ${relic2.name}`,
      effortBonus: Math.max(2, (relic2.effortBonus ?? 1) + 1),
    };
    const forgedArmor = {
      ...relic1,
      slot: 'ARMOR' as const,
      name: `Clan-Forged ${relic1.name}`,
      acBonus: Math.max(2, (relic1.acBonus ?? 1) + 1),
    };
    return {
      id: uid('oe', rng),
      kind: 'MERCHANT',
      d100Roll: roll,
      title: 'Thrain Iron-Keg, Exiled Dwarf Smith',
      subtitle: 'Wandering Forge-Cart',
      prose:
        'Sparks hiss from a portable charcoal brazier towed by a stubborn mountain pony. A scarred dwarf eyes your gear and grunts: "Human steel bends too easily. Buy proper iron."',
      merchantOffers: [
        {
          id: uid('mo', rng),
          name: 'Mountain Fire-Ale',
          cost: 16,
          description: 'Restores +7 HP and burns away all Wild Ailments.',
          kind: 'POTION',
          healAmount: 7,
        },
        {
          id: uid('mo', rng),
          name: forgedArmor.name,
          cost: price1 + 4,
          description: `[${forgedArmor.rarity ?? 'BLUE'}] +${forgedArmor.acBonus} AC • ${forgedArmor.description}`,
          kind: 'LOOT',
          loot: forgedArmor,
        },
        {
          id: uid('mo', rng),
          name: forgedWeapon.name,
          cost: price2 + 4,
          description: `[${forgedWeapon.rarity ?? 'PURPLE'}] +${forgedWeapon.effortBonus} Effort • ${forgedWeapon.description}`,
          kind: 'LOOT',
          loot: forgedWeapon,
        },
      ],
      resolved: false,
    };
  }

  if (persona === 'CORVUS') {
    const wardCharm = {
      ...relic2,
      slot: 'TRINKET' as const,
      name: `Corvus’s Silver-Salt ${relic2.name}`,
      acBonus: Math.max(1, relic2.acBonus ?? 1),
      effortBonus: Math.max(1, relic2.effortBonus ?? 1),
    };
    return {
      id: uid('oe', rng),
      kind: 'MERCHANT',
      d100Roll: roll,
      title: 'Brother Corvus, Travelling Witch-Hunter',
      subtitle: 'Cold-Iron Peddler',
      prose:
        'Clad in a rain-darkened greatcoat clinking with salt-flasks and silver links, Corvus tips his wide hat. "Bad night to walk without cold iron, friends. Stock up while the moon is thin."',
      merchantOffers: [
        {
          id: uid('mo', rng),
          name: 'Dark-Sight & Salt Tonic',
          cost: 16,
          description: 'Restores +8 HP and purges every Wild Ailment & witch-chill.',
          kind: 'POTION',
          healAmount: 8,
        },
        {
          id: uid('mo', rng),
          name: 'Hunter’s Marked Map (Marks ✕)',
          cost: 20,
          description: 'Reveals a hidden Buried Treasure hex (✕) with Exploding Loot & Gold!',
          kind: 'TREASURE_MAP',
        },
        {
          id: uid('mo', rng),
          name: wardCharm.name,
          cost: price2,
          description: `[${wardCharm.rarity ?? 'BLUE'}] ${wardCharm.description}`,
          kind: 'LOOT',
          loot: wardCharm,
        },
      ],
      resolved: false,
    };
  }

  // Default: Barnaby's Wandering Caravan
  const offers: TravellingMerchantOffer[] = [
    {
      id: uid('mo', rng),
      name: 'Roadside Vitality Tonic',
      cost: 15,
      description: 'Restores +6 HP and cleanses all Wild Ailments for one hero.',
      kind: 'POTION',
      healAmount: 6,
    },
    {
      id: uid('mo', rng),
      name: 'Torn Treasure Map (Marks ✕)',
      cost: 20,
      description: 'Reveals a hidden Buried Treasure hex (✕) with guaranteed Exploding Loot & Gold!',
      kind: 'TREASURE_MAP',
    },
    {
      id: uid('mo', rng),
      name: relic1.name,
      cost: price1,
      description: `[${relic1.rarity ?? 'GREEN'}] ${relic1.description}`,
      kind: 'LOOT',
      loot: relic1,
    },
    {
      id: uid('mo', rng),
      name: relic2.name,
      cost: price2,
      description: `[${relic2.rarity ?? 'BLUE'}] ${relic2.description}`,
      kind: 'LOOT',
      loot: relic2,
    },
  ];

  return {
    id: uid('oe', rng),
    kind: 'MERCHANT',
    d100Roll: roll,
    title: "Barnaby's Wandering Caravan",
    subtitle: 'Travelling Merchant on the Road',
    prose:
      'A lantern-hung mule cart creaks out of the mist. "Humans! Still breathing, too!" grins Barnaby, flipping open velvet-lined chests. "Fresh salvage from the border ruins — even got a treasure map!"',
    merchantOffers: offers,
    resolved: false,
  };
}

function pickBiomeUnseen(
  pool: OverlandTableTemplate[],
  terrain: TerrainType,
  timeOfDay: TimeOfDay,
  seen: string[],
  seed: number
): OverlandTableTemplate {
  const isNight = timeOfDay === 'NIGHT';
  // Priority 1: Night-only events when it is NIGHT
  const nightPool = isNight ? pool.filter((e) => e.nightOnly) : [];
  const unseenNight = nightPool.filter((e) => !seen.includes(e.id));
  if (isNight && unseenNight.length > 0 && seed % 2 === 0) {
    const chosen = unseenNight[seed % unseenNight.length];
    seen.push(chosen.id);
    return chosen;
  }

  // Priority 2: Biome-specific events matching current terrain
  const biomeMatches = pool.filter(
    (e) => !e.nightOnly && e.terrains && e.terrains.includes(terrain)
  );
  const unseenBiome = biomeMatches.filter((e) => !seen.includes(e.id));
  if (unseenBiome.length > 0) {
    const chosen = unseenBiome[seed % unseenBiome.length];
    seen.push(chosen.id);
    return chosen;
  }

  // Priority 3: Universal (non-biome-locked, non-night-only) events
  const universal = pool.filter((e) => !e.nightOnly && (!e.terrains || e.terrains.length === 0));
  const unseenUniversal = universal.filter((e) => !seen.includes(e.id));
  if (unseenUniversal.length > 0) {
    const chosen = unseenUniversal[seed % unseenUniversal.length];
    seen.push(chosen.id);
    return chosen;
  }

  // Fallback: recycle biome-matched or full eligible pool
  const eligible = [...nightPool, ...biomeMatches, ...universal];
  const list = eligible.length > 0 ? eligible : pool;
  const chosen = list[seed % list.length];
  if (!seen.includes(chosen.id)) seen.push(chosen.id);
  return chosen;
}

/** Apply lethal Master Edition overland hazard damage (drops to 0 HP & marks unconscious; no 1 HP safety floor). */
function applyOverlandHazardDamage(targets: Hero[], amount: number): Hero[] {
  const fallen: Hero[] = [];
  for (const h of targets) {
    if (h.isDead || h.hp <= 0) continue;
    h.hp = Math.max(0, h.hp - amount);
    if (h.hp <= 0) {
      h.hp = 0;
      h.isUnconscious = true;
      fallen.push(h);
    }
  }
  return fallen;
}

function formatFallenNote(fallen: Hero[]): string {
  if (fallen.length === 0) return '';
  return ` 💀 ${fallen.map((h) => h.name).join(', ')} dropped to 0 HP!`;
}

export function rollOverlandD100(params: {
  terrain: TerrainType;
  partyLevel: number;
  heroes: Hero[];
  turnCount: number;
  timeOfDay?: TimeOfDay;
  seenEventIds?: string[];
  scouted?: boolean;
  safeBreather?: boolean;
  rng?: RngFn;
}): {
  roll: number;
  isAmbush: boolean;
  isEliteAmbush?: boolean;
  xpGain: number;
  goldGain: number;
  summary: string;
  pendingEvent: OverlandEventState | null;
} {
  const {
    terrain,
    partyLevel,
    heroes,
    turnCount,
    timeOfDay = 'DAY',
    seenEventIds = [],
    scouted = false,
    safeBreather = false,
    rng = defaultRng,
  } = params;
  const roll = rollDie(100, rng);
  const isRoad = terrain === 'ROAD' || terrain === 'GRASSLAND';
  const baseAmbushStart = isRoad ? 94 : timeOfDay === 'NIGHT' ? 86 : 89;
  const ambushStart = safeBreather ? 101 : baseAmbushStart + (scouted ? 5 : 0);

  // 01-02 (2%): RARE JACKPOT DISCOVERY! (Path Relic, Legendary Shrine, or Sun-Crown Vault)
  if (roll <= 2) {
    const pick = pickBiomeUnseen(JACKPOT_EVENTS, terrain, timeOfDay, seenEventIds, turnCount + roll);
    return {
      roll,
      isAmbush: false,
      xpGain: 0,
      goldGain: 0,
      summary: `[d100=${roll}] ★ RARE DISCOVERY: ${pick.title}!`,
      pendingEvent: {
        id: `${pick.id}_${uid('jp', rng)}`,
        kind: 'JACKPOT',
        d100Roll: roll,
        title: pick.title,
        subtitle: pick.subtitle,
        prose: pick.prose,
        choices: pick.choices,
        resolved: false,
      },
    };
  }

  // 03-46 (44%): Smooth Uninterrupted Atmospheric March & Occasional Micro-Finds (no modal!)
  if (roll <= 46) {
    const lines =
      timeOfDay === 'NIGHT' && roll % 3 === 0
        ? NIGHT_ATMOSPHERIC_LINES
        : ATMOSPHERIC_FLAVOR_BY_TERRAIN[terrain] ?? [`Steady march across the ${terrain.toLowerCase()}.`];
    const flavor = lines[(turnCount + roll) % lines.length];

    // 03-08: Small lucky coin find
    if (roll <= 8) {
      const strayGold = 10 + partyLevel * 2;
      return {
        roll,
        isAmbush: false,
        xpGain: 15,
        goldGain: strayGold,
        summary: `[d100=${roll}] ${flavor} You spot a weathered coin-pouch along the verge (+${strayGold}g).`,
        pendingEvent: null,
      };
    }
    // 09-14: Wild healing herbs
    if (roll <= 14) {
      for (const h of heroes) {
        h.hp = Math.min(h.maxHp, h.hp + 2);
      }
      return {
        roll,
        isAmbush: false,
        xpGain: 18,
        goldGain: 0,
        summary: `[d100=${roll}] ${flavor} Wild tonic-herbs restore +2 HP to the party.`,
        pendingEvent: null,
      };
    }

    return {
      roll,
      isAmbush: false,
      xpGain: 15,
      goldGain: 0,
      summary: `[d100=${roll}] ${flavor}`,
      pendingEvent: null,
    };
  }

  // 47-55 (9%): Biome- & Night-Aware Story Beat / Supernatural Omen
  if (roll <= 55) {
    const pick = pickBiomeUnseen(STORY_AND_OMEN_EVENTS, terrain, timeOfDay, seenEventIds, turnCount + roll);
    return {
      roll,
      isAmbush: false,
      xpGain: 0,
      goldGain: 0,
      summary: `[d100=${roll}] ${pick.kind === 'OMEN' ? 'Supernatural Omen' : 'Story Beat'}: ${pick.title}!`,
      pendingEvent: {
        id: `${pick.id}_${uid('ev', rng)}`,
        kind: pick.kind === 'OMEN' ? 'OMEN' : 'STORY',
        d100Roll: roll,
        title: pick.title,
        subtitle: pick.subtitle,
        prose: pick.prose,
        choices: pick.choices,
        resolved: false,
      },
    };
  }

  // 56-59 (4%): 5 Distinct Travelling NPCs (rarer so every merchant feels special!)
  if (roll <= 59) {
    const merchant = buildTravellingMerchantEvent(partyLevel, roll, terrain, timeOfDay, rng);
    return {
      roll,
      isAmbush: false,
      xpGain: 10,
      goldGain: 0,
      summary: `[d100=${roll}] Travelling NPC spotted: ${merchant.title}!`,
      pendingEvent: merchant,
    };
  }

  // 60-67 (8%): Live d20 Skill-Check Dilemmas
  if (roll <= 67) {
    const pick = pickBiomeUnseen(SKILL_DILEMMA_EVENTS, terrain, timeOfDay, seenEventIds, turnCount + roll);
    return {
      roll,
      isAmbush: false,
      xpGain: 0,
      goldGain: 0,
      summary: `[d100=${roll}] Trail Dilemma: ${pick.title}!`,
      pendingEvent: {
        id: `${pick.id}_${uid('ev', rng)}`,
        kind: 'DILEMMA',
        d100Roll: roll,
        title: pick.title,
        subtitle: pick.subtitle,
        prose: pick.prose,
        choices: pick.choices,
        resolved: false,
      },
    };
  }

  // 68-74 (7%): Weird & Gothic Curiosities (Phantom Carriage, Werewolf/Vampire Bites, Bone-Dice Stranger!)
  if (roll <= 74) {
    const pick = pickBiomeUnseen(GOTHIC_CURIOSITY_EVENTS, terrain, timeOfDay, seenEventIds, turnCount + roll);
    return {
      roll,
      isAmbush: false,
      xpGain: 0,
      goldGain: 0,
      summary: `[d100=${roll}] Strange Encounter: ${pick.title}!`,
      pendingEvent: {
        id: `${pick.id}_${uid('cur', rng)}`,
        kind: pick.kind === 'DILEMMA' ? 'DILEMMA' : 'OMEN',
        d100Roll: roll,
        title: pick.title,
        subtitle: pick.subtitle,
        prose: pick.prose,
        choices: pick.choices,
        resolved: false,
      },
    };
  }

  // 69-78 (or < ambushStart on Roads/Scouted): Terrain Hazard (incl. Bleakmoor Witch-Fog) OR Wayfarer's Cache
  if (roll < ambushStart) {
    if (terrain === 'SWAMP' || terrain === 'VOLCANO' || terrain === 'MOUNTAIN' || terrain === 'WITCHMOOR') {
      const fallen = applyOverlandHazardDamage(heroes, 1);
      const victim = heroes[turnCount % Math.max(1, heroes.length)];
      let ailmentNote = '';
      if (victim) {
        if (terrain === 'SWAMP' && inflictHeroAilment(victim, 'MIRE_ROT')) {
          ailmentNote = ` ${victim.name} contracted MIRE ROT (-1 AC)!`;
        } else if (terrain === 'VOLCANO' && inflictHeroAilment(victim, 'ASH_BLIGHT')) {
          ailmentNote = ` ${victim.name} contracted ASH BLIGHT (-1 Attack)!`;
        } else if ((terrain === 'MOUNTAIN' || terrain === 'WITCHMOOR') && inflictHeroAilment(victim, 'FROST_CHILL')) {
          ailmentNote = ` ${victim.name} contracted FROST CHILL (-1 Effort)!`;
        }
      }
      const hazardText =
        terrain === 'SWAMP'
          ? 'Bog-Gas Seep! Choking fumes sting for 1 HP'
          : terrain === 'VOLCANO'
            ? 'Ash-Geyser! Scorching cinders graze the party for 1 HP'
            : terrain === 'WITCHMOOR'
              ? 'Bleakmoor Witch-Fog! Chilling hex-mist drains 1 HP'
              : 'Freezing Gale! Biting frost drains 1 HP';
      return {
        roll,
        isAmbush: false,
        xpGain: 25,
        goldGain: 0,
        summary: `[d100=${roll}] ${hazardText}.${ailmentNote}${formatFallenNote(fallen)}`,
        pendingEvent: null,
      };
    }

    for (const h of heroes) {
      h.hp = Math.min(h.maxHp, h.hp + 2);
      h.dyingTimer = null;
    }
    return {
      roll,
      isAmbush: false,
      xpGain: 20,
      goldGain: 12 + partyLevel * 2,
      summary: `[d100=${roll}] Wayfarer's Cache in ${terrain}: party restores +2 HP, +${12 + partyLevel * 2}g & +20 XP!`,
      pendingEvent: null,
    };
  }

  // 99-100: CRITICAL PERIL — SUDDEN ELITE CHAMPION AMBUSH!
  if (roll >= 99) {
    return {
      roll,
      isAmbush: true,
      isEliteAmbush: true,
      xpGain: 0,
      goldGain: 0,
      summary: `[d100=${roll}] ☠ CRITICAL PERIL! An Elite Champion stalks out of the ${terrain.toLowerCase()} mist!`,
      pendingEvent: null,
    };
  }

  // 79/85-98: Biome & Night Ambush!
  return {
    roll,
    isAmbush: true,
    isEliteAmbush: false,
    xpGain: 0,
    goldGain: 0,
    summary: `[d100=${roll}] AMBUSH in ${terrain}! Hostile raiders block your path!`,
    pendingEvent: null,
  };
}

/**
 * Pick the best living character for a skill check based on both class affinity
 * (Cleric for holy/healing/WIS, Ranger for stealth/locks/traps/tracking/DEX,
 * Warrior for strength/might/STR/CON, Mage for arcane/runes/INT/CHA) and stat score.
 */
export function pickBestHeroForCheck(
  heroes: Hero[],
  stat: StatKey,
  labelHint = ''
): Hero | undefined {
  const living = heroes.filter((h) => !h.isDead && h.hp > 0);
  const pool = living.length > 0 ? living : heroes;
  if (pool.length === 0) return undefined;
  const h = labelHint.toLowerCase();
  let preferredClass: HeroClassId | null = null;
  if (/holy|prayer|shrine|bless|heal|altar|spirit|sanct|purif/.test(h) || stat === 'WIS') {
    preferredClass = 'CLERIC';
  } else if (/stealth|lock|trap|track|scout|snare|wild|trail|hunt|sneak|pick/.test(h) || stat === 'DEX') {
    preferredClass = 'RANGER';
  } else if (/rune|arcane|spell|ward|tome|glyph|magic|decipher|study/.test(h) || stat === 'INT' || stat === 'CHA') {
    preferredClass = 'MAGE';
  } else if (/strength|lift|pry|smash|force|break|fight|brace/.test(h) || stat === 'STR' || stat === 'CON') {
    preferredClass = 'WARRIOR';
  }
  return [...pool].sort((a, b) => {
    const aScore = getHeroStat(a, stat) + (preferredClass && a.classId === preferredClass ? 2.5 : 0);
    const bScore = getHeroStat(b, stat) + (preferredClass && b.classId === preferredClass ? 2.5 : 0);
    return bScore - aScore;
  })[0];
}

/**
 * Dramatic d20 Wilderness Treasure Roll:
 * 1-8 Common (WHITE), 9-14 Uncommon (GREEN), 15-18 Rare (BLUE), 19 Epic (PURPLE), 20 Legendary (GOLD!).
 */
export function rollWildernessTreasureDie(
  rng: RngFn = defaultRng,
  bonusRoll = 0,
  minRoll = 1
): { roll: number; rarity: LootRarity; exploded: boolean } {
  const raw = rollDie(20, rng);
  const roll = Math.max(minRoll, Math.min(20, raw + bonusRoll));
  if (roll >= 20) return { roll: 20, rarity: 'GOLD', exploded: true };
  if (roll === 19) return { roll, rarity: 'PURPLE', exploded: true };
  if (roll >= 15) return { roll, rarity: 'BLUE', exploded: false };
  if (roll >= 9) return { roll, rarity: 'GREEN', exploded: false };
  return { roll, rarity: 'WHITE', exploded: false };
}

export function resolveOverlandChoice(params: {
  overland: OverlandState;
  choiceId: string;
  heroes: Hero[];
  partyGold: number;
  partyLevel: number;
  rng?: RngFn;
}):
  | {
      ok: true;
      newGold: number;
      xpGain: number;
      outcomeText: string;
      triggerCombat?: boolean;
      discoveredPathItem?: PathItem;
    }
  | { ok: false; reason: string } {
  const { overland, choiceId, heroes, partyGold, partyLevel, rng = defaultRng } = params;
  const ev = overland.pendingEvent;
  if (!ev || ev.resolved) return { ok: false, reason: 'No active travel choice.' };

  let newGold = partyGold;
  let xpGain = 0;
  let outcomeText = '';
  let triggerCombat = false;
  let discoveredPathItem: PathItem | undefined;

  const choiceMeta = ev.choices?.find((c) => c.id === choiceId);

  // === LIVE d20 SKILL-CHECK CHOICES ===
  if (choiceMeta?.statCheck) {
    const stat = choiceMeta.statCheck;
    const tn = choiceMeta.targetNumber ?? 12;
    const bestHero = pickBestHeroForCheck(heroes, stat, `${ev.title} ${choiceMeta.label}`) ?? heroes[0];
    const bonus = bestHero ? getHeroStat(bestHero, stat) : 1;
    const roll = rollDie(20, rng);
    const total = roll + bonus;
    const success = roll === 20 || (roll !== 1 && total >= tn);

    ev.rollResult = {
      heroName: bestHero?.name ?? 'Adventurer',
      stat,
      roll,
      bonus,
      total,
      targetNumber: tn,
      success,
    };

    const rollTag = `${ev.rollResult.heroName} rolls ${stat}: d20(${roll}) + ${bonus} = ${total} vs TN ${tn}`;

    if (success) {
      if (choiceId === 'check_loot_combat' || choiceId === 'check_loot_trap') {
        const tr = rollWildernessTreasureDie(rng, roll === 20 ? 2 : 0);
        const relic = generateProceduralLoot(tr.rarity, tr.exploded, rng, bestHero?.classId);
        const recipient = bestHero ?? heroes[0];
        const place = recipient ? applyLootToHero(recipient, relic) : 'BACKPACK';
        ev.treasureRoll = {
          roll: tr.roll,
          rarity: tr.rarity,
          itemName: relic.name,
          recipientName: recipient?.name ?? 'Party',
          exploded: tr.exploded,
        };
        const g = 22 + partyLevel * 4;
        newGold += g;
        xpGain = 35;
        outcomeText = `SUCCESS (${rollTag})! Treasure d20 = ${tr.roll} → ${relic.name} (${tr.rarity}) for ${recipient?.name ?? 'party'} (${place}), plus +${g}g & +35 XP!`;
      } else if (choiceId === 'check_stat_combat' || choiceId === 'check_stat_trap') {
        if (bestHero) {
          bestHero.hp = bestHero.maxHp;
          bestHero.sanity = bestHero.maxSanity ?? 10;
          bestHero.heroCoins = Math.min(1, (bestHero.heroCoins ?? 0) + 1);
        }
        newGold += 25;
        outcomeText = `SUCCESS (${rollTag})! Ancient power steadies ${bestHero?.name ?? 'hero'} (Full HP & Sanity, +1 Hero Coin, +25g)!`;
      } else if (choiceId === 'check_map') {
        const marked = grantTreasureMap(overland, rng);
        xpGain = 35;
        outcomeText = marked
          ? `SUCCESS (${rollTag})! Marked Buried Treasure (✕) at hex (${marked}) & +35 XP!`
          : `SUCCESS (${rollTag})! Charted the hidden trail (+35 XP)!`;
      } else if (choiceId === 'check_xp_coin') {
        for (const h of heroes) h.heroCoins = Math.min(1, h.heroCoins + 1);
        xpGain = 45;
        outcomeText = `SUCCESS (${rollTag})! Every hero gains +1 Hero Coin & +45 XP!`;
      } else if (choiceId === 'check_heal') {
        for (const h of heroes) {
          h.hp = Math.min(h.maxHp, h.hp + 5);
          h.dyingTimer = null;
        }
        const cleansed = cleanseHeroAilments(heroes);
        xpGain = 30;
        outcomeText = `SUCCESS (${rollTag})! Party restores +5 HP${cleansed > 0 ? ` and cures ${cleansed} Wild Ailment(s)` : ''} (+30 XP)!`;
      } else if (choiceId === 'fend_werewolf' || choiceId === 'resist_vampire') {
        for (const h of heroes) h.heroCoins = Math.min(1, h.heroCoins + 1);
        xpGain = 40;
        outcomeText = `SUCCESS (${rollTag})! You drive the creature back into the night! Every hero gains +1 Hero Coin & +40 XP!`;
      }
    } else {
      // FAILED SKILL CHECK — real tabletop stakes!
      if (choiceId === 'fend_werewolf' || choiceId === 'resist_vampire') {
        const curseKind = choiceId === 'fend_werewolf' ? 'WEREWOLF' : 'VAMPIRE';
        const victim =
          heroes.find((h) => !h.isDead && h.hp > 0 && !h.darkCurse) ?? bestHero ?? heroes[0];
        const fallen = victim ? applyOverlandHazardDamage([victim], 2) : [];
        if (victim) {
          victim.darkCurse = { kind: curseKind, stage: 'BITTEN', hexesLeft: 6 };
        }
        xpGain = 20;
        const icon = curseKind === 'WEREWOLF' ? '🐺' : '🦇';
        outcomeText = `FAILED (${rollTag})! ${icon} ${victim?.name ?? 'A hero'} is BITTEN by the ${curseKind.toLowerCase()} (-2 HP)! Reach a Town Temple within 6 hexes or transform!${formatFallenNote(fallen)}`;
      } else if (choiceMeta.riskCombat) {
        triggerCombat = true;
        ev.escalatedCombat = true;
        xpGain = 10;
        outcomeText = `FAILED (${rollTag})! Your noise wakes the guardians — AMBUSH! Draw steel!`;
      } else if (choiceId === 'check_heal') {
        for (const h of heroes) h.hp = Math.min(h.maxHp, h.hp + 2);
        const victim = bestHero ?? heroes[0];
        const ail = victim && inflictHeroAilment(victim, 'MIRE_ROT');
        xpGain = 15;
        outcomeText = `FAILED (${rollTag})! The herbs are tainted — only +2 HP restored${ail ? ` and ${victim.name} contracts MIRE ROT (-1 AC)!` : '.'}`;
      } else {
        const fallen = applyOverlandHazardDamage(heroes, 2);
        const g = 12 + partyLevel * 2;
        newGold += g;
        xpGain = 15;
        outcomeText = `FAILED (${rollTag})! A hazard snaps for 2 HP to the party, though you salvage ${g}g.${formatFallenNote(fallen)}`;
      }
    }
  } else if (choiceId === 'board_phantom_carriage') {
    const allPassable = Object.values(overland.hexes).filter(
      (h) => h.passable && h.id !== overland.currentHexId && !h.settlementId && !h.dungeonId
    );
    const unexplored = allPassable.filter((h) => !h.visited);
    const pool = unexplored.length > 0 ? unexplored : allPassable;
    if (pool.length > 0) {
      const dest = pool[Math.floor(rng() * pool.length)];
      overland.currentHexId = dest.id;
      dest.visited = true;
    }
    for (const h of heroes) h.heroCoins = Math.min(1, h.heroCoins + 1);
    xpGain = 30;
    const marked = rng() < 0.35 ? grantTreasureMap(overland, rng) : null;
    outcomeText = `The ghostly horses gallop through cold mist and vanish! You step out at an unfamiliar stretch of wilds (${overland.currentHexId}) — inside the velvet pouch rest +1 Hero Coin each & +30 XP${marked ? `, plus a Buried Treasure ✕ marked at (${marked})!` : '!'}`;
  } else if (choiceId === 'let_carriage_pass') {
    xpGain = 15;
    outcomeText = 'You hold your ground as the eerie presence fades into the fog (+15 XP).';
  } else if (choiceId === 'gamble_bone_dice') {
    if (partyGold < 10) return { ok: false, reason: 'Requires 10g.' };
    newGold -= 10;
    const d20 = rollDie(20, rng);
    if (d20 >= 11) {
      const tr = rollWildernessTreasureDie(rng, d20 === 20 ? 3 : 1);
      const recipient = heroes[Math.floor(rng() * Math.max(1, heroes.length))] ?? heroes[0];
      const relic = generateProceduralLoot(tr.rarity, tr.exploded, rng, recipient?.classId);
      const place = recipient ? applyLootToHero(recipient, relic) : 'BACKPACK';
      ev.treasureRoll = {
        roll: tr.roll,
        rarity: tr.rarity,
        itemName: relic.name,
        recipientName: recipient?.name ?? 'Party',
        exploded: tr.exploded,
      };
      xpGain = 30;
      outcomeText = `Bone Dice roll d20(${d20}) — YOU WIN! Treasure d20 = ${tr.roll} → ${relic.name} (${tr.rarity}) for ${recipient?.name ?? 'party'} (${place}) + 30 XP!`;
    } else {
      xpGain = 15;
      outcomeText = `Bone Dice roll d20(${d20}) — the skeleton sweeps up your 10g with a bony grin (+15 XP).`;
    }
  } else if (choiceId === 'jackpot_path_relic') {
    const pathItem = rollUnownedPathItem(heroes, undefined, rng);
    xpGain = 40;
    if (pathItem) {
      discoveredPathItem = pathItem;
      outcomeText = `RARE PATH RELIC UNEARTHED: ${pathItem.name} (${pathItem.pathId} Path)! Decide who will claim it (+40 XP)!`;
    } else {
      const { rarity, exploded } = rollExplodingRarity(partyLevel + 3, true, rng);
      const relic = generateProceduralLoot(rarity, exploded, rng);
      const recipient = heroes[0];
      const place = recipient ? applyLootToHero(recipient, relic) : 'BACKPACK';
      const g = 55 + partyLevel * 8;
      newGold += g;
      outcomeText = `All Path Relics are already claimed — instead you unearth ${relic.name} (${relic.rarity ?? 'GOLD'}) for ${recipient?.name ?? 'party'} (${place}) + ${g}g!`;
    }
  } else if (choiceId === 'jackpot_all_blessing') {
    for (const h of heroes) {
      h.hp = h.maxHp;
      h.sanity = h.maxSanity ?? 10;
      h.dyingTimer = null;
      h.heroCoins = Math.min(1, h.heroCoins + 1);
    }
    newGold += 60;
    cleanseHeroAilments(heroes);
    xpGain = 50;
    outcomeText =
      'FOURFOLD DAWNWATCH BLESSING! Every hero gains +1 Permanent Stat, Full HP, Full Cleanse, +1 Hero Coin & +50 XP!';
  } else if (choiceId === 'jackpot_vault_hoard') {
    const tr = rollWildernessTreasureDie(rng, 4, 15);
    const recipient = heroes[Math.floor(rng() * Math.max(1, heroes.length))] ?? heroes[0];
    const relic = generateProceduralLoot(tr.rarity, tr.exploded, rng, recipient?.classId);
    const place = recipient ? applyLootToHero(recipient, relic) : 'BACKPACK';
    ev.treasureRoll = {
      roll: tr.roll,
      rarity: tr.rarity,
      itemName: relic.name,
      recipientName: recipient?.name ?? 'Party',
      exploded: tr.exploded,
    };
    const g = 60 + partyLevel * 10;
    newGold += g;
    xpGain = 45;
    const marked = grantTreasureMap(overland, rng);
    outcomeText = `SUN-CROWN VAULT LOOTED! Treasure d20 = ${tr.roll} → ${relic.name} (${tr.rarity}) → ${recipient?.name ?? 'party'} (${place}), +${g}g, +45 XP${marked ? ` & Buried Treasure ✕ marked at (${marked})` : ''}!`;
  } else if (choiceId === 'salute') {
    for (const h of heroes) h.heroCoins = Math.min(1, h.heroCoins + 1);
    xpGain = 20;
    outcomeText = 'You honor the fallen. Every hero gains +1 Hero Coin & +20 XP!';
  } else if (choiceId === 'salvage') {
    const g = 28 + partyLevel * 4;
    newGold += g;
    xpGain = 25;
    outcomeText = `You recover ${g}g in stamped Dawnwatch coin and +25 XP.`;
  } else if (choiceId === 'study') {
    for (const h of heroes) h.hp = Math.min(h.maxHp, h.hp + 2);
    xpGain = 35;
    outcomeText = 'You study the ancient lore: +35 XP & +2 HP to the party.';
  } else if (choiceId === 'shatter') {
    const g = 22 + partyLevel * 3;
    newGold += g;
    if (heroes[0]) heroes[0].heroCoins = Math.min(1, heroes[0].heroCoins + 1);
    xpGain = 20;
    outcomeText = `Sparks fly! +${g}g & +1 Hero Coin to ${heroes[0]?.name ?? 'leader'}.`;
  } else if (choiceId === 'listen') {
    for (const h of heroes) h.hp = Math.min(h.maxHp, h.hp + 4);
    xpGain = 30;
    outcomeText = 'Warm fire and fellowship mend your spirits: +4 HP to all heroes & +30 XP.';
  } else if (choiceId === 'tip') {
    if (partyGold < 10) return { ok: false, reason: 'Requires 10g.' };
    newGold -= 10;
    for (const h of heroes) h.heroCoins = Math.min(1, h.heroCoins + 1);
    xpGain = 50;
    outcomeText = 'Your generosity is repaid tenfold (-10g): +50 XP & +1 Hero Coin to every hero!';
  } else if (choiceId === 'tip_map') {
    if (partyGold < 10) return { ok: false, reason: 'Requires 10g.' };
    newGold -= 10;
    xpGain = 35;
    const marked = grantTreasureMap(overland, rng);
    outcomeText = marked
      ? `The chronicler marks Buried Treasure (✕) at hex (${marked}) (-10g, +35 XP)!`
      : 'He shares secret trails (-10g, +35 XP)!';
  } else if (choiceId === 'map_free') {
    xpGain = 25;
    const marked = grantTreasureMap(overland, rng);
    outcomeText = marked
      ? `Treasure Map acquired! A glowing ✕ has been marked at hex (${marked}) (+25 XP)!`
      : 'You chart the nearby wilds (+25 XP)!';
  } else if (choiceId === 'pry_bold') {
    const lucky = rollDie(20, rng) >= 9;
    if (lucky) {
      const hero = heroes[0];
      const { rarity, exploded } = rollExplodingRarity(partyLevel, false, rng);
      const relic = generateProceduralLoot(rarity, exploded, rng);
      const place = hero ? applyLootToHero(hero, relic) : 'BACKPACK';
      xpGain = 30;
      outcomeText = `Click! Inside rests ${relic.name} (${relic.rarity ?? 'GREEN'}) — given to ${hero?.name ?? 'party'} (${place})!`;
    } else {
      const fallen = applyOverlandHazardDamage(heroes, 2);
      const g = 18 + partyLevel * 3;
      newGold += g;
      xpGain = 20;
      outcomeText = `A trap snaps! Party takes 2 HP, but grabs ${g}g.${formatFallenNote(fallen)}`;
    }
  } else if (choiceId === 'leave_safe') {
    newGold += 20;
    xpGain = 15;
    outcomeText = 'Discretion wins the day: +20g in loose silver & +15 XP.';
  } else if (choiceId === 'drink') {
    for (const h of heroes) h.hp = Math.min(h.maxHp, h.hp + 4);
    const cleansed = cleanseHeroAilments(heroes);
    xpGain = 20;
    outcomeText = `Cool dawn-water restores +4 HP to all heroes${cleansed > 0 ? ` and cures ${cleansed} Wild Ailment(s)` : ''}!`;
  } else if (choiceId === 'offer') {
    if (partyGold < 10) return { ok: false, reason: 'Requires 10g.' };
    newGold -= 10;
    const blessed = heroes[Math.floor(rng() * Math.max(1, heroes.length))];
    if (blessed) {
      blessed.hp = blessed.maxHp;
      blessed.sanity = blessed.maxSanity ?? 10;
      blessed.heroCoins = Math.min(1, (blessed.heroCoins ?? 0) + 1);
      cleanseHeroAilments([blessed]);
      outcomeText = `Golden light washes over ${blessed.name} (-10g): Full HP & Sanity, ailments cleansed, and +1 Hero Coin!`;
    }
  } else {
    return { ok: false, reason: 'Unknown choice.' };
  }

  ev.outcomeText = outcomeText;
  ev.resolved = true;
  overland.overlandLog.push(outcomeText);
  return { ok: true, newGold, xpGain, outcomeText, triggerCombat, discoveredPathItem };
}

export function buyMerchantOffer(params: {
  overland: OverlandState;
  offerId: string;
  hero: Hero;
  partyGold: number;
  rng?: RngFn;
}): { ok: true; newGold: number; summary: string } | { ok: false; reason: string } {
  const { overland, offerId, hero, partyGold, rng = defaultRng } = params;
  const ev = overland.pendingEvent;
  if (!ev || ev.kind !== 'MERCHANT' || !ev.merchantOffers) {
    return { ok: false, reason: 'No travelling merchant here.' };
  }
  const offer = ev.merchantOffers.find((o) => o.id === offerId);
  if (!offer || offer.sold) return { ok: false, reason: 'Item already sold.' };
  if (partyGold < offer.cost) return { ok: false, reason: `Need ${offer.cost}g.` };

  const newGold = partyGold - offer.cost;
  offer.sold = true;
  let summary = '';

  if (offer.kind === 'TREASURE_MAP') {
    const marked = grantTreasureMap(overland, rng);
    summary = marked
      ? `${hero.name} buys a Torn Treasure Map (-${offer.cost}g): glowing ✕ marked at (${marked})!`
      : `${hero.name} buys a Torn Treasure Map (-${offer.cost}g), but all nearby caches are already found.`;
  } else if (offer.kind === 'POTION') {
    const stored = addPotionToHero(
      hero,
      {
        name: offer.name,
        healAmount: offer.healAmount ?? 6,
        cleansesAilments: true,
        description: offer.description,
      },
      rng
    );
    if (!stored.ok) {
      offer.sold = false;
      return stored;
    }
    summary = `${hero.name} stows ${offer.name} in Backpack (${hero.potions?.length ?? 1}/5) (-${offer.cost}g) — usable in combat or anytime!`;
  } else if (offer.loot) {
    const place = applyLootToHero(hero, { ...offer.loot }, offer.loot.slot === 'WEAPON');
    summary = `${hero.name} buys ${offer.name} (-${offer.cost}g) → ${place === 'EQUIPPED' ? 'Equipped!' : 'Backpack'}!`;
  }

  overland.overlandLog.push(summary);
  return { ok: true, newGold, summary };
}
