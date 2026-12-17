import type {
  Ability,
  Enemy,
  Hero,
  HeroClassId,
  LootCard,
  PathDefinition,
  PathId,
  PathItem,
  PathLairNode,
  PlayerZone,
  Stats,
} from './types.js';
import { defaultRng, uid, type RngFn } from './rules.js';
import { awardHeroXp } from './scaling.js';

export const PATH_CATALOG: Record<PathId, PathDefinition> = {
  DRUID: {
    id: 'DRUID',
    name: 'Druid',
    title: 'Warden of the Wilds',
    accentColor: '#34d399',
    tagline: 'Channel living roots, mending sap, and ancient forest bark.',
    masterySummary: '6/6 Mastery: Title "Warden of the Wilds", +2 Effort & +1 Hero Coin each battle.',
    lairId: 'lair_druid',
    items: [
      {
        id: 'path_druid_1',
        pathId: 'DRUID',
        pieceIndex: 1,
        name: 'Briar-Thorn Torc',
        description: 'Grants Ability: Thorn Lash (Ranged Spell, d6+1 Effort)',
        lore: 'Woven from living iron-pine shoots that still drip pale amber sap.',
        grantedAbility: {
          id: 'path_thorn_lash',
          name: 'Thorn Lash',
          kind: 'RANGED_SPELL',
          stat: 'WIS',
          effortDie: 6,
          targetScope: 'ENEMY',
          difficultyOffset: 0,
          bonusDamage: 1,
          cooldownMax: 1,
          cooldownRemaining: 0,
          description: 'Lashes any foe with thorny vines (WIS, d6+1 Effort).',
        },
      },
      {
        id: 'path_druid_2',
        pathId: 'DRUID',
        pieceIndex: 2,
        name: 'Moss-Heart Charm',
        description: '+1 WIS & +2 Max HP',
        lore: 'Warm as sunlit soil beneath the western canopy.',
        statBonus: { WIS: 1 },
        maxHpBonus: 2,
      },
      {
        id: 'path_druid_3',
        pathId: 'DRUID',
        pieceIndex: 3,
        name: 'Dewdrop Chalice',
        description: 'Grants Ability: Wild Mend (Heals ally d6+2 HP, 1t CD)',
        lore: 'Fills itself with clear forest dew at every dawn.',
        grantedAbility: {
          id: 'path_wild_mend',
          name: 'Wild Mend',
          kind: 'HEAL_PRAYER',
          stat: 'WIS',
          effortDie: 6,
          targetScope: 'ALLY',
          difficultyOffset: -2,
          bonusDamage: 2,
          cooldownMax: 1,
          cooldownRemaining: 0,
          description: 'Soothing sap heals an ally for d6+2 HP (WIS, Easy -2).',
        },
      },
      {
        id: 'path_druid_4',
        pathId: 'DRUID',
        pieceIndex: 4,
        name: 'Stag-Horn Fetish',
        description: '+1 Heal Power & +1 Magic Attack',
        lore: 'Carved from the shed antlers of an elder forest hart.',
        healBonus: 1,
        magicAttackBonus: 1,
      },
      {
        id: 'path_druid_5',
        pathId: 'DRUID',
        pieceIndex: 5,
        name: 'Iron-Bark Mantle',
        description: 'Grants Ability: Barkskin (+3 AC this round, 2t CD)',
        lore: 'Hardens like ancient oak when danger strikes.',
        grantedAbility: {
          id: 'path_barkskin',
          name: 'Barkskin',
          kind: 'SUPPORT',
          stat: 'WIS',
          effortDie: 4,
          targetScope: 'SELF',
          difficultyOffset: -3,
          tempAcSelf: 3,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'Wards yourself with living bark (+3 temp AC this round).',
        },
      },
      {
        id: 'path_druid_6',
        pathId: 'DRUID',
        pieceIndex: 6,
        name: 'Seed of the First Oak',
        description: '+3 Max HP, +1 Effort & Spell: Moonfire Tempest (T3 Lane AoE d10+3)',
        lore: 'The last unbroken acorn from before the Sundering.',
        maxHpBonus: 3,
        effortBonus: 1,
        grantedAbility: {
          id: 'path_moonfire_tempest',
          name: 'Moonfire Tempest',
          kind: 'RANGED_SPELL',
          stat: 'WIS',
          effortDie: 10,
          targetScope: 'ENEMY_LANE',
          difficultyOffset: 0,
          bonusDamage: 3,
          cooldownMax: 0,
          cooldownRemaining: 0,
          spellTier: 3,
          description: 'Tier 3 Druid Spell (+2 TN): Silver moonfire lashes up to 2 foes in a lane (d10+3 WIS).',
        },
      },
    ],
  },

  NECROMANCER: {
    id: 'NECROMANCER',
    name: 'Necromancer',
    title: 'Speaker of Bones',
    accentColor: '#c084fc',
    tagline: 'Command grave-chill, siphon vitality, and weave bone-wards.',
    masterySummary: '6/6 Mastery: Title "Speaker of Bones", +2 Effort & +1 Hero Coin each battle.',
    lairId: 'lair_necromancer',
    items: [
      {
        id: 'path_necro_1',
        pathId: 'NECROMANCER',
        pieceIndex: 1,
        name: 'Hollow Finger-Ring',
        description: 'Grants Ability: Siphon Soul (Ranged dark spell, d6+1) & +1 Lifesteal',
        lore: 'Chilled to the touch; hums softly near freshly fallen foes.',
        lifestealOnHit: 1,
        grantedAbility: {
          id: 'path_siphon_soul',
          name: 'Siphon Soul',
          kind: 'RANGED_SPELL',
          stat: 'INT',
          effortDie: 6,
          targetScope: 'ENEMY',
          difficultyOffset: 0,
          bonusDamage: 1,
          cooldownMax: 1,
          cooldownRemaining: 0,
          description: 'Drains enemy vitality from afar (INT, d6+1 Effort).',
        },
      },
      {
        id: 'path_necro_2',
        pathId: 'NECROMANCER',
        pieceIndex: 2,
        name: 'Mire-Bell Clapper',
        description: '+1 INT & +1 Magic Attack',
        lore: 'Cast from bronze salvaged out of a sunken bog-crypt.',
        statBonus: { INT: 1 },
        magicAttackBonus: 1,
      },
      {
        id: 'path_necro_3',
        pathId: 'NECROMANCER',
        pieceIndex: 3,
        name: 'Rib-Cage Talisman',
        description: 'Grants Ability: Bone Ward (+3 temp AC, 2t CD)',
        lore: 'Orbiting splinters of pale bone intercept incoming blows.',
        grantedAbility: {
          id: 'path_bone_ward',
          name: 'Bone Ward',
          kind: 'SUPPORT',
          stat: 'INT',
          effortDie: 4,
          targetScope: 'SELF',
          difficultyOffset: -3,
          tempAcSelf: 3,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'Surrounds you with whirling bone splinters (+3 temp AC).',
        },
      },
      {
        id: 'path_necro_4',
        pathId: 'NECROMANCER',
        pieceIndex: 4,
        name: 'Vial of Grave-Mist',
        description: '+1 Lifesteal on Hit & +2 Max HP',
        lore: 'A swirling grey vapor bottled at midnight in the southern mire.',
        lifestealOnHit: 1,
        maxHpBonus: 2,
      },
      {
        id: 'path_necro_5',
        pathId: 'NECROMANCER',
        pieceIndex: 5,
        name: 'Lantern of Pale Embers',
        description: 'Grants Ability: Grave Bolt (d8+2 Ranged Spell, 2t CD)',
        lore: 'Banjo Bobbynocker swore he lost one just like this years ago.',
        grantedAbility: {
          id: 'path_grave_bolt',
          name: 'Grave Bolt',
          kind: 'RANGED_SPELL',
          stat: 'INT',
          effortDie: 8,
          targetScope: 'ENEMY',
          difficultyOffset: 0,
          bonusDamage: 2,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'Hurls a lance of spectral frost into any foe (INT, d8+2).',
        },
      },
      {
        id: 'path_necro_6',
        pathId: 'NECROMANCER',
        pieceIndex: 6,
        name: 'Crown of Quiet Ash',
        description: '+1 Effort, +1 Magic Attack & Spell: Death’s Decree (T4 d12+6 Drain)',
        lore: 'A blackened circlet that whispers the true names of the dead.',
        effortBonus: 1,
        magicAttackBonus: 1,
        grantedAbility: {
          id: 'path_deaths_decree',
          name: 'Death’s Decree',
          kind: 'RANGED_SPELL',
          stat: 'INT',
          effortDie: 12,
          targetScope: 'ENEMY',
          difficultyOffset: 0,
          bonusDamage: 6,
          selfHeal: 4,
          cooldownMax: 0,
          cooldownRemaining: 0,
          spellTier: 4,
          description: 'Tier 4 Necromancer Spell (+3 TN): Soul-shattering word (d12+6 INT) that heals caster +4 HP.',
        },
      },
    ],
  },

  BARBARIAN: {
    id: 'BARBARIAN',
    name: 'Barbarian',
    title: 'Blood-Sworn Berserker',
    accentColor: '#f87171',
    tagline: 'Unleash raw crag-fury, heavy cleaves, and unbreakable grit.',
    masterySummary: '6/6 Mastery: Title "Blood-Sworn Berserker", +2 Effort & +1 Hero Coin each battle.',
    lairId: 'lair_barbarian',
    items: [
      {
        id: 'path_barb_1',
        pathId: 'BARBARIAN',
        pieceIndex: 1,
        name: 'Wolf-Fang Armband',
        description: 'Grants Ability: Reckless Cleave (Heavy Melee d10+1, 1t CD)',
        lore: 'Bound in rawhide by northern mountain-runners.',
        grantedAbility: {
          id: 'path_reckless_cleave',
          name: 'Reckless Cleave',
          kind: 'MELEE',
          stat: 'STR',
          effortDie: 10,
          targetScope: 'ENEMY',
          difficultyOffset: 1,
          bonusDamage: 1,
          cooldownMax: 1,
          cooldownRemaining: 0,
          description: 'A wild, crushing melee chop (STR, d10+1 Effort, +1 TN).',
        },
      },
      {
        id: 'path_barb_2',
        pathId: 'BARBARIAN',
        pieceIndex: 2,
        name: 'Crag-Iron Torc',
        description: '+1 STR & +3 Max HP',
        lore: 'Hammered cold from sky-iron found on the northern peaks.',
        statBonus: { STR: 1 },
        maxHpBonus: 3,
      },
      {
        id: 'path_barb_3',
        pathId: 'BARBARIAN',
        pieceIndex: 3,
        name: 'Horn of the Red Snow',
        description: 'Grants Ability: War Howl (+3 temp AC & Battle Cry, 2t CD)',
        lore: 'Its bellow echoes across entire mountain valleys.',
        grantedAbility: {
          id: 'path_war_howl',
          name: 'War Howl',
          kind: 'SUPPORT',
          stat: 'CON',
          effortDie: 4,
          targetScope: 'SELF',
          difficultyOffset: -3,
          tempAcSelf: 3,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'A fearless roar that steels your hide (+3 temp AC).',
        },
      },
      {
        id: 'path_barb_4',
        pathId: 'BARBARIAN',
        pieceIndex: 4,
        name: 'Bear-Claw Talisman',
        description: '+1 Melee Attack & +1 Effort',
        lore: 'Taken from a dire beast that stalked the pine-line.',
        meleeAttackBonus: 1,
        effortBonus: 1,
      },
      {
        id: 'path_barb_5',
        pathId: 'BARBARIAN',
        pieceIndex: 5,
        name: 'Blood-Stone Buckle',
        description: 'Grants Ability: Iron Grit (Self-heal d6+2 HP, 2t CD)',
        lore: 'Warm granite that staunches wounds in the heat of battle.',
        grantedAbility: {
          id: 'path_iron_grit',
          name: 'Iron Grit',
          kind: 'HEAL_PRAYER',
          stat: 'CON',
          effortDie: 6,
          targetScope: 'SELF',
          difficultyOffset: -3,
          bonusDamage: 2,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'Shrug off pain through sheer grit (heals yourself d6+2 HP).',
        },
      },
      {
        id: 'path_barb_6',
        pathId: 'BARBARIAN',
        pieceIndex: 6,
        name: 'Mantle of the Unbroken',
        description: '+4 Max HP, +1 Melee Attack & Prayer: Ancestor’s Fury (T2 Spirit Wave d10+3)',
        lore: 'Scarred wolf-pelt worn only by champions of the high crags.',
        maxHpBonus: 4,
        meleeAttackBonus: 1,
        grantedAbility: {
          id: 'path_ancestors_fury',
          name: 'Ancestor’s Fury',
          kind: 'PRAYER',
          stat: 'STR',
          effortDie: 10,
          targetScope: 'ENEMY_LANE',
          difficultyOffset: 0,
          bonusDamage: 3,
          cooldownMax: 0,
          cooldownRemaining: 0,
          spellTier: 2,
          description: 'Tier 2 Ancestral Prayer (+1 TN): Spectral war-spirit sweeps up to 2 foes in a lane (d10+3 STR).',
        },
      },
    ],
  },

  SORCERER: {
    id: 'SORCERER',
    name: 'Sorcerer',
    title: 'Storm-Born Archmage',
    accentColor: '#38bdf8',
    tagline: 'Bend wild aether, storm-sparks, and unpredictable chaos bolts.',
    masterySummary: '6/6 Mastery: Title "Storm-Born Archmage", +2 Effort & +1 Hero Coin each battle.',
    lairId: 'lair_sorcerer',
    items: [
      {
        id: 'path_sorc_1',
        pathId: 'SORCERER',
        pieceIndex: 1,
        name: 'Fulminite Shard',
        description: 'Grants Ability: Arcane Spark (Easy Ranged Spell, d6+1)',
        lore: 'Lightning fused into blue glass in the eastern badlands.',
        grantedAbility: {
          id: 'path_arcane_spark',
          name: 'Arcane Spark',
          kind: 'RANGED_SPELL',
          stat: 'INT',
          effortDie: 6,
          targetScope: 'ENEMY',
          difficultyOffset: -2,
          bonusDamage: 1,
          cooldownMax: 0,
          cooldownRemaining: 0,
          description: 'Snapping bolt of raw storm-aether (INT, Easy -2, d6+1).',
        },
      },
      {
        id: 'path_sorc_2',
        pathId: 'SORCERER',
        pieceIndex: 2,
        name: 'Aether-Weave Ribbon',
        description: '+1 INT & +1 Magic Attack',
        lore: 'Crackles gently whenever a spell is spoken aloud.',
        statBonus: { INT: 1 },
        magicAttackBonus: 1,
      },
      {
        id: 'path_sorc_3',
        pathId: 'SORCERER',
        pieceIndex: 3,
        name: 'Prism of Wild Chaos',
        description: 'Grants Ability: Chaos Surge (d12 Ranged Spell, 2t CD)',
        lore: 'Refracts starlight into volatile, unpredictable bolts.',
        grantedAbility: {
          id: 'path_chaos_surge',
          name: 'Chaos Surge',
          kind: 'RANGED_SPELL',
          stat: 'INT',
          effortDie: 12,
          targetScope: 'ENEMY',
          difficultyOffset: 1,
          bonusDamage: 0,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'Unleashes wild raw power (INT, d12 Effort, +1 TN).',
        },
      },
      {
        id: 'path_sorc_4',
        pathId: 'SORCERER',
        pieceIndex: 4,
        name: 'Star-Glass Monocle',
        description: 'Critical Hits on 19–20 & +1 Effort',
        lore: 'Reveals hairline fractures in armor and wards alike.',
        critThreshold: 19,
        effortBonus: 1,
      },
      {
        id: 'path_sorc_5',
        pathId: 'SORCERER',
        pieceIndex: 5,
        name: 'Phase-Step Anklet',
        description: 'Grants Ability: Phase Step (+3 temp AC blink, 2t CD)',
        lore: 'Shifts your silhouette a heartbeat out of phase.',
        grantedAbility: {
          id: 'path_phase_step',
          name: 'Phase Step',
          kind: 'SUPPORT',
          stat: 'DEX',
          effortDie: 4,
          targetScope: 'SELF',
          difficultyOffset: -3,
          tempAcSelf: 3,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'Flicker through the aether (+3 temp AC this round).',
        },
      },
      {
        id: 'path_sorc_6',
        pathId: 'SORCERER',
        pieceIndex: 6,
        name: 'Heart of the Tempest',
        description: '+1 Magic Attack, +1 Effort & Spell: Supernova (T4 Lane AoE d12+5)',
        lore: 'A hovering marble of captive thunder from the Spire.',
        magicAttackBonus: 1,
        effortBonus: 1,
        grantedAbility: {
          id: 'path_supernova',
          name: 'Supernova',
          kind: 'RANGED_SPELL',
          stat: 'INT',
          effortDie: 12,
          targetScope: 'ENEMY_LANE',
          difficultyOffset: 0,
          bonusDamage: 5,
          cooldownMax: 0,
          cooldownRemaining: 0,
          spellTier: 4,
          description: 'Tier 4 Sorcerer Spell (+3 TN): Unleashes captive storm-fire across the enemy lane (d12+5 INT).',
        },
      },
    ],
  },

  PALADIN: {
    id: 'PALADIN',
    name: 'Paladin',
    title: 'Oath-Knight of Dawn',
    accentColor: '#facc15',
    tagline: 'Swear the First Vow: lay on hands, smite shadow, and shield allies.',
    masterySummary: '6/6 Mastery: Title "Oath-Knight of Dawn", +2 Effort & +1 Hero Coin each battle.',
    lairId: 'lair_paladin',
    items: [
      {
        id: 'path_pal_1',
        pathId: 'PALADIN',
        pieceIndex: 1,
        name: 'Gauntlet of the Dawn-Oath',
        description: 'Grants Ability: Lay on Hands (Heals ally d8+2 HP & revives, 2t CD)',
        lore: 'Warm golden light gathers in the palm when an ally falls.',
        grantedAbility: {
          id: 'path_lay_on_hands',
          name: 'Lay on Hands',
          kind: 'HEAL_PRAYER',
          stat: 'WIS',
          effortDie: 8,
          targetScope: 'ALLY',
          difficultyOffset: -3,
          bonusDamage: 2,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'Channel sacred light to mend or revive an ally (d8+2 HP).',
        },
      },
      {
        id: 'path_pal_2',
        pathId: 'PALADIN',
        pieceIndex: 2,
        name: 'Sun-Crest Medallion',
        description: '+1 AC & +1 CON',
        lore: 'Stamped from the same gold as Wick’s inner gate.',
        acBonus: 1,
        statBonus: { CON: 1 },
      },
      {
        id: 'path_pal_3',
        pathId: 'PALADIN',
        pieceIndex: 3,
        name: 'Vow-Keeper’s Seal',
        description: 'Grants Ability: Radiant Smite (Holy Melee d8+2, 1t CD)',
        lore: 'Flares bright white against the shadow of the Four Wardens.',
        grantedAbility: {
          id: 'path_radiant_smite',
          name: 'Radiant Smite',
          kind: 'MELEE',
          stat: 'STR',
          effortDie: 8,
          targetScope: 'ENEMY',
          difficultyOffset: 0,
          bonusDamage: 2,
          cooldownMax: 1,
          cooldownRemaining: 0,
          description: 'A consecrated melee blow (STR, d8+2 Effort).',
        },
      },
      {
        id: 'path_pal_4',
        pathId: 'PALADIN',
        pieceIndex: 4,
        name: 'Chalice of First Light',
        description: '+2 Heal Power & +2 Max HP',
        lore: 'Carried by Dawnwatch chaplains before the Sundering.',
        healBonus: 2,
        maxHpBonus: 2,
      },
      {
        id: 'path_pal_5',
        pathId: 'PALADIN',
        pieceIndex: 5,
        name: 'Aegis Shoulder-Mantle',
        description: 'Grants Ability: Aegis Vow (+3 temp AC, 2t CD)',
        lore: 'Engraved with the oath: "None shall pass while I stand."',
        grantedAbility: {
          id: 'path_aegis_vow',
          name: 'Aegis Vow',
          kind: 'SUPPORT',
          stat: 'CON',
          effortDie: 4,
          targetScope: 'SELF',
          difficultyOffset: -3,
          tempAcSelf: 3,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'Plant your feet in sacred resolve (+3 temp AC this round).',
        },
      },
      {
        id: 'path_pal_6',
        pathId: 'PALADIN',
        pieceIndex: 6,
        name: 'Sun-Crown Splinter',
        description: '+1 AC, +1 Effort & Prayer: Aegis of Dawn (T3 Party Heal d8+2)',
        lore: 'A tiny glowing shard of the shattered Sun-Crown itself.',
        acBonus: 1,
        effortBonus: 1,
        grantedAbility: {
          id: 'path_aegis_of_dawn',
          name: 'Aegis of Dawn',
          kind: 'HEAL_PRAYER',
          stat: 'WIS',
          effortDie: 8,
          targetScope: 'ALL_ALLIES',
          difficultyOffset: -1,
          bonusDamage: 2,
          cleansesAilments: true,
          cooldownMax: 0,
          cooldownRemaining: 0,
          spellTier: 3,
          description: 'Tier 3 Paladin Prayer (+2 TN): Restores d8+WIS+2 HP to EVERY ally, revives Downed & cleanses Ailments.',
        },
      },
    ],
  },

  SHADOWBLADE: {
    id: 'SHADOWBLADE',
    name: 'Shadowblade',
    title: 'Phantom of the Mist',
    accentColor: '#94a3b8',
    tagline: 'Strike from the mist with venom, smoke-veils, and lethal precision.',
    masterySummary: '6/6 Mastery: Title "Phantom of the Mist", +2 Effort & +1 Hero Coin each battle.',
    lairId: 'lair_shadowblade',
    items: [
      {
        id: 'path_shad_1',
        pathId: 'SHADOWBLADE',
        pieceIndex: 1,
        name: 'Viper-Tooth Shiv',
        description: 'Grants Ability: Venom Shiv (Quick Melee/DEX d6+2, 1t CD)',
        lore: 'Balanced for silent, lightning-fast strikes.',
        grantedAbility: {
          id: 'path_venom_shiv',
          name: 'Venom Shiv',
          kind: 'MELEE',
          stat: 'DEX',
          effortDie: 6,
          targetScope: 'ENEMY',
          difficultyOffset: -2,
          bonusDamage: 2,
          cooldownMax: 1,
          cooldownRemaining: 0,
          description: 'A deft, poisoned strike (DEX, Easy -2, d6+2 Effort).',
        },
      },
      {
        id: 'path_shad_2',
        pathId: 'SHADOWBLADE',
        pieceIndex: 2,
        name: 'Mist-Walker’s Clasp',
        description: '+1 DEX & +1 Ballistic Attack',
        lore: 'Forged in Saltwatch’s back alleys from blackened pewter.',
        statBonus: { DEX: 1 },
        ballisticAttackBonus: 1,
      },
      {
        id: 'path_shad_3',
        pathId: 'SHADOWBLADE',
        pieceIndex: 3,
        name: 'Censer of Grey Smoke',
        description: 'Grants Ability: Smoke Veil (+3 temp AC, 2t CD)',
        lore: 'Fills the air with harbor fog at the snap of a finger.',
        grantedAbility: {
          id: 'path_smoke_veil',
          name: 'Smoke Veil',
          kind: 'SUPPORT',
          stat: 'DEX',
          effortDie: 4,
          targetScope: 'SELF',
          difficultyOffset: -3,
          tempAcSelf: 3,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'Vanish into curling mist (+3 temp AC this round).',
        },
      },
      {
        id: 'path_shad_4',
        pathId: 'SHADOWBLADE',
        pieceIndex: 4,
        name: 'Night-Hawk Lens',
        description: 'Critical Hits on 19–20 & +1 Ballistic Attack',
        lore: 'Spots a heartbeat across a moonless ridge.',
        critThreshold: 19,
        ballisticAttackBonus: 1,
      },
      {
        id: 'path_shad_5',
        pathId: 'SHADOWBLADE',
        pieceIndex: 5,
        name: 'Heartseeker Bodkin',
        description: 'Grants Ability: Heartseeker (Ballistic d8+2, hits Backline, 2t CD)',
        lore: 'A slender black arrow-tip etched with sea-salt runes.',
        grantedAbility: {
          id: 'path_heartseeker',
          name: 'Heartseeker',
          kind: 'BALLISTIC',
          stat: 'DEX',
          effortDie: 8,
          targetScope: 'ENEMY',
          difficultyOffset: 0,
          bonusDamage: 2,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'Precision shot that reaches any enemy lane (DEX, d8+2).',
        },
      },
      {
        id: 'path_shad_6',
        pathId: 'SHADOWBLADE',
        pieceIndex: 6,
        name: 'Mantle of Whispering Fog',
        description: '+1 DEX, +1 Effort & Spell: Shadowstep Rend (T2 d10+3 + Expose)',
        lore: 'Stitched from coastal storm-silk; leaves no footprint behind.',
        statBonus: { DEX: 1 },
        effortBonus: 1,
        grantedAbility: {
          id: 'path_shadowstep_rend',
          name: 'Shadowstep Rend',
          kind: 'RANGED_SPELL',
          stat: 'DEX',
          effortDie: 10,
          targetScope: 'ENEMY',
          difficultyOffset: 0,
          bonusDamage: 3,
          appliesExposed: true,
          cooldownMax: 0,
          cooldownRemaining: 0,
          spellTier: 2,
          description: 'Tier 2 Shadow Spell (+1 TN): Strikes through mist at any lane (d10+3 DEX) and Exposes the target.',
        },
      },
    ],
  },
};

