import type {
  Ability,
  DungeonRoomState,
  Enemy,
  Hero,
  HeroClassId,
  HeroDraftInput,
  LootCard,
  PlayerZone,
  Stats,
} from './types.js';
import { applyLootToHero, uid } from './rules.js';
import { syncHeroUtilityRelic } from './utilityRelics.js';

export interface ClassTemplate {
  classId: HeroClassId;
  title: string;
  tagline: string;
  defaultZone: PlayerZone;
  baseStats: Stats;
  armorBonus: number;
  abilities: Ability[];
}

export const CLASS_TEMPLATES: Record<HeroClassId, ClassTemplate> = {
  WARRIOR: {
    classId: 'WARRIOR',
    title: 'Warrior',
    tagline: 'Ironclad Vanguard & Shieldbearer',
    defaultZone: 'DEFENSIVE',
    baseStats: { STR: 3, DEX: 1, CON: 2, INT: 0, WIS: 0, CHA: 0 },
    armorBonus: 2,
    abilities: [
      {
        id: 'broadblade',
        name: 'Broadblade Slash',
        kind: 'MELEE',
        stat: 'STR',
        effortDie: 6,
        targetScope: 'ENEMY',
        difficultyOffset: 0,
        bonusDamage: 1,
        cooldownMax: 0,
        cooldownRemaining: 0,
        description: 'Heavy steel strike (d6+1 Weapon Effort). Blocked in Ranged zone.',
      },
      {
        id: 'vanguard_bash',
        name: 'Vanguard Bash',
        kind: 'MELEE',
        stat: 'STR',
        effortDie: 6,
        targetScope: 'ENEMY',
        difficultyOffset: 0,
        tempAcSelf: 2,
        appliesExposed: true,
        cooldownMax: 1,
        cooldownRemaining: 0,
        description: 'Shield slam (d6), +2 AC, Staggers & Exposes foe (-3 TN) and interrupts wind-ups.',
      },
      {
        id: 'javelin_toss',
        name: 'Javelin Toss',
        kind: 'BALLISTIC',
        stat: 'DEX',
        effortDie: 6,
        targetScope: 'ENEMY',
        difficultyOffset: 0,
        cooldownMax: 1,
        cooldownRemaining: 0,
        description: 'Hurl a heavy javelin (d6 Ballistic Effort). Usable from Ranged.',
      },
    ],
  },
  RANGER: {
    classId: 'RANGER',
    title: 'Ranger',
    tagline: 'Deadeye Archer & Skirmisher',
    defaultZone: 'RANGED',
    baseStats: { STR: 1, DEX: 3, CON: 1, INT: 0, WIS: 1, CHA: 0 },
    armorBonus: 1,
    abilities: [
      {
        id: 'yew_longbow',
        name: 'Yew Longbow',
        kind: 'BALLISTIC',
        stat: 'DEX',
        effortDie: 6,
        targetScope: 'ENEMY',
        difficultyOffset: 0,
        bonusDamage: 1,
        cooldownMax: 0,
        cooldownRemaining: 0,
        description: 'Crisp ballistic shot (d6+1 Effort) targeting any enemy lane.',
      },
      {
        id: 'deadeye_shot',
        name: 'Deadeye Shot',
        kind: 'BALLISTIC',
        stat: 'DEX',
        effortDie: 6,
        targetScope: 'ENEMY',
        difficultyOffset: 2,
        bonusDamage: 4,
        exposedBonusDamage: 4,
        cooldownMax: 1,
        cooldownRemaining: 0,
        description: 'Aimed finisher (+2 TN, d6+4). Deals +4 extra DMG vs Exposed or wounded (<50% HP) foes!',
      },
      {
        id: 'twin_daggers',
        name: 'Twin Daggers',
        kind: 'MELEE',
        stat: 'DEX',
        effortDie: 6,
        targetScope: 'ENEMY',
        difficultyOffset: -3,
        cooldownMax: 0,
        cooldownRemaining: 0,
        description: 'EASY (-3 TN) close-quarters flurry (d6 Effort). Blocked in Ranged.',
      },
    ],
  },
  MAGE: {
    classId: 'MAGE',
    title: 'Mage',
    tagline: 'Arcane Weaver & Artillery',
    defaultZone: 'RANGED',
    baseStats: { STR: 0, DEX: 2, CON: 1, INT: 3, WIS: 0, CHA: 0 },
    armorBonus: 0,
    abilities: [
      {
        id: 'arcane_bolt',
        name: 'Arcane Bolt',
        kind: 'RANGED_SPELL',
        stat: 'INT',
        effortDie: 10,
        targetScope: 'ENEMY',
        difficultyOffset: 0,
        cooldownMax: 0,
        cooldownRemaining: 0,
        spellTier: 1,
        description: 'Tier 1 Spell: Ranged bolt (d10 INT) that pierces to any enemy lane. Occupies 1 Equipped Slot.',
      },
      {
        id: 'ember_storm',
        name: 'Ember Storm',
        kind: 'RANGED_SPELL',
        stat: 'INT',
        effortDie: 10,
        targetScope: 'ENEMY_LANE',
        difficultyOffset: 0,
        cooldownMax: 0,
        cooldownRemaining: 0,
        spellTier: 2,
        description: 'Tier 2 Spell (+1 TN): Sweeps up to 2 enemies in the chosen lane (d10 INT). Occupies 1 Equipped Slot.',
      },
      {
        id: 'arcane_pulse',
        name: 'Arcane Pulse',
        kind: 'RANGED_SPELL',
        stat: 'INT',
        effortDie: 6,
        targetScope: 'ENEMY',
        difficultyOffset: 0,
        appliesExposed: true,
        cooldownMax: 0,
        cooldownRemaining: 0,
        spellTier: 1,
        description: 'Tier 1 Spell: Shockwave (d6 INT) that Exposes foe (-3 TN) and interrupts wind-ups.',
      },
      {
        id: 'runed_staff_strike',
        name: 'Runed Staff Strike',
        kind: 'MELEE',
        stat: 'INT',
        effortDie: 4,
        targetScope: 'ENEMY',
        difficultyOffset: 0,
        bonusDamage: 1,
        cooldownMax: 0,
        cooldownRemaining: 0,
        isFallback: true,
        description: 'Reliable staff whack (d4+1 INT Melee). Never lost on a failed roll.',
      },
    ],
  },
  CLERIC: {
    classId: 'CLERIC',
    title: 'Cleric',
    tagline: 'Dawnbringer & Battle-Priest',
    defaultZone: 'DEFENSIVE',
    baseStats: { STR: 1, DEX: 0, CON: 2, INT: 0, WIS: 3, CHA: 0 },
    armorBonus: 2,
    abilities: [
      {
        id: 'radiant_prayer',
        name: 'Radiant Prayer',
        kind: 'PRAYER',
        stat: 'WIS',
        effortDie: 10,
        targetScope: 'ENEMY',
        difficultyOffset: 0,
        cooldownMax: 0,
        cooldownRemaining: 0,
        spellTier: 1,
        description: 'Tier 1 Prayer: Holy ranged bolt (d10 WIS) usable from any zone. Occupies 1 Equipped Slot.',
      },
      {
        id: 'mending_prayer',
        name: 'Mending Prayer',
        kind: 'HEAL_PRAYER',
        stat: 'WIS',
        effortDie: 10,
        targetScope: 'ALLY',
        difficultyOffset: -3,
        cooldownMax: 0,
        cooldownRemaining: 0,
        spellTier: 1,
        description: 'Tier 1 Prayer (Easy -3 TN): Restores d10+WIS HP & revives Dying allies! Occupies 1 Equipped Slot.',
      },
      {
        id: 'sanctified_mace',
        name: 'Sanctified Mace',
        kind: 'MELEE',
        stat: 'WIS',
        effortDie: 6,
        targetScope: 'ENEMY',
        difficultyOffset: 0,
        bonusDamage: 1,
        appliesExposed: true,
        cooldownMax: 0,
        cooldownRemaining: 0,
        isFallback: true,
        description: 'Reliable holy melee smite (d6+1 WIS) that Exposes foe (-3 TN). Never lost on failure.',
      },
    ],
  },
};

