import type { Ability, Hero, HeroClassId } from './types.js';

/**
 * 10 Level-Up Mage Spells (Levels 2, 3, 5, 7, 9) — Pure Roll-to-Cast Tiers 1..4
 */
export const MAGE_LEVEL_SPELLS: Ability[] = [
  // Level 2
  {
    id: 'mage_frost_lance',
    name: 'Frost Lance',
    kind: 'RANGED_SPELL',
    stat: 'INT',
    effortDie: 8,
    targetScope: 'ENEMY',
    difficultyOffset: 0,
    bonusDamage: 2,
    appliesExposed: true,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 1,
    unlockLevel: 2,
    description: 'Tier 1 Spell: Piercing shard of ice (d8+2 INT) that Exposes the target & interrupts wind-ups.',
  },
  {
    id: 'mage_mirror_ward',
    name: 'Mirror Ward',
    kind: 'SUPPORT',
    stat: 'INT',
    effortDie: 4,
    targetScope: 'SELF',
    difficultyOffset: -2,
    tempAcSelf: 3,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 1,
    unlockLevel: 2,
    description: 'Tier 1 Spell: Weaves shimmering illusions around you (+3 temp AC this round).',
  },
  // Level 3
  {
    id: 'mage_chain_lightning',
    name: 'Chain Lightning',
    kind: 'RANGED_SPELL',
    stat: 'INT',
    effortDie: 8,
    targetScope: 'ENEMY_LANE',
    difficultyOffset: 0,
    bonusDamage: 2,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 2,
    unlockLevel: 3,
    description: 'Tier 2 Spell (+1 TN): Arcing bolts strike up to 2 enemies in a lane (d8+2 INT).',
  },
  {
    id: 'mage_siphon_hex',
    name: 'Siphon Hex',
    kind: 'RANGED_SPELL',
    stat: 'INT',
    effortDie: 8,
    targetScope: 'ENEMY',
    difficultyOffset: 0,
    bonusDamage: 1,
    selfHeal: 3,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 2,
    unlockLevel: 3,
    description: 'Tier 2 Spell (+1 TN): Drains arcane vitality (d8+1 INT) and restores +3 HP to the caster.',
  },
  // Level 5
  {
    id: 'mage_cinder_nova',
    name: 'Cinder Nova',
    kind: 'RANGED_SPELL',
    stat: 'INT',
    effortDie: 10,
    targetScope: 'ENEMY_LANE',
    difficultyOffset: 0,
    bonusDamage: 3,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 3,
    unlockLevel: 5,
    description: 'Tier 3 Spell (+2 TN): Volcanic detonation scorching up to 2 foes in a lane (d10+3 INT).',
  },
  {
    id: 'mage_astral_lance',
    name: 'Astral Lance',
    kind: 'RANGED_SPELL',
    stat: 'INT',
    effortDie: 12,
    targetScope: 'ENEMY',
    difficultyOffset: 0,
    bonusDamage: 2,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 2,
    unlockLevel: 5,
    description: 'Tier 2 Spell (+1 TN): Concentrated star-beam piercing a single foe (d12+2 INT).',
  },
  // Level 7
  {
    id: 'mage_gravity_well',
    name: 'Gravity Well',
    kind: 'RANGED_SPELL',
    stat: 'INT',
    effortDie: 10,
    targetScope: 'ENEMY_LANE',
    difficultyOffset: 0,
    bonusDamage: 2,
    appliesExposed: true,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 3,
    unlockLevel: 7,
    description: 'Tier 3 Spell (+2 TN): Crushes up to 2 foes in a lane (d10+2 INT) and Exposes them.',
  },
  {
    id: 'mage_arcane_tempest',
    name: 'Arcane Tempest',
    kind: 'RANGED_SPELL',
    stat: 'INT',
    effortDie: 12,
    targetScope: 'ENEMY_LANE',
    difficultyOffset: 0,
    bonusDamage: 3,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 3,
    unlockLevel: 7,
    description: 'Tier 3 Spell (+2 TN): Howling vortex of raw ether tearing across a lane (d12+3 INT).',
  },
  // Level 9
  {
    id: 'mage_solar_cataclysm',
    name: 'Solar Cataclysm',
    kind: 'RANGED_SPELL',
    stat: 'INT',
    effortDie: 12,
    targetScope: 'ENEMY_LANE',
    difficultyOffset: 0,
    bonusDamage: 6,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 4,
    unlockLevel: 9,
    description: 'Tier 4 Masterwork (+3 TN): Calls down a miniature sun across the enemy lane (d12+6 INT).',
  },
  {
    id: 'mage_rift_shatter',
    name: 'Rift Shatter',
    kind: 'RANGED_SPELL',
    stat: 'INT',
    effortDie: 12,
    targetScope: 'ENEMY',
    difficultyOffset: 0,
    bonusDamage: 8,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 4,
    unlockLevel: 9,
    description: 'Tier 4 Masterwork (+3 TN): Unravels reality around one target for devastating damage (d12+8 INT).',
  },
];

