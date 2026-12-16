import type { Hero, HeroClassId, OverlandState, StatKey } from './types.js';

export const MILESTONE_LEVELS = [2, 4, 6, 8, 10] as const;
export type MilestoneLevel = (typeof MILESTONE_LEVELS)[number];

export interface ClassPerkDef {
  id: string;
  classId: HeroClassId;
  milestoneLevel: MilestoneLevel;
  name: string;
  icon: string;
  summary: string;
  acBonus?: number;
  maxHpBonus?: number;
  meleeAtkBonus?: number;
  ballisticAtkBonus?: number;
  magicAtkBonus?: number;
  effortBonus?: number;
  healBonus?: number;
  lifestealBonus?: number;
  critThreshold?: number;
  executionerDmg?: number;
  forwardDmgBonus?: number;
  rangedDmgBonus?: number;
  defensiveAcBonus?: number;
  statBonus?: Partial<Record<StatKey, number>>;
}

export const CLASS_PERKS: ClassPerkDef[] = [
  // ===== WARRIOR (15 Perks across Lv 2, 4, 6, 8, 10) =====
  {
    id: 'war_2_bulwark',
    classId: 'WARRIOR',
    milestoneLevel: 2,
    name: 'Iron Bulwark',
    icon: '🛡️',
    summary: '+1 extra AC in Defensive & +3 Max HP',
    defensiveAcBonus: 1,
    maxHpBonus: 3,
  },
  {
    id: 'war_2_vanguard',
    classId: 'WARRIOR',
    milestoneLevel: 2,
    name: 'Vanguard Cleave',
    icon: '⚔️',
    summary: '+2 Melee DMG while fighting in Forward',
    forwardDmgBonus: 2,
  },
  {
    id: 'war_2_executioner',
    classId: 'WARRIOR',
    milestoneLevel: 2,
    name: 'Executioner’s Edge',
    icon: '🩸',
    summary: '+2 DMG against Wounded (≤50% HP) or Exposed foes',
    executionerDmg: 2,
  },
  {
    id: 'war_4_steel_master',
    classId: 'WARRIOR',
    milestoneLevel: 4,
    name: 'Blade Master',
    icon: '🗡️',
    summary: '+1 Melee Atk & +1 Effort',
    meleeAtkBonus: 1,
    effortBonus: 1,
  },
  {
    id: 'war_4_juggernaut',
    classId: 'WARRIOR',
    milestoneLevel: 4,
    name: 'Juggernaut Plate',
    icon: '🏰',
    summary: '+1 AC, +5 Max HP & +1 CON',
    acBonus: 1,
    maxHpBonus: 5,
    statBonus: { CON: 1 },
  },
  {
    id: 'war_4_blood_oath',
    classId: 'WARRIOR',
    milestoneLevel: 4,
    name: 'Blood-Oath Drinker',
    icon: '🍷',
    summary: 'Lifesteal +1 HP on every hit & +1 STR',
    lifestealBonus: 1,
    statBonus: { STR: 1 },
  },
  {
    id: 'war_6_keen_edge',
    classId: 'WARRIOR',
    milestoneLevel: 6,
    name: 'Keen Champion',
    icon: '✨',
    summary: 'Critical Hits on 19–20 & +1 Melee Atk',
    critThreshold: 19,
    meleeAtkBonus: 1,
  },
  {
    id: 'war_6_shield_wall',
    classId: 'WARRIOR',
    milestoneLevel: 6,
    name: 'Unbreakable Line',
    icon: '🧱',
    summary: '+2 AC in Defensive & +6 Max HP',
    defensiveAcBonus: 2,
    maxHpBonus: 6,
  },
  {
    id: 'war_6_berserker',
    classId: 'WARRIOR',
    milestoneLevel: 6,
    name: 'Relentless Fury',
    icon: '🔥',
    summary: '+3 DMG in Forward & +1 Effort',
    forwardDmgBonus: 3,
    effortBonus: 1,
  },
  {
    id: 'war_8_titan',
    classId: 'WARRIOR',
    milestoneLevel: 8,
    name: 'Titan’s Grip',
    icon: '🪓',
    summary: '+2 STR & +2 Effort',
    statBonus: { STR: 2 },
    effortBonus: 2,
  },
  {
    id: 'war_8_reaper',
    classId: 'WARRIOR',
    milestoneLevel: 8,
    name: 'Crimson Reaper',
    icon: '💀',
    summary: '+3 DMG vs Wounded/Exposed & Lifesteal +1',
    executionerDmg: 3,
    lifestealBonus: 1,
  },
  {
    id: 'war_8_bastion',
    classId: 'WARRIOR',
    milestoneLevel: 8,
    name: 'Wick Bastion',
    icon: '👑',
    summary: '+2 AC & +8 Max HP',
    acBonus: 2,
    maxHpBonus: 8,
  },
  {
    id: 'war_10_warlord',
    classId: 'WARRIOR',
    milestoneLevel: 10,
    name: 'Sun-Crown Warlord',
    icon: '☀️',
    summary: '+2 Melee Atk, +2 Effort & +6 Max HP',
    meleeAtkBonus: 2,
    effortBonus: 2,
    maxHpBonus: 6,
  },
  {
    id: 'war_10_immortal',
    classId: 'WARRIOR',
    milestoneLevel: 10,
    name: 'Immortal Sentinel',
    icon: '🛡️',
    summary: '+2 AC, +12 Max HP & Lifesteal +2',
    acBonus: 2,
    maxHpBonus: 12,
    lifestealBonus: 2,
  },
  {
    id: 'war_10_slayer',
    classId: 'WARRIOR',
    milestoneLevel: 10,
    name: 'Colossus Slayer',
    icon: '⚡',
    summary: '+4 DMG vs Wounded/Exposed & Crit 19–20',
    executionerDmg: 4,
    critThreshold: 19,
  },

  // ===== RANGER (15 Perks across Lv 2, 4, 6, 8, 10) =====
  {
    id: 'rng_2_eagle_eye',
    classId: 'RANGER',
    milestoneLevel: 2,
    name: 'Eagle Eye',
    icon: '🦅',
    summary: '+1 Ballistic Atk & +1 Ranged DMG',
    ballisticAtkBonus: 1,
    rangedDmgBonus: 1,
  },
  {
    id: 'rng_2_predator',
    classId: 'RANGER',
    milestoneLevel: 2,
    name: 'Predator’s Mark',
    icon: '🎯',
    summary: '+2 DMG against Wounded (≤50% HP) or Exposed foes',
    executionerDmg: 2,
  },
  {
    id: 'rng_2_skirmisher',
    classId: 'RANGER',
    milestoneLevel: 2,
    name: 'Skirmisher’s Stride',
    icon: '🍃',
    summary: '+1 AC & +3 Max HP',
    acBonus: 1,
    maxHpBonus: 3,
  },
  {
    id: 'rng_4_piercing',
    classId: 'RANGER',
    milestoneLevel: 4,
    name: 'Bodkin Quiver',
    icon: '🏹',
    summary: '+2 Ranged DMG & +1 DEX',
    rangedDmgBonus: 2,
    statBonus: { DEX: 1 },
  },
  {
    id: 'rng_4_stalker',
    classId: 'RANGER',
    milestoneLevel: 4,
    name: 'Mire-Stalker',
    icon: '🐺',
    summary: '+1 Ballistic Atk & +1 Effort',
    ballisticAtkBonus: 1,
    effortBonus: 1,
  },
  {
    id: 'rng_4_leech_barb',
    classId: 'RANGER',
    milestoneLevel: 4,
    name: 'Thorn-Siphon Arrows',
    icon: '🌿',
    summary: 'Lifesteal +1 HP on hit & +4 Max HP',
    lifestealBonus: 1,
    maxHpBonus: 4,
  },
  {
    id: 'rng_6_deadeye',
    classId: 'RANGER',
    milestoneLevel: 6,
    name: 'True Deadeye',
    icon: '✨',
    summary: 'Critical Hits on 19–20 & +1 Ballistic Atk',
    critThreshold: 19,
    ballisticAtkBonus: 1,
  },
  {
    id: 'rng_6_ambusher',
    classId: 'RANGER',
    milestoneLevel: 6,
    name: 'Heart-Seeker',
    icon: '💘',
    summary: '+3 DMG vs Wounded/Exposed & +1 DEX',
    executionerDmg: 3,
    statBonus: { DEX: 1 },
  },
  {
    id: 'rng_6_warden_cloak',
    classId: 'RANGER',
    milestoneLevel: 6,
    name: 'Sylvan Cloak',
    icon: '🌲',
    summary: '+2 AC & +5 Max HP',
    acBonus: 2,
    maxHpBonus: 5,
  },
  {
    id: 'rng_8_windrunner',
    classId: 'RANGER',
    milestoneLevel: 8,
    name: 'Gale-String Master',
    icon: '💨',
    summary: '+2 DEX & +2 Ranged DMG',
    statBonus: { DEX: 2 },
    rangedDmgBonus: 2,
  },
  {
    id: 'rng_8_apex',
    classId: 'RANGER',
    milestoneLevel: 8,
    name: 'Apex Tracker',
    icon: '🐾',
    summary: '+2 Effort & +1 Ballistic Atk',
    effortBonus: 2,
    ballisticAtkBonus: 1,
  },
  {
    id: 'rng_8_shadow_vamp',
    classId: 'RANGER',
    milestoneLevel: 8,
    name: 'Night-Hunt Instinct',
    icon: '🌙',
    summary: 'Lifesteal +1, +1 AC & +6 Max HP',
    lifestealBonus: 1,
    acBonus: 1,
    maxHpBonus: 6,
  },
  {
    id: 'rng_10_starbow',
    classId: 'RANGER',
    milestoneLevel: 10,
    name: 'Starlit Marksman',
    icon: '🌟',
    summary: '+2 Ballistic Atk, +3 Ranged DMG & Crit 19–20',
    ballisticAtkBonus: 2,
    rangedDmgBonus: 3,
    critThreshold: 19,
  },
  {
    id: 'rng_10_phantom',
    classId: 'RANGER',
    milestoneLevel: 10,
    name: 'Phantom Strider',
    icon: '👻',
    summary: '+2 AC, +8 Max HP & Lifesteal +2',
    acBonus: 2,
    maxHpBonus: 8,
    lifestealBonus: 2,
  },
  {
    id: 'rng_10_finisher',
    classId: 'RANGER',
    milestoneLevel: 10,
    name: 'Wyrm-Piercer',
    icon: '🐉',
    summary: '+4 DMG vs Wounded/Exposed & +2 Effort',
    executionerDmg: 4,
    effortBonus: 2,
  },

  // ===== MAGE (15 Perks across Lv 2, 4, 6, 8, 10) =====
  {
    id: 'mag_2_spellweave',
    classId: 'MAGE',
    milestoneLevel: 2,
    name: 'Spellweave Focus',
    icon: '🔮',
    summary: '+1 Magic Atk & +1 Effort',
    magicAtkBonus: 1,
    effortBonus: 1,
  },
  {
    id: 'mag_2_aegis',
    classId: 'MAGE',
    milestoneLevel: 2,
    name: 'Aegis Ward',
    icon: '🛡️',
    summary: '+1 AC & +4 Max HP',
    acBonus: 1,
    maxHpBonus: 4,
  },
  {
    id: 'mag_2_shatter',
    classId: 'MAGE',
    milestoneLevel: 2,
    name: 'Shatter Spark',
    icon: '⚡',
    summary: '+3 DMG against Wounded (≤50% HP) or Exposed foes',
    executionerDmg: 3,
  },
  {
    id: 'mag_4_pyromancy',
    classId: 'MAGE',
    milestoneLevel: 4,
    name: 'Cinder Conduit',
    icon: '🔥',
    summary: '+2 Ranged Spell DMG & +1 INT',
    rangedDmgBonus: 2,
    statBonus: { INT: 1 },
  },
  {
    id: 'mag_4_siphon',
    classId: 'MAGE',
    milestoneLevel: 4,
    name: 'Aether Siphon',
    icon: '💜',
    summary: 'Lifesteal +1 HP on hit & +1 Magic Atk',
    lifestealBonus: 1,
    magicAtkBonus: 1,
  },
  {
    id: 'mag_4_runeskin',
    classId: 'MAGE',
    milestoneLevel: 4,
    name: 'Runeskin Mantle',
    icon: '📜',
    summary: '+1 AC, +5 Max HP & +1 CON',
    acBonus: 1,
    maxHpBonus: 5,
    statBonus: { CON: 1 },
  },
  {
    id: 'mag_6_overcharge',
    classId: 'MAGE',
    milestoneLevel: 6,
    name: 'Arcane Overcharge',
    icon: '✨',
    summary: 'Critical Hits on 19–20 & +1 Effort',
    critThreshold: 19,
    effortBonus: 1,
  },
  {
    id: 'mag_6_archivist',
    classId: 'MAGE',
    milestoneLevel: 6,
    name: 'Starlit Archivist',
    icon: '📖',
    summary: '+2 Magic Atk & +1 INT',
    magicAtkBonus: 2,
    statBonus: { INT: 1 },
  },
  {
    id: 'mag_6_frost_barrier',
    classId: 'MAGE',
    milestoneLevel: 6,
    name: 'Glacial Mirror',
    icon: '❄️',
    summary: '+2 AC & +6 Max HP',
    acBonus: 2,
    maxHpBonus: 6,
  },
  {
    id: 'mag_8_cataclysm',
    classId: 'MAGE',
    milestoneLevel: 8,
    name: 'Cataclysm Weaver',
    icon: '☄️',
    summary: '+2 INT & +2 Effort',
    statBonus: { INT: 2 },
    effortBonus: 2,
  },
  {
    id: 'mag_8_void_leech',
    classId: 'MAGE',
    milestoneLevel: 8,
    name: 'Soul-Ember Drain',
    icon: '🌑',
    summary: 'Lifesteal +2 HP on hit & +2 Ranged DMG',
    lifestealBonus: 2,
    rangedDmgBonus: 2,
  },
  {
    id: 'mag_8_sun_nova',
    classId: 'MAGE',
    milestoneLevel: 8,
    name: 'Solar Execution',
    icon: '☀️',
    summary: '+4 DMG vs Wounded/Exposed & +1 Magic Atk',
    executionerDmg: 4,
    magicAtkBonus: 1,
  },
  {
    id: 'mag_10_archmage',
    classId: 'MAGE',
    milestoneLevel: 10,
    name: 'Archmage of the Crown',
    icon: '👑',
    summary: '+2 Magic Atk, +3 Effort & Crit 19–20',
    magicAtkBonus: 2,
    effortBonus: 3,
    critThreshold: 19,
  },
  {
    id: 'mag_10_astral',
    classId: 'MAGE',
    milestoneLevel: 10,
    name: 'Astral Citadel',
    icon: '🌌',
    summary: '+2 AC, +10 Max HP & Lifesteal +2',
    acBonus: 2,
    maxHpBonus: 10,
    lifestealBonus: 2,
  },
  {
    id: 'mag_10_cinder_lord',
    classId: 'MAGE',
    milestoneLevel: 10,
    name: 'Ember Sovereign',
    icon: '🔥',
    summary: '+4 Ranged DMG & +2 INT',
    rangedDmgBonus: 4,
    statBonus: { INT: 2 },
  },

  // ===== CLERIC (15 Perks across Lv 2, 4, 6, 8, 10) =====
  {
    id: 'clr_2_mercy',
    classId: 'CLERIC',
    milestoneLevel: 2,
    name: 'Beacon of Mercy',
    icon: '✨',
    summary: '+2 Healing Prayer & +1 WIS',
    healBonus: 2,
    statBonus: { WIS: 1 },
  },
  {
    id: 'clr_2_dawn_mace',
    classId: 'CLERIC',
    milestoneLevel: 2,
    name: 'Dawnbreaker Mace',
    icon: '🔨',
    summary: '+1 Melee Atk & +2 Effort',
    meleeAtkBonus: 1,
    effortBonus: 2,
  },
  {
    id: 'clr_2_sun_aegis',
    classId: 'CLERIC',
    milestoneLevel: 2,
    name: 'Aegis of the Sun',
    icon: '🛡️',
    summary: '+1 AC & +4 Max HP',
    acBonus: 1,
    maxHpBonus: 4,
  },
  {
    id: 'clr_4_radiant_vow',
    classId: 'CLERIC',
    milestoneLevel: 4,
    name: 'Radiant Vow',
    icon: '☀️',
    summary: '+2 Healing Prayer & +4 Max HP',
    healBonus: 2,
    maxHpBonus: 4,
  },
  {
    id: 'clr_4_inquisitor',
    classId: 'CLERIC',
    milestoneLevel: 4,
    name: 'Witch-Bane Smite',
    icon: '⚡',
    summary: '+2 DMG vs Wounded/Exposed & +1 Magic Atk',
    executionerDmg: 2,
    magicAtkBonus: 1,
  },
  {
    id: 'clr_4_templar',
    classId: 'CLERIC',
    milestoneLevel: 4,
    name: 'Templar Bulwark',
    icon: '🏰',
    summary: '+1 AC in Defensive & +1 CON',
    defensiveAcBonus: 1,
    statBonus: { CON: 1 },
  },
  {
    id: 'clr_6_sanctuary',
    classId: 'CLERIC',
    milestoneLevel: 6,
    name: 'Living Sanctuary',
    icon: '🕯️',
    summary: '+3 Healing Prayer & +1 AC',
    healBonus: 3,
    acBonus: 1,
  },
  {
    id: 'clr_6_judgement',
    classId: 'CLERIC',
    milestoneLevel: 6,
    name: 'Solar Judgement',
    icon: '🌟',
    summary: 'Critical Hits on 19–20 & +1 Effort',
    critThreshold: 19,
    effortBonus: 1,
  },
  {
    id: 'clr_6_martyr',
    classId: 'CLERIC',
    milestoneLevel: 6,
    name: 'Martyr’s Vitality',
    icon: '❤️',
    summary: 'Lifesteal +1 HP on hit & +6 Max HP',
    lifestealBonus: 1,
    maxHpBonus: 6,
  },
  {
    id: 'clr_8_arch_confessor',
    classId: 'CLERIC',
    milestoneLevel: 8,
    name: 'Dawn Arch-Confessor',
    icon: '📖',
    summary: '+2 WIS & +3 Healing Prayer',
    statBonus: { WIS: 2 },
    healBonus: 3,
  },
  {
    id: 'clr_8_crusader',
    classId: 'CLERIC',
    milestoneLevel: 8,
    name: 'Crusader of Wick',
    icon: '⚔️',
    summary: '+2 Forward DMG, +1 Melee Atk & +6 Max HP',
    forwardDmgBonus: 2,
    meleeAtkBonus: 1,
    maxHpBonus: 6,
  },
  {
    id: 'clr_8_sun_bastion',
    classId: 'CLERIC',
    milestoneLevel: 8,
    name: 'Sun-Ward Bastion',
    icon: '🛡️',
    summary: '+2 AC & +8 Max HP',
    acBonus: 2,
    maxHpBonus: 8,
  },
  {
    id: 'clr_10_seraph',
    classId: 'CLERIC',
    milestoneLevel: 10,
    name: 'Herald of the Dawn',
    icon: '☀️',
    summary: '+4 Healing Prayer, +2 WIS & +8 Max HP',
    healBonus: 4,
    statBonus: { WIS: 2 },
    maxHpBonus: 8,
  },
  {
    id: 'clr_10_wrath',
    classId: 'CLERIC',
    milestoneLevel: 10,
    name: 'Wrath of the Crown',
    icon: '⚡',
    summary: '+2 Magic Atk, +3 Effort & Crit 19–20',
    magicAtkBonus: 2,
    effortBonus: 3,
    critThreshold: 19,
  },
  {
    id: 'clr_10_undying',
    classId: 'CLERIC',
    milestoneLevel: 10,
    name: 'Undying Light',
    icon: '🕊️',
    summary: '+2 AC, +12 Max HP & Lifesteal +2',
    acBonus: 2,
    maxHpBonus: 12,
    lifestealBonus: 2,
  },
];

