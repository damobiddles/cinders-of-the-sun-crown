import type { EliteAffix, Enemy, Hero, LootRarity } from './types.js';
import { applyClassPerkToHero, getPendingMilestoneLevel, getPerksForMilestone } from './progression.js';
import { syncHeroSpellbook } from './spellbook.js';

const RARITY_SCORE: Record<LootRarity, number> = {
  WHITE: 0,
  GREEN: 1,
  BLUE: 2,
  PURPLE: 3,
  GOLD: 4,
};

export function getLivingPartySize(heroes: Hero[]): number {
  const living = heroes.filter((h) => !h.isDead).length;
  return Math.max(1, Math.min(4, living || heroes.length || 1));
}

export function getAverageGearScore(heroes: Hero[]): number {
  const living = heroes.filter((h) => !h.isDead);
  const pool = living.length > 0 ? living : heroes;
  if (pool.length === 0) return 0;
  let total = 0;
  for (const h of pool) {
    if (h.loot.length === 0) continue;
    const avg = h.loot.reduce((s, item) => s + RARITY_SCORE[item.rarity ?? 'WHITE'], 0) / h.loot.length;
    total += avg;
  }
  return total / pool.length;
}

export const CHOSEN_TARGETS = [10, 12, 15, 18] as const;
export type ChosenTarget = (typeof CHOSEN_TARGETS)[number];

/** Snaps any raw difficulty into one of ICRPG Master Edition's 4 Chosen Targets (10, 12, 15, 18 — p. 103). */
export function snapToChosenTarget(raw: number): ChosenTarget {
  if (raw <= 10) return 10;
  if (raw <= 13) return 12;
  if (raw <= 16) return 15;
  return 18;
}

/** Escalates a Room Target up one ICRPG Chosen Target rung (10 -> 12 -> 15 -> 18). */
export function escalateChosenTarget(current: number): ChosenTarget {
  const snapped = snapToChosenTarget(current);
  const idx = CHOSEN_TARGETS.indexOf(snapped);
  return CHOSEN_TARGETS[Math.min(CHOSEN_TARGETS.length - 1, idx + 1)];
}

/** Lowers a Room Target down one ICRPG Chosen Target rung (18 -> 15 -> 12 -> 10). */
export function weakenChosenTarget(current: number): ChosenTarget {
  const snapped = snapToChosenTarget(current);
  const idx = CHOSEN_TARGETS.indexOf(snapped);
  return CHOSEN_TARGETS[Math.max(0, idx - 1)];
}

export const MAX_MILESTONES = 4;
/** Pure ICRPG Master Edition Milestone Moments (p. 75): Heroic Feats (Bosses, Dungeons, Bounties) needed per Tier */
export const HEROIC_FEATS_PER_MILESTONE = [1, 2, 3, 4] as const;

export function getFeatsNeededForNextMilestone(currentTier: number): number {
  const clamped = Math.max(0, Math.min(MAX_MILESTONES - 1, currentTier));
  return HEROIC_FEATS_PER_MILESTONE[clamped];
}

export function getHeroMilestoneTier(hero: Pick<Hero, 'milestonesEarned' | 'level'>): number {
  if (hero.milestonesEarned !== undefined) {
    return Math.max(0, Math.min(MAX_MILESTONES, hero.milestonesEarned));
  }
  return Math.max(0, Math.min(MAX_MILESTONES, Math.floor(((hero.level ?? 1) - 1) / 2)));
}

export function getAveragePartyLevel(heroes: Hero[]): number {
  const living = heroes.filter((h) => !h.isDead);
  const pool = living.length > 0 ? living : heroes;
  if (pool.length === 0) return 1;
  const sum = pool.reduce((acc, h) => acc + Math.max(1, getHeroMilestoneTier(h) * 2), 0);
  return Math.max(1, Math.min(10, Math.round(sum / pool.length)));
}

/**
 * Grants an authentic ICRPG Master Edition Milestone (Tier 1..4, p. 75).
 * No silent +2 HP / +1 Stat bloat — the player chooses a Class Milestone Perk OR +1 Heart (+10 Max HP, cap 4 Hearts),
 * and casters unlock their next Spellbook tier (fitting within their 10 Equipped Slots).
 */
export function grantHeroMilestone(
  hero: Hero
): { milestoneTier: number | null; learnedSpells: string[] } {
  const current = getHeroMilestoneTier(hero);
  if (current >= MAX_MILESTONES) {
    return { milestoneTier: null, learnedSpells: [] };
  }
  const next = current + 1;
  hero.milestonesEarned = next;
  hero.level = next * 2; // Maps Milestone 1..4 cleanly to Perk Tiers 2, 4, 6, 8
  hero.pendingMilestoneReward = true;
  hero.xpToNext = next < MAX_MILESTONES ? getFeatsNeededForNextMilestone(next) : 0;

  // AI Companions auto-pick a Milestone Perk (or +1 Heart if still at 1 Heart)
  if (hero.isAiCompanion) {
    const pending = getPendingMilestoneLevel(hero);
    if (pending) {
      if (hero.maxHp <= 10) {
        applyClassPerkToHero(hero, `milestone_heart_${pending}`);
      } else {
        const options = getPerksForMilestone(hero.classId, pending);
        if (options[0]) applyClassPerkToHero(hero, options[0].id);
      }
    }
  }

  const learnedSpells = syncHeroSpellbook(hero);
  return { milestoneTier: next, learnedSpells };
}

/**
 * Pure ICRPG Milestone Moments (p. 75): Awards Heroic Feats (from Bosses, Dungeon Clears, Bounties & Ghost Quests).
 * Zero XP from random roadside fights — Tier 1 = 1 Feat, Tier 2 = 2 Feats, Tier 3 = 3 Feats, Tier 4 = 4 Feats.
 */