export const STARTING_LOOT: LootCard[] = [
  {
    id: 'bulwark_buckler',
    name: 'Bulwark Buckler',
    slot: 'ARMOR',
    description: '+1 Armour Class',
    lore: 'Stamped with the Dawnwatch sun-crest before the Sundering.',
    acBonus: 1,
  },
  {
    id: 'keen_whetstone',
    name: 'Keen Whetstone',
    slot: 'TRINKET',
    description: '+1 Melee Attack & +1 Effort',
    lore: 'Quarried from Stonehelm’s upper ridges.',
    meleeAttackBonus: 1,
    effortBonus: 1,
  },
  {
    id: 'fletcher_sight',
    name: "Fletcher's Sight",
    slot: 'TRINKET',
    description: '+2 Ballistic Attack',
    lore: 'Carved from Briarwood iron-pine.',
    ballisticAttackBonus: 2,
  },
  {
    id: 'aether_focus',
    name: 'Aether Focus',
    slot: 'TRINKET',
    description: '+1 Spell/Prayer Attack & +1 Effort',
    lore: 'A sliver of glass from Wick’s Sun-Shard.',
    magicAttackBonus: 1,
    effortBonus: 1,
  },
  {
    id: 'heartstone_pendant',
    name: 'Heartstone Pendant',
    slot: 'TRINKET',
    description: '+5 Max HP',
    lore: 'Warm to the touch, even in Frostpeak’s shadow.',
    maxHpBonus: 5,
  },
];

