import type { EliteAffix, Enemy, Hero, HeroClassId, LootRarity, StatKey } from './types.js';

const RARITY_SCORE: Record<LootRarity, number> = {
  WHITE: 0,
  GREEN: 1,
  BLUE: 2,
  PURPLE: 3,
  GOLD: 4,
};

export function getAverageGearScore(heroes: Hero[]): number {
  if (heroes.length === 0) return 0;
  let total = 0;
  for (const h of heroes) {
    if (h.loot.length === 0) continue;
    const avg = h.loot.reduce((s, item) => s + RARITY_SCORE[item.rarity ?? 'WHITE'], 0) / h.loot.length;
    total += avg;
  }
  return total / heroes.length;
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
  if (heroes.length === 0) return 1;
  const sum = heroes.reduce((acc, h) => acc + (h.level ?? 1), 0);
  return Math.max(1, Math.min(20, Math.round(sum / heroes.length)));
}

export function awardHeroXp(
  hero: Hero,
  xpGained: number
): { leveledUpTo: number | null } {
  if (hero.level >= 20) return { leveledUpTo: null };
  hero.xp += xpGained;
  let leveledUpTo: number | null = null;

  while (hero.xp >= hero.xpToNext && hero.level < 20) {
    hero.xp -= hero.xpToNext;
    hero.level += 1;
    hero.xpToNext = hero.level * 100;
    hero.maxHp += 2;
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

    leveledUpTo = hero.level;
  }

  return { leveledUpTo };
}

export function scaleEncounterForParty(
  enemies: Enemy[],
  baseTN: number,
  partyLevel: number,
  partySize: number,
  gearScore = 0
): { targetNumber: number; enemies: Enemy[] } {
  const lvl = Math.max(1, Math.min(20, partyLevel));
  const size = Math.max(1, Math.min(4, partySize));

  const targetNumber = Math.min(19, baseTN + Math.floor((lvl - 1) / 4) + Math.floor(gearScore / 3));
  const levelHpMult = 1 + (lvl - 1) * 0.24 + gearScore * 0.16;
  const sizeHpMult = size === 1 ? 0.78 : size === 2 ? 0.95 : size === 3 ? 1.15 : 1.35;
  const atkBonusScale = Math.floor((lvl - 1) / 3) + Math.floor(gearScore / 2);
  const dmgBonusScale = Math.floor((lvl - 1) / 5);

  let list = enemies.map((e) => ({ ...e }));
  if (size === 1 && list.length > 2) {
    const bosses = list.filter((e) => e.isBoss);
    const nonBosses = list.filter((e) => !e.isBoss);
    list = [...bosses, ...nonBosses].slice(0, 2);
  }

  const affixes: EliteAffix[] = ['ARMORED', 'ENRAGED', 'THORNS'];
  const grantElites = lvl >= 5 || gearScore >= 2;

  const scaled = list.map((e, idx) => {
    const newMaxHp = Math.max(4, Math.round(e.maxHp * levelHpMult * sizeHpMult));
    const affix =
      e.affix ??
      ((e.isBoss || (grantElites && idx === 0)) ? affixes[(lvl + idx) % affixes.length] : undefined);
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
