import type { Ability, Hero, HeroClassId, LootCard, LootRarity, Stats } from './types.js';
import { defaultRng, rollDie, uid, type RngFn } from './rules.js';

export const RARITY_ORDER: LootRarity[] = ['WHITE', 'GREEN', 'BLUE', 'PURPLE', 'GOLD'];

export type LootSource = 'OVERLAND' | 'DUNGEON' | 'ELITE' | 'BOSS' | 'JACKPOT';
export type MasterworkRider = 'CRIT' | 'LIFESTEAL' | 'EFFORT';

export type AffixTag =
  | 'MELEE'
  | 'BALLISTIC'
  | 'MAGIC'
  | 'HEAL'
  | 'TANK'
  | 'STR'
  | 'DEX'
  | 'INT'
  | 'WIS'
  | 'CON'
  | 'CRIT'
  | 'VAMP'
  | 'HP';

export const CLASS_AFFIX_TAGS: Record<HeroClassId, AffixTag[]> = {
  WARRIOR: ['MELEE', 'STR', 'CON', 'TANK', 'CRIT', 'VAMP', 'HP'],
  RANGER: ['BALLISTIC', 'DEX', 'CRIT', 'VAMP', 'HP'],
  MAGE: ['MAGIC', 'INT', 'CRIT', 'HP'],
  CLERIC: ['HEAL', 'WIS', 'TANK', 'CON', 'MELEE', 'HP'],
};

export const RARITY_META: Record<
  LootRarity,
  { label: string; color: string; bg: string; border: string; score: number }
> = {
  WHITE: { label: 'Common', color: '#e2e8f0', bg: 'rgba(226,232,240,0.14)', border: '#94a3b8', score: 0 },
  GREEN: { label: 'Uncommon', color: '#4ade80', bg: 'rgba(74,222,128,0.16)', border: '#22c55e', score: 1 },
  BLUE: { label: 'Rare', color: '#60a5fa', bg: 'rgba(96,165,250,0.18)', border: '#3b82f6', score: 2 },
  PURPLE: { label: 'Epic', color: '#c084fc', bg: 'rgba(192,132,252,0.2)', border: '#a855f7', score: 3 },
  GOLD: { label: 'Legendary', color: '#facc15', bg: 'rgba(250,204,21,0.22)', border: '#eab308', score: 4 },
};

export const SIGNATURE_ABILITIES: Record<string, Ability> = {
  ashen_cleave: {
    id: 'sig_ashen_cleave',
    name: 'Ashen Cleave',
    kind: 'MELEE',
    stat: 'STR',
    effortDie: 10,
    targetScope: 'ENEMY_LANE',
    difficultyOffset: 0,
    bonusDamage: 3,
    cooldownMax: 2,
    cooldownRemaining: 0,
    description: 'Signature: Sweep up to 2 Frontline foes with cinder-steel (d10+3 Effort).',
  },
  tidal_surge: {
    id: 'sig_tidal_surge',
    name: 'Tidal Surge',
    kind: 'BALLISTIC',
    stat: 'DEX',
    effortDie: 10,
    targetScope: 'ENEMY',
    difficultyOffset: -3,
    bonusDamage: 3,
    cooldownMax: 1,
    cooldownRemaining: 0,
    description: 'Signature: EASY (-3 TN) surging trident thrust from any zone (d10+3 Effort).',
  },
  dawnbreaker_nova: {
    id: 'sig_dawnbreaker_nova',
    name: 'Dawnbreaker Nova',
    kind: 'PRAYER',
    stat: 'STR',
    effortDie: 12,
    targetScope: 'ENEMY_LANE',
    difficultyOffset: 0,
    bonusDamage: 4,
    cooldownMax: 2,
    cooldownRemaining: 0,
    description: 'Legendary: Radiant Sun-Crown shockwave hitting up to 2 foes (d12+4 Effort).',
  },
  cinder_storm: {
    id: 'sig_cinder_storm',
    name: 'Cinder Storm',
    kind: 'RANGED_SPELL',
    stat: 'INT',
    effortDie: 12,
    targetScope: 'ENEMY_LANE',
    difficultyOffset: 0,
    bonusDamage: 4,
    cooldownMax: 2,
    cooldownRemaining: 0,
    description: 'Legendary: Ignis’s ember tempest scorching up to 2 foes (d12+4 Effort).',
  },
};

