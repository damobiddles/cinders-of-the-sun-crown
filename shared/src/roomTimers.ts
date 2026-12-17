import type { BossChunk, CombatEvent, DungeonRoomState, Enemy, Hero, RoomObjectiveState, RoomTimerState, TerrainType } from './types.js';
import { applySanityDamage, getEffectiveAC, getHeroEffortBonus, getHeroMasteryInfo, getHeroStat, rollDie, uid, type RngFn } from './rules.js';
import { escalateChosenTarget, weakenChosenTarget } from './scaling.js';

interface ThreeTTemplate {
  threatName: string;
  threatIcon: string;
  threatSaveStat: 'DEX' | 'CON' | 'WIS' | 'DEFENSE';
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
    threatName: 'Shattering Shrapnel Volley',
    threatIcon: '🛡️',
    threatSaveStat: 'DEFENSE',
    threatDamage: 6,
    threatDescription: 'Jagged iron shrapnel erupts across the hall — Roll DEFENSE (d20 + Defense) vs Room TN!',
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
  {
    threatName: 'Seismic Vault Shockwave',
    threatIcon: '💥',
    threatSaveStat: 'DEFENSE',
    threatDamage: 5,
    threatDescription: 'A bone-rattling shockwave sweeps the chamber — Roll DEFENSE (d20 + Defense) vs Room TN!',
    treat: {
      id: 'treat_oil_brazier_2',
      name: 'Topple Brazier Pyre',
      icon: '🔥',
      stat: 'STR',
      description: 'STR vs Room TN: Coats Enemy Frontline in flammable Oil & deals 3 Fire DMG.',
      effectKind: 'OIL_FRONTLINE',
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

  // Always tick Room Objective (Task Hearts) countdown every round — independent of Room Timer surges!
  let objectiveEscalation = '';
  const obj = room.roomObjective;
  if (obj && !obj.completed && !obj.failed) {
    obj.roundsLeft = Math.max(0, obj.roundsLeft - 1);
    if (obj.roundsLeft === 0) {
      obj.failed = true;
      const prevTn = room.targetNumber;
      room.targetNumber = escalateChosenTarget(room.targetNumber);
      objectiveEscalation = `⚠️ OBJECTIVE EXPIRED (${obj.name}): Room Target escalates ${prevTn} → ${room.targetNumber}!`;
    }
  }

  const timer = room.roomTimer;
  if (!timer) {
    if (objectiveEscalation && obj) {
      return {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorName: `${obj.icon} ${obj.name}`,
        actorSide: 'GM',
        vfxKind: 'HAZARD',
        summary: objectiveEscalation,
      };
    }
    return null;
  }

  timer.roundsLeft = Math.max(0, timer.roundsLeft - 1);
  if (timer.roundsLeft > 0) {
    if (objectiveEscalation && obj) {
      return {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorName: `${obj.icon} ${obj.name}`,
        actorSide: 'GM',
        vfxKind: 'HAZARD',
        summary: objectiveEscalation,
      };
    }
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
    // ICRPG Master Edition (p. 108): Active "Roll DEFENSE!" uses d20 + (effectiveAC - 10) vs Room TN!
    const baseMod =
      stat === 'DEFENSE'
        ? Math.min(10, Math.max(0, getEffectiveAC(h, heroes, room.terrain) - 10))
        : getHeroStat(h, stat);
    const mod = baseMod + masterySave;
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
      // ICRPG Horror Mode: Bleakmoor / Spectral surges also erode 1 Sanity!
      let sanityTag = '';
      if (room.terrain === 'WITCHMOOR' || stat === 'WIS') {
        const s = applySanityDamage(h, 1);
        sanityTag = ` [🧠 Sanity ${s.sanity}/10]`;
      }
      notes.push(
        `${h.name} FAILED (${total} vs TN ${tn}) −${timer.threatDamage} HP${sanityTag}${h.hp === 0 ? ' [DOWN!]' : ''}`
      );
    }
  }

  if (objectiveEscalation) {
    objectiveEscalation = ` ${objectiveEscalation}`;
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
    summary: `⏱ ROOM TIMER HIT 0 — ${timer.threatIcon} ${timer.threatName} (${stat === 'DEFENSE' ? 'DEFENSE Roll' : `${stat} Save`} vs TN ${tn}): ${notes.join(' • ')}.${objectiveEscalation} Timer resets to ${timer.maxRounds}.`,
  };
}

/**
 * Spawns an ICRPG Master Edition Task Heart Objective (1-2 Hearts = 10-20 Effort, pp. 12-13, 84)
 * for Boss fights and Elite chambers.
 */
export function buildRoomObjectiveForEncounter(
  isBoss: boolean,
  terrain?: TerrainType,
  rng: RngFn = Math.random
): RoomObjectiveState | undefined {
  if (!isBoss && terrain !== 'WITCHMOOR' && rng() > 0.35) return undefined;
  const hearts = isBoss ? 2 : 1;
  const templates: Array<{ name: string; icon: string; stat: 'STR' | 'DEX' | 'INT' | 'WIS' }> = [
    { name: 'Shatter Blood Obelisk', icon: '🩸', stat: 'STR' },
    { name: 'Seal the Shadow Rift', icon: '🌀', stat: 'INT' },
    { name: 'Disarm Runic Ward-Lock', icon: '🗝️', stat: 'DEX' },
    { name: 'Consecrate Defiled Altar', icon: '🕯️', stat: 'WIS' },
  ];
  const pick = templates[Math.floor(rng() * templates.length)];
  return {
    id: uid('obj', rng),
    name: pick.name,
    icon: pick.icon,
    stat: pick.stat,
    hearts,
    effortCurrent: 0,
    effortMax: hearts * 10,
    roundsLeft: isBoss ? 4 : 3,
    rewardSummary: 'Drops Room Target by 1 rung & Exposes all foes!',
    penaltySummary: 'Escalates Room Target up 1 rung when timer expires!',
    completed: false,
    failed: false,
  };
}

/**
 * Lets the active Hero spend their Action to chip away at the Room Objective's Task Hearts (p. 12).
 */
export function workRoomObjective(params: {
  hero: Hero;
  room: DungeonRoomState;
  enemies: Enemy[];
  round: number;
  rng?: RngFn;
}): { ok: true; event: CombatEvent } | { ok: false; reason: string } {
  const { hero, room, enemies, round } = params;
  const rng = params.rng ?? Math.random;
  const obj = room.roomObjective;
  if (!obj) return { ok: false, reason: 'No active Room Objective in this chamber.' };
  if (obj.completed) return { ok: false, reason: `${obj.name} is already completed!` };
  if (obj.failed) return { ok: false, reason: `${obj.name} has already expired.` };
  if (hero.actionRemaining <= 0) return { ok: false, reason: 'No Action remaining this turn.' };
  if (hero.hp <= 0 || hero.isDead) return { ok: false, reason: 'Downed Characters cannot work Objectives.' };

  hero.actionRemaining -= 1;
  const tn = room.targetNumber;
  const d20 = rollDie(20, rng);
  if (d20 === 20) hero.nat20Count = (hero.nat20Count ?? 0) + 1;
  const statBonus = getHeroStat(hero, obj.stat);
  const total = d20 + statBonus;
  const isCrit = d20 === 20;
  const success = isCrit || (d20 !== 1 && total >= tn);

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
        vfxKind: 'SUPPORT',
        d20Roll: d20,
        statBonus,
        targetNumber: tn,
        isHit: false,
        summary: `${obj.icon} ${hero.name} works on ${obj.name} (${obj.stat} ${total} vs TN ${tn}) but makes no progress!`,
      },
    };
  }

  // Effort Die: d12 on Crit, d10 for Magic (INT/WIS), d6 for Tools/Weapons (STR/DEX)
  const effDie = isCrit ? 12 : obj.stat === 'INT' || obj.stat === 'WIS' ? 10 : 6;
  const effKind = obj.stat === 'INT' || obj.stat === 'WIS' ? 'RANGED_SPELL' : 'MELEE';
  const effort = rollDie(effDie, rng) + Math.max(0, getHeroEffortBonus(hero, effKind));
  obj.effortCurrent = Math.min(obj.effortMax, obj.effortCurrent + effort);
  const finished = obj.effortCurrent >= obj.effortMax;

  let bonusNote = '';
  if (finished) {
    obj.completed = true;
    const prevTn = room.targetNumber;
    room.targetNumber = weakenChosenTarget(room.targetNumber);
    for (const e of enemies) {
      if (e.hp > 0) e.exposedRounds = 2;
    }
    bonusNote = ` 🎉 OBJECTIVE COMPLETE! Room Target drops ${prevTn} → ${room.targetNumber} & ALL foes are EXPOSED!`;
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
      vfxKind: 'SUPPORT',
      d20Roll: d20,
      statBonus,
      targetNumber: tn,
      isCrit,
      isHit: true,
      effortRoll: effort,
      effortDie: effDie,
      finalValue: effort,
      summary: `${obj.icon} ${hero.name} drives +${effort} Effort into ${obj.name} (${obj.effortCurrent}/${obj.effortMax})${bonusNote}`,
    },
  };
}

