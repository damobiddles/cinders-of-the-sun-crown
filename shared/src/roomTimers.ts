import type { CombatEvent, DungeonRoomState, Enemy, Hero, RoomTimerState, TerrainType } from './types.js';
import { getHeroMasteryInfo, getHeroStat, rollDie, uid, type RngFn } from './rules.js';

interface ThreeTTemplate {
  threatName: string;
  threatIcon: string;
  threatSaveStat: 'DEX' | 'CON' | 'WIS';
  threatDamage: number;
  threatDescription: string;
  treat: RoomTimerState['treat'];
}

const THREE_T_TEMPLATES: readonly ThreeTTemplate[] = [
  {
    threatName: 'Collapsing Vault Masonry',
    threatIcon: '🪨',
    threatSaveStat: 'DEX',
    threatDamage: 5,
    threatDescription: 'Falling stone slabs crash down — Roll DEX vs Room TN (ignores Armor)!',
    treat: {
      id: 'treat_oil_brazier',
      name: 'Kick Hanging Oil Brazier',
      icon: '🔥',
      stat: 'STR',
      description: 'STR vs Room TN: Coats Enemy Frontline in flammable Oil & deals 3 Fire DMG.',
      effectKind: 'OIL_FRONTLINE',
      used: false,
    },
  },
  {
    threatName: 'Creeping Tomb Miasma',
    threatIcon: '☠️',
    threatSaveStat: 'CON',
    threatDamage: 4,
    threatDescription: 'Choking grave-mist floods the chamber — Roll CON vs Room TN (ignores Armor)!',
    treat: {
      id: 'treat_sanctified_font',
      name: 'Tap Sanctified Basin',
      icon: '✨',
      stat: 'WIS',
      description: 'WIS vs Room TN: Heals all conscious Characters +4 HP & cleanses Poison/Bleed.',
      effectKind: 'HEAL_PARTY',
      used: false,
    },
  },
  {
    threatName: 'Spectral Choir Wail',
    threatIcon: '👻',
    threatSaveStat: 'WIS',
    threatDamage: 5,
    threatDescription: 'A mind-shattering shriek echoes — Roll WIS vs Room TN (ignores Armor)!',
    treat: {
      id: 'treat_ward_crystal',
      name: 'Shatter Resonant Ward-Crystal',
      icon: '💎',
      stat: 'INT',
      description: 'INT vs Room TN: Blasts every enemy with EXPOSED (-3 TN) & 3 Arcane DMG.',
      effectKind: 'EXPOSE_ALL_FOES',
      used: false,
    },
  },
  {
    threatName: 'Searing Cinder Gale',
    threatIcon: '🌋',
    threatSaveStat: 'DEX',
    threatDamage: 5,
    threatDescription: 'A wave of ash & embers sweeps the field — Roll DEX vs Room TN (ignores Armor)!',
    treat: {
      id: 'treat_drop_portcullis',
      name: 'Drop Counterweight Portcullis',
      icon: '⚙️',
      stat: 'DEX',
      description: 'DEX vs Room TN: Slams all standing foes for 5 crushing DMG!',
      effectKind: 'DAMAGE_ALL_FOES',
      used: false,
    },
  },
];

/**
 * Spawns an authentic ICRPG Master Edition "Three T's" Room Timer (d4 die),
 * AC-bypassing Room Target Save Threat, and 1-use Interactive Treat.
 */
export function buildRoomTimerForEncounter(
  terrain?: TerrainType,
  isBoss = false,
  rng: RngFn = Math.random
): RoomTimerState {
  const maxRounds = isBoss ? 3 : Math.max(2, rollDie(4, rng)); // 2..4 rounds (bosses tick tighter at 3)
  let idx = Math.floor(rng() * THREE_T_TEMPLATES.length);
  if (terrain === 'SWAMP' || terrain === 'WITCHMOOR') idx = 1;
  else if (terrain === 'VOLCANO') idx = 3;
  else if (terrain === 'CAVE_PEAKS') idx = 0;

  const tpl = THREE_T_TEMPLATES[idx % THREE_T_TEMPLATES.length];
  return {
    roundsLeft: maxRounds,
    maxRounds,
    threatName: tpl.threatName,
    threatIcon: tpl.threatIcon,
    threatSaveStat: tpl.threatSaveStat,
    threatDamage: isBoss ? tpl.threatDamage + 1 : tpl.threatDamage,
    threatDescription: tpl.threatDescription,
    treat: { ...tpl.treat, used: false },
  };
}

/**
 * Ticks the visible ICRPG d4 Room Timer at the end of a combat round.
 * When roundsLeft hits 0, forces every conscious Hero to roll a Room Target Save
 * (DEX / CON / WIS vs room.targetNumber — bypassing Armor Class!) and resets the die.
 */