export const CLASS_PERK_BY_ID: Record<string, ClassPerkDef> = Object.fromEntries(
  CLASS_PERKS.map((p) => [p.id, p])
);

export function getHeroPerks(hero: Pick<Hero, 'chosenPerks'>): ClassPerkDef[] {
  return (hero.chosenPerks ?? [])
    .map((id) => CLASS_PERK_BY_ID[id])
    .filter((p): p is ClassPerkDef => Boolean(p));
}

export function getPerksForMilestone(
  classId: HeroClassId,
  milestoneLevel: MilestoneLevel
): ClassPerkDef[] {
  return CLASS_PERKS.filter(
    (p) => p.classId === classId && p.milestoneLevel === milestoneLevel
  );
}

export function getPendingMilestoneLevel(
  hero: Pick<Hero, 'level' | 'milestonesEarned' | 'chosenPerks' | 'isDead'>
): MilestoneLevel | null {
  if (hero.isDead) return null;
  const effectiveLvl =
    hero.milestonesEarned !== undefined
      ? hero.milestonesEarned * 2
      : (hero.level ?? 1);
  const takenTiers = new Set<number>();
  for (const perkId of hero.chosenPerks ?? []) {
    const def = CLASS_PERK_BY_ID[perkId];
    if (def) takenTiers.add(def.milestoneLevel);
    else if (perkId.startsWith('milestone_heart_')) {
      const m = Number(perkId.replace('milestone_heart_', ''));
      if (!Number.isNaN(m)) takenTiers.add(m);
    }
  }
  for (const m of MILESTONE_LEVELS) {
    if (effectiveLvl >= m && !takenTiers.has(m)) return m;
  }
  return null;
}