/**
 * 10 Level-Up Cleric Prayers (Levels 2, 3, 5, 7, 9) — Pure Roll-to-Cast Tiers 1..4
 */
export const CLERIC_LEVEL_PRAYERS: Ability[] = [
  // Level 2
  {
    id: 'cleric_guiding_bolt',
    name: 'Guiding Bolt',
    kind: 'PRAYER',
    stat: 'WIS',
    effortDie: 8,
    targetScope: 'ENEMY',
    difficultyOffset: 0,
    bonusDamage: 2,
    appliesExposed: true,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 1,
    unlockLevel: 2,
    description: 'Tier 1 Prayer: Radiant lance (d8+2 WIS) that illuminates & Exposes the foe (-3 TN).',
  },
  {
    id: 'cleric_sanctuary_ward',
    name: 'Sanctuary Ward',
    kind: 'SUPPORT',
    stat: 'WIS',
    effortDie: 4,
    targetScope: 'SELF',
    difficultyOffset: -2,
    tempAcSelf: 3,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 1,
    unlockLevel: 2,
    description: 'Tier 1 Prayer: Invokes a Dawn shield (+3 temp AC this round).',
  },
  // Level 3
  {
    id: 'cleric_turn_undead_wave',
    name: 'Turn Undead Wave',
    kind: 'PRAYER',
    stat: 'WIS',
    effortDie: 8,
    targetScope: 'ENEMY_LANE',
    difficultyOffset: 0,
    bonusDamage: 3,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 2,
    unlockLevel: 3,
    description: 'Tier 2 Prayer (+1 TN): Sweeping Dawn wave hitting up to 2 foes in a lane (d8+3 WIS; lethal vs Undead).',
  },
  {
    id: 'cleric_dawnfire_pillar',
    name: 'Dawnfire Pillar',
    kind: 'PRAYER',
    stat: 'WIS',
    effortDie: 10,
    targetScope: 'ENEMY',
    difficultyOffset: 0,
    bonusDamage: 2,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 2,
    unlockLevel: 3,
    description: 'Tier 2 Prayer (+1 TN): Calls a column of golden fire onto one foe (d10+2 WIS).',
  },
  // Level 5
  {
    id: 'cleric_mass_mend',
    name: 'Mass Mend',
    kind: 'HEAL_PRAYER',
    stat: 'WIS',
    effortDie: 6,
    targetScope: 'ALL_ALLIES',
    difficultyOffset: -1,
    bonusDamage: 2,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 3,
    unlockLevel: 5,
    description: 'Tier 3 Prayer (+2 TN): Warm light restores d6+WIS+2 HP to EVERY living ally & revives downed heroes!',
  },
  {
    id: 'cleric_smite_wicked',
    name: 'Smite the Wicked',
    kind: 'PRAYER',
    stat: 'WIS',
    effortDie: 12,
    targetScope: 'ENEMY',
    difficultyOffset: 0,
    bonusDamage: 2,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 2,
    unlockLevel: 5,
    description: 'Tier 2 Prayer (+1 TN): Searing divine verdict striking one foe (d12+2 WIS).',
  },
  // Level 7
  {
    id: 'cleric_aegis_of_solis',
    name: 'Aegis of Solis',
    kind: 'HEAL_PRAYER',
    stat: 'WIS',
    effortDie: 10,
    targetScope: 'ALLY',
    difficultyOffset: -2,
    bonusDamage: 3,
    cleansesAilments: true,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 3,
    unlockLevel: 7,
    description: 'Tier 3 Prayer (+2 TN): Restores d10+WIS+3 HP to an ally, revives Downed heroes, and cleanses all Ailments.',
  },
  {
    id: 'cleric_judgment_of_ash',
    name: 'Judgment of Ash',
    kind: 'PRAYER',
    stat: 'WIS',
    effortDie: 12,
    targetScope: 'ENEMY_LANE',
    difficultyOffset: 0,
    bonusDamage: 3,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 3,
    unlockLevel: 7,
    description: 'Tier 3 Prayer (+2 TN): Radiant thunderbolts smite up to 2 foes in a lane (d12+3 WIS).',
  },
  // Level 9
  {
    id: 'cleric_sunburst_revival',
    name: 'Sunburst Revival',
    kind: 'HEAL_PRAYER',
    stat: 'WIS',
    effortDie: 10,
    targetScope: 'ALL_ALLIES',
    difficultyOffset: -1,
    bonusDamage: 2,
    cleansesAilments: true,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 4,
    unlockLevel: 9,
    description: 'Tier 4 Masterwork (+3 TN): Blazing Dawn heals/revives EVERY ally for d10+WIS+2 HP & cleanses Ailments!',
  },
  {
    id: 'cleric_miracle_of_dawn',
    name: 'Miracle of the Dawn',
    kind: 'PRAYER',
    stat: 'WIS',
    effortDie: 12,
    targetScope: 'ENEMY',
    difficultyOffset: 0,
    bonusDamage: 7,
    selfHeal: 4,
    cooldownMax: 0,
    cooldownRemaining: 0,
    spellTier: 4,
    unlockLevel: 9,
    description: 'Tier 4 Masterwork (+3 TN): Shattering radiant judgment (d12+7 WIS) that also restores +4 HP to you.',
  },
];