export function tickRoomTimerEndOfRound(params: {
  room: DungeonRoomState;
  heroes: Hero[];
  round: number;
  rng?: RngFn;
}): CombatEvent | null {
  const { room, heroes, round } = params;
  const rng = params.rng ?? Math.random;
  const timer = room.roomTimer;
  if (!timer) return null;

  timer.roundsLeft = Math.max(0, timer.roundsLeft - 1);
  if (timer.roundsLeft > 0) {
    return null;
  }

  // Threat triggers! Every conscious Character rolls Save vs Room Target (ignores AC!)
  const tn = room.targetNumber;
  const stat = timer.threatSaveStat;
  const notes: string[] = [];
  const hitIds: string[] = [];

  for (const h of heroes) {
    if (h.isDead || h.hp <= 0) continue;
    const d20 = rollDie(20, rng);
    const masterySave = getHeroMasteryInfo(h).saveBonus;
    const mod = getHeroStat(h, stat) + masterySave;
    const total = d20 + mod;
    const saved = d20 === 20 || (d20 !== 1 && total >= tn);
    if (saved) {
      notes.push(`${h.name} SAVED (${total} vs TN ${tn})`);
    } else {
      h.hp = Math.max(0, h.hp - timer.threatDamage);
      hitIds.push(h.id);
      if (h.hp === 0 && h.dyingTimer === null) {
        h.dyingTimer = rollDie(4, rng);
      }
      notes.push(
        `${h.name} FAILED (${total} vs TN ${tn}) −${timer.threatDamage} HP${h.hp === 0 ? ' [DOWN!]' : ''}`
      );
    }
  }

  // Reset the d4 timer die for the next surge
  timer.roundsLeft = timer.maxRounds;

  return {
    id: uid('evt', rng),
    timestamp: Date.now(),
    round,
    actorName: `${timer.threatIcon} ${timer.threatName}`,
    actorSide: 'GM',
    targetIds: hitIds,
    vfxKind: 'HAZARD',
    targetNumber: tn,
    finalValue: hitIds.length > 0 ? timer.threatDamage : 0,
    summary: `⏱ ROOM TIMER HIT 0 — ${timer.threatIcon} ${timer.threatName} (${stat} Save vs TN ${tn}, ignores AC): ${notes.join(' • ')}. Timer resets to ${timer.maxRounds}.`,
  };
}

/**
 * Lets the active Hero spend their Action to trigger the Room's Interactive Treat!
 */
export function triggerRoomTreat(params: {
  hero: Hero;
  room: DungeonRoomState;
  heroes: Hero[];
  enemies: Enemy[];
  round: number;
  rng?: RngFn;
}): { ok: true; event: CombatEvent } | { ok: false; reason: string } {
  const { hero, room, heroes, enemies, round } = params;
  const rng = params.rng ?? Math.random;
  const timer = room.roomTimer;
  if (!timer || !timer.treat) return { ok: false, reason: 'No interactive Room Treat in this chamber.' };
  if (timer.treat.used) return { ok: false, reason: `${timer.treat.name} has already been triggered.` };
  if (hero.actionRemaining <= 0) return { ok: false, reason: 'No Action remaining this turn.' };
  if (hero.hp <= 0 || hero.isDead) return { ok: false, reason: 'Downed Characters cannot trigger Room Treats.' };

  hero.actionRemaining -= 1;
  const treat = timer.treat;
  const tn = Math.max(8, room.targetNumber - 2); // Slightly favorable so players love interacting with rooms!
  const d20 = rollDie(20, rng);
  const mod = getHeroStat(hero, treat.stat);
  const total = d20 + mod;
  const success = d20 === 20 || (d20 !== 1 && total >= tn);

  if (!success) {
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        vfxKind: 'HAZARD',
        d20Roll: d20,
        statBonus: mod,
        targetNumber: tn,
        isHit: false,
        summary: `${hero.name} tries to trigger ${treat.icon} ${treat.name} (${treat.stat} ${total} vs TN ${tn}) — fails to spring it!`,
      },
    };
  }

  treat.used = true;
  const livingEnemies = enemies.filter((e) => e.hp > 0);
  let effectNote = '';

  if (treat.effectKind === 'OIL_FRONTLINE') {
    const front = livingEnemies.filter((e) => e.zone === 'ENEMY_FRONTLINE');
    const targets = front.length > 0 ? front : livingEnemies;
    for (const e of targets) {
      e.oiledRounds = Math.max(e.oiledRounds ?? 0, 2);
      e.hp = Math.max(0, e.hp - 3);
    }
    effectNote = `drenched ${targets.length} foe(s) in flammable Oil & dealt 3 Fire DMG each!`;
  } else if (treat.effectKind === 'DAMAGE_ALL_FOES') {
    for (const e of livingEnemies) {
      e.hp = Math.max(0, e.hp - 5);
    }
    effectNote = `slammed all ${livingEnemies.length} standing foe(s) for 5 crushing DMG!`;
  } else if (treat.effectKind === 'EXPOSE_ALL_FOES') {
    for (const e of livingEnemies) {
      e.exposedRounds = Math.max(e.exposedRounds ?? 0, 1);
      e.hp = Math.max(0, e.hp - 3);
    }
    effectNote = `shattered the ward — all ${livingEnemies.length} foe(s) take 3 Arcane DMG & are EXPOSED (-3 TN)!`;
  } else {
    for (const h of heroes) {
      if (!h.isDead && h.hp > 0) {
        h.hp = Math.min(h.maxHp, h.hp + 4);
        h.poisonRounds = 0;
        h.bleedRounds = 0;
      }
    }
    effectNote = `bathed the party in sanctified light (+4 HP each & cleansed Poison/Bleed)!`;
  }

  return {
    ok: true,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      vfxKind: 'HAZARD',
      d20Roll: d20,
      statBonus: mod,
      targetNumber: tn,
      isHit: true,
      summary: `${treat.icon} ROOM TREAT! ${hero.name} triggers ${treat.name} (${treat.stat} ${total} vs TN ${tn}) — ${effectNote}`,
    },
  };
}