export const CURATED_SIGNATURE_LOOT: LootCard[] = [
  {
    id: 'sig_valkor_edge',
    name: "Valkor's Ashen Edge",
    slot: 'WEAPON',
    rarity: 'PURPLE',
    affixTags: ['MELEE', 'STR', 'CRIT'],
    description: '+3 Melee Atk, +3 Effort, Crit 19+, Grants Ashen Cleave',
    lore: 'Quenched in the dying embers of Watchtower Ashenfell.',
    meleeAttackBonus: 3,
    effortBonus: 3,
    critThreshold: 19,
    grantedAbility: { ...SIGNATURE_ABILITIES.ashen_cleave },
  },
  {
    id: 'sig_skarr_trident',
    name: "Tide-Warden's Coral Trident",
    slot: 'WEAPON',
    rarity: 'PURPLE',
    affixTags: ['BALLISTIC', 'MAGIC', 'DEX', 'INT'],
    description: '+3 Ballistic/Magic Atk, +3 Effort, Grants Tidal Surge',
    lore: 'Raised from the drowned vaults of Mirehold.',
    ballisticAttackBonus: 3,
    magicAttackBonus: 3,
    effortBonus: 3,
    grantedAbility: { ...SIGNATURE_ABILITIES.tidal_surge },
  },
  {
    id: 'sig_dawnwatch_aegis',
    name: 'Aegis of the Dawnwatch',
    slot: 'ARMOR',
    rarity: 'PURPLE',
    affixTags: ['TANK', 'CON', 'HP', 'VAMP'],
    description: '+3 AC, +10 Max HP, +1 CON, Lifesteal 1 on Hit',
    lore: 'Never cracked, even when the Four Seals fell.',
    acBonus: 3,
    maxHpBonus: 10,
    statBonus: { CON: 1 },
    lifestealOnHit: 1,
  },
  {
    id: 'sig_suncrown_blade',
    name: 'Sun-Crown Shardblade',
    slot: 'WEAPON',
    rarity: 'GOLD',
    affixTags: ['MELEE', 'BALLISTIC', 'MAGIC', 'CRIT', 'VAMP'],
    description: '+4 All Atk, +5 Effort, Crit 19+, Lifesteal 2, Grants Dawnbreaker Nova',
    lore: 'Forged from the central shard of the First Sun-Crown.',
    meleeAttackBonus: 4,
    ballisticAttackBonus: 4,
    magicAttackBonus: 4,
    effortBonus: 5,
    critThreshold: 19,
    lifestealOnHit: 2,
    grantedAbility: { ...SIGNATURE_ABILITIES.dawnbreaker_nova },
  },
  {
    id: 'sig_first_dawn_mantle',
    name: 'Mantle of the First Dawn',
    slot: 'ARMOR',
    rarity: 'GOLD',
    affixTags: ['TANK', 'CON', 'HP', 'VAMP'],
    description: '+4 AC, +15 Max HP, +2 CON, +2 Effort, Lifesteal 1',
    lore: 'Woven with threads of unbroken sunlight.',
    acBonus: 4,
    maxHpBonus: 15,
    statBonus: { CON: 2 },
    effortBonus: 2,
    lifestealOnHit: 1,
  },
  {
    id: 'sig_ignis_soulstone',
    name: 'Soulstone of Ignis',
    slot: 'TRINKET',
    rarity: 'GOLD',
    affixTags: ['MAGIC', 'INT', 'CRIT'],
    description: '+4 Magic Atk, +4 Effort, Crit 19+, Grants Cinder Storm',
    lore: 'Pulses with the captured furnace-heart of the Caldera.',
    magicAttackBonus: 4,
    effortBonus: 4,
    critThreshold: 19,
    grantedAbility: { ...SIGNATURE_ABILITIES.cinder_storm },
  },
];

interface PrefixDef {
  name: string;
  lore: string;
  tags: AffixTag[];
  apply: (c: LootCard, tier: number) => void;
}

interface BaseDef {
  name: string;
  slot: LootCard['slot'];
  tags: AffixTag[];
  apply: (c: LootCard, tier: number) => void;
}

interface SuffixDef {
  name: string;
  tags: AffixTag[];
  apply: (c: LootCard, tier: number) => void;
}