export const DUNGEON_LOOT_DECK: LootCard[] = [
  {
    id: 'ironclad_plate',
    name: 'Ironclad Pauldrons',
    slot: 'ARMOR',
    description: '+2 Armour Class & +1 CON',
    lore: 'Forged for Valkor’s vanguard before the Ash-Pact.',
    acBonus: 2,
    statBonus: { CON: 1 },
  },
  {
    id: 'titan_gauntlets',
    name: 'Titan Gauntlets',
    slot: 'WEAPON',
    description: '+2 Melee Attack & +2 Effort',
    lore: 'Dwarven siege-gauntlets recovered from Stonehelm.',
    meleeAttackBonus: 2,
    effortBonus: 2,
  },
  {
    id: 'windrunner_quiver',
    name: 'Windrunner Quiver',
    slot: 'WEAPON',
    description: '+2 Ballistic Attack & +2 Effort',
    lore: 'Fletched with Saltwatch gull-feathers.',
    ballisticAttackBonus: 2,
    effortBonus: 2,
  },
  {
    id: 'starfall_grimoire',
    name: 'Starfall Grimoire',
    slot: 'WEAPON',
    description: '+2 Spell/Prayer Attack & +2 Effort',
    lore: 'Bound in blue leather from Wick’s old archive.',
    magicAttackBonus: 2,
    effortBonus: 2,
  },
  {
    id: 'sunfire_censer',
    name: 'Sunfire Censer',
    slot: 'TRINKET',
    description: '+3 Healing Prayer & +1 WIS',
    lore: 'Burns with embers of the unbroken First Dawn.',
    healBonus: 3,
    statBonus: { WIS: 1 },
  },
  {
    id: 'second_heart',
    name: 'Crystal of the Second Heart',
    slot: 'TRINKET',
    description: '+10 Max HP (1 Full Heart!)',
    lore: 'A living frost-quartz shard from Kragos’s hoard.',
    maxHpBonus: 10,
  },
  {
    id: 'shadow_cloak',
    name: 'Cloak of the Horizon',
    slot: 'ARMOR',
    description: '+1 AC & +2 DEX',
    acBonus: 1,
    statBonus: { DEX: 2 },
  },
  {
    id: 'crown_of_resolve',
    name: 'Crown of Resolve',
    slot: 'TRINKET',
    description: '+2 INT & +1 AC',
    acBonus: 1,
    statBonus: { INT: 2 },
  },
];