export const ALL_PATH_IDS: PathId[] = [
  'DRUID',
  'NECROMANCER',
  'BARBARIAN',
  'SORCERER',
  'PALADIN',
  'SHADOWBLADE',
];

/** Legacy Path Lair hexIds (pre- and post-32x26 shift) used to auto-migrate un-cleared lairs on saved campaigns */
export const LEGACY_PATH_LAIR_HEXES: Record<string, string[]> = {
  lair_druid: ['5,8', '9,12'],
  lair_necromancer: ['14,13', '18,17'],
  lair_barbarian: ['7,2', '11,6'],
  lair_sorcerer: ['19,10', '23,14'],
  lair_paladin: ['14,10', '18,14'],
  lair_shadowblade: ['4,8', '8,12'],
};

export function buildInitialPathLairs(): Record<string, PathLairNode> {
  const list: PathLairNode[] = [
    {
      id: 'lair_druid',
      pathId: 'DRUID',
      name: 'Grove of the Thorn-Mother',
      guardianName: 'Sylvara, Thorn-Keeper',
      guardianTitle: 'Exiled Elven Druid Guardian',
      hexId: '3,14',
      rumorHint: '“Deep in the western Elven boughs of Sylvanreach near (3,14), the Thorn-Mother guards relics of the Druid Path.”',
      cleared: false,
    },
    {
      id: 'lair_necromancer',
      pathId: 'NECROMANCER',
      name: 'Ossuary of the Pale Bell',
      guardianName: 'Marrow-Lord Vex',
      guardianTitle: 'Grave-Bell Necromancer',
      hexId: '15,22',
      rumorHint: '“Far south in the drowned fens of The Sunken Mire around (15,22), Marrow-Lord Vex hoards relics of the Necromancer Path.”',
      cleared: false,
    },
    {
      id: 'lair_barbarian',
      pathId: 'BARBARIAN',
      name: 'Blood-Cairn of the Crags',
      guardianName: 'Torgrim Iron-Tusk',
      guardianTitle: 'Exiled Dwarven Crag-Berserker',
      hexId: '14,6',
      rumorHint: '“High in the northern Frostpeak crags near (14,6), a fierce champion guards the Barbarian Path cairn.”',
      cleared: false,
    },
    {
      id: 'lair_sorcerer',
      pathId: 'SORCERER',
      name: 'Spire of Shattered Aether',
      guardianName: 'Arch-Spark Zaros',
      guardianTitle: 'Tempest-Bound Sorcerer',
      hexId: '26,10',
      rumorHint: '“On the volcanic rim of the Ember Caldera near (26,10), blue lightning crowns the Sorcerer Path spire.”',
      cleared: false,
    },
    {
      id: 'lair_paladin',
      pathId: 'PALADIN',
      name: 'Sun-Crypt of the First Vow',
      guardianName: 'Ser Halric the Unyielding',
      guardianTitle: 'Spectral Dawn-Oath Champion',
      hexId: '23,18',
      rumorHint: '“Out in the eastern Ashenfell Badlands near (23,18), an undying knight tests seekers of the Paladin Path.”',
      cleared: false,
    },
    {
      id: 'lair_shadowblade',
      pathId: 'SHADOWBLADE',
      name: 'Mist-Hollow Hideout',
      guardianName: 'Vesper the Quiet',
      guardianTitle: 'Exiled Halfling Shadow-Captain',
      hexId: '7,3',
      rumorHint: '“In the fog-choked witch-fells of The Bleakmoor around (7,3), Mist-Hollow hides relics of the Shadowblade Path.”',
      cleared: false,
    },
  ];
  const map: Record<string, PathLairNode> = {};
  for (const l of list) map[l.id] = l;
  return map;
}