/**
 * ICRPG Master Edition Destructible Multi-Chunk Bosses (p. 110):
 * Attaches 2–3 themed 1-Heart (10 HP) targetable Chunks to any Boss enemy.
 */
export function attachBossChunks(enemy: Enemy, rng: RngFn = Math.random): void {
  if (!enemy.isBoss || (enemy.chunks && enemy.chunks.length > 0)) return;
  const chunks: BossChunk[] = [
    {
      id: uid('chunk', rng),
      name: enemy.family === 'UNDEAD' ? 'Reaper Scythe Arm' : 'Crushing Hammer Arm',
      icon: '🔨',
      hp: 10,
      maxHp: 10,
      effect: 'TELEGRAPH_SLAM',
      effectSummary: 'Disables Telegraphed Zone Slams',
      destroyed: false,
    },
    {
      id: uid('chunk', rng),
      name: enemy.family === 'UNDEAD' ? 'Soul Phylactery' : 'Iron Carapace',
      icon: enemy.family === 'UNDEAD' ? '⚱️' : '🛡️',
      hp: 10,
      maxHp: 10,
      effect: enemy.family === 'UNDEAD' ? 'REGEN_AURA' : 'ARMOR_PLATE',
      effectSummary:
        enemy.family === 'UNDEAD'
          ? 'Stops Boss Regeneration'
          : 'Strips -2 Boss Armor Mitigation',
      destroyed: false,
    },
    {
      id: uid('chunk', rng),
      name: 'Sunder Maw / Claw',
      icon: '🦷',
      hp: 10,
      maxHp: 10,
      effect: 'SUNDER_CLAW',
      effectSummary: 'Stops Gear Sunder & lowers Boss Attack by -2',
      destroyed: false,
    },
  ];
  enemy.chunks = chunks;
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