export function createHeroFromDraft(
  draft: HeroDraftInput,
  ownerPlayerId: string | null
): Hero {
  const tpl = CLASS_TEMPLATES[draft.classId];
  const stats: Stats = { ...tpl.baseStats };
  stats[draft.bonusStat1] += 1;
  stats[draft.bonusStat2] += 1;

  const hero: Hero = {
    id: uid('hero'),
    name: draft.name.trim() || tpl.title,
    classId: draft.classId,
    portraitId: draft.portraitId,
    ownerPlayerId: draft.isAiCompanion ? null : ownerPlayerId,
    originalOwnerPlayerId: draft.isAiCompanion ? null : ownerPlayerId,
    isAiCompanion: draft.isAiCompanion,
    gold: 20,
    zone: tpl.defaultZone,
    stats,
    level: 1,
    xp: 0,
    xpToNext: 100,
    milestonesEarned: 0,
    pendingMilestoneReward: false,
    effortBonusLevel: 0,
    maxHp: 10,
    hp: 10,
    armorBonus: tpl.armorBonus,
    tempAcBonus: 0,
    heroCoins: 1,
    dyingTimer: null,
    isStabilized: false,
    lastMissedAbilityId: null,
    sanity: 10,
    maxSanity: 10,
    moveRemaining: 1,
    actionRemaining: 1,
    abilities: tpl.abilities.map((a) => ({ ...a })),
    equippedSpellIds: tpl.abilities
      .filter((a) => a.kind === 'RANGED_SPELL' || a.kind === 'PRAYER' || a.kind === 'HEAL_PRAYER' || a.spellTier !== undefined)
      .map((a) => a.id),
    loot: [],
    backpack: [],
    activePathId: null,
    pathItems: [],
    pathTitle: null,
    ailments: [],
    lastAttempt: null,
  };

  const starter = STARTING_LOOT.find((l) => l.id === draft.startingLootId) ?? STARTING_LOOT[0];
  applyLootToHero(hero, { ...starter });
  syncHeroUtilityRelic(hero);
  return hero;
}