export function buildPathLairEncounter(
  lair: PathLairNode,
  partyLevel: number,
  partySize: number
): { title: string; targetNumber: number; enemies: Enemy[] } {
  const hpScale = Math.max(1, partySize);
  const guardianHp = Math.round((15 + partyLevel * 4.5) * (0.75 + hpScale * 0.25));
  const minionHp = Math.max(6, Math.round(7 + partyLevel * 2));
  const tn = Math.min(18, 12 + Math.floor(partyLevel / 3));

  const isCaster = lair.pathId === 'NECROMANCER' || lair.pathId === 'SORCERER' || lair.pathId === 'DRUID';
  const isBallistic = lair.pathId === 'SHADOWBLADE';

  const guardian: Enemy = {
    id: uid('pguard'),
    name: lair.guardianName,
    zone: isCaster ? 'ENEMY_BACKLINE' : 'ENEMY_FRONTLINE',
    hearts: Math.max(2, Math.ceil(guardianHp / 10)),
    maxHp: guardianHp,
    hp: guardianHp,
    attackBonus: 3 + Math.floor(partyLevel / 2),
    attackKind: isCaster ? 'RANGED_SPELL' : isBallistic ? 'BALLISTIC' : 'MELEE',
    effortDie: 8,
    damageBonus: 2 + Math.floor(partyLevel / 4),
    isBoss: true,
    affix: lair.pathId === 'BARBARIAN' ? 'ENRAGED' : lair.pathId === 'PALADIN' ? 'ARMORED' : 'THORNS',
    intent: lair.guardianTitle,
  };

  const enemies: Enemy[] = [guardian];
  enemies.push({
    id: uid('pmin'),
    name: `${PATH_CATALOG[lair.pathId].name} Acolyte`,
    zone: 'ENEMY_FRONTLINE',
    hearts: 1,
    maxHp: minionHp,
    hp: minionHp,
    attackBonus: 2 + Math.floor(partyLevel / 3),
    attackKind: 'MELEE',
    effortDie: 6,
    damageBonus: 1,
    intent: 'Guarding the Relic',
  });

  if (partySize >= 3) {
    enemies.push({
      id: uid('pmin2'),
      name: `${PATH_CATALOG[lair.pathId].name} Sentinel`,
      zone: 'ENEMY_BACKLINE',
      hearts: 1,
      maxHp: minionHp,
      hp: minionHp,
      attackBonus: 2 + Math.floor(partyLevel / 3),
      attackKind: isBallistic ? 'BALLISTIC' : 'RANGED_SPELL',
      effortDie: 6,
      damageBonus: 1,
      intent: 'Arcane / Ranged Cover',
    });
  }

  return {
    title: `Path Lair: ${lair.name}`,
    targetNumber: tn,
    enemies,
  };
}