export const MAGE_FALLBACK_STRIKE: Ability = {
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
};

/** Returns true if this ability uses the Shadowdark-style Roll-to-Cast check (fail = lost until Rest). */
export function isRollToCastAbility(ability: Ability): boolean {
  if (ability.isFallback) return false;
  if (ability.spellTier !== undefined) return true;
  return (
    ability.kind === 'RANGED_SPELL' ||
    ability.kind === 'PRAYER' ||
    ability.kind === 'HEAL_PRAYER'
  );
}

/** Returns the effective Spell Tier (1..4) for a Roll-to-Cast ability, or null for non-magic abilities. */
export function getAbilitySpellTier(ability: Ability): 1 | 2 | 3 | 4 | null {
  if (!isRollToCastAbility(ability)) return null;
  return ability.spellTier ?? 1;
}

/** Returns all class level-up spells/prayers unlocked at or below `level`. */
export function getUnlockedClassSpells(classId: HeroClassId, level: number): Ability[] {
  const catalog =
    classId === 'MAGE'
      ? MAGE_LEVEL_SPELLS
      : classId === 'CLERIC'
        ? CLERIC_LEVEL_PRAYERS
        : [];
  return catalog.filter((s) => (s.unlockLevel ?? 1) <= level).map((s) => ({ ...s }));
}

/** Returns upcoming class spells/prayers that will unlock at future levels. */
export function getUpcomingClassSpells(classId: HeroClassId, level: number): Ability[] {
  const catalog =
    classId === 'MAGE'
      ? MAGE_LEVEL_SPELLS
      : classId === 'CLERIC'
        ? CLERIC_LEVEL_PRAYERS
        : [];
  return catalog.filter((s) => (s.unlockLevel ?? 1) > level);
}

export const MAX_EQUIPPED_SLOTS = 10;
export const MAX_CARRIED_SLOTS = 10;

export interface HeroSlotUsage {
  equippedUsed: number;
  equippedMax: number;
  carriedUsed: number;
  carriedMax: number;
  equippedGearCount: number;
  equippedSpellCount: number;
  equippedUtilityCount: number;
  carriedGearCount: number;
  carriedSpellCount: number;
  spellScholarFree: boolean;
}

