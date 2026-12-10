import type { CombatEvent, Enemy, Hero, PlayerZone } from './types.js';
import {
  defaultRng,
  getValidEnemyTargetsForHero,
  getValidHeroTargetsForEnemy,
  moveHeroToZone,
  resolveEnemyAttack,
  resolveHeroAbility,
  tickEnemyStartOfTurn,
  type RngFn,
} from './rules.js';

export function runEnemyAiTurn(params: {
  enemy: Enemy;
  heroes: Hero[];
  allEnemies?: Enemy[];
  round: number;
  rng?: RngFn;
}): CombatEvent[] {
  const { enemy, heroes, allEnemies, round } = params;
  const rng = params.rng ?? defaultRng;
  if (enemy.hp <= 0) return [];

  const events: CombatEvent[] = [];
  const regenEvt = tickEnemyStartOfTurn(enemy, round, rng);
  if (regenEvt) events.push(regenEvt);

  const validTargets = getValidHeroTargetsForEnemy(enemy.attackKind, heroes);
  if (validTargets.length === 0) return [];

  let chosen: Hero;
  if (enemy.attackKind === 'MELEE') {
    // Melee enemies prioritize Forward -> Open -> Defensive -> (Ranged only if Defensive fell)
    const priority: PlayerZone[] = ['FORWARD', 'OPEN', 'DEFENSIVE', 'RANGED'];
    const sorted = [...validTargets].sort((a, b) => {
      const pa = priority.indexOf(a.zone);
      const pb = priority.indexOf(b.zone);
      if (pa !== pb) return pa - pb;
      return a.hp - b.hp;
    });
    chosen = sorted[0];
  } else {
    // Ballistic / Ranged Spell enemies snipe Ranged casters or lowest-HP hero
    const sorted = [...validTargets].sort((a, b) => {
      const aRanged = a.zone === 'RANGED' ? 0 : 1;
      const bRanged = b.zone === 'RANGED' ? 0 : 1;
      if (aRanged !== bRanged) return aRanged - bRanged;
      return a.hp - b.hp;
    });
    chosen = sorted[0];
  }

  const res = resolveEnemyAttack({ enemy, targetHero: chosen, heroes, allEnemies, round, rng });
  if (res.ok) events.push(res.event);
  return events;
}

export function runCompanionAiTurn(params: {
  hero: Hero;
  heroes: Hero[];
  enemies: Enemy[];
  roomTarget: number;
  round: number;
  rng?: RngFn;
}): CombatEvent[] {
  const { hero, heroes, enemies, roomTarget, round } = params;
  const rng = params.rng ?? defaultRng;
  const events: CombatEvent[] = [];

  if (hero.hp <= 0) return events;

  // 1. Smart tactical zone positioning
  const hasRangedAlly = heroes.some((h) => h.zone === 'RANGED' && h.hp > 0);
  const otherDefenders = heroes.some(
    (h) => h.id !== hero.id && h.zone === 'DEFENSIVE' && h.hp > 0
  );
  const rangedNeedsGuard = hasRangedAlly && !heroes.some((h) => h.zone === 'DEFENSIVE' && h.hp > 0);
  const isWounded = hero.hp <= Math.floor(hero.maxHp * 0.45);
  const isHealthy = hero.hp >= Math.ceil(hero.maxHp * 0.7);

  if (hero.classId === 'MAGE' || hero.classId === 'RANGER') {
    if (hero.zone === 'FORWARD' && hero.moveRemaining > 0) {
      const mv = moveHeroToZone(hero, 'OPEN', round, rng);
      if (mv.ok) events.push(mv.event);
    } else if (hero.zone === 'OPEN' && hero.moveRemaining > 0) {
      const mv = moveHeroToZone(hero, 'DEFENSIVE', round, rng);
      if (mv.ok) events.push(mv.event);
    } else if (hero.zone === 'DEFENSIVE' && !rangedNeedsGuard && hero.moveRemaining > 0) {
      const mv = moveHeroToZone(hero, 'RANGED', round, rng);
      if (mv.ok) events.push(mv.event);
    }
  } else if (hero.classId === 'WARRIOR' && hero.moveRemaining > 0) {
    if (hero.zone === 'RANGED') {
      const mv = moveHeroToZone(hero, 'DEFENSIVE', round, rng);
      if (mv.ok) events.push(mv.event);
    } else if (isWounded || rangedNeedsGuard) {
      if (hero.zone === 'FORWARD') {
        const mv = moveHeroToZone(hero, 'OPEN', round, rng);
        if (mv.ok) events.push(mv.event);
      } else if (hero.zone === 'OPEN') {
        const mv = moveHeroToZone(hero, 'DEFENSIVE', round, rng);
        if (mv.ok) events.push(mv.event);
      }
    } else if (isHealthy && (!hasRangedAlly || otherDefenders)) {
      if (hero.zone === 'DEFENSIVE') {
        const mv = moveHeroToZone(hero, 'OPEN', round, rng);
        if (mv.ok) events.push(mv.event);
      } else if (hero.zone === 'OPEN') {
        const mv = moveHeroToZone(hero, 'FORWARD', round, rng);
        if (mv.ok) events.push(mv.event);
      }
    }
  } else if (hero.classId === 'CLERIC' && hero.moveRemaining > 0) {
    if (hero.zone === 'RANGED') {
      const mv = moveHeroToZone(hero, 'DEFENSIVE', round, rng);
      if (mv.ok) events.push(mv.event);
    } else if ((rangedNeedsGuard || isWounded) && hero.zone === 'OPEN') {
      const mv = moveHeroToZone(hero, 'DEFENSIVE', round, rng);
      if (mv.ok) events.push(mv.event);
    } else if (isWounded && hero.zone === 'FORWARD') {
      const mv = moveHeroToZone(hero, 'OPEN', round, rng);
      if (mv.ok) events.push(mv.event);
    }
  }

  if (hero.actionRemaining <= 0) return events;

  // 2. Cleric healing priority if an ally is Dying or < 50% HP
  if (hero.classId === 'CLERIC') {
    const heal = hero.abilities.find((a) => a.kind === 'HEAL_PRAYER' && a.cooldownRemaining === 0);
    const injured = [...heroes]
      .filter((h) => h.hp === 0 || h.hp <= Math.floor(h.maxHp * 0.5))
      .sort((a, b) => a.hp - b.hp);
    if (heal && injured.length > 0) {
      const res = resolveHeroAbility({
        hero,
        abilityId: heal.id,
        targetId: injured[0].id,
        heroes,
        enemies,
        roomTarget,
        round,
        rng,
      });
      if (res.ok) events.push(...res.events);
      return events;
    }
  }

  // 3. Pick best usable offensive ability
  const usable = hero.abilities.filter(
    (a) =>
      a.cooldownRemaining === 0 &&
      a.targetScope !== 'SELF' &&
      a.kind !== 'HEAL_PRAYER' &&
      (hero.zone !== 'RANGED' ||
        a.kind === 'BALLISTIC' ||
        a.kind === 'RANGED_SPELL' ||
        a.kind === 'PRAYER')
  );

  for (const ability of usable) {
    const targets = getValidEnemyTargetsForHero(hero, ability, enemies);
    if (targets.length === 0) continue;
    const lowest = [...targets].sort((a, b) => a.hp - b.hp)[0];
    const res = resolveHeroAbility({
      hero,
      abilityId: ability.id,
      targetId: lowest.id,
      heroes,
      enemies,
      roomTarget,
      round,
      rng,
    });
    if (res.ok) {
      events.push(...res.events);
      return events;
    }
  }

  return events;
}