export function rollUnownedPathItem(
  heroes: Hero[],
  preferredPathId?: PathId,
  rng: RngFn = defaultRng
): PathItem | null {
  const ownedIds = new Set<string>();
  for (const h of heroes) {
    for (const pi of h.pathItems ?? []) {
      ownedIds.add(pi.id);
    }
  }

  // If a preferred path is requested (e.g. from a Path Lair), pull from it first
  if (preferredPathId) {
    const pool = PATH_CATALOG[preferredPathId].items.filter((i) => !ownedIds.has(i.id));
    if (pool.length > 0) {
      return { ...pool[Math.floor(rng() * pool.length)] };
    }
  }

  // Otherwise 55% chance to favor an active Path being collected by a party hero so builds progress!
  const activePaths = [...new Set(heroes.map((h) => h.activePathId).filter((p): p is PathId => Boolean(p)))];
  if (activePaths.length > 0 && rng() < 0.55) {
    const activePool = activePaths.flatMap((pid) =>
      PATH_CATALOG[pid].items.filter((i) => !ownedIds.has(i.id))
    );
    if (activePool.length > 0) {
      return { ...activePool[Math.floor(rng() * activePool.length)] };
    }
  }

  // Fallback: any unowned Path Item across all 6 Paths
  const allUnowned = ALL_PATH_IDS.flatMap((pid) =>
    PATH_CATALOG[pid].items.filter((i) => !ownedIds.has(i.id))
  );
  if (allUnowned.length === 0) return null;
  return { ...allUnowned[Math.floor(rng() * allUnowned.length)] };
}