/** True if Mage has unlocked Spell Scholar Mastery (20+ Nat 20s): INT spells take 0 Equipped Slots (p. 42). */
export function hasSpellScholarMastery(hero: Hero): boolean {
  return hero.classId === 'MAGE' && (hero.nat20Count ?? 0) >= 20;
}

/**
 * Computes ICRPG Master Edition 10 Equipped + 10 Carried slot usage (pp. 29, 47).
 * - Equipped slots: worn loot + equipped path items + utility relic (1) + potion pouch (1 if any) + prepared spells (0 for Mage w/ Spell Scholar).
 * - Carried slots: backpack items + stowed (un-prepared) spells/prayers.
 */
export function getHeroSlotUsage(hero: Hero): HeroSlotUsage {
  const spellScholarFree = hasSpellScholarMastery(hero);
  const magicAbilities = hero.abilities.filter((a) => isRollToCastAbility(a));
  const equippedIds = new Set(
    hero.equippedSpellIds ?? magicAbilities.map((a) => a.id)
  );
  const equippedSpells = magicAbilities.filter((a) => equippedIds.has(a.id));
  const carriedSpells = magicAbilities.filter((a) => !equippedIds.has(a.id));

  const equippedGearCount = hero.loot.length + (hero.pathItems?.length ?? 0);
  const equippedUtilityCount =
    (hero.utilityRelic ? 1 : 0) + ((hero.potions?.length ?? 0) > 0 ? 1 : 0);
  // Mage Mastery (Spell Scholar): grants +2 free Equipped Spell Slots (bounded instead of unlimited 0-slot)
  const freeSpellSlots = spellScholarFree ? 2 : 0;
  const equippedSpellCount = Math.max(0, equippedSpells.length - freeSpellSlots);
  const equippedUsed = equippedGearCount + equippedUtilityCount + equippedSpellCount;

  const carriedGearCount = hero.backpack.length;
  const carriedSpellCount = carriedSpells.length;
  const carriedUsed = carriedGearCount + carriedSpellCount;
  const extraCarriedSlots = hero.loot.reduce((s, item) => s + (item.extraSlots ?? 0), 0);

  return {
    equippedUsed,
    equippedMax: MAX_EQUIPPED_SLOTS,
    carriedUsed,
    carriedMax: MAX_CARRIED_SLOTS + extraCarriedSlots,
    equippedGearCount,
    equippedSpellCount,
    equippedUtilityCount,
    carriedGearCount,
    carriedSpellCount,
    spellScholarFree,
  };
}

/** Returns true if a spell/prayer is currently prepared in the hero's 10 Equipped Slots (non-magic & item-granted abilities are always usable). */
export function isSpellEquipped(hero: Hero, ability: Ability): boolean {
  if (!isRollToCastAbility(ability)) return true;
  // Abilities granted by equipped Loot or Path Altar items are already occupying that item's Equipped Slot!
  const isNativeAbility = hero.abilities.some((a) => a.id === ability.id);
  if (!isNativeAbility) return true;
  if (!hero.equippedSpellIds) return true;
  return hero.equippedSpellIds.includes(ability.id);
}

/** Toggles a known spell/prayer between Equipped (10 slots) and Carried (10 slots). */
export function toggleHeroEquippedSpell(
  hero: Hero,
  abilityId: string
): { ok: true; equipped: boolean; abilityName: string } | { ok: false; reason: string } {
  const ability = hero.abilities.find((a) => a.id === abilityId);
  if (!ability || !isRollToCastAbility(ability)) {
    return { ok: false, reason: 'That ability is not a swappable Spell or Prayer.' };
  }
  if (!hero.equippedSpellIds) {
    hero.equippedSpellIds = hero.abilities.filter((a) => isRollToCastAbility(a)).map((a) => a.id);
  }
  const idx = hero.equippedSpellIds.indexOf(abilityId);
  const usage = getHeroSlotUsage(hero);
  if (idx >= 0) {
    if (usage.carriedUsed >= usage.carriedMax) {
      return { ok: false, reason: `Carried pack is full (${usage.carriedUsed}/${usage.carriedMax}). Drop or sell an item first.` };
    }
    hero.equippedSpellIds.splice(idx, 1);
    return { ok: true, equipped: false, abilityName: ability.name };
  } else {
    const currentlyPreparedCount = hero.abilities.filter(
      (a) => isRollToCastAbility(a) && hero.equippedSpellIds!.includes(a.id)
    ).length;
    const slotCost = usage.spellScholarFree && currentlyPreparedCount < 2 ? 0 : 1;
    if (usage.equippedUsed + slotCost > MAX_EQUIPPED_SLOTS) {
      return {
        ok: false,
        reason: `Equipped slots full (${usage.equippedUsed}/${MAX_EQUIPPED_SLOTS}). Stow a piece of gear or another spell first!`,
      };
    }
    hero.equippedSpellIds.push(abilityId);
    return { ok: true, equipped: true, abilityName: ability.name };
  }
}