const PREFIXES: PrefixDef[] = [
  { name: 'Keen', lore: 'Honed to a razor edge.', tags: ['MELEE', 'STR', 'CRIT'], apply: (c, t) => { c.meleeAttackBonus = (c.meleeAttackBonus ?? 0) + Math.max(1, t); } },
  { name: 'Fletcher’s', lore: 'Balanced for long-range volleys.', tags: ['BALLISTIC', 'DEX'], apply: (c, t) => { c.ballisticAttackBonus = (c.ballisticAttackBonus ?? 0) + Math.max(1, t); } },
  { name: 'Runed', lore: 'Etched with Dawnwatch sigils.', tags: ['MAGIC', 'INT'], apply: (c, t) => { c.magicAttackBonus = (c.magicAttackBonus ?? 0) + Math.max(1, t); } },
  { name: 'Bastion', lore: 'Reinforced against heavy blows.', tags: ['TANK', 'CON'], apply: (c, t) => { c.acBonus = (c.acBonus ?? 0) + Math.max(1, Math.ceil(t * 0.8)); } },
  { name: 'Blazing', lore: 'Warm with Caldera embers.', tags: ['MELEE', 'BALLISTIC', 'MAGIC', 'CRIT'], apply: (c, t) => { c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, t); } },
  { name: 'Vampiric', lore: 'Drinks vitality on impact.', tags: ['MELEE', 'BALLISTIC', 'VAMP'], apply: (c, t) => { c.lifestealOnHit = (c.lifestealOnHit ?? 0) + (t >= 3 ? 2 : 1); } },
  { name: 'Frostbitten', lore: 'Chilled in Frostpeak’s winds.', tags: ['TANK', 'MAGIC', 'MELEE'], apply: (c, t) => { c.acBonus = (c.acBonus ?? 0) + 1; c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, t - 1); } },
  { name: 'Dawn-Blessed', lore: 'Sanctified at Wick’s altar.', tags: ['HEAL', 'WIS'], apply: (c, t) => { c.healBonus = (c.healBonus ?? 0) + Math.max(1, t); } },
  { name: 'Shadowed', lore: 'Favored by Briarwood scouts.', tags: ['BALLISTIC', 'DEX'], apply: (c, t) => { addStat(c, 'DEX', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'Titanic', lore: 'Heavy with dwarven iron.', tags: ['MELEE', 'STR', 'TANK'], apply: (c, t) => { addStat(c, 'STR', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'Ashen', lore: 'Recovered from Watchtower Ashenfell.', tags: ['MELEE', 'BALLISTIC', 'MAGIC', 'HEAL'], apply: (c, t) => { c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, t); } },
  { name: 'Sunforged', lore: 'Tempered in first-age light.', tags: ['TANK', 'CON', 'HP'], apply: (c, t) => { c.maxHpBonus = (c.maxHpBonus ?? 0) + t * 4; } },
  { name: 'Warded', lore: 'Inscribed against the creeping dread of the Bleakmoor.', tags: ['TANK', 'HEAL', 'MAGIC', 'WIS'], apply: (c) => { c.sanityWard = true; c.acBonus = (c.acBonus ?? 0) + 1; } },
  { name: 'Sunder-Steel', lore: 'Notched to crack shields and carapace.', tags: ['MELEE', 'BALLISTIC', 'STR'], apply: (c) => { c.sunderSteel = true; c.effortBonus = (c.effortBonus ?? 0) + 1; } },
];

const BASES: BaseDef[] = [
  { name: 'Longsword', slot: 'WEAPON', tags: ['MELEE', 'STR', 'CRIT', 'VAMP'], apply: (c, t) => { c.meleeAttackBonus = (c.meleeAttackBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'Warhammer', slot: 'WEAPON', tags: ['MELEE', 'STR', 'TANK', 'CRIT'], apply: (c, t) => { c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'Yew Bow', slot: 'WEAPON', tags: ['BALLISTIC', 'DEX', 'CRIT', 'VAMP'], apply: (c, t) => { c.ballisticAttackBonus = (c.ballisticAttackBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'Grimoire', slot: 'WEAPON', tags: ['MAGIC', 'INT', 'CRIT', 'HP'], apply: (c, t) => { c.magicAttackBonus = (c.magicAttackBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'Sun-Mace', slot: 'WEAPON', tags: ['HEAL', 'WIS', 'MELEE', 'TANK'], apply: (c) => { c.healBonus = (c.healBonus ?? 0) + 1; c.meleeAttackBonus = (c.meleeAttackBonus ?? 0) + 1; } },
  { name: 'Kite Shield', slot: 'ARMOR', tags: ['TANK', 'STR', 'CON', 'HP'], apply: (c, t) => { c.acBonus = (c.acBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'Hauberk', slot: 'ARMOR', tags: ['TANK', 'CON', 'HP', 'WIS', 'DEX'], apply: (c, t) => { c.acBonus = (c.acBonus ?? 0) + 1; c.maxHpBonus = (c.maxHpBonus ?? 0) + t * 2; } },
  { name: 'War-Plate', slot: 'ARMOR', tags: ['TANK', 'STR', 'CON', 'HP'], apply: (c, t) => { c.acBonus = (c.acBonus ?? 0) + Math.max(1, Math.ceil(t * 0.7)); } },
  { name: 'Signet', slot: 'TRINKET', tags: ['MAGIC', 'INT', 'CRIT'], apply: (c, t) => { addStat(c, 'INT', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'Amulet', slot: 'TRINKET', tags: ['HP', 'CON', 'WIS', 'HEAL', 'TANK'], apply: (c, t) => { c.maxHpBonus = (c.maxHpBonus ?? 0) + t * 3; } },
  { name: 'Quiver', slot: 'TRINKET', tags: ['BALLISTIC', 'DEX', 'CRIT'], apply: (c) => { c.ballisticAttackBonus = (c.ballisticAttackBonus ?? 0) + 1; c.effortBonus = (c.effortBonus ?? 0) + 1; } },
  { name: 'Cloak', slot: 'ARMOR', tags: ['DEX', 'INT', 'WIS', 'HP', 'CRIT'], apply: (c) => { c.acBonus = (c.acBonus ?? 0) + 1; addStat(c, 'DEX', 1); } },
  { name: 'Traveler’s Garb', slot: 'ARMOR', tags: ['DEX', 'INT', 'WIS', 'HP', 'TANK'], apply: (c) => { c.acBonus = (c.acBonus ?? 0) + 1; c.extraSlots = 2; } },
];

const SUFFIXES: SuffixDef[] = [
  { name: 'of the Vanguard', tags: ['MELEE', 'STR', 'TANK'], apply: (c, t) => { c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'of the Horizon', tags: ['BALLISTIC', 'DEX'], apply: (c) => { c.ballisticAttackBonus = (c.ballisticAttackBonus ?? 0) + 1; } },
  { name: 'of Lifesteal', tags: ['MELEE', 'BALLISTIC', 'VAMP'], apply: (c) => { c.lifestealOnHit = (c.lifestealOnHit ?? 0) + 1; } },
  { name: 'of Crits', tags: ['MELEE', 'BALLISTIC', 'MAGIC', 'CRIT'], apply: (c) => { c.critThreshold = 19; } },
  { name: 'of the Bear', tags: ['TANK', 'CON', 'HP'], apply: (c, t) => { addStat(c, 'CON', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'of the Owl', tags: ['HEAL', 'WIS'], apply: (c, t) => { addStat(c, 'WIS', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'of the Hawk', tags: ['BALLISTIC', 'DEX'], apply: (c, t) => { addStat(c, 'DEX', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'of Sparks', tags: ['MAGIC', 'INT'], apply: (c) => { c.magicAttackBonus = (c.magicAttackBonus ?? 0) + 1; } },
  { name: 'of the Dawn', tags: ['HEAL', 'WIS'], apply: (c) => { c.healBonus = (c.healBonus ?? 0) + 2; } },
  { name: 'of Slaying', tags: ['MELEE', 'BALLISTIC', 'MAGIC', 'CRIT'], apply: (c, t) => { c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, t - 1); } },
  { name: 'of Endurance', tags: ['TANK', 'CON', 'HP'], apply: (c) => { c.reinforced = true; c.acBonus = (c.acBonus ?? 0) + 1; } },
];

function addStat(c: LootCard, stat: keyof Stats, amt: number): void {
  if (!c.statBonus) c.statBonus = {};
  c.statBonus[stat] = (c.statBonus[stat] ?? 0) + amt;
}

function sharesTag(a: AffixTag[], b: AffixTag[]): boolean {
  return a.some((tag) => b.includes(tag));
}

export function summarizeLootCard(c: LootCard): string {
  const parts: string[] = [];
  if (c.acBonus) parts.push(`+${c.acBonus} AC`);
  if (c.maxHpBonus) parts.push(`+${c.maxHpBonus} Max HP`);
  if (c.meleeAttackBonus) parts.push(`+${c.meleeAttackBonus} Melee Atk`);
  if (c.ballisticAttackBonus) parts.push(`+${c.ballisticAttackBonus} Ballistic Atk`);
  if (c.magicAttackBonus) parts.push(`+${c.magicAttackBonus} Magic Atk`);
  if (c.effortBonus) parts.push(`+${c.effortBonus} Effort`);
  if (c.healBonus) parts.push(`+${c.healBonus} Heal`);
  if (c.extraSlots) parts.push(`+${c.extraSlots} Pack Slots`);
  if (c.sanityWard) parts.push('Sanity Ward');
  if (c.reinforced) parts.push('Reinforced');
  if (c.sunderSteel) parts.push('Sunder-Steel');
  if (c.statBonus) {
    for (const [k, v] of Object.entries(c.statBonus)) {
      if (v) parts.push(`+${v} ${k}`);
    }
  }
  if (c.critThreshold && c.critThreshold < 20) parts.push(`Crit ${c.critThreshold}+`);
  if (c.lifestealOnHit) parts.push(`Lifesteal ${c.lifestealOnHit}`);
  if (c.grantedAbility) parts.push(`Grants ${c.grantedAbility.name}`);
  return parts.join(', ') || 'Adventurer Gear';
}

/**
 * Cascading Tier Table (Roll A — independent d100 per source + Ember Pity bad-luck protection).
 * Adding items to any tier NEVER dilutes or spikes higher-tier drop rates!
 */
const SOURCE_TIER_WEIGHTS: Record<LootSource, [number, number, number, number, number]> = {
  // [WHITE, GREEN, BLUE, PURPLE, GOLD] — sums to 100
  OVERLAND: [45, 38, 14, 3, 0],
  DUNGEON: [20, 42, 26, 10, 2],
  ELITE: [0, 25, 45, 24, 6],
  BOSS: [0, 0, 30, 50, 20],
  JACKPOT: [0, 0, 0, 65, 35],
};

export function rollCascadingRarity(
  source: LootSource,
  partyLevel: number,
  pity?: { epicDryCount: number; goldDryCount: number },
  rng: RngFn = defaultRng
): { rarity: LootRarity; exploded: boolean } {
  const weights = [...SOURCE_TIER_WEIGHTS[source]] as [number, number, number, number, number];

  // Gentle level shift: Lv 4+ trims WHITE into GREEN/BLUE; Lv 8+ trims GREEN into BLUE/PURPLE
  if (partyLevel >= 4 && weights[0] > 0) {
    const shift = Math.min(weights[0], 15);
    weights[0] -= shift;
    weights[1] += Math.ceil(shift * 0.6);
    weights[2] += Math.floor(shift * 0.4);
  }
  if (partyLevel >= 8 && weights[1] > 0) {
    const shift = Math.min(weights[1], 12);
    weights[1] -= shift;
    weights[2] += Math.ceil(shift * 0.65);
    weights[3] += Math.floor(shift * 0.35);
  }

  // Ember Pity bad-luck protection
  if (pity) {
    if (source === 'BOSS' && pity.goldDryCount >= 3) {
      pity.goldDryCount = 0;
      pity.epicDryCount = 0;
      return { rarity: 'GOLD', exploded: true };
    }
    if ((source === 'DUNGEON' || source === 'ELITE' || source === 'BOSS') && pity.epicDryCount >= 4) {
      pity.epicDryCount = 0;
      return { rarity: 'PURPLE', exploded: false };
    }
    const epicBoost = Math.min(48, (pity.epicDryCount ?? 0) * 12);
    const goldBoost = source === 'BOSS' ? Math.min(60, (pity.goldDryCount ?? 0) * 20) : 0;
    if (epicBoost > 0 && weights[0] + weights[1] > 0) {
      const fromWhite = Math.min(weights[0], epicBoost);
      const rem = epicBoost - fromWhite;
      const fromGreen = Math.min(weights[1], rem);
      weights[0] -= fromWhite;
      weights[1] -= fromGreen;
      weights[3] += fromWhite + fromGreen;
    }
    if (goldBoost > 0 && weights[2] > 0) {
      const fromBlue = Math.min(weights[2], goldBoost);
      weights[2] -= fromBlue;
      weights[4] += fromBlue;
    }
  }

  const roll = rng() * 100;
  let acc = 0;
  let tierIdx = 0;
  for (let i = 0; i < weights.length; i += 1) {
    acc += weights[i];
    if (roll <= acc) {
      tierIdx = i;
      break;
    }
  }

  const exploded = roll >= 96 && tierIdx >= 2;
  const rarity = RARITY_ORDER[tierIdx];

  if (pity) {
    if (tierIdx >= 3) pity.epicDryCount = 0;
    else if (source === 'DUNGEON' || source === 'ELITE' || source === 'BOSS') pity.epicDryCount += 1;

    if (source === 'BOSS') {
      if (tierIdx === 4) pity.goldDryCount = 0;
      else pity.goldDryCount += 1;
    }
  }

  return { rarity, exploded };
}

export function rollExplodingRarity(
  partyLevel: number,
  isBoss = false,
  rng: RngFn = defaultRng
): { rarity: LootRarity; exploded: boolean } {
  const raw = rollDie(20, rng);
  const score = raw + Math.floor((partyLevel - 1) / 3) + (isBoss ? 4 : 0);

  let tierIdx = 0;
  if (score >= 22) tierIdx = 4;
  else if (score >= 18) tierIdx = 3;
  else if (score >= 14) tierIdx = 2;
  else if (score >= 9) tierIdx = 1;

  const exploded = raw === 20 || (isBoss && raw >= 19);
  if (exploded && tierIdx < 4) {
    tierIdx += 1;
  }

  return { rarity: RARITY_ORDER[tierIdx], exploded };
}

export function generateProceduralLoot(
  rarity: LootRarity,
  exploded = false,
  rng: RngFn = defaultRng,
  targetClassId?: HeroClassId
): LootCard {
  const tierNum = RARITY_ORDER.indexOf(rarity) + 1; // 1..5
  const classTags = targetClassId ? CLASS_AFFIX_TAGS[targetClassId] : null;

  // 1) Pick a class-relevant Base first (eliminates dead weapon/trinket types!)
  const candidateBases = classTags
    ? BASES.filter((b) => sharesTag(b.tags, classTags))
    : BASES;
  const basePool = candidateBases.length > 0 ? candidateBases : BASES;
  const base = basePool[Math.floor(rng() * basePool.length)];

  // 2) Filter Prefix & Suffix to tags that match BOTH the Base (and Class if provided)
  const effectiveTags = classTags
    ? base.tags.filter((t) => classTags.includes(t))
    : base.tags;
  const filterTags = effectiveTags.length > 0 ? effectiveTags : base.tags;

  const matchingPrefixes = PREFIXES.filter((p) => sharesTag(p.tags, filterTags));
  const prefixPool = matchingPrefixes.length > 0 ? matchingPrefixes : PREFIXES;
  const prefix = prefixPool[Math.floor(rng() * prefixPool.length)];

  const matchingSuffixes = SUFFIXES.filter((s) => sharesTag(s.tags, filterTags));
  const suffixPool = matchingSuffixes.length > 0 ? matchingSuffixes : SUFFIXES;
  const suffix = suffixPool[Math.floor(rng() * suffixPool.length)];

  const includePrefix = tierNum >= 2;
  const includeSuffix = tierNum >= 3;
  const name =
    includePrefix && includeSuffix
      ? `${prefix.name} ${base.name} ${suffix.name}`
      : includePrefix
        ? `${prefix.name} ${base.name}`
        : `Sturdy ${base.name}`;

  const card: LootCard = {
    id: uid('loot', rng),
    name,
    slot: base.slot,
    rarity,
    exploded,
    description: '',
    lore: includePrefix ? prefix.lore : 'Reliable gear forged for the frontier.',
    baseName: base.name,
    prefixName: includePrefix ? prefix.name : undefined,
    suffixName: includeSuffix ? suffix.name : undefined,
    affixTags: [...filterTags],
    temperLevel: 0,
    reforgeCount: 0,
  };

  base.apply(card, tierNum);
  if (includePrefix) prefix.apply(card, tierNum);
  if (includeSuffix) suffix.apply(card, tierNum);

  if (exploded) {
    card.effortBonus = (card.effortBonus ?? 0) + 1;
  }

  // Epic+ Build Rider (guarantees Epics feel meaningfully better than Rares!)
  if (tierNum >= 4 && !card.critThreshold && !card.lifestealOnHit) {
    if (filterTags.includes('VAMP') && rng() < 0.5) {
      card.lifestealOnHit = 1;
    } else if (filterTags.includes('CRIT') || filterTags.includes('MAGIC') || filterTags.includes('MELEE')) {
      card.critThreshold = 19;
    } else {
      card.maxHpBonus = (card.maxHpBonus ?? 0) + 6;
    }
  }

  // Legendary / high-Epic Signature Ability matched to class/weapon tags
  if (tierNum >= 4 && !card.grantedAbility && (tierNum === 5 || rng() < 0.45)) {
    const sigCandidates = Object.values(SIGNATURE_ABILITIES).filter((ab) => {
      if (filterTags.includes('MAGIC')) return ab.kind === 'RANGED_SPELL' || ab.kind === 'PRAYER';
      if (filterTags.includes('BALLISTIC')) return ab.kind === 'BALLISTIC';
      return ab.kind === 'MELEE' || ab.kind === 'PRAYER';
    });
    const pool = sigCandidates.length > 0 ? sigCandidates : Object.values(SIGNATURE_ABILITIES);
    card.grantedAbility = { ...pool[Math.floor(rng() * pool.length)] };
  }

  card.description = summarizeLootCard(card);
  return card;
}

export function rollLootDraftChoices(
  partyLevel: number,
  isBoss = false,
  count = 3,
  rng: RngFn = defaultRng
): LootCard[] {
  const out: LootCard[] = [];
  for (let i = 0; i < count; i += 1) {
    const { rarity, exploded } = rollExplodingRarity(partyLevel, isBoss, rng);
    if ((rarity === 'PURPLE' || rarity === 'GOLD') && rng() < 0.4) {
      const pool = CURATED_SIGNATURE_LOOT.filter((c) => c.rarity === rarity);
      const picked = pool[Math.floor(rng() * pool.length)];
      out.push({ ...picked, id: uid('sig', rng), exploded });
    } else {
      out.push(generateProceduralLoot(rarity, exploded, rng));
    }
  }
  return out;
}

/**
 * Smart 70/30 Class-Weighted Loot Draft with Cascading Rarity, Ember Pity & Duplicate Protection.
 */
export function rollLootDraftChoicesForHero(params: {
  hero: Hero;
  partyHeroes: Hero[];
  partyLevel: number;
  source: LootSource;
  ownedNames?: Set<string>;
  pity?: { epicDryCount: number; goldDryCount: number };
  count?: number;
  rng?: RngFn;
}): LootCard[] {
  const { hero, partyHeroes, partyLevel, source, ownedNames, pity } = params;
  const count = params.count ?? 3;
  const rng = params.rng ?? defaultRng;
  const out: LootCard[] = [];
  const otherClasses = partyHeroes
    .filter((h) => h.id !== hero.id && !h.isDead)
    .map((h) => h.classId);

  for (let i = 0; i < count; i += 1) {
    const { rarity, exploded } = rollCascadingRarity(source, partyLevel, pity, rng);
    // 70% strictly matched to this hero's class; 30% matched to a living party member (co-op trade!)
    const targetClass: HeroClassId =
      otherClasses.length > 0 && rng() >= 0.7
        ? otherClasses[Math.floor(rng() * otherClasses.length)]
        : hero.classId;

    const sigChance = source === 'BOSS' ? 0.6 : 0.25;
    if ((rarity === 'PURPLE' || rarity === 'GOLD') && rng() < sigChance) {
      const classTags = CLASS_AFFIX_TAGS[targetClass];
      const unownedPool = CURATED_SIGNATURE_LOOT.filter(
        (c) =>
          c.rarity === rarity &&
          (!ownedNames || !ownedNames.has(c.name)) &&
          !out.some((x) => x.name === c.name)
      );
      const classMatched = unownedPool.filter(
        (c) => !c.affixTags || sharesTag(c.affixTags as AffixTag[], classTags)
      );
      const pool = classMatched.length > 0 ? classMatched : unownedPool;
      if (pool.length > 0) {
        const picked = pool[Math.floor(rng() * pool.length)];
        out.push({ ...picked, id: uid('sig', rng), exploded });
        continue;
      }
    }

    out.push(generateProceduralLoot(rarity, exploded, rng, targetClass));
  }
  return out;
}

// ============================================================================
// SALVAGE, ANVIL TEMPERING, SUFFIX REFORGING & MASTERWORK INFUSION (SINKS)
// ============================================================================

export function getSalvageYield(card: LootCard): { dust: number; gold: number } {
  const rarity = card.rarity ?? 'WHITE';
  switch (rarity) {
    case 'GOLD':
      return { dust: 50, gold: 150 };
    case 'PURPLE':
      return { dust: 25, gold: 75 };
    case 'BLUE':
      return { dust: 12, gold: 35 };
    case 'GREEN':
      return { dust: 5, gold: 18 };
    default:
      return { dust: 2, gold: 8 };
  }
}

export function salvageBackpackItem(
  hero: Hero,
  backpackIndex: number
): { ok: true; dustGained: number; goldGained: number; itemName: string; summary: string } | { ok: false; reason: string } {
  if (!hero.backpack || backpackIndex < 0 || backpackIndex >= hero.backpack.length) {
    return { ok: false, reason: 'Item not found in backpack.' };
  }
  const [item] = hero.backpack.splice(backpackIndex, 1);
  const { dust, gold } = getSalvageYield(item);
  hero.cinderDust = (hero.cinderDust ?? 0) + dust;
  hero.gold = (hero.gold ?? 0) + gold;
  return {
    ok: true,
    dustGained: dust,
    goldGained: gold,
    itemName: item.name,
    summary: `${hero.name} salvaged ${item.name} into +${dust} Cinder Dust & +${gold}g!`,
  };
}

export function getTemperCost(currentLevel: number): { gold: number; dust: number } | null {
  if (currentLevel >= 3) return null;
  if (currentLevel === 0) return { gold: 40, dust: 10 };
  if (currentLevel === 1) return { gold: 90, dust: 25 };
  return { gold: 180, dust: 50 };
}

export function temperHeroItem(
  hero: Hero,
  equippedIndex: number
): { ok: true; summary: string } | { ok: false; reason: string } {
  const item = hero.loot[equippedIndex];
  if (!item) return { ok: false, reason: 'Equipped item not found.' };
  if (item.slot !== 'WEAPON' && item.slot !== 'ARMOR') {
    return { ok: false, reason: 'Only equipped Weapons and Armor can be tempered at the Anvil.' };
  }
  const cur = item.temperLevel ?? 0;
  const cost = getTemperCost(cur);
  if (!cost) return { ok: false, reason: `${item.name} is already at maximum Temper (+3)!` };
  if ((hero.gold ?? 0) < cost.gold) {
    return { ok: false, reason: `Need ${cost.gold}g to temper (have ${hero.gold ?? 0}g).` };
  }
  if ((hero.cinderDust ?? 0) < cost.dust) {
    return { ok: false, reason: `Need ${cost.dust} Cinder Dust (have ${hero.cinderDust ?? 0}).` };
  }

  hero.gold = (hero.gold ?? 0) - cost.gold;
  hero.cinderDust = (hero.cinderDust ?? 0) - cost.dust;
  const nextLvl = cur + 1;
  item.temperLevel = nextLvl;

  if (item.slot === 'WEAPON') {
    if (item.magicAttackBonus && !item.meleeAttackBonus && !item.ballisticAttackBonus) {
      item.magicAttackBonus += 1;
    } else if (item.ballisticAttackBonus && !item.meleeAttackBonus) {
      item.ballisticAttackBonus += 1;
    } else {
      item.meleeAttackBonus = (item.meleeAttackBonus ?? 0) + 1;
    }
    item.effortBonus = (item.effortBonus ?? 0) + 1;
  } else {
    item.acBonus = (item.acBonus ?? 0) + 1;
    item.maxHpBonus = (item.maxHpBonus ?? 0) + 4;
    hero.maxHp += 4;
    hero.hp = Math.min(hero.maxHp, hero.hp + 4);
  }

  // Update clean +1/+2/+3 suffix on name
  const cleanName = item.name.replace(/\s+\+\d+$/, '');
  item.name = `${cleanName} +${nextLvl}`;
  item.description = summarizeLootCard(item);

  return {
    ok: true,
    summary: `⚒ ${hero.name} tempered ${item.name} (-${cost.gold}g, -${cost.dust} Dust)!`,
  };
}

export function getReforgeCost(reforgeCount: number): { gold: number; dust: number } {
  return { gold: 35 + reforgeCount * 15, dust: 15 };
}

export function reforgeItemSuffix(
  hero: Hero,
  equippedIndex: number,
  rng: RngFn = defaultRng
): { ok: true; summary: string } | { ok: false; reason: string } {
  const item = hero.loot[equippedIndex];
  if (!item) return { ok: false, reason: 'Equipped item not found.' };
  if (!item.baseName) {
    return { ok: false, reason: 'Curated signature relics cannot have their suffix reforged.' };
  }
  const tierNum = RARITY_ORDER.indexOf(item.rarity ?? 'WHITE') + 1;
  if (tierNum < 3) {
    return { ok: false, reason: 'Only Rare (Blue) or higher procedural items have a Suffix to reforge.' };
  }
  const cost = getReforgeCost(item.reforgeCount ?? 0);
  if ((hero.gold ?? 0) < cost.gold) {
    return { ok: false, reason: `Need ${cost.gold}g to reforge (have ${hero.gold ?? 0}g).` };
  }
  if ((hero.cinderDust ?? 0) < cost.dust) {
    return { ok: false, reason: `Need ${cost.dust} Cinder Dust (have ${hero.cinderDust ?? 0}).` };
  }

  const base = BASES.find((b) => b.name === item.baseName);
  const prefix = item.prefixName ? PREFIXES.find((p) => p.name === item.prefixName) : undefined;
  if (!base) return { ok: false, reason: 'Base item blueprint not found.' };

  const filterTags = (item.affixTags?.length ? item.affixTags : base.tags) as AffixTag[];
  const validSuffixes = SUFFIXES.filter(
    (s) => sharesTag(s.tags, filterTags) && s.name !== item.suffixName
  );
  const pool = validSuffixes.length > 0 ? validSuffixes : SUFFIXES.filter((s) => sharesTag(s.tags, filterTags));
  const newSuffix = pool[Math.floor(rng() * pool.length)] ?? SUFFIXES[0];

  hero.gold = (hero.gold ?? 0) - cost.gold;
  hero.cinderDust = (hero.cinderDust ?? 0) - cost.dust;

  // Rebuild stats cleanly from Base + Prefix + new Suffix, preserving Temper & Exploded bonuses
  const prevMaxHpBonus = item.maxHpBonus ?? 0;
  const savedTemper = item.temperLevel ?? 0;
  const savedExploded = Boolean(item.exploded);
  const savedGranted = item.grantedAbility;
  const savedMasterwork = Boolean(item.masterworkInfused);

  item.acBonus = undefined;
  item.maxHpBonus = undefined;
  item.statBonus = undefined;
  item.meleeAttackBonus = undefined;
  item.ballisticAttackBonus = undefined;
  item.magicAttackBonus = undefined;
  item.effortBonus = undefined;
  item.healBonus = undefined;
  item.critThreshold = undefined;
  item.lifestealOnHit = undefined;
  item.reinforced = undefined;
  item.sunderSteel = undefined;
  item.extraSlots = undefined;

  base.apply(item, tierNum);
  if (prefix) prefix.apply(item, tierNum);
  newSuffix.apply(item, tierNum);
  if (savedExploded) item.effortBonus = (item.effortBonus ?? 0) + 1;
  if (savedMasterwork) {
    // Preserve Masterwork Infusion bonus across suffix reforging
    if (item.slot === 'WEAPON') {
      item.effortBonus = (item.effortBonus ?? 0) + 2;
      item.critThreshold = Math.min(item.critThreshold ?? 20, 19);
    } else if (item.slot === 'ARMOR') {
      item.acBonus = (item.acBonus ?? 0) + 1;
      item.maxHpBonus = (item.maxHpBonus ?? 0) + 4;
    } else {
      item.effortBonus = (item.effortBonus ?? 0) + 1;
    }
  }

  // Re-apply Temper bonuses
  const rebuilt: LootCard = item;
  if (savedTemper > 0) {
    if (rebuilt.slot === 'WEAPON') {
      if (rebuilt.magicAttackBonus && !rebuilt.meleeAttackBonus && !rebuilt.ballisticAttackBonus) {
        rebuilt.magicAttackBonus += savedTemper;
      } else if (rebuilt.ballisticAttackBonus && !rebuilt.meleeAttackBonus) {
        rebuilt.ballisticAttackBonus += savedTemper;
      } else {
        rebuilt.meleeAttackBonus = (rebuilt.meleeAttackBonus ?? 0) + savedTemper;
      }
      rebuilt.effortBonus = (rebuilt.effortBonus ?? 0) + savedTemper;
    } else if (rebuilt.slot === 'ARMOR') {
      rebuilt.acBonus = (rebuilt.acBonus ?? 0) + savedTemper;
      rebuilt.maxHpBonus = (rebuilt.maxHpBonus ?? 0) + savedTemper * 4;
    }
  }

  item.grantedAbility = savedGranted;
  item.masterworkInfused = savedMasterwork;
  item.suffixName = newSuffix.name;
  item.reforgeCount = (item.reforgeCount ?? 0) + 1;
  const temperTag = savedTemper > 0 ? ` +${savedTemper}` : '';
  item.name = `${prefix ? `${prefix.name} ` : ''}${base.name} ${newSuffix.name}${temperTag}`;
  item.description = summarizeLootCard(item);

  // Sync hero Max HP delta cleanly (respecting Master Edition 4-Heart 40 HP cap)
  const hpDelta = (item.maxHpBonus ?? 0) - prevMaxHpBonus;
  if (hpDelta !== 0) {
    hero.maxHp = Math.min(40, Math.max(4, hero.maxHp + hpDelta));
    hero.hp = Math.min(hero.maxHp, Math.max(1, hero.hp + Math.max(0, hpDelta)));
  }

  return {
    ok: true,
    summary: `✨ ${hero.name} reforged suffix → ${item.name} (-${cost.gold}g, -${cost.dust} Dust)!`,
  };
}

export const MASTERWORK_COST = { gold: 300, dust: 80, minLevel: 6 } as const;

export function infuseMasterworkRider(
  hero: Hero,
  equippedIndex: number,
  rider: MasterworkRider
): { ok: true; summary: string } | { ok: false; reason: string } {
  const item = hero.loot[equippedIndex];
  if (!item) return { ok: false, reason: 'Equipped item not found.' };
  if (hero.level < MASTERWORK_COST.minLevel) {
    return { ok: false, reason: 'Sun-Crown Masterwork Infusion requires Tier 3+ (3 Milestones earned).' };
  }
  if (item.rarity !== 'PURPLE' && item.rarity !== 'GOLD') {
    return { ok: false, reason: 'Only Epic (Purple) or Legendary (Gold) gear can be Masterwork Infused.' };
  }
  if (item.masterworkInfused) {
    return { ok: false, reason: `${item.name} is already Masterwork Infused!` };
  }
  if ((hero.gold ?? 0) < MASTERWORK_COST.gold) {
    return { ok: false, reason: `Need ${MASTERWORK_COST.gold}g (have ${hero.gold ?? 0}g).` };
  }
  if ((hero.cinderDust ?? 0) < MASTERWORK_COST.dust) {
    return { ok: false, reason: `Need ${MASTERWORK_COST.dust} Cinder Dust (have ${hero.cinderDust ?? 0}).` };
  }

  hero.gold = (hero.gold ?? 0) - MASTERWORK_COST.gold;
  hero.cinderDust = (hero.cinderDust ?? 0) - MASTERWORK_COST.dust;
  item.masterworkInfused = true;

  let riderLabel = '';
  if (rider === 'CRIT') {
    item.critThreshold = Math.min(item.critThreshold ?? 20, 19);
    riderLabel = 'Crit 19+';
  } else if (rider === 'LIFESTEAL') {
    item.lifestealOnHit = (item.lifestealOnHit ?? 0) + 1;
    riderLabel = 'Lifesteal +1';
  } else {
    item.effortBonus = (item.effortBonus ?? 0) + 3;
    riderLabel = '+3 Effort';
  }
  item.description = summarizeLootCard(item);

  return {
    ok: true,
    summary: `☀ ${hero.name} infused ${item.name} with Masterwork ${riderLabel} (-${MASTERWORK_COST.gold}g, -${MASTERWORK_COST.dust} Dust)!`,
  };
}

/** Computes crisp upgrade deltas comparing a candidate loot card against the hero's currently equipped slot */
export function compareItemUpgrade(
  hero: Hero,
  candidate: LootCard
): { isUpgrade: boolean; deltas: string[] } {
  const existing = hero.loot.find((i) => i.slot === candidate.slot);
  const deltas: string[] = [];
  const diff = (a?: number, b?: number) => (a ?? 0) - (b ?? 0);

  const atkA = Math.max(
    candidate.meleeAttackBonus ?? 0,
    candidate.ballisticAttackBonus ?? 0,
    candidate.magicAttackBonus ?? 0
  );
  const atkB = existing
    ? Math.max(
        existing.meleeAttackBonus ?? 0,
        existing.ballisticAttackBonus ?? 0,
        existing.magicAttackBonus ?? 0
      )
    : 0;
  if (atkA - atkB > 0) deltas.push(`+${atkA - atkB} Atk`);
  if (diff(candidate.effortBonus, existing?.effortBonus) > 0) {
    deltas.push(`+${diff(candidate.effortBonus, existing?.effortBonus)} Effort`);
  }
  if (diff(candidate.acBonus, existing?.acBonus) > 0) {
    deltas.push(`+${diff(candidate.acBonus, existing?.acBonus)} AC`);
  }
  if (diff(candidate.maxHpBonus, existing?.maxHpBonus) > 0) {
    deltas.push(`+${diff(candidate.maxHpBonus, existing?.maxHpBonus)} HP`);
  }
  if (diff(candidate.healBonus, existing?.healBonus) > 0) {
    deltas.push(`+${diff(candidate.healBonus, existing?.healBonus)} Heal`);
  }
  if ((candidate.lifestealOnHit ?? 0) > (existing?.lifestealOnHit ?? 0)) {
    deltas.push(`+${(candidate.lifestealOnHit ?? 0) - (existing?.lifestealOnHit ?? 0)} Lifesteal`);
  }
  if (candidate.critThreshold && (!existing?.critThreshold || candidate.critThreshold < existing.critThreshold)) {
    deltas.push(`Crit ${candidate.critThreshold}+`);
  }

  const candScore = RARITY_META[candidate.rarity ?? 'WHITE'].score;
  const existScore = existing ? RARITY_META[existing.rarity ?? 'WHITE'].score : -1;
  const isUpgrade = !existing || deltas.length > 0 || candScore > existScore;
  return { isUpgrade, deltas: deltas.slice(0, 3) };
}