export function socketPathItemOnHero(
  hero: Hero,
  item: PathItem
): { ok: true; count: number; masteredTitle: string | null; summary: string } | { ok: false; reason: string } {
  if (!hero.pathItems) hero.pathItems = [];
  if (hero.activePathId && hero.activePathId !== item.pathId) {
    return {
      ok: false,
      reason: `${hero.name} already follows the ${PATH_CATALOG[hero.activePathId].name} Path. Switch Paths or gift this relic instead.`,
    };
  }
  if (hero.pathItems.some((p) => p.id === item.id)) {
    return { ok: false, reason: `${hero.name} already holds ${item.name}.` };
  }

  hero.activePathId = item.pathId;
  const copy: PathItem = {
    ...item,
    grantedAbility: item.grantedAbility ? { ...item.grantedAbility } : undefined,
  };
  hero.pathItems.push(copy);

  if (item.maxHpBonus) {
    const prevMax = hero.maxHp;
    hero.maxHp = Math.min(40, hero.maxHp + item.maxHpBonus);
    const delta = hero.maxHp - prevMax;
    if (delta > 0) hero.hp = Math.min(hero.maxHp, hero.hp + delta);
  }

  const def = PATH_CATALOG[item.pathId];
  let masteredTitle: string | null = null;
  if (hero.pathItems.length >= 6) {
    hero.pathTitle = def.title;
    masteredTitle = def.title;
  }

  const summary = masteredTitle
    ? `PATH MASTERED! ${hero.name} socketed ${item.name} (6/6 ${def.name}) and earned the title "${masteredTitle}" (+2 Effort & +1 Hero Coin per battle)!`
    : `${hero.name} socketed ${item.name} onto the ${def.name} Path Altar (${hero.pathItems.length}/6)!`;

  return { ok: true, count: hero.pathItems.length, masteredTitle, summary };
}