/**
 * Ensures a hero's `abilities` array includes all spells/prayers unlocked for their Milestone Tier,
 * initializes `equippedSpellIds` within the 10-slot cap, and clears legacy `lostSpells`.
 */
export function syncHeroSpellbook(hero: Hero): string[] {
  const learned: string[] = [];
  hero.lostSpells = [];

  for (const ab of hero.abilities) {
    if (isRollToCastAbility(ab)) {
      ab.cooldownMax = 0;
      ab.cooldownRemaining = 0;
      if (ab.id === 'ember_storm' && !ab.spellTier) ab.spellTier = 2;
      else if (!ab.spellTier) ab.spellTier = 1;
    }
    if (ab.id === 'sanctified_mace') {
      ab.isFallback = true;
    }
  }

  if (hero.classId === 'MAGE' && !hero.abilities.some((a) => a.id === MAGE_FALLBACK_STRIKE.id)) {
    hero.abilities.push({ ...MAGE_FALLBACK_STRIKE });
  }

  if (!hero.equippedSpellIds) {
    hero.equippedSpellIds = hero.abilities.filter((a) => isRollToCastAbility(a)).map((a) => a.id);
  }

  // Map Milestone Tier (0..4) cleanly to spell unlock tiers (0->Lv1, 1->Lv2, 2->Lv4, 3->Lv7, 4->Lv9)
  const milestones = hero.milestonesEarned ?? Math.max(0, Math.min(4, Math.floor(((hero.level ?? 1) - 1) / 2)));
  const effectiveUnlockLevel =
    milestones === 0 ? 1 : milestones === 1 ? 2 : milestones === 2 ? 4 : milestones === 3 ? 7 : 9;
  const effectiveLevel = Math.max(hero.level ?? 1, effectiveUnlockLevel);

  const unlocked = getUnlockedClassSpells(hero.classId, effectiveLevel);
  for (const spell of unlocked) {
    if (!hero.abilities.some((a) => a.id === spell.id)) {
      hero.abilities.push({ ...spell });
      learned.push(spell.name);
      // Auto-equip if there is room in the 10 Equipped Slots; otherwise stows in Carried!
      const usage = getHeroSlotUsage(hero);
      const curPrepared = hero.abilities.filter(
        (a) => isRollToCastAbility(a) && hero.equippedSpellIds!.includes(a.id)
      ).length;
      const slotCost = usage.spellScholarFree && curPrepared < 2 ? 0 : 1;
      if (usage.equippedUsed + slotCost <= MAX_EQUIPPED_SLOTS) {
        hero.equippedSpellIds.push(spell.id);
      }
    }
  }

  // Enforce strict 10-Equipped cap on any hero (auto-stow excess prepared spells into Carried)
  let check = getHeroSlotUsage(hero);
  while (check.equippedUsed > MAX_EQUIPPED_SLOTS && hero.equippedSpellIds.length > 0) {
    hero.equippedSpellIds.pop();
    check = getHeroSlotUsage(hero);
  }
  return learned;
}

/**
 * Legacy no-op cleanup: ICRPG Master Edition uses 10 Equipped + 10 Carried slots instead of Roll-to-Cast lockout.
 */
