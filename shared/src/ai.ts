import type { CombatEvent, Enemy, Hero, PlayerZone, TerrainType } from './types.js';
import type { ActiveRealmBlessings } from './progression.js';
import {
  PLAYER_ZONE_ORDER,
  defaultRng,
  getHeroAllAbilities,
  getValidEnemyTargetsForHero,
  getValidHeroTargetsForEnemy,
  moveHeroToZone,
  resolveEnemyAttack,
  resolveHeroAbility,
  resolveTelegraphedStrike,
  spendHeroCoin,
  tickEnemyStartOfTurn,
  tryWindUpTelegraphedStrike,
  type RngFn,
} from './rules.js';

export function runEnemyAiTurn(params: {
  enemy: Enemy;
  heroes: Hero[];
  allEnemies?: Enemy[];
  round: number;
  terrain?: TerrainType;
  realmBlessings?: ActiveRealmBlessings;
  rng?: RngFn;
}): CombatEvent[] {
  const { enemy, heroes, allEnemies, round, terrain, realmBlessings } = params;
  const rng = params.rng ?? defaultRng;
  if (enemy.hp <= 0) return [];

  const events: CombatEvent[] = [];
  const regenBlocked = Boolean(
    enemy.chunks?.some((c) => c.effect === 'REGEN_AURA' && c.destroyed)
  );
  const regenEvt = regenBlocked ? null : tickEnemyStartOfTurn(enemy, round, rng);
  if (regenEvt) events.push(regenEvt);

  // 0. Frozen by Frost Salt: enemy thaws out and loses its turn!
  if ((enemy.frozenRounds ?? 0) > 0) {
    enemy.frozenRounds = Math.max(0, (enemy.frozenRounds ?? 1) - 1);
    enemy.telegraphedStrike = undefined;
    events.push({
      id: `evt_thaw_${round}_${enemy.id}`,
      timestamp: Date.now(),
      round,
      actorId: enemy.id,
      actorName: enemy.name,
      actorSide: 'ENEMY',
      vfxKind: 'SUPPORT',
      summary: `❄️ ${enemy.name} is FROZEN solid by Frost Salt and loses its turn!`,
    });
    return events;
  }

  // 0b. Stunned by ICRPG Heavy Effort (10+): enemy recovers and loses its turn!
  if ((enemy.stunnedRounds ?? 0) > 0) {
    enemy.stunnedRounds = Math.max(0, (enemy.stunnedRounds ?? 1) - 1);
    enemy.telegraphedStrike = undefined;
    events.push({
      id: `evt_stun_${round}_${enemy.id}`,
      timestamp: Date.now(),
      round,
      actorId: enemy.id,
      actorName: enemy.name,
      actorSide: 'ENEMY',
      vfxKind: 'SUPPORT',
      summary: `💫 ${enemy.name} is STUNNED from a heavy blow and loses its turn!`,
    });
    return events;
  }
  if ((enemy.stunImmuneRounds ?? 0) > 0) {
    enemy.stunImmuneRounds = Math.max(0, (enemy.stunImmuneRounds ?? 1) - 1);
  }

  // 1. If this enemy wound up a Telegraphed Zone Strike last turn, unleash it now!
  if (enemy.telegraphedStrike) {
    const unleashed = resolveTelegraphedStrike({ enemy, heroes, round, rng });
    if (unleashed) {
      events.push(unleashed);
      return events;
    }
  }

  // 2. Lateral Backline Threat: Enemy Casters in the Backline can Dark-Mend wounded allies if unpressured!
  if (
    enemy.zone === 'ENEMY_BACKLINE' &&
    enemy.attackKind === 'RANGED_SPELL' &&
    enemy.attackBonus >= 4 &&
    allEnemies &&
    allEnemies.length > 1
  ) {
    const woundedAlly = [...allEnemies]
      .filter((e) => e.id !== enemy.id && e.hp > 0 && e.hp <= Math.floor(e.maxHp * 0.6))
      .sort((a, b) => a.hp - b.hp)[0];
    if (woundedAlly && rng() < 0.35) {
      const mendAmt = Math.min(woundedAlly.maxHp - woundedAlly.hp, 6);
      if (mendAmt > 0) {
        woundedAlly.hp += mendAmt;
        events.push({
          id: `evt_emend_${round}_${enemy.id}`,
          timestamp: Date.now(),
          round,
          actorId: enemy.id,
          actorName: enemy.name,
          actorSide: 'ENEMY',
          targetId: woundedAlly.id,
          vfxKind: 'HEAL_PRAYER',
          finalValue: mendAmt,
          isHit: true,
          summary: `✦ ${enemy.name} channels Dark Mend from the Backline, restoring +${mendAmt} HP to ${woundedAlly.name} (${woundedAlly.hp}/${woundedAlly.maxHp})!`,
        });
        return events;
      }
    }
  }

  // 2b. Bosses, Elites & Zone-Specialists may telegraph a heavy Zone Strike (unless TELEGRAPH_SLAM Chunk was shattered!)
  const slamDisabled = Boolean(
    enemy.chunks?.some((c) => c.effect === 'TELEGRAPH_SLAM' && c.destroyed)
  );
  const windup = slamDisabled ? null : tryWindUpTelegraphedStrike({ enemy, heroes, round, rng });
  if (windup) {
    events.push(windup);
    return events;
  }

  const validTargets = getValidHeroTargetsForEnemy(enemy.attackKind, heroes);
  if (validTargets.length === 0) return [];

  let chosen: Hero;
  const taunter = validTargets.find((h) => (h.tauntingRounds ?? 0) > 0);
  if (taunter) {
    chosen = taunter;
  } else if (enemy.attackKind === 'MELEE') {
    // Melee enemies prioritize Forward -> Defensive -> (Ranged only if Defensive fell)
    const priority: PlayerZone[] = ['FORWARD', 'DEFENSIVE', 'RANGED'];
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

  const res = resolveEnemyAttack({ enemy, targetHero: chosen, heroes, allEnemies, round, terrain, realmBlessings, rng });
  if (res.ok) events.push(res.event);
  return events;
}

export function runCompanionAiTurn(params: {
  hero: Hero;
  heroes: Hero[];
  enemies: Enemy[];
  roomTarget: number;
  round: number;
  terrain?: TerrainType;
  inTheDark?: boolean;
  bestiaryKills?: Record<string, number>;
  realmBlessings?: ActiveRealmBlessings;
  rng?: RngFn;
}): CombatEvent[] {
  const { hero, heroes, enemies, roomTarget, round, terrain, inTheDark, bestiaryKills, realmBlessings } = params;
  const rng = params.rng ?? defaultRng;
  const events: CombatEvent[] = [];

  if (hero.hp <= 0) return events;

  // 1. Smart tactical zone positioning — dodge telegraphed zone strikes first!
  const dangerZones = new Set<PlayerZone>(
    enemies
      .filter((e) => e.hp > 0 && e.telegraphedStrike)
      .map((e) => e.telegraphedStrike!.targetZone)
  );
  if (dangerZones.has(hero.zone) && hero.moveRemaining > 0) {
    const idx = PLAYER_ZONE_ORDER.indexOf(hero.zone);
    const adjacent = [PLAYER_ZONE_ORDER[idx - 1], PLAYER_ZONE_ORDER[idx + 1]].filter(
      (z): z is PlayerZone => Boolean(z) && !dangerZones.has(z)
    );
    const safeZone =
      adjacent.find((z) =>
        hero.classId === 'MAGE' || hero.classId === 'RANGER' ? z === 'RANGED' || z === 'DEFENSIVE' : z === 'DEFENSIVE' || z === 'FORWARD'
      ) ?? adjacent[0];
    if (safeZone) {
      const mv = moveHeroToZone(hero, safeZone, round, rng);
      if (mv.ok) events.push(mv.event);
    }
  }

  const hasRangedAlly = heroes.some((h) => h.zone === 'RANGED' && h.hp > 0);
  const otherDefenders = heroes.some(
    (h) => h.id !== hero.id && h.zone === 'DEFENSIVE' && h.hp > 0
  );
  const rangedNeedsGuard = hasRangedAlly && !heroes.some((h) => h.zone === 'DEFENSIVE' && h.hp > 0);
  const isWounded = hero.hp <= Math.floor(hero.maxHp * 0.45);
  const isHealthy = hero.hp >= Math.ceil(hero.maxHp * 0.7);

  if (hero.classId === 'MAGE' || hero.classId === 'RANGER') {
    if (hero.zone === 'FORWARD' && hero.moveRemaining > 0) {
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
        const mv = moveHeroToZone(hero, 'DEFENSIVE', round, rng);
        if (mv.ok) events.push(mv.event);
      }
    } else if (isHealthy && (!hasRangedAlly || otherDefenders)) {
      if (hero.zone === 'DEFENSIVE') {
        const mv = moveHeroToZone(hero, 'FORWARD', round, rng);
        if (mv.ok) events.push(mv.event);
      }
    }
  } else if (hero.classId === 'CLERIC' && hero.moveRemaining > 0) {
    if (hero.zone === 'RANGED') {
      const mv = moveHeroToZone(hero, 'DEFENSIVE', round, rng);
      if (mv.ok) events.push(mv.event);
    } else if (isWounded && hero.zone === 'FORWARD') {
      const mv = moveHeroToZone(hero, 'DEFENSIVE', round, rng);
      if (mv.ok) events.push(mv.event);
    }
  }

  if (hero.actionRemaining <= 0) return events;

  // 2. Cleric healing priority if an ally is Dying or < 50% HP
  if (hero.classId === 'CLERIC') {
    const injured = [...heroes]
      .filter((h) => !h.isDead && (h.hp === 0 || h.hp <= Math.floor(h.maxHp * 0.5)))
      .sort((a, b) => a.hp - b.hp);
    const readyHeals = getHeroAllAbilities(hero).filter(
      (a) =>
        a.kind === 'HEAL_PRAYER' &&
        a.cooldownRemaining === 0 &&
        !(hero.lostSpells ?? []).includes(a.id)
    );
    const heal =
      (injured.length >= 2 ? readyHeals.find((a) => a.targetScope === 'ALL_ALLIES') : undefined) ??
      readyHeals[0];
    if (heal && injured.length > 0) {
      const res = resolveHeroAbility({
        hero,
        abilityId: heal.id,
        targetId: injured[0].id,
        heroes,
        enemies,
        roomTarget,
        round,
        terrain,
        inTheDark,
        rng,
      });
      if (res.ok) events.push(...res.events);
      return events;
    }
  }

  // 3. Pick best usable offensive ability (skipping Roll-to-Cast spells lost for the day!)
  const allAbilities = getHeroAllAbilities(hero);
  let usable = allAbilities.filter(
    (a) =>
      a.cooldownRemaining === 0 &&
      !(hero.lostSpells ?? []).includes(a.id) &&
      a.targetScope !== 'SELF' &&
      a.kind !== 'HEAL_PRAYER' &&
      (hero.zone !== 'RANGED' ||
        a.kind === 'BALLISTIC' ||
        a.kind === 'RANGED_SPELL' ||
        a.kind === 'PRAYER')
  );
  // If a Ranged caster burned out all ranged spells, step forward to Defensive to use fallback Melee strike
  if (usable.length === 0 && hero.zone === 'RANGED' && hero.moveRemaining > 0) {
    const mv = moveHeroToZone(hero, 'DEFENSIVE', round, rng);
    if (mv.ok) {
      events.push(mv.event);
      usable = allAbilities.filter(
        (a) =>
          a.cooldownRemaining === 0 &&
          !(hero.lostSpells ?? []).includes(a.id) &&
          a.targetScope !== 'SELF' &&
          a.kind !== 'HEAL_PRAYER'
      );
    }
  }

  // Priority A: Interrupt an enemy currently winding up a Telegraphed Strike!
  const chargingEnemies = enemies.filter((e) => e.hp > 0 && e.telegraphedStrike);
  if (chargingEnemies.length > 0) {
    const interrupter = usable.find((a) => a.appliesExposed);
    if (interrupter) {
      const valid = getValidEnemyTargetsForHero(hero, interrupter, enemies);
      const target = valid.find((e) => e.telegraphedStrike);
      if (target) {
        const res = resolveHeroAbility({
          hero,
          abilityId: interrupter.id,
          targetId: target.id,
          heroes,
          enemies,
          roomTarget,
          round,
          terrain,
          inTheDark,
          bestiaryKills,
          realmBlessings,
          rng,
        });
        if (res.ok) {
          events.push(...res.events);
          return events;
        }
      }
    }
  }

  // Priority B: Cash in exposedBonusDamage (e.g. Deadeye Shot) on an Exposed or wounded target!
  const exposedEnemies = enemies.filter((e) => e.hp > 0 && (e.exposedRounds ?? 0) > 0);
  const sortedUsable = [...usable].sort((a, b) => {
    const score = (ab: typeof a) =>
      (exposedEnemies.length > 0 && ab.exposedBonusDamage ? 30 : 0) +
      ab.effortDie +
      (ab.bonusDamage ?? 0);
    return score(b) - score(a);
  });

  for (const ability of sortedUsable) {
    const targets = getValidEnemyTargetsForHero(hero, ability, enemies);
    if (targets.length === 0) continue;
    const chosen = [...targets].sort((a, b) => {
      const aExp = (a.exposedRounds ?? 0) > 0 ? 0 : 1;
      const bExp = (b.exposedRounds ?? 0) > 0 ? 0 : 1;
      if (aExp !== bExp) return aExp - bExp;
      return a.hp - b.hp;
    })[0];
    const res = resolveHeroAbility({
      hero,
      abilityId: ability.id,
      targetId: chosen.id,
      heroes,
      enemies,
      roomTarget,
      round,
      terrain,
      inTheDark,
      bestiaryKills,
      realmBlessings,
      rng,
    });
    if (res.ok) {
      events.push(...res.events);
      // Smart AI Hero Coin spend: reroll a miss vs Boss/Elite, or add +1d12 Ultimate on Boss hit when holding 2+ coins
      if (hero.heroCoins > 0 && hero.lastAttempt && (chosen.isBoss || Boolean(chosen.affix))) {
        if (!hero.lastAttempt.isHit) {
          const reroll = spendHeroCoin({
            hero,
            mode: 'REROLL',
            heroes,
            enemies,
            roomTarget,
            round,
            rng,
          });
          if (reroll.ok) events.push(reroll.event);
        } else if (chosen.isBoss && chosen.hp > 0 && hero.heroCoins >= 2) {
          const ult = spendHeroCoin({
            hero,
            mode: 'ULTIMATE',
            heroes,
            enemies,
            roomTarget,
            round,
            rng,
          });
          if (ult.ok) events.push(ult.event);
        }
      }
      return events;
    }
  }

  return events;
}