export function switchHeroPathAndShatter(
  hero: Hero,
  newItem: PathItem
): { ok: true; shatteredCount: number; xpGain: number; dustGain: number; summary: string } {
  const oldItems = hero.pathItems ?? [];
  const oldPathName = hero.activePathId ? PATH_CATALOG[hero.activePathId].name : 'Old Path';

  // Subtract old Path maxHp bonuses cleanly
  for (const old of oldItems) {
    if (old.maxHpBonus) {
      hero.maxHp = Math.max(10, hero.maxHp - old.maxHpBonus);
      hero.hp = Math.min(hero.hp, hero.maxHp);
    }
  }

  const shatteredCount = oldItems.length;
  // Pure Master Edition: shattering old Path relics refunds Cinder Dust (+25/relic) instead of Milestone Feats
  const dustGain = shatteredCount * 25;
  if (dustGain > 0) {
    hero.cinderDust = (hero.cinderDust ?? 0) + dustGain;
  }
  hero.heroCoins = Math.min(1, (hero.heroCoins ?? 0) + 1);

  hero.activePathId = null;
  hero.pathItems = [];
  hero.pathTitle = null;

  socketPathItemOnHero(hero, newItem);
  const newDef = PATH_CATALOG[newItem.pathId];
  const summary = `PATH FORSAKEN! ${hero.name} shattered ${shatteredCount} ${oldPathName} relic(s) to ash (+${dustGain} Cinder Dust & +1 Hero Coin) and began the Path of the ${newDef.name} (1/6: ${newItem.name})!`;

  return { ok: true, shatteredCount, xpGain: 0, dustGain, summary };
}