export function applyClassPerkToHero(
  hero: Hero,
  perkId: string
): { ok: true; perk: ClassPerkDef } | { ok: false; reason: string } {
  const pending = getPendingMilestoneLevel(hero);

  // Authentic ICRPG Master Edition Milestone Choice: +1 Heart (+10 Max HP, capped at 4 Hearts = 40 HP)
  if (perkId === `milestone_heart_${pending}` && pending) {
    if (hero.maxHp >= 40) {
      return { ok: false, reason: `${hero.name} is already at the 4-Heart (40 HP) maximum!` };
    }
    if (!hero.chosenPerks) hero.chosenPerks = [];
    hero.chosenPerks.push(perkId);
    hero.maxHp = Math.min(40, hero.maxHp + 10);
    hero.hp = Math.min(hero.maxHp, hero.hp + 10);
    hero.pendingMilestoneReward = getPendingMilestoneLevel(hero) !== null;
    return {
      ok: true,
      perk: {
        id: perkId,
        classId: hero.classId,
        milestoneLevel: pending,
        name: '+1 Heart Container',
        icon: '❤️',
        summary: 'Permanently gain +1 ICRPG Heart (+10 Max HP, up to 4 Hearts MAX).',
        maxHpBonus: 10,
      },
    };
  }

  const perk = CLASS_PERK_BY_ID[perkId];
  if (!perk) return { ok: false, reason: 'Milestone Reward not found.' };
  if (perk.classId !== hero.classId) {
    return { ok: false, reason: `${perk.name} is for ${perk.classId}s only.` };
  }
  if (!pending || perk.milestoneLevel !== pending) {
    return {
      ok: false,
      reason: pending
        ? `Choose a Tier ${Math.round(pending / 2)} Milestone Reward first.`
        : `${hero.name} has no pending Milestone Reward.`,
    };
  }
  if (!hero.chosenPerks) hero.chosenPerks = [];
  hero.chosenPerks.push(perk.id);
  if (perk.maxHpBonus) {
    hero.maxHp = Math.min(40, hero.maxHp + perk.maxHpBonus);
    hero.hp = Math.min(hero.maxHp, hero.hp + perk.maxHpBonus);
  }
  hero.pendingMilestoneReward = getPendingMilestoneLevel(hero) !== null;
  return { ok: true, perk };
}