export function restoreHeroSpells(
  heroes: Hero[],
  _maxPerHero?: number,
  _rng: () => number = Math.random
): number {
  let totalRestored = 0;
  for (const h of heroes) {
    if (h.isDead) continue;
    if (h.lostSpells && h.lostSpells.length > 0) {
      totalRestored += h.lostSpells.length;
      h.lostSpells = [];
    }
  }
  return totalRestored;
}

export interface MercurialMishapResult {
  id: string;
  title: string;
  summary: string;
}

/**
 * ICRPG Master Edition (p. 320): 6-entry Mercurial Mishaps table triggered ONLY on a Natural 1 spell/prayer cast.
 * Memorable wild-magic drama around the table — never triggers on normal misses!
 */
export function rollMercurialMishap(
  hero: Hero,
  heroes: Hero[],
  enemies: Array<{ hp: number; zone?: string }>,
  rng: () => number = Math.random
): MercurialMishapResult {
  const roll = Math.floor(rng() * 6);
  switch (roll) {
    case 0: {
      const recoil = hero.hp > 2 ? 2 : hero.hp > 1 ? 1 : 0;
      hero.hp = Math.max(1, hero.hp - recoil);
      return {
        id: 'arcane_feedback',
        title: 'Arcane Feedback',
        summary: `💥 MERCURIAL MISHAP (Arcane Feedback): Spell sparks backfire for −${recoil} HP!`,
      };
    }
    case 1: {
      const recoil = hero.hp > 1 ? 1 : 0;
      hero.hp = Math.max(1, hero.hp - recoil);
      let scorched = 0;
      if (hero.zone === 'FORWARD') {
        for (const e of enemies) {
          if (e.hp > 0 && e.zone === 'ENEMY_FRONTLINE') {
            e.hp = Math.max(0, e.hp - 2);
            scorched += 1;
          }
        }
      }
      return {
        id: 'wild_spark',
        title: 'Wild Spark',
        summary: `🔥 MERCURIAL MISHAP (Wild Spark): Wild embers singe ${hero.name} (−${recoil} HP)${scorched > 0 ? ` and scorch ${scorched} frontline foe(s) for 2 DMG` : ''}!`,
      };
    }
    case 2: {
      const prevZone = hero.zone;
      const nextZone = prevZone === 'RANGED' ? 'DEFENSIVE' : prevZone === 'FORWARD' ? 'DEFENSIVE' : 'RANGED';
      hero.zone = nextZone;
      return {
        id: 'dimensional_blink',
        title: 'Dimensional Blink',
        summary: `🌀 MERCURIAL MISHAP (Dimensional Blink): A rift shunts ${hero.name} from ${prevZone} → ${nextZone}!`,
      };
    }
    case 3: {
      hero.tempAcBonus = (hero.tempAcBonus ?? 0) - 1;
      return {
        id: 'mana_static',
        title: 'Mana Static',
        summary: `⚡ MERCURIAL MISHAP (Mana Static): Crackling recoil leaves ${hero.name} off-balance (−1 AC until next turn)!`,
      };
    }
    case 4: {
      const livingAllies = heroes
        .filter((h) => !h.isDead && h.hp > 0 && h.hp < h.maxHp)
        .sort((a, b) => a.hp - b.hp);
      const lucky = livingAllies[0];
      if (lucky) {
        const before = lucky.hp;
        lucky.hp = Math.min(lucky.maxHp, lucky.hp + 3);
        return {
          id: 'stray_blessing',
          title: 'Stray Blessing',
          summary: `✨ MERCURIAL MISHAP (Stray Blessing): Wild magic arcs sideways, healing ${lucky.name} for +${lucky.hp - before} HP!`,
        };
      }
      return {
        id: 'stray_blessing',
        title: 'Stray Blessing',
        summary: `✨ MERCURIAL MISHAP (Stray Blessing): Harmless golden sparks rain across the table!`,
      };
    }
    default: {
      hero.lastMissedAbilityId = null;
      return {
        id: 'arcane_tremor',
        title: 'Arcane Tremor',
        summary: `🌫 MERCURIAL MISHAP (Arcane Tremor): Concentration shatters — no EASY Retry on next cast!`,
      };
    }
  }
}