const VALID_CLASSES: HeroClassId[] = ['WARRIOR', 'RANGER', 'MAGE', 'CLERIC'];
const VALID_ZONES: PlayerZone[] = ['RANGED', 'DEFENSIVE', 'FORWARD'];

function clampInt(n: unknown, min: number, max: number, fallback: number): number {
  const num = typeof n === 'number' && Number.isFinite(n) ? Math.floor(n) : fallback;
  return Math.max(min, Math.min(max, num));
}

/**
 * Validates and sanitizes an imported Hero snapshot (from localStorage or .hero.json)
 * so players keep all legitimate XP, loot, gold, abilities, and Path Relics safely.
 */
export function sanitizeImportedHero(
  raw: unknown,
  ownerPlayerId: string
): { ok: true; hero: Hero } | { ok: false; reason: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: 'Invalid hero data.' };
  }
  const obj = raw as Record<string, unknown>;
  const classId = obj.classId as HeroClassId;
  if (!VALID_CLASSES.includes(classId)) {
    return { ok: false, reason: 'Unknown hero class in saved hero file.' };
  }
  const name =
    typeof obj.name === 'string' && obj.name.trim().length > 0
      ? obj.name.trim().slice(0, 28)
      : classId;

  const rawStats = (obj.stats ?? {}) as Record<string, unknown>;
  const stats: Stats = {
    STR: clampInt(rawStats.STR, -2, 10, 0),
    DEX: clampInt(rawStats.DEX, -2, 10, 0),
    CON: clampInt(rawStats.CON, -2, 10, 0),
    INT: clampInt(rawStats.INT, -2, 10, 0),
    WIS: clampInt(rawStats.WIS, -2, 10, 0),
    CHA: clampInt(rawStats.CHA, -2, 10, 0),
  };

  const rawLevel = clampInt(obj.level, 1, 8, 1);
  const milestonesEarned = clampInt(obj.milestonesEarned, 0, 4, Math.max(0, Math.min(4, Math.floor((rawLevel - 1) / 2))));
  const level = milestonesEarned > 0 ? milestonesEarned * 2 : 1;
  const maxHp = clampInt(obj.maxHp, 10, 40, 10);
  const rawHp = clampInt(obj.hp, 1, maxHp, maxHp);
  const zone: PlayerZone = VALID_ZONES.includes(obj.zone as PlayerZone)
    ? (obj.zone as PlayerZone)
    : classId === 'WARRIOR'
      ? 'DEFENSIVE'
      : 'RANGED';

  const rawAbilities = Array.isArray(obj.abilities) ? (obj.abilities as Ability[]) : [];
  const abilities: Ability[] = rawAbilities.slice(0, 12).map((a) => ({
    ...a,
    cooldownRemaining: 0,
  }));
  if (abilities.length === 0) {
    return { ok: false, reason: 'Saved hero is missing core abilities.' };
  }

  const rawLoot = Array.isArray(obj.loot) ? (obj.loot as LootCard[]) : [];
  const rawBackpack = Array.isArray(obj.backpack) ? (obj.backpack as LootCard[]) : [];

  // Re-hydrate Path Items strictly from PATH_CATALOG by id to preserve integrity
  const rawPathId = obj.activePathId as PathId | null | undefined;
  let activePathId: PathId | null = rawPathId && PATH_CATALOG[rawPathId] ? rawPathId : null;
  const pathItems: PathItem[] = [];
  if (activePathId && Array.isArray(obj.pathItems)) {
    const catalogItems = PATH_CATALOG[activePathId].items;
    const seen = new Set<string>();
    for (const pi of obj.pathItems as Array<{ id?: string }>) {
      if (!pi?.id || seen.has(pi.id)) continue;
      const official = catalogItems.find((c) => c.id === pi.id);
      if (official) {
        seen.add(pi.id);
        pathItems.push({
          ...official,
          grantedAbility: official.grantedAbility ? { ...official.grantedAbility, cooldownRemaining: 0 } : undefined,
        });
      }
    }
    if (pathItems.length === 0) activePathId = null;
  }
  const pathTitle =
    activePathId && pathItems.length >= 6 ? PATH_CATALOG[activePathId].title : null;

  const hero: Hero = {
    id: typeof obj.id === 'string' && obj.id.startsWith('hero_') ? obj.id : uid('hero'),
    name,
    classId,
    portraitId: typeof obj.portraitId === 'string' ? obj.portraitId : undefined,
    ownerPlayerId,
    originalOwnerPlayerId: ownerPlayerId,
    isAiCompanion: false,
    gold: clampInt(obj.gold, 0, 99999, 20),
    zone,
    stats,
    level,
    milestonesEarned,
    xp: clampInt(obj.xp, 0, 10, 0),
    xpToNext: milestonesEarned >= 4 ? 0 : clampInt(obj.xpToNext, 1, 4, milestonesEarned + 1),
    effortBonusLevel: clampInt(obj.effortBonusLevel, 0, 8, 0),
    maxHp,
    hp: rawHp,
    armorBonus: clampInt(obj.armorBonus, 0, 8, 0),
    tempAcBonus: 0,
    heroCoins: clampInt(obj.heroCoins, 0, 1, 1),
    nat20Count: clampInt(obj.nat20Count, 0, 999, 0),
    sanity: clampInt(obj.sanity, 0, 10, 10),
    maxSanity: 10,
    dyingTimer: null,
    isStabilized: false,
    lastMissedAbilityId: null,
    moveRemaining: 1,
    actionRemaining: 1,
    abilities,
    equippedSpellIds: Array.isArray(obj.equippedSpellIds)
      ? obj.equippedSpellIds.filter((s): s is string => typeof s === 'string').slice(0, 10)
      : undefined,
    chosenPerks: Array.isArray(obj.chosenPerks)
      ? obj.chosenPerks.filter((s): s is string => typeof s === 'string').slice(0, 8)
      : undefined,
    potions: Array.isArray(obj.potions) ? (obj.potions as Hero['potions'])!.slice(0, 5) : [],
    utilityRelic: (obj.utilityRelic as Hero['utilityRelic']) ?? undefined,
    ownedRelics: Array.isArray(obj.ownedRelics) ? (obj.ownedRelics as Hero['ownedRelics']) : undefined,
    cinderDust: clampInt(obj.cinderDust, 0, 99999, 0),
    scars: Array.isArray(obj.scars) ? (obj.scars as Hero['scars']) : undefined,
    crackedArmor: Boolean(obj.crackedArmor),
    loot: rawLoot.slice(0, 4).map((l) => ({ ...l })),
    backpack: rawBackpack.slice(0, 12).map((b) => ({ ...b })),
    activePathId,
    pathItems,
    pathTitle,
    ailments: [],
    lastAttempt: null,
  };

  return { ok: true, hero };
}
