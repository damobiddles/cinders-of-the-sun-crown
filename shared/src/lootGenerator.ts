import type { Ability, LootCard, LootRarity, Stats } from './types.js';
import { defaultRng, rollDie, uid, type RngFn } from './rules.js';

export const RARITY_ORDER: LootRarity[] = ['WHITE', 'GREEN', 'BLUE', 'PURPLE', 'GOLD'];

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
  apply: (c: LootCard, tier: number) => void;
}

interface BaseDef {
  name: string;
  slot: LootCard['slot'];
  apply: (c: LootCard, tier: number) => void;
}

interface SuffixDef {
  name: string;
  apply: (c: LootCard, tier: number) => void;
}

const PREFIXES: PrefixDef[] = [
  { name: 'Keen', lore: 'Honed to a razor edge.', apply: (c, t) => { c.meleeAttackBonus = (c.meleeAttackBonus ?? 0) + Math.max(1, t); } },
  { name: 'Fletcher’s', lore: 'Balanced for long-range volleys.', apply: (c, t) => { c.ballisticAttackBonus = (c.ballisticAttackBonus ?? 0) + Math.max(1, t); } },
  { name: 'Runed', lore: 'Etched with Dawnwatch sigils.', apply: (c, t) => { c.magicAttackBonus = (c.magicAttackBonus ?? 0) + Math.max(1, t); } },
  { name: 'Bastion', lore: 'Reinforced against heavy blows.', apply: (c, t) => { c.acBonus = (c.acBonus ?? 0) + Math.max(1, Math.ceil(t * 0.8)); } },
  { name: 'Blazing', lore: 'Warm with Caldera embers.', apply: (c, t) => { c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, t); } },
  { name: 'Vampiric', lore: 'Drinks vitality on impact.', apply: (c, t) => { c.lifestealOnHit = (c.lifestealOnHit ?? 0) + (t >= 3 ? 2 : 1); } },
  { name: 'Frostbitten', lore: 'Chilled in Frostpeak’s winds.', apply: (c, t) => { c.acBonus = (c.acBonus ?? 0) + 1; c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, t - 1); } },
  { name: 'Dawn-Blessed', lore: 'Sanctified at Alderhold’s altar.', apply: (c, t) => { c.healBonus = (c.healBonus ?? 0) + Math.max(1, t); } },
  { name: 'Shadowed', lore: 'Favored by Briarwood scouts.', apply: (c, t) => { addStat(c, 'DEX', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'Titanic', lore: 'Heavy with dwarven iron.', apply: (c, t) => { addStat(c, 'STR', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'Ashen', lore: 'Recovered from Watchtower Ashenfell.', apply: (c, t) => { c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, t); } },
  { name: 'Sunforged', lore: 'Tempered in first-age light.', apply: (c, t) => { c.maxHpBonus = (c.maxHpBonus ?? 0) + t * 4; } },
];

const BASES: BaseDef[] = [
  { name: 'Longsword', slot: 'WEAPON', apply: (c, t) => { c.meleeAttackBonus = (c.meleeAttackBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'Warhammer', slot: 'WEAPON', apply: (c, t) => { c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'Yew Bow', slot: 'WEAPON', apply: (c, t) => { c.ballisticAttackBonus = (c.ballisticAttackBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'Grimoire', slot: 'WEAPON', apply: (c, t) => { c.magicAttackBonus = (c.magicAttackBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'Sun-Mace', slot: 'WEAPON', apply: (c, t) => { c.healBonus = (c.healBonus ?? 0) + 1; c.meleeAttackBonus = (c.meleeAttackBonus ?? 0) + 1; } },
  { name: 'Kite Shield', slot: 'ARMOR', apply: (c, t) => { c.acBonus = (c.acBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'Hauberk', slot: 'ARMOR', apply: (c, t) => { c.acBonus = (c.acBonus ?? 0) + 1; c.maxHpBonus = (c.maxHpBonus ?? 0) + t * 2; } },
  { name: 'War-Plate', slot: 'ARMOR', apply: (c, t) => { c.acBonus = (c.acBonus ?? 0) + Math.max(1, Math.ceil(t * 0.7)); } },
  { name: 'Signet', slot: 'TRINKET', apply: (c, t) => { addStat(c, 'INT', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'Amulet', slot: 'TRINKET', apply: (c, t) => { c.maxHpBonus = (c.maxHpBonus ?? 0) + t * 3; } },
  { name: 'Quiver', slot: 'TRINKET', apply: (c, t) => { c.ballisticAttackBonus = (c.ballisticAttackBonus ?? 0) + 1; c.effortBonus = (c.effortBonus ?? 0) + 1; } },
  { name: 'Cloak', slot: 'ARMOR', apply: (c, t) => { c.acBonus = (c.acBonus ?? 0) + 1; addStat(c, 'DEX', 1); } },
];

const SUFFIXES: SuffixDef[] = [
  { name: 'of the Vanguard', apply: (c, t) => { c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, Math.ceil(t / 2)); } },
  { name: 'of the Horizon', apply: (c) => { c.ballisticAttackBonus = (c.ballisticAttackBonus ?? 0) + 1; } },
  { name: 'of Lifesteal', apply: (c) => { c.lifestealOnHit = (c.lifestealOnHit ?? 0) + 1; } },
  { name: 'of Crits', apply: (c) => { c.critThreshold = 19; } },
  { name: 'of the Bear', apply: (c, t) => { addStat(c, 'CON', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'of the Owl', apply: (c, t) => { addStat(c, 'WIS', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'of the Hawk', apply: (c, t) => { addStat(c, 'DEX', Math.max(1, Math.ceil(t / 2))); } },
  { name: 'of Sparks', apply: (c) => { c.magicAttackBonus = (c.magicAttackBonus ?? 0) + 1; } },
  { name: 'of the Dawn', apply: (c) => { c.healBonus = (c.healBonus ?? 0) + 2; } },
  { name: 'of Slaying', apply: (c, t) => { c.effortBonus = (c.effortBonus ?? 0) + Math.max(1, t - 1); } },
];

function addStat(c: LootCard, stat: keyof Stats, amt: number): void {
  if (!c.statBonus) c.statBonus = {};
  c.statBonus[stat] = (c.statBonus[stat] ?? 0) + amt;
}

function summarizeCard(c: LootCard): string {
  const parts: string[] = [];
  if (c.acBonus) parts.push(`+${c.acBonus} AC`);
  if (c.maxHpBonus) parts.push(`+${c.maxHpBonus} Max HP`);
  if (c.meleeAttackBonus) parts.push(`+${c.meleeAttackBonus} Melee Atk`);
  if (c.ballisticAttackBonus) parts.push(`+${c.ballisticAttackBonus} Ballistic Atk`);
  if (c.magicAttackBonus) parts.push(`+${c.magicAttackBonus} Magic Atk`);
  if (c.effortBonus) parts.push(`+${c.effortBonus} Effort`);
  if (c.healBonus) parts.push(`+${c.healBonus} Heal`);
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
  rng: RngFn = defaultRng
): LootCard {
  const tierNum = RARITY_ORDER.indexOf(rarity) + 1; // 1..5
  const prefix = PREFIXES[Math.floor(rng() * PREFIXES.length)];
  const base = BASES[Math.floor(rng() * BASES.length)];
  const suffix = SUFFIXES[Math.floor(rng() * SUFFIXES.length)];

  const card: LootCard = {
    id: uid('loot', rng),
    name: tierNum >= 2 ? `${prefix.name} ${base.name} ${suffix.name}` : `${prefix.name} ${base.name}`,
    slot: base.slot,
    rarity,
    exploded,
    description: '',
    lore: prefix.lore,
  };

  prefix.apply(card, tierNum);
  base.apply(card, tierNum);
  if (tierNum >= 2) {
    suffix.apply(card, tierNum);
  }
  if (exploded) {
    card.effortBonus = (card.effortBonus ?? 0) + 1;
  }
  if (tierNum >= 4 && !card.grantedAbility && rng() < 0.45) {
    const sigKeys = Object.keys(SIGNATURE_ABILITIES);
    const chosen = SIGNATURE_ABILITIES[sigKeys[Math.floor(rng() * sigKeys.length)]];
    card.grantedAbility = { ...chosen };
  }

  card.description = summarizeCard(card);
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