// ===== REFORGING THE SUN-CROWN — 6 DUNGEON SHARDS & REALM BLESSINGS =====

export interface SunCrownShardDef {
  dungeonId: string;
  shardName: string;
  dungeonName: string;
  regionLabel: string;
  color: string;
  blessingTitle: string;
  blessingSummary: string;
}

export const SUN_CROWN_SHARDS: SunCrownShardDef[] = [
  {
    dungeonId: 'ashenfell',
    shardName: 'Shard of Dawn’s Vigil',
    dungeonName: 'Watchtower Ashenfell',
    regionLabel: 'Ashenfell Badlands',
    color: '#fbbf24',
    blessingTitle: 'Vigil of the Watchfires',
    blessingSummary: '+2 Max Party Supplies (8 → 10) & Warm Camp restores +6 HP',
  },
  {
    dungeonId: 'mirehold',
    shardName: 'Shard of the Tide-Ward',
    dungeonName: 'Sunken Vault of Mirehold',
    regionLabel: 'The Sunken Mire',
    color: '#38bdf8',
    blessingTitle: 'Tide-Warden’s Aegis',
    blessingSummary: '+1 Armour Class for all characters in combat',
  },
  {
    dungeonId: 'frostpeak',
    shardName: 'Shard of the Forge-Heart',
    dungeonName: 'Frostpeak Caverns',
    regionLabel: 'Frostpeak & Deep Delve',
    color: '#7dd3fc',
    blessingTitle: 'Dwarven Forge Accord',
    blessingSummary: '−25% Town Forge & Shop Gold costs across the realm',
  },
  {
    dungeonId: 'starlit_sanctum',
    shardName: 'Shard of Starlit Sight',
    dungeonName: 'The Starlit Sanctum',
    regionLabel: 'Sylvanreach',
    color: '#34d399',
    blessingTitle: 'Elven Starlight',
    blessingSummary: '+1 Scout reveal radius & +1 Spell / Ballistic Effort',
  },
  {
    dungeonId: 'deep_delve',
    shardName: 'Shard of Deepstone Might',
    dungeonName: 'The Deep Delve Caverns',
    regionLabel: 'Frostpeak & Deep Delve',
    color: '#c084fc',
    blessingTitle: 'Deepstone Resilience',
    blessingSummary: '+1 Melee Effort & +4 Max HP for all characters',
  },
  {
    dungeonId: 'caldera',
    shardName: 'Shard of the Reforged Crown',
    dungeonName: 'Caldera of the Ember Lord',
    regionLabel: 'Ember Caldera',
    color: '#f87171',
    blessingTitle: 'Radiance of the Sun-Crown',
    blessingSummary: 'Start every battle with +1 Dawn Surge Momentum & Crit on 19–20',
  },
];

