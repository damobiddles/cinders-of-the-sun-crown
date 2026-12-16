import type { EliteAffix, Enemy, Hero, HeroClassId, LootRarity, StatKey } from './types.js';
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

const PRIMARY_STAT_BY_CLASS: Record<HeroClassId, StatKey> = {
  WARRIOR: 'STR',
  RANGER: 'DEX',
  MAGE: 'INT',
  CLERIC: 'WIS',
};

const SECONDARY_STAT_BY_CLASS: Record<HeroClassId, StatKey> = {
  WARRIOR: 'CON',
  RANGER: 'WIS',
  MAGE: 'DEX',
  CLERIC: 'CON',
};

export function getAveragePartyLevel(heroes: Hero[]): number {
  const living = heroes.filter((h) => !h.isDead);
  const pool = living.length > 0 ? living : heroes;
  if (pool.length === 0) return 1;
  const sum = pool.reduce((acc, h) => acc + (h.level ?? 1), 0);
  return Math.max(1, Math.min(20, Math.round(sum / pool.length)));
}

export function awardHeroXp(
  hero: Hero,
  xpGained: number
): { leveledUpTo: number | null; learnedSpells: string[] } {
  if (hero.level >= 20) return { leveledUpTo: null, learnedSpells: [] };
  hero.xp += xpGained;
  let leveledUpTo: number | null = null;
  const learnedSpells: string[] = [];

  while (hero.xp >= hero.xpToNext && hero.level < 20) {
    hero.xp -= hero.xpToNext;
    hero.level += 1;
    hero.xpToNext = hero.level * 100;
    hero.maxHp = Math.min(40, hero.maxHp + 2);
    hero.hp = Math.min(hero.maxHp, hero.hp + 2);

    // +1 Stat every even level (alternating primary & secondary, capped cleanly)
    if (hero.level % 2 === 0) {
      const stat =
        hero.level % 4 === 0
          ? SECONDARY_STAT_BY_CLASS[hero.classId]
          : PRIMARY_STAT_BY_CLASS[hero.classId];
      hero.stats[stat] = Math.min(10, hero.stats[stat] + 1);
    }

    // Milestone Effort Mastery at Levels 5, 10, 15, 20
    if (hero.level % 5 === 0) {
      hero.effortBonusLevel = (hero.effortBonusLevel ?? 0) + 1;
    }

    // AI Companions auto-pick a smart class perk at Lv 2, 4, 6, 8, 10
    if (hero.isAiCompanion) {
      const pending = getPendingMilestoneLevel(hero);
      if (pending) {
        const options = getPerksForMilestone(hero.classId, pending);
        if (options[0]) applyClassPerkToHero(hero, options[0].id);
      }
    }

    const newSpells = syncHeroSpellbook(hero);
    if (newSpells.length > 0) learnedSpells.push(...newSpells);

    leveledUpTo = hero.level;
  }

  return { leveledUpTo, learnedSpells };
}

export const DANGER_RING_META: Record<
  number,
  { label: string; color: string; hpMult: number; atkBonus: number; dmgBonus: number; tnBonus: number; rewardMult: number }
> = {
  1: { label: 'Heartlands (Safe)', color: '#86efac', hpMult: 1.0, atkBonus: 0, dmgBonus: 0, tnBonus: 0, rewardMult: 1.0 },
  2: { label: 'Outer Wilds', color: '#fde047', hpMult: 1.15, atkBonus: 1, dmgBonus: 0, tnBonus: 0, rewardMult: 1.2 },
  3: { label: 'Deep Frontier', color: '#fb923c', hpMult: 1.35, atkBonus: 2, dmgBonus: 1, tnBonus: 1, rewardMult: 1.45 },
  4: { label: 'Deadly Reaches', color: '#f87171', hpMult: 1.55, atkBonus: 3, dmgBonus: 2, tnBonus: 1, rewardMult: 1.75 },
  5: { label: 'Lethal Expanse', color: '#e879f9', hpMult: 1.75, atkBonus: 4, dmgBonus: 3, tnBonus: 2, rewardMult: 2.1 },
};

export function getDangerRingRewardMult(dangerRing = 1): number {
  const ring = Math.max(1, Math.min(5, Math.round(dangerRing)));
  return DANGER_RING_META[ring]?.rewardMult ?? 1.0;
}

export function scaleEncounterForParty(
  enemies: Enemy[],
  baseTN: number,
  partyLevel: number,
  partySize: number,
  gearScore = 0,
  dangerRing = 1
): { targetNumber: number; enemies: Enemy[] } {
  const lvl = Math.max(1, Math.min(20, partyLevel));
  const size = Math.max(1, Math.min(4, partySize));
  const ring = Math.max(1, Math.min(5, Math.round(dangerRing)));
  const ringMeta = DANGER_RING_META[ring] ?? DANGER_RING_META[1];

  const targetNumber = Math.min(
    19,
    baseTN + Math.floor((lvl - 1) / 4) + Math.floor(gearScore / 3) + ringMeta.tnBonus
  );
  // Tapered HP curve above Lv 5 prevents late-game bullet-sponge bloat while keeping fights punchy (3–5 rounds)
  const levelHpMult =
    1 + Math.min(4, lvl - 1) * 0.2 + Math.max(0, lvl - 5) * 0.08 + gearScore * 0.1;
  // Rebalanced for 4-hero parties (who have 4x actions, heals & combos)
  const sizeHpMult = size === 1 ? 0.78 : size === 2 ? 1.0 : size === 3 ? 1.35 : 1.75;
  const partyAtkBonus = size >= 4 ? 1 : 0;
  // Bounded against the permanent AC 20 cap so enemies stay dangerous without runaway attack bonuses
  const atkBonusScale =
    Math.floor((lvl - 1) / 4) + Math.floor(gearScore / 3) + partyAtkBonus + ringMeta.atkBonus;
  const dmgBonusScale = Math.floor((lvl - 1) / 5) + ringMeta.dmgBonus;

  let list = enemies.map((e) => ({ ...e }));
  if (size === 1 && list.length > 2) {
    const bosses = list.filter((e) => e.isBoss);
    const nonBosses = list.filter((e) => !e.isBoss);
    list = [...bosses, ...nonBosses].slice(0, 2);
  }

  const affixes: EliteAffix[] = ['ARMORED', 'ENRAGED', 'THORNS'];
  const grantElites = lvl >= 5 || gearScore >= 2 || ring >= 4;
  const multiElite = ring >= 5;

  const scaled = list.map((e, idx) => {
    const newMaxHp = Math.max(4, Math.round(e.maxHp * levelHpMult * sizeHpMult * ringMeta.hpMult));
    const affix =
      e.affix ??
      (e.isBoss || (grantElites && idx === 0) || (multiElite && idx === 1)
        ? affixes[(lvl + idx + ring) % affixes.length]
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