export function awardHeroXp(
  hero: Hero,
  featsOrXp: number
): { leveledUpTo: number | null; learnedSpells: string[] } {
  const current = getHeroMilestoneTier(hero);
  if (current >= MAX_MILESTONES || featsOrXp <= 0) return { leveledUpTo: null, learnedSpells: [] };

  // Pure ICRPG Milestone Moments: direct Heroic Feats are small integers (1..4).
  // Legacy test calls pass >= 100 XP (1 Feat per 100 XP). Any legacy sub-100 XP value (5..99) awards 0 Feats.
  const feats = featsOrXp >= 100 ? Math.floor(featsOrXp / 100) : featsOrXp <= 4 ? Math.floor(featsOrXp) : 0;
  if (feats <= 0) return { leveledUpTo: null, learnedSpells: [] };

  hero.xpToNext = getFeatsNeededForNextMilestone(current);
  hero.xp = (hero.xp ?? 0) + feats;

  let leveledUpTo: number | null = null;
  const learnedSpells: string[] = [];

  while (hero.xp >= hero.xpToNext && hero.xpToNext > 0 && getHeroMilestoneTier(hero) < MAX_MILESTONES) {
    hero.xp -= hero.xpToNext;
    const res = grantHeroMilestone(hero);
    if (res.milestoneTier !== null) {
      leveledUpTo = res.milestoneTier;
      learnedSpells.push(...res.learnedSpells);
    } else {
      break;
    }
  }

  return { leveledUpTo, learnedSpells };
}

export const DANGER_RING_META: Record<
  number,
  { label: string; color: string; targetNumber: ChosenTarget; hpMult: number; atkBonus: number; dmgBonus: number; tnBonus: number; rewardMult: number }
> = {
  1: { label: 'Heartlands (Target 10)', color: '#86efac', targetNumber: 10, hpMult: 1.0, atkBonus: 2, dmgBonus: 0, tnBonus: 0, rewardMult: 1.0 },
  2: { label: 'Outer Wilds (Target 12)', color: '#fde047', targetNumber: 12, hpMult: 1.15, atkBonus: 3, dmgBonus: 1, tnBonus: 0, rewardMult: 1.25 },
  3: { label: 'Deep Frontier (Target 15)', color: '#fb923c', targetNumber: 15, hpMult: 1.35, atkBonus: 4, dmgBonus: 1, tnBonus: 1, rewardMult: 1.5 },
  4: { label: 'Deadly Reaches (Target 15)', color: '#f87171', targetNumber: 15, hpMult: 1.55, atkBonus: 5, dmgBonus: 2, tnBonus: 1, rewardMult: 1.8 },
  5: { label: 'Lethal Expanse (Target 18)', color: '#e879f9', targetNumber: 18, hpMult: 1.75, atkBonus: 6, dmgBonus: 3, tnBonus: 2, rewardMult: 2.2 },
};

export function getDangerRingRewardMult(dangerRing = 1): number {
  const ring = Math.max(1, Math.min(5, Math.round(dangerRing)));
  return DANGER_RING_META[ring]?.rewardMult ?? 1.0;
}

/**
 * Location-Driven ICRPG Master Edition Encounter Scaling (pp. 84, 103):
 * Difficulty comes strictly from Danger Ring (1..5), base encounter Target, and Party Size (1..4) —
 * NEVER from character-level rubber-banding!
 */
export function scaleEncounterForParty(
  enemies: Enemy[],
  baseTN: number,
  _partyLevel: number,
  partySize: number,
  _gearScore = 0,
  dangerRing = 1
): { targetNumber: number; enemies: Enemy[] } {
  const size = Math.max(1, Math.min(4, partySize));
  const ring = Math.max(1, Math.min(5, Math.round(dangerRing)));
  const ringMeta = DANGER_RING_META[ring] ?? DANGER_RING_META[1];

  // Snap cleanly to ICRPG Master Edition's 4 Chosen Targets (10, 12, 15, 18)
  const targetNumber = snapToChosenTarget(Math.max(baseTN, ringMeta.targetNumber));

  // Scale HP only by Party Size + Location Ring (keeps 1-Heart = 10 HP monsters punchy and fast!)
  const sizeHpMult = size === 1 ? 0.75 : size === 2 ? 1.0 : size === 3 ? 1.3 : 1.65;
  const partyAtkBonus = size >= 4 ? 1 : 0;
  // Bounded Master Edition enemy attack parity: threatens AC 15-20 reliably (~40-55% hit rate)
  const atkBonusScale = ringMeta.atkBonus + partyAtkBonus;
  const dmgBonusScale = ringMeta.dmgBonus;

  let list = enemies.map((e) => ({ ...e }));
  if (size === 1 && list.length > 2) {
    const bosses = list.filter((e) => e.isBoss);
    const nonBosses = list.filter((e) => !e.isBoss);
    list = [...bosses, ...nonBosses].slice(0, 2);
  }

  const affixes: EliteAffix[] = ['ARMORED', 'ENRAGED', 'THORNS'];
  const grantElites = ring >= 3;
  const multiElite = ring >= 5;

  const scaled = list.map((e, idx) => {
    const newMaxHp = Math.max(5, Math.round(e.maxHp * sizeHpMult * ringMeta.hpMult));
    const affix =
      e.affix ??
      (e.isBoss || (grantElites && idx === 0) || (multiElite && idx === 1)
        ? affixes[(idx + ring) % affixes.length]
        : undefined);
    return {
      ...e,
      maxHp: newMaxHp,
      hp: newMaxHp,
      attackBonus: e.attackBonus + atkBonusScale,
      damageBonus: e.damageBonus + dmgBonusScale,
      affix,
    };
  });

  return { targetNumber, enemies: scaled };
}