export function buildRoomEncounter(
  roomIndex: number,
  totalRooms: number,
  partySize: number
): { room: DungeonRoomState; enemies: Enemy[] } {
  const scale = Math.max(1, partySize);

  if (roomIndex === 0) {
    const enemies: Enemy[] = [
      {
        id: uid('enemy'),
        name: 'Goblin Raider',
        zone: 'ENEMY_FRONTLINE',
        hearts: 1,
        maxHp: 8,
        hp: 8,
        attackBonus: 2,
        attackKind: 'MELEE',
        effortDie: 6,
        damageBonus: 1,
        intent: 'Melee Slash (d6+1)',
      },
      {
        id: uid('enemy'),
        name: 'Goblin Shield-Scrapper',
        zone: 'ENEMY_FRONTLINE',
        hearts: 1,
        maxHp: 10,
        hp: 10,
        attackBonus: 2,
        attackKind: 'MELEE',
        effortDie: 6,
        damageBonus: 0,
        intent: 'Rusty Cleaver (d6)',
      },
      {
        id: uid('enemy'),
        name: 'Goblin Slinger',
        zone: 'ENEMY_BACKLINE',
        hearts: 1,
        maxHp: 6,
        hp: 6,
        attackBonus: 3,
        attackKind: 'BALLISTIC',
        effortDie: 4,
        damageBonus: 1,
        intent: 'Sling Stone (d4+1, hits Ranged)',
      },
    ];
    if (scale >= 3) {
      enemies.push({
        id: uid('enemy'),
        name: 'Goblin Slinger II',
        zone: 'ENEMY_BACKLINE',
        hearts: 1,
        maxHp: 6,
        hp: 6,
        attackBonus: 3,
        attackKind: 'BALLISTIC',
        effortDie: 4,
        damageBonus: 1,
        intent: 'Sling Stone (d4+1, hits Ranged)',
      });
    }
    return {
      room: {
        roomIndex,
        totalRooms,
        name: 'The Shattered Gate',
        subtitle: 'Goblin sappers guard the ruined archway.',
        targetNumber: 11,
        round: 1,
        hazard: {
          name: 'Crumbling Archway',
          description: 'Every 3 rounds, falling masonry strikes the Defensive zone for 2 damage.',
          everyNRounds: 3,
          nextTriggerRound: 3,
          targetZone: 'DEFENSIVE',
          damage: 2,
        },
      },
      enemies,
    };
  }

  if (roomIndex === 1) {
    const enemies: Enemy[] = [
      {
        id: uid('enemy'),
        name: 'Bone Shieldbearer',
        zone: 'ENEMY_FRONTLINE',
        hearts: 2,
        maxHp: 14,
        hp: 14,
        attackBonus: 3,
        attackKind: 'MELEE',
        effortDie: 6,
        damageBonus: 2,
        intent: 'Bone Halberd (d6+2)',
      },
      {
        id: uid('enemy'),
        name: 'Grave Hound',
        zone: 'ENEMY_FRONTLINE',
        hearts: 1,
        maxHp: 10,
        hp: 10,
        attackBonus: 4,
        attackKind: 'MELEE',
        effortDie: 6,
        damageBonus: 1,
        intent: 'Rending Bite (d6+1)',
      },
      {
        id: uid('enemy'),
        name: 'Necro-Acolyte',
        zone: 'ENEMY_BACKLINE',
        hearts: 1,
        maxHp: 10,
        hp: 10,
        attackBonus: 3,
        attackKind: 'RANGED_SPELL',
        effortDie: 8 as unknown as 10,
        damageBonus: 0,
        intent: 'Shadow Bolt (hits Ranged)',
      },
    ];
    enemies[2].effortDie = 6;
    enemies[2].damageBonus = 2;
    if (scale >= 3) {
      enemies.push({
        id: uid('enemy'),
        name: 'Risen Marksman',
        zone: 'ENEMY_BACKLINE',
        hearts: 1,
        maxHp: 9,
        hp: 9,
        attackBonus: 4,
        attackKind: 'BALLISTIC',
        effortDie: 6,
        damageBonus: 1,
        intent: 'Bone Bow (d6+1, hits Ranged)',
      });
    }
    return {
      room: {
        roomIndex,
        totalRooms,
        name: 'The Ossuary Bridge',
        subtitle: 'Choking miasma drifts across the bone-paved span.',
        targetNumber: 13,
        round: 1,
        hazard: {
          name: 'Choking Miasma',
          description: 'Every 2 rounds, necrotic fog deals 2 damage to heroes in Forward.',
          everyNRounds: 2,
          nextTriggerRound: 2,
          targetZone: 'FORWARD',
          damage: 2,
        },
      },
      enemies,
    };
  }

  // ROOM 3: BOSS
  const enemies: Enemy[] = [
    {
      id: uid('enemy'),
      name: 'Valkor, Ashen Knight',
      zone: 'ENEMY_FRONTLINE',
      hearts: 3,
      maxHp: 24 + (scale >= 3 ? 6 : 0),
      hp: 24 + (scale >= 3 ? 6 : 0),
      attackBonus: 5,
      attackKind: 'MELEE',
      effortDie: 10,
      damageBonus: 2,
      isBoss: true,
      intent: 'Ashen Greatsword (d10+2)',
    },
    {
      id: uid('enemy'),
      name: 'Cultist Chanter',
      zone: 'ENEMY_BACKLINE',
      hearts: 1,
      maxHp: 10,
      hp: 10,
      attackBonus: 4,
      attackKind: 'RANGED_SPELL',
      effortDie: 6,
      damageBonus: 2,
      intent: 'Hexfire (d6+2, hits Ranged)',
    },
  ];
  if (scale >= 3) {
    enemies.push({
      id: uid('enemy'),
      name: 'Ashen Vanguard',
      zone: 'ENEMY_FRONTLINE',
      hearts: 2,
      maxHp: 15,
      hp: 15,
      attackBonus: 4,
      attackKind: 'MELEE',
      effortDie: 6,
      damageBonus: 2,
      intent: 'Obsidian Pike (d6+2)',
    });
  }

  return {
    room: {
      roomIndex,
      totalRooms,
      name: 'The Obsidian Sanctum',
      subtitle: 'Valkor the Ashen Knight awaits beside the burning altar.',
      targetNumber: 15,
      round: 1,
      hazard: {
        name: 'Altar Shockwave',
        description: 'Every 2 rounds, dark embers scorch Forward & Open for 2 damage.',
        everyNRounds: 2,
        nextTriggerRound: 2,
        targetZone: 'FORWARD',
        damage: 2,
      },
    },
    enemies,
  };
}