export interface ActiveRealmBlessings {
  shardsLit: number;
  maxSuppliesBonus: number;
  warmCampHeal: number;
  acBonus: number;
  economyDiscountMult: number;
  scoutBonusRadius: number;
  rangedSpellEffort: number;
  meleeEffort: number;
  maxHpBonus: number;
  startingMomentum: number;
  crit19: boolean;
}

export function getActiveRealmBlessings(overland?: OverlandState | null): ActiveRealmBlessings {
  const cleared = (id: string) => Boolean(overland?.dungeons?.[id]?.cleared);
  const hasAshenfell = cleared('ashenfell');
  const hasMirehold = cleared('mirehold');
  const hasFrostpeak = cleared('frostpeak');
  const hasStarlit = cleared('starlit_sanctum');
  const hasDeepDelve = cleared('deep_delve');
  const hasCaldera = cleared('caldera');

  const shardsLit = [
    hasAshenfell,
    hasMirehold,
    hasFrostpeak,
    hasStarlit,
    hasDeepDelve,
    hasCaldera,
  ].filter(Boolean).length;

  return {
    shardsLit,
    maxSuppliesBonus: hasAshenfell ? 2 : 0,
    warmCampHeal: hasAshenfell ? 6 : 5,
    acBonus: hasMirehold ? 1 : 0,
    economyDiscountMult: hasFrostpeak ? 0.75 : 1,
    scoutBonusRadius: hasStarlit ? 1 : 0,
    rangedSpellEffort: hasStarlit ? 1 : 0,
    meleeEffort: hasDeepDelve ? 1 : 0,
    maxHpBonus: hasDeepDelve ? 4 : 0,
    startingMomentum: hasCaldera ? 1 : 0,
    crit19: hasCaldera,
  };
}
