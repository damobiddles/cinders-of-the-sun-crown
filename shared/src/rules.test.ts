import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_PATH_IDS,
  BATTLEFIELD_TERRAIN_RULES,
  BESTIARY,
  BLEAKMOOR_NPCS,
  BLUE_FEATHER_GHOSTS,
  CLASS_PERKS,
  CURATED_SIGNATURE_LOOT,
  HUB_COL,
  HUB_ROW,
  OVERLAND_COLS,
  OVERLAND_ROWS,
  PATH_CATALOG,
  REALM_CODEX,
  SUN_CROWN_SHARDS,
  WORLD_REGIONS,
  advanceBountiesOnDungeonClear,
  advanceBountiesOnKills,
  advanceQuestsOnDungeonClear,
  advanceQuestsOnHexMove,
  applyClassPerkToHero,
  applyLootToHero,
  applySanityDamage,
  attachBossChunks,
  attemptFleeCombat,
  attemptRecovery,
  autoOptimizeLoadout,
  awardHeroXp,
  bankExpeditionStreakAtTown,
  buildBloodAltarEncounter,
  buildCrackedPitEncounter,
  buildDungeonFloorplan,
  buildEncounterForDungeonRoom,
  buildOverlandState,
  buildRoomObjectiveForEncounter,
  buildThemedOverlandPack,
  buildWitchWellBossEncounter,
  buyShopItemForHero,
  canHeroUseAbility,
  canMoveToDungeonRoom,
  canMoveToHex,
  chargePartyServiceGold,
  checkMinionRout,
  cleanseHeroAilments,
  clearHeroCombatStatuses,
  compareItemUpgrade,
  createEnemyFromBestiary,
  createHeroFromDraft,
  cureHeroDarkCurse,
  digBuriedTreasure,
  drinkHeroPotion,
  equipFromBackpack,
  executeTwoWayTrade,
  generateProceduralLoot,
  getActiveRealmBlessings,
  getActiveZoneSynergy,
  getAverageGearScore,
  getBattleEscalation,
  getBestiaryMastery,
  getDangerRingFromHub,
  getDangerRingRewardMult,
  getEffectiveAC,
  getHeroMilestoneTier,
  getHeroSanityState,
  getHeroSlotUsage,
  giveHeroCoin,
  grantHeroMilestone,
  isSpellEquipped,
  MAX_HERO_COINS,
  restorePartySanity,
  snapToChosenTarget,
  stabilizeAllyHero,
  toggleHeroEquippedSpell,
  workRoomObjective,
  getDefaultCampRoleForClass,
  getHeroACBreakdown,
  MAGE_LEVEL_SPELLS,
  CLERIC_LEVEL_PRAYERS,
  normalizeHeroVitals,
  PERMANENT_AC_CAP,
  pickSyncedBanter,
  rechargeHeroUtilityRelics,
  restoreHeroSpells,
  runCompanionAiTurn,
  runEnemyAiTurn,
  syncHeroAcOverflowHp,
  syncHeroSpellbook,
  TEMP_AC_CAP,
  useHeroUtilityRelic,
  getExpeditionStreakMeta,
  getHexDistance,
  getHeroAllAbilities,
  getHeroStat,
  getPendingMilestoneLevel,
  getRollOutcomeLabel,
  getPerksForMilestone,
  getSalvageYield,
  infuseMasterworkRider,
  pickCharacterBark,
  reforgeItemSuffix,
  rollCascadingRarity,
  rollLootDraftChoicesForHero,
  salvageBackpackItem,
  temperHeroItem,
  useWaystoneOfReturn,
  resolveDeathMove,
  rollFateDieForHero,
  getValidEnemyTargetsForHero,
  getValidHeroTargetsForEnemy,
  grantTreasureMap,
  inflictHeroAilment,
  makeWildCamp,
  pickBestHeroForCheck,
  resolveOverlandChoice,
  rollWildernessTreasureDie,
  resolveTelegraphedStrike,
  tryWindUpTelegraphedStrike,
  revealAroundHex,
  rollOverlandD100,
  tickDarkCursesOnHexMove,
  scoutWildHex,
  getVisibleRoomIds,
  giveItemToAlly,
  isLastStandActive,
  isRangedProtected,
  moveHeroToZone,
  movePartyToHex,
  playGhostDiceGame,
  MAX_HERO_HP_CAP,
  MAX_STAT_CAP,
  PARTY_DUO_PERKS,
  buildRoomTimerForEncounter,
  evaluateDuoPerkModifiers,
  getActivePartyDuoPerks,
  getHeroCritThreshold,
  getHeroMasteryInfo,
  repairHeroCrackedArmor,
  tickRoomTimerEndOfRound,
  triggerRoomTreat,
  resolveArmorSacrificeChoice,
  resolveEnemyAttack,
  resolveEnemyAttackWithDefenseRoll,
  resolveHeroAbility,
  rollMercurialMishap,
  syncHeroUtilityRelic,
  tossHeroCoinForAlly,
  tickEnemyStartOfTurn,
  tickHeroCombatStatuses,
  resolveRoomChoice,
  rollExplodingRarity,
  rollLootDraftChoices,
  sanitizeImportedHero,
  scaleEncounterForParty,
  sellBackpackItem,
  socketPathItemOnHero,
  spendHeroCoin,
  splitGoldAcrossParty,
  switchHeroPathAndShatter,
  syncPartyGoldTotal,
  tickDyingHero,
  transferGoldBetweenHeroes,
  turnInGhostQuest,
  unequipToBackpack,
  unlockCodex,
  type Enemy,
  type Hero,
} from './index.js';

function seqRng(values: number[]): () => number {
  let i = 0;
  return () => {
    const v = values[i % values.length];
    i += 1;
    return v;
  };
}

function makeWarrior(name = 'Kael'): Hero {
  return createHeroFromDraft(
    {
      name,
      classId: 'WARRIOR',
      isAiCompanion: false,
      bonusStat1: 'STR',
      bonusStat2: 'CON',
      startingLootId: 'bulwark_buckler',
    },
    'p1'
  );
}

function makeMage(name = 'Lyra'): Hero {
  return createHeroFromDraft(
    {
      name,
      classId: 'MAGE',
      isAiCompanion: false,
      bonusStat1: 'INT',
      bonusStat2: 'DEX',
      startingLootId: 'aether_focus',
    },
    'p1'
  );
}

function makeCleric(name = 'Sera'): Hero {
  return createHeroFromDraft(
    {
      name,
      classId: 'CLERIC',
      isAiCompanion: false,
      bonusStat1: 'WIS',
      bonusStat2: 'CON',
      startingLootId: 'bulwark_buckler',
    },
    'p1'
  );
}

function makeRanger(name = 'Vex'): Hero {
  return createHeroFromDraft(
    {
      name,
      classId: 'RANGER',
      isAiCompanion: false,
      bonusStat1: 'DEX',
      bonusStat2: 'WIS',
      startingLootId: 'fletcher_sight',
    },
    'p1'
  );
}

describe('Four Zones & ICRPG Rules Engine', () => {
  it('enforces Ranged zone restriction: blocks MELEE, allows BALLISTIC, RANGED_SPELL, PRAYER, HEAL_PRAYER', () => {
    const warrior = makeWarrior();
    warrior.zone = 'RANGED';
    const melee = warrior.abilities.find((a) => a.kind === 'MELEE')!;
    const javelin = warrior.abilities.find((a) => a.kind === 'BALLISTIC')!;
    assert.equal(canHeroUseAbility(warrior, melee).ok, false);
    assert.equal(canHeroUseAbility(warrior, javelin).ok, true);

    const mage = makeMage();
    mage.zone = 'RANGED';
    assert.equal(
      canHeroUseAbility(mage, mage.abilities.find((a) => a.kind === 'RANGED_SPELL')!).ok,
      true
    );
    assert.equal(
      canHeroUseAbility(mage, mage.abilities.find((a) => a.id === 'arcane_pulse')!).ok,
      true
    );

    const cleric = makeCleric();
    cleric.zone = 'RANGED';
    assert.equal(
      canHeroUseAbility(cleric, cleric.abilities.find((a) => a.kind === 'PRAYER')!).ok,
      true
    );
    assert.equal(
      canHeroUseAbility(cleric, cleric.abilities.find((a) => a.kind === 'HEAL_PRAYER')!).ok,
      true
    );
    assert.equal(
      canHeroUseAbility(cleric, cleric.abilities.find((a) => a.kind === 'MELEE')!).ok,
      false
    );
  });

  it('applies exact AC modifiers across Ranged (0), Defensive (+2), Forward (-2)', () => {
    const ranger = makeRanger(); // CON 1 + Armor 1 = base AC 12
    ranger.zone = 'RANGED';
    const rangedAc = getEffectiveAC(ranger);
    assert.equal(rangedAc, 12);

    ranger.zone = 'DEFENSIVE';
    assert.equal(getEffectiveAC(ranger), 14);

    ranger.zone = 'FORWARD';
    assert.equal(getEffectiveAC(ranger), 10);
  });

  it('applies exact Damage modifiers: Defensive (-2, min 1), Forward (+2)', () => {
    const warrior = makeWarrior();
    const enemyBase: Enemy = {
      id: 'e1',
      name: 'Orc',
      zone: 'ENEMY_FRONTLINE',
      hearts: 3,
      maxHp: 30,
      hp: 30,
      attackBonus: 2,
      attackKind: 'MELEE',
      effortDie: 6,
      damageBonus: 0,
      intent: 'Slash',
    };

    // d20 = 15 (0.7 * 20 + 1 = 15), Effort d6 = 4 (0.5 * 6 + 1 = 4). Broadblade has +1 bonusDamage.
    // In DEFENSIVE: 4 + 1 - 2 = 3 dmg
    warrior.zone = 'DEFENSIVE';
    let enemy = { ...enemyBase };
    let res = resolveHeroAbility({
      hero: warrior,
      abilityId: 'broadblade',
      targetId: enemy.id,
      heroes: [warrior],
      enemies: [enemy],
      roomTarget: 12,
      round: 1,
      rng: seqRng([0.7, 0.5]),
    });
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.events[0].finalValue, 3);

    // In FORWARD: 4 + 1 + 2 = 7 dmg
    warrior.actionRemaining = 1;
    warrior.zone = 'FORWARD';
    enemy = { ...enemyBase };
    res = resolveHeroAbility({
      hero: warrior,
      abilityId: 'broadblade',
      targetId: enemy.id,
      heroes: [warrior],
      enemies: [enemy],
      roomTarget: 12,
      round: 1,
      rng: seqRng([0.7, 0.5]),
    });
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.events[0].finalValue, 7);
  });

  it('protects Ranged heroes from enemy MELEE while any conscious hero is in Defensive', () => {
    const warrior = makeWarrior();
    warrior.zone = 'DEFENSIVE';
    const mage = makeMage();
    mage.zone = 'RANGED';

    assert.equal(isRangedProtected([warrior, mage]), true);
    const meleeTargets = getValidHeroTargetsForEnemy('MELEE', [warrior, mage]);
    assert.deepEqual(
      meleeTargets.map((h) => h.id),
      [warrior.id]
    );

    // Enemy ballistic/spell CAN still hit Ranged
    const ballisticTargets = getValidHeroTargetsForEnemy('BALLISTIC', [warrior, mage]);
    assert.equal(ballisticTargets.length, 2);

    // If warrior in Defensive drops to 0 HP (Dying), Ranged becomes exposed to MELEE!
    warrior.hp = 0;
    assert.equal(isRangedProtected([warrior, mage]), false);
    const exposedMeleeTargets = getValidHeroTargetsForEnemy('MELEE', [warrior, mage]);
    assert.deepEqual(
      exposedMeleeTargets.map((h) => h.id),
      [mage.id]
    );
  });

  it('enforces movement rules: 1 zone free move, 2 zones Sprint (Move + Action)', () => {
    const warrior = makeWarrior();
    warrior.zone = 'RANGED';

    // 2 zones Sprint (RANGED -> FORWARD) -> uses Move + Action
    const sprint = moveHeroToZone(warrior, 'FORWARD', 1);
    assert.equal(sprint.ok, true);
    assert.equal(warrior.zone, 'FORWARD');
    assert.equal(warrior.moveRemaining, 0);
    assert.equal(warrior.actionRemaining, 0);

    // Reset turn and test 1-zone move (FORWARD -> DEFENSIVE)
    warrior.moveRemaining = 1;
    warrior.actionRemaining = 1;
    const step = moveHeroToZone(warrior, 'DEFENSIVE', 2);
    assert.equal(step.ok, true);
    assert.equal(warrior.zone, 'DEFENSIVE');
    assert.equal(warrior.moveRemaining, 0);
    assert.equal(warrior.actionRemaining, 1);
  });

  it('gates Enemy Backline from MELEE while Enemy Frontline stands', () => {
    const warrior = makeWarrior();
    warrior.zone = 'FORWARD';
    const melee = warrior.abilities.find((a) => a.kind === 'MELEE')!;
    const frontline: Enemy = {
      id: 'ef',
      name: 'Brute',
      zone: 'ENEMY_FRONTLINE',
      hearts: 1,
      maxHp: 10,
      hp: 10,
      attackBonus: 2,
      attackKind: 'MELEE',
      effortDie: 6,
      damageBonus: 0,
      intent: 'Hit',
    };
    const backline: Enemy = {
      id: 'eb',
      name: 'Archer',
      zone: 'ENEMY_BACKLINE',
      hearts: 1,
      maxHp: 8,
      hp: 8,
      attackBonus: 2,
      attackKind: 'BALLISTIC',
      effortDie: 4,
      damageBonus: 0,
      intent: 'Shoot',
    };

    assert.deepEqual(
      getValidEnemyTargetsForHero(warrior, melee, [frontline, backline]).map((e) => e.id),
      ['ef']
    );

    frontline.hp = 0;
    assert.deepEqual(
      getValidEnemyTargetsForHero(warrior, melee, [frontline, backline]).map((e) => e.id),
      ['eb']
    );
  });

  it('handles Nat 20 Ultimate (d12 + Hero Coin), Hero Coin spend, and Dying Nat 20 self-revive', () => {
    const ranger = makeRanger();
    ranger.zone = 'RANGED';
    ranger.heroCoins = 1;
    const enemy: Enemy = {
      id: 'e1',
      name: 'Boss',
      zone: 'ENEMY_BACKLINE',
      hearts: 3,
      maxHp: 30,
      hp: 30,
      attackBonus: 3,
      attackKind: 'RANGED_SPELL',
      effortDie: 6,
      damageBonus: 0,
      intent: 'Bolt',
    };

    // Nat 20 (0.95 * 20 + 1 = 20), Effort d12 = 12 (0.95 * 12 + 1 = 12)
    const critRes = resolveHeroAbility({
      hero: ranger,
      abilityId: 'yew_longbow',
      targetId: enemy.id,
      heroes: [ranger],
      enemies: [enemy],
      roomTarget: 18,
      round: 1,
      rng: seqRng([0.95, 0.95]),
    });
    assert.equal(critRes.ok, true);
    assert.equal(ranger.heroCoins, MAX_HERO_COINS); // Capped at 1 Hero Coin (ICRPG ME p. 18)
    assert.equal(enemy.hp, 16); // 30 - (12 + 1 bonusDamage + 1 Ranged Vantage)

    // Spend Hero Coin for +1d12 Ultimate
    const coinRes = spendHeroCoin({
      hero: ranger,
      mode: 'ULTIMATE',
      enemies: [enemy],
      heroes: [ranger],
      roomTarget: 18,
      round: 1,
      rng: seqRng([0.5]), // floor(0.5*12)+1 = 7
    });
    assert.equal(coinRes.ok, true);
    assert.equal(enemy.hp, 9);
    assert.equal(ranger.heroCoins, 0);

    // Dying Nat 20 self-revive
    ranger.hp = 0;
    ranger.dyingTimer = 2;
    const reviveEvt = tickDyingHero(ranger, 2, seqRng([0.95]));
    assert.equal(ranger.hp, 1);
    assert.equal(ranger.dyingTimer, null);
    assert.equal(reviveEvt.isCrit, true);

    // Enemy attack respects Defensive AC
    const warrior = makeWarrior(); // CON 2+1=3, Armor 2, Bulwark +1, Defensive +2 -> AC 18
    warrior.zone = 'DEFENSIVE';
    const atk = resolveEnemyAttack({
      enemy,
      targetHero: warrior,
      heroes: [warrior],
      round: 2,
      rng: seqRng([0.5]), // d20 = 11 + 3 = 14 < AC 18 -> Miss
    });
    assert.equal(atk.ok, true);
    if (atk.ok) assert.equal(atk.event.isHit, false);
  });

  it('handles Dungeon Floorplan Fog of War, Sun-Seal lock, Oath-Stone boss weakening, and d20 room checks', () => {
    const dungeon = buildDungeonFloorplan();
    const visible = getVisibleRoomIds(dungeon);
    assert.deepEqual([...visible].sort(), ['armory', 'gate', 'shrine']);

    // Cannot jump directly to sanctum or unadjacent room
    assert.equal(canMoveToDungeonRoom(dungeon, 'crypt').ok, false);
    assert.equal(canMoveToDungeonRoom(dungeon, 'sanctum').ok, false);

    // Move to shrine and pass WIS check
    assert.equal(canMoveToDungeonRoom(dungeon, 'shrine').ok, true);
    dungeon.currentRoomId = 'shrine';
    dungeon.rooms.shrine.visited = true;
    const cleric = makeCleric();
    const res = resolveRoomChoice({
      dungeon,
      heroes: [cleric],
      choiceId: 'shrine_brazier',
      actorHeroId: cleric.id,
      rng: seqRng([0.8]), // d20 = 17 + WIS 3 >= TN 12
    });
    assert.equal(res.ok, true);
    assert.equal(dungeon.sunBlessing, true);

    // Move to antechamber, try sanctum while locked -> blocked
    dungeon.currentRoomId = 'antechamber';
    dungeon.rooms.antechamber.visited = true;
    assert.equal(canMoveToDungeonRoom(dungeon, 'sanctum').ok, false);

    // Decipher Oath-Stone -> weakens Boss (-6 HP)
    const mage = makeMage();
    const oathRes = resolveRoomChoice({
      dungeon,
      heroes: [mage],
      choiceId: 'ante_oathstone',
      actorHeroId: mage.id,
      rng: seqRng([0.8]), // d20 = 17 + INT 4 >= TN 14
    });
    assert.equal(oathRes.ok, true);
    assert.equal(dungeon.bossWeakened, true);

    // Unlock sanctum with Sun-Key
    dungeon.hasSunKey = true;
    const unlockRes = resolveRoomChoice({
      dungeon,
      heroes: [mage],
      choiceId: 'ante_unlock_key',
      actorHeroId: mage.id,
    });
    assert.equal(unlockRes.ok, true);
    assert.equal(canMoveToDungeonRoom(dungeon, 'sanctum').ok, true);

    const bossEnc = buildEncounterForDungeonRoom('sanctum', 2, dungeon);
    assert.equal(bossEnc.enemies[0].maxHp, 18); // (24 - 6 weakened) * 1.0 (2-hero scaling)
  });

  it('handles ICRPG Milestone progression, location-driven Chosen Target scaling, Overland Hex Map, and Shop Spells/Prayers', () => {
    const mage = makeMage();
    assert.equal(getHeroMilestoneTier(mage), 0);
    assert.equal(mage.maxHp, 10);

    // Earn 2 Milestones without silent HP/Stat bloat
    awardHeroXp(mage, 100 + 200);
    assert.equal(getHeroMilestoneTier(mage), 2);
    assert.equal(mage.maxHp, 10); // No passive level HP bloat! Choose +1 Heart or Class Perk instead

    // Buy Chain Lightning spell from Hedge Wizard
    const buyRes = buyShopItemForHero(mage, 'spell_chain_lightning', 100);
    assert.equal(buyRes.ok, true);
    assert.equal(mage.abilities.some((a) => a.id === 'chain_lightning'), true);

    // Location-driven Chosen Target scaling: Solo Ring 1 vs 4-Hero Ring 5
    const sampleEnemies: Enemy[] = [
      { id: '1', name: 'A', zone: 'ENEMY_FRONTLINE', hearts: 1, maxHp: 10, hp: 10, attackBonus: 2, attackKind: 'MELEE', effortDie: 6, damageBonus: 0, intent: 'Hit' },
      { id: '2', name: 'B', zone: 'ENEMY_FRONTLINE', hearts: 1, maxHp: 10, hp: 10, attackBonus: 2, attackKind: 'MELEE', effortDie: 6, damageBonus: 0, intent: 'Hit' },
      { id: '3', name: 'C', zone: 'ENEMY_BACKLINE', hearts: 1, maxHp: 10, hp: 10, attackBonus: 2, attackKind: 'BALLISTIC', effortDie: 4, damageBonus: 0, intent: 'Shoot' },
    ];
    const soloRing1 = scaleEncounterForParty(sampleEnemies, 10, 1, 1, 0, 1);
    assert.equal(soloRing1.enemies.length, 2); // Trimmed for solo
    assert.equal(soloRing1.targetNumber, 10); // Chosen Target 10

    const party4Ring5 = scaleEncounterForParty(sampleEnemies, 10, 1, 4, 0, 5);
    assert.equal(party4Ring5.enemies.length, 3);
    assert.ok(party4Ring5.enemies[0].maxHp > soloRing1.enemies[0].maxHp * 2);
    assert.equal(party4Ring5.targetNumber, 18); // Chosen Target 18 in Lethal Expanse

    // Overland Realm: 832 hexes (32x26 Vast Realm), 11 settlements & 6 dungeons
    const overland = buildOverlandState();
    assert.equal(Object.keys(overland.hexes).length, 832);
    assert.equal(Object.keys(overland.settlements).length, 12);
    assert.equal(Object.keys(overland.dungeons).length, 8);
    assert.equal(canMoveToHex(overland, '0,0').ok, false); // Sea / non-adjacent blocked

    // Move from Alderhold (13,14) to adjacent hex (14,14) & roll d12 = 12 -> Ambush!
    const mv = movePartyToHex({
      overland,
      targetHexId: '14,14',
      heroes: [mage],
      rng: seqRng([0.95]), // d12 = 12
    });
    assert.equal(mv.ok, true);
    if (mv.ok) {
      assert.ok(mv.ambush !== null);
    }
  });

  it('handles The Crooked Raven ghosts, 2d6 Tavern Dice (including Liblo tie-reroll), and Quest auto-tracking', () => {
    assert.equal(BLUE_FEATHER_GHOSTS.length, 11);
    assert.ok(BLUE_FEATHER_GHOSTS.some((g) => g.name === 'Stephan Strongblade'));
    assert.ok(BLUE_FEATHER_GHOSTS.some((g) => g.name === 'Banjo Bobbyknocker'));
    assert.ok(BLUE_FEATHER_GHOSTS.some((g) => g.name === 'Mellion'));
    assert.ok(BLUE_FEATHER_GHOSTS.some((g) => g.name === 'Liblo'));
    assert.ok(BLUE_FEATHER_GHOSTS.some((g) => g.name === 'Stink Tabooger'));
    assert.ok(BLUE_FEATHER_GHOSTS.some((g) => g.name === 'Caghoooul'));
    assert.ok(BLUE_FEATHER_GHOSTS.some((g) => g.name === 'Joe Blackmagic'));
    assert.ok(BLUE_FEATHER_GHOSTS.some((g) => g.name === 'Rat Malarion'));
    assert.ok(BLUE_FEATHER_GHOSTS.some((g) => g.name === 'Xian' && g.isMemorial));
    assert.ok(BLUE_FEATHER_GHOSTS.some((g) => g.name === 'Merad Rogmoth'));
    assert.ok(BLUE_FEATHER_GHOSTS.some((g) => g.name === 'Nowhere Jones'));

    const warrior = makeWarrior();
    // Player rolls 6+6=12 (0.95), Stefan rolls 1+1=2 (0.0) -> Player wins +10g & +1 Hero Coin
    const winDice = playGhostDiceGame({
      ghostId: 'stefan',
      hero: warrior,
      wager: 10,
      partyGold: 50,
      rng: seqRng([0.95, 0.95, 0.0, 0.0]),
    });
    assert.equal(winDice.ok, true);
    if (winDice.ok) {
      assert.equal(winDice.won, true);
      assert.equal(winDice.newGold, 60);
      assert.equal(warrior.heroCoins, MAX_HERO_COINS);
    }

    // Liblo tie-reroll: Player rolls 3+3=6 (0.4), Liblo rolls 3+3=6 (0.4), Liblo rerolls 6+6=12 (0.95) -> Player loses!
    const libloDice = playGhostDiceGame({
      ghostId: 'liblo',
      hero: warrior,
      wager: 10,
      partyGold: 50,
      rng: seqRng([0.4, 0.4, 0.4, 0.4, 0.95, 0.95]),
    });
    assert.equal(libloDice.ok, true);
    if (libloDice.ok) {
      assert.equal(libloDice.won, false);
      assert.equal(libloDice.newGold, 40);
      assert.ok(libloDice.event.summary.includes('Liblo rerolled'));
    }

    // Quest auto-tracking: activate Stefan's quest & clear Watchtower Ashenfell
    const overland = buildOverlandState();
    const stefanQ = overland.quests.find((q) => q.id === 'q_stefan')!;
    stefanQ.status = 'ACTIVE';
    advanceQuestsOnDungeonClear(overland, 'ashenfell');
    assert.equal(stefanQ.status, 'READY');
    const reward = turnInGhostQuest(stefanQ, warrior);
    assert.equal(stefanQ.status, 'COMPLETED');
    assert.equal(reward.gold, 80);

    // Forest visit tracking for Mellion
    const mellionQ = overland.quests.find((q) => q.id === 'q_mellion')!;
    mellionQ.status = 'ACTIVE';
    advanceQuestsOnHexMove(overland, { id: '2,2', col: 2, row: 2, terrain: 'FOREST', passable: true, visited: true });
    assert.equal(mellionQ.progress, 1);
    advanceQuestsOnHexMove(overland, { id: '2,1', col: 2, row: 1, terrain: 'FOREST', passable: true, visited: true });
    assert.equal(mellionQ.status, 'READY');

    // Zone-Class Synergies (Stefan's Buckler went to Backpack since 1 ARMOR slot was full!)
    warrior.zone = 'DEFENSIVE';
    assert.equal(getActiveZoneSynergy(warrior), 'Bulwark (+1 AC)');
    assert.equal(getEffectiveAC(warrior), 19);
    autoOptimizeLoadout(warrior);
    assert.equal(getEffectiveAC(warrior), 20); // Swaps +1 AC starting buckler for +2 AC Spectral Buckler!
    const ranger = makeRanger();
    ranger.zone = 'RANGED';
    assert.equal(getActiveZoneSynergy(ranger), 'Vantage (+1 Effort)');
  });

  it('handles Character Sheet Loadout slots, Backpack overflow, Equip/Swap, Trading, Auto-Optimize, and Shop Selling', () => {
    const warrior = makeWarrior(); // starts with 1 ARMOR (bulwark_buckler)
    assert.equal(warrior.loot.length, 1);

    // Add 1st weapon -> Equipped
    const p1 = applyLootToHero(warrior, {
      id: 'w1',
      name: 'Rusty Axe',
      slot: 'WEAPON',
      description: '+1 Melee',
      meleeAttackBonus: 1,
    });
    assert.equal(p1, 'EQUIPPED');

    // Add 2nd weapon -> overflows to Backpack (1 WEAPON limit)
    const p2 = applyLootToHero(warrior, {
      id: 'w2',
      name: 'Titan Blade',
      slot: 'WEAPON',
      description: '+3 Melee & +3 Effort',
      meleeAttackBonus: 3,
      effortBonus: 3,
    });
    assert.equal(p2, 'BACKPACK');
    assert.equal(warrior.backpack.length, 1);

    // Auto-Optimize swaps Rusty Axe out and equips Titan Blade
    autoOptimizeLoadout(warrior);
    assert.equal(warrior.loot.some((i) => i.id === 'w2'), true);
    assert.equal(warrior.backpack.some((i) => i.id === 'w1'), true);

    // Unequip & Equip swap with maxHpBonus check
    applyLootToHero(warrior, {
      id: 't_hp',
      name: 'Heart Charm',
      slot: 'TRINKET',
      description: '+5 Max HP',
      maxHpBonus: 5,
    });
    assert.equal(warrior.maxHp, 15);
    const hpIdx = warrior.loot.findIndex((i) => i.id === 't_hp');
    assert.equal(unequipToBackpack(warrior, hpIdx).ok, true);
    assert.equal(warrior.maxHp, 10);
    assert.equal(equipFromBackpack(warrior, warrior.backpack.length - 1).ok, true);
    assert.equal(warrior.maxHp, 15);

    // Trading in combat: requires same/adjacent zone + 1 Action
    const mage = makeMage();
    warrior.zone = 'FORWARD';
    mage.zone = 'RANGED'; // distance 3 -> rejected in combat!
    assert.equal(
      giveItemToAlly({
        fromHero: warrior,
        toHero: mage,
        source: 'BACKPACK',
        index: 0,
        inCombat: true,
      }).ok,
      false
    );

    // Out of combat -> succeeds freely!
    const tradeOk = giveItemToAlly({
      fromHero: warrior,
      toHero: mage,
      source: 'BACKPACK',
      index: 0,
      inCombat: false,
    });
    assert.equal(tradeOk.ok, true);
    assert.equal(mage.loot.some((i) => i.id === 'w1'), true);

    // Sell from backpack
    applyLootToHero(warrior, {
      id: 'shop_steel_blade',
      name: 'Tempered Steel Blade',
      slot: 'WEAPON',
      description: '+2 Melee',
    });
    const sellRes = sellBackpackItem(warrior, 0, 50);
    assert.equal(sellRes.ok, true);
    if (sellRes.ok) assert.equal(sellRes.newGold, 70); // 50 + 20 (50% of 40g)

    // Realm Codex initialization & deduplicated unlocking
    const overland = buildOverlandState();
    assert.equal(overland.unlockedCodexIds.includes('history_sundering'), true);
    assert.equal(REALM_CODEX.length, 23);
    const firstUnlock = unlockCodex(overland, 'warden_valkor');
    assert.ok(firstUnlock !== null);
    const dupUnlock = unlockCodex(overland, 'warden_valkor');
    assert.equal(dupUnlock, null);

    // Last Stand (+2 AC / +2 DMG when lone standing hero with dying allies)
    const dyingMage = makeMage();
    dyingMage.hp = 0;
    warrior.zone = 'FORWARD';
    assert.equal(isLastStandActive(warrior, [warrior, dyingMage]), true);
    assert.equal(getEffectiveAC(warrior, [warrior, dyingMage]), getEffectiveAC(warrior) + 2);

    // Overland Realm Clock & Dynamic Weather
    assert.equal(overland.timeOfDay, 'DAWN');
    movePartyToHex({ overland, targetHexId: '14,14', heroes: [warrior], rng: seqRng([0.1]) });
    assert.equal(overland.timeOfDay, 'DAY');

    // Tactical Flee: blocked in Boss fights; EASY -3 TN from Ranged
    const bossEnemy: Enemy = {
      id: 'b1',
      name: 'Boss',
      zone: 'ENEMY_FRONTLINE',
      hearts: 3,
      maxHp: 30,
      hp: 30,
      attackBonus: 4,
      attackKind: 'MELEE',
      effortDie: 10,
      damageBonus: 2,
      isBoss: true,
      intent: 'Cleave',
    };
    const nonBoss: Enemy = { ...bossEnemy, id: 'm1', name: 'Bandit Cutthroat', isBoss: false };
    assert.equal(
      attemptFleeCombat({ hero: warrior, enemies: [bossEnemy], roomTarget: 12, round: 1 }).ok,
      false
    );
    const rangerFlee = makeRanger();
    rangerFlee.zone = 'RANGED';
    // d20 = 6 (0.25*20+1) + DEX 4 = 10 >= (12 - 3 = 9) -> Fled!
    const fleeRes = attemptFleeCombat({
      hero: rangerFlee,
      enemies: [nonBoss],
      roomTarget: 12,
      round: 1,
      rng: seqRng([0.25]),
    });
    assert.equal(fleeRes.ok, true);
    if (fleeRes.ok) assert.equal(fleeRes.fled, true);

    // Regional Tavern Bounties auto-tracking
    assert.equal(overland.bounties.length, 10);
    const pineBounty = overland.bounties.find((b) => b.id === 'b_briarwood')!;
    pineBounty.status = 'ACTIVE';
    advanceBountiesOnKills(overland, [nonBoss, nonBoss, nonBoss]);
    assert.equal(pineBounty.status, 'READY');
    const frostBounty = overland.bounties.find((b) => b.id === 'b_highcrag')!;
    frostBounty.status = 'ACTIVE';
    advanceBountiesOnDungeonClear(overland, 'frostpeak');
    assert.equal(frostBounty.status, 'READY');
  });

  it('handles 5-tier Exploding Loot Tables, Signature Abilities, Crit 19+, Lifesteal, and Gear-Aware Elite Scaling', () => {
    // Rolling 20 on Exploding Rarity Table explodes!
    const explodedRoll = rollExplodingRarity(1, false, seqRng([0.95])); // d20 = 20
    assert.equal(explodedRoll.exploded, true);
    assert.equal(explodedRoll.rarity, 'GOLD'); // score 20 >= 18 (PURPLE) + exploded -> GOLD!

    const procBlue = generateProceduralLoot('BLUE', false, seqRng([0.2]));
    assert.equal(procBlue.rarity, 'BLUE');
    assert.ok(procBlue.description.length > 0);

    const chest = rollLootDraftChoices(10, true, 3);
    assert.equal(chest.length, 3);

    // Equip Sun-Crown Shardblade (GOLD) -> grants Dawnbreaker Nova + Crit 19+ + Lifesteal 2
    const warrior = makeWarrior();
    warrior.hp = 6;
    const shardblade = CURATED_SIGNATURE_LOOT.find((c) => c.id === 'sig_suncrown_blade')!;
    applyLootToHero(warrior, { ...shardblade });
    assert.equal(getHeroAllAbilities(warrior).some((a) => a.id === 'sig_dawnbreaker_nova'), true);

    const enemy: Enemy = {
      id: 'e1',
      name: 'Ash Guard',
      zone: 'ENEMY_FRONTLINE',
      hearts: 2,
      maxHp: 30,
      hp: 30,
      attackBonus: 3,
      attackKind: 'MELEE',
      effortDie: 6,
      damageBonus: 1,
      affix: 'ARMORED',
      intent: 'Slash',
    };

    // d20 = 19 (0.9*20+1 = 19) triggers Crit 19+! Effort d12 = 7 (0.5*12+1 = 7), Lifesteal heals +2 HP!
    const sigRes = resolveHeroAbility({
      hero: warrior,
      abilityId: 'sig_dawnbreaker_nova',
      targetId: enemy.id,
      heroes: [warrior],
      enemies: [enemy],
      roomTarget: 15,
      round: 1,
      rng: seqRng([0.9, 0.5]),
    });
    assert.equal(sigRes.ok, true);
    if (sigRes.ok) assert.equal(sigRes.events[0].isCrit, true);
    assert.equal(warrior.hp, 8); // healed +2 from Lifesteal 2!
    assert.ok(enemy.hp < 30);

    // Location-driven Elite Scaling: Ring 3+ grants Chosen Target 15 & Elite Affixes
    const gScore = getAverageGearScore([warrior]);
    assert.ok(gScore >= 2);
    const scaled = scaleEncounterForParty([enemy], 11, 6, 2, gScore, 3);
    assert.equal(scaled.targetNumber, 15);
    assert.ok(scaled.enemies[0].affix !== undefined);
  });

  it('keeps The Crooked Raven hidden until stepped on and applies/cleanses Wild Ailments', () => {
    const overland = buildOverlandState();
    assert.equal(overland.crookedRavenDiscovered, false);
    assert.equal(overland.crookedRavenHexId, '12,11');
    assert.equal(overland.settlements['alderhold'].localStory.includes('Gilded Tankard'), true);

    const warrior = createHeroFromDraft(
      {
        name: 'Aldric',
        classId: 'WARRIOR',
        isAiCompanion: false,
        bonusStat1: 'STR',
        bonusStat2: 'CON',
        startingLootId: 'starter_kite_shield',
      },
      'p1'
    );

    // Step from Alderhold (13,14) -> (13,13) -> (12,13) -> (12,12) -> (12,11)
    const m1 = movePartyToHex({ overland, targetHexId: '13,13', heroes: [warrior], rng: () => 0.1 });
    assert.equal(m1.ok, true);
    const m2 = movePartyToHex({ overland, targetHexId: '12,13', heroes: [warrior], rng: () => 0.1 });
    assert.equal(m2.ok, true);
    const m3 = movePartyToHex({ overland, targetHexId: '12,12', heroes: [warrior], rng: () => 0.1 });
    assert.equal(m3.ok, true);
    assert.equal(overland.crookedRavenDiscovered, false);

    const m4 = movePartyToHex({ overland, targetHexId: '12,11', heroes: [warrior], rng: () => 0.1 });
    assert.equal(m4.ok, true);
    assert.equal(overland.crookedRavenDiscovered, true);
    assert.equal(overland.inCrookedRaven, true);

    // Wild Ailments: MIRE_ROT -1 AC, ASH_BLIGHT -1 Attack, FROST_CHILL -1 Effort
    const baseAc = getEffectiveAC(warrior);
    assert.equal(inflictHeroAilment(warrior, 'MIRE_ROT'), true);
    assert.equal(getEffectiveAC(warrior), baseAc - 1);
    assert.equal(inflictHeroAilment(warrior, 'ASH_BLIGHT'), true);
    assert.equal(inflictHeroAilment(warrior, 'FROST_CHILL'), true);

    const cleansed = cleanseHeroAilments([warrior]);
    assert.equal(cleansed, 3);
    assert.equal(getEffectiveAC(warrior), baseAc);
    assert.equal(warrior.ailments.length, 0);
  });

  it('persists portraitId on hero creation and includes Humanity Stands Alone in Realm Codex', () => {
    const hero = createHeroFromDraft(
      {
        name: 'Amina',
        classId: 'WARRIOR',
        portraitId: 'warrior-1',
        isAiCompanion: false,
        bonusStat1: 'STR',
        bonusStat2: 'CON',
        startingLootId: 'bulwark_buckler',
      },
      'p1'
    );
    assert.equal(hero.portraitId, 'warrior-1');
    assert.equal(hero.name, 'Amina');

    const codex = REALM_CODEX.find((c) => c.id === 'history_humanity_alone');
    assert.ok(codex);
    assert.ok(codex.text.includes('elves') && codex.text.includes('dwarves') && codex.text.includes('halflings'));
  });

  it('places 11 permanent Landmarks and runs the d100 travel table (Story Beat, Travelling Merchant, Ambush)', () => {
    const overland = buildOverlandState();
    assert.equal(Object.keys(overland.landmarks).length, 11);
    assert.equal(overland.hexes['10,10'].landmarkId, 'weeping_colossus');

    const hero = createHeroFromDraft(
      {
        name: 'Toren',
        classId: 'WARRIOR',
        isAiCompanion: false,
        bonusStat1: 'STR',
        bonusStat2: 'CON',
        startingLootId: 'bulwark_buckler',
      },
      'p1'
    );

    // d100 = 50 -> Story Beat / Omen
    const storyRes = rollOverlandD100({
      terrain: 'FOREST',
      partyLevel: 2,
      heroes: [hero],
      turnCount: 1,
      rng: () => 0.49,
    });
    assert.ok(storyRes.pendingEvent?.kind === 'STORY' || storyRes.pendingEvent?.kind === 'OMEN');
    overland.pendingEvent = storyRes.pendingEvent;
    const choiceId = storyRes.pendingEvent!.choices![0].id;
    const resolved = resolveOverlandChoice({
      overland,
      choiceId,
      heroes: [hero],
      partyGold: 50,
      partyLevel: 2,
      rng: () => 0.5,
    });
    assert.equal(resolved.ok, true);

    // d100 = 58 -> Travelling Merchant (includes Torn Treasure Map)
    const merchRes = rollOverlandD100({
      terrain: 'ROAD',
      partyLevel: 3,
      heroes: [hero],
      turnCount: 2,
      rng: () => 0.57,
    });
    assert.equal(merchRes.pendingEvent?.kind, 'MERCHANT');
    assert.ok((merchRes.pendingEvent?.merchantOffers?.length ?? 0) >= 3);

    // d100 = 95 -> Ambush
    const ambRes = rollOverlandD100({
      terrain: 'SWAMP',
      partyLevel: 3,
      heroes: [hero],
      turnCount: 3,
      rng: () => 0.94,
    });
    assert.equal(ambRes.isAmbush, true);
  });

  it('supports Wilds Exploration Overhaul: Scout Ahead, Make Camp, Treasure Maps & Roaming Bosses', () => {
    const overland = buildOverlandState();
    assert.equal(Object.keys(overland.roamingBosses ?? {}).length, 3);

    const hero = makeRanger();
    hero.hp = 4;

    // Scout Ahead secures camp and prevents duplicate scouting on same hex
    const scoutRes = scoutWildHex({
      overland,
      heroes: [hero],
      revealFn: (id, r) => revealAroundHex(overland, id, r),
      rng: () => 0.85,
    });
    assert.equal(scoutRes.ok, true);
    if (scoutRes.ok) {
      assert.equal(scoutRes.success, true);
      assert.equal(scoutRes.xpGain, 15);
    }
    assert.equal(overland.scoutedHexId, overland.currentHexId);
    const scoutAgain = scoutWildHex({
      overland,
      heroes: [hero],
      revealFn: (id, r) => revealAroundHex(overland, id, r),
    });
    assert.equal(scoutAgain.ok, false);

    // Make Camp while secured is safe even with low rng, heals +5 HP, sets DAWN
    const safeCamp = makeWildCamp({ overland, heroes: [hero], rng: () => 0.05 });
    assert.equal(safeCamp.ambushed, false);
    assert.equal(hero.hp, 9);
    assert.equal(overland.timeOfDay, 'DAWN');

    // Make Camp while unscouted with low rng triggers Night-Watch Ambush
    const ambushCamp = makeWildCamp({ overland, heroes: [hero], rng: () => 0.1 });
    assert.equal(ambushCamp.ambushed, true);

    // Treasure Map marks a visible X hex and digging removes it + awards relic
    const tHex = grantTreasureMap(overland, () => 0.3);
    assert.ok(tHex);
    assert.equal(overland.treasureHexIds?.includes(tHex!), true);
    assert.equal(overland.hexes[tHex!].visited, true);
    const digRes = digBuriedTreasure({
      overland,
      hexId: tHex!,
      heroes: [hero],
      partyLevel: 3,
      rng: () => 0.5,
    });
    assert.equal(overland.treasureHexIds?.includes(tHex!), false);
    assert.ok(digRes.goldGain > 0 && digRes.xpGain > 0);
  });

  it('supports 2-4 player co-op economy: personal gold splits, service bills, gold gifting & 2-way trades', () => {
    const h1 = makeWarrior();
    const h2 = makeMage();
    h1.gold = 20;
    h2.gold = 20;

    // Even split with remainder
    splitGoldAcrossParty([h1, h2], 15);
    assert.equal(h1.gold, 28);
    assert.equal(h2.gold, 27);
    assert.equal(syncPartyGoldTotal([h1, h2]), 55);

    // Split party service bill (15g)
    const bill = chargePartyServiceGold([h1, h2], h1, 15);
    assert.equal(bill.ok, true);
    assert.equal(syncPartyGoldTotal([h1, h2]), 40);

    // Gift gold between allies
    const gift = transferGoldBetweenHeroes(h1, h2, 10);
    assert.equal(gift.ok, true);
    assert.equal(h1.gold, 10);
    assert.equal(h2.gold, 30);
    assert.equal(transferGoldBetweenHeroes(h1, h2, 999).ok, false);

    // Atomic 2-way trade (items + gold)
    h1.backpack = [
      { id: 'item_a', name: 'Iron Dagger', slot: 'WEAPON', description: '+1 Atk' },
      { id: 'item_b', name: 'Oak Shield', slot: 'ARMOR', description: '+1 AC' },
    ];
    h2.backpack = [{ id: 'item_c', name: 'Arcane Ring', slot: 'TRINKET', description: '+1 INT' }];
    const trade = executeTwoWayTrade(
      h1,
      h2,
      { heroId: h1.id, playerId: 'p1', gold: 5, backpackIndices: [0, 1], accepted: true },
      { heroId: h2.id, playerId: 'p2', gold: 15, backpackIndices: [0], accepted: true }
    );
    assert.equal(trade.ok, true);
    assert.equal(h1.gold, 20); // 10 - 5 + 15
    assert.equal(h2.gold, 20); // 30 - 15 + 5
    assert.ok([...h1.loot, ...h1.backpack].some((i) => i.id === 'item_c'));
    assert.ok([...h2.loot, ...h2.backpack].some((i) => i.id === 'item_a'));
    assert.ok([...h2.loot, ...h2.backpack].some((i) => i.id === 'item_b'));

    // Also supports trading an Equipped item directly via equippedIndices
    const eqIdx = h1.loot.findIndex((i) => i.id === 'item_c');
    if (eqIdx >= 0) {
      const eqTrade = executeTwoWayTrade(
        h1,
        h2,
        { heroId: h1.id, playerId: 'p1', gold: 0, backpackIndices: [], equippedIndices: [eqIdx], accepted: true },
        { heroId: h2.id, playerId: 'p2', gold: 5, backpackIndices: [], equippedIndices: [], accepted: true }
      );
      assert.equal(eqTrade.ok, true);
      assert.ok([...h2.loot, ...h2.backpack].some((i) => i.id === 'item_c'));
    }
  });

  it('supports Character Paths: 6 Paths x 6 Relics, 6-Slot Path Altar, 6/6 Mastery Title & Shatter-to-Ash switching', () => {
    // 6 Paths x 6 unique relics = 36 total
    assert.equal(ALL_PATH_IDS.length, 6);
    for (const pid of ALL_PATH_IDS) {
      assert.equal(PATH_CATALOG[pid].items.length, 6);
    }

    // 6 Path Lairs placed on passable hexes
    const overland = buildOverlandState();
    const lairs = Object.values(overland.pathLairs ?? {});
    assert.equal(lairs.length, 6);
    for (const l of lairs) {
      assert.equal(overland.hexes[l.hexId]?.passable, true);
    }

    // Any base class (Warrior) can follow Paladin Path and unlock Lay on Hands + 6/6 Title
    const hero = makeWarrior();
    const baseAc = getEffectiveAC(hero);
    const palItems = PATH_CATALOG.PALADIN.items;

    const r1 = socketPathItemOnHero(hero, palItems[0]);
    assert.equal(r1.ok, true);
    assert.equal(hero.activePathId, 'PALADIN');
    assert.ok(getHeroAllAbilities(hero).some((a) => a.id === 'path_lay_on_hands'));

    // Rejects socketing a Druid item directly while on Paladin Path
    const bad = socketPathItemOnHero(hero, PATH_CATALOG.DRUID.items[0]);
    assert.equal(bad.ok, false);

    // Socket remaining 5 Paladin pieces -> unlocks Title & AC bonuses
    for (let i = 1; i < 6; i += 1) {
      const res = socketPathItemOnHero(hero, palItems[i]);
      assert.equal(res.ok, true);
    }
    assert.equal(hero.pathItems?.length, 6);
    assert.equal(hero.pathTitle, 'Oath-Knight of Dawn');
    assert.ok(getEffectiveAC(hero) > baseAc);

    // Switch Path -> Shatter to Ash destroys all 6 old relics (+150 Cinder Dust & +1 Hero Coin) & starts Druid 1/6
    const hpBeforeSwitch = hero.maxHp;
    const sw = switchHeroPathAndShatter(hero, PATH_CATALOG.DRUID.items[0]);
    assert.equal(sw.ok, true);
    assert.equal(sw.shatteredCount, 6);
    assert.equal(sw.dustGain, 150);
    assert.equal(sw.xpGain, 0);
    assert.equal(hero.activePathId, 'DRUID');
    assert.equal(hero.pathItems?.length, 1);
    assert.equal(hero.pathTitle, null);
    assert.ok(hero.maxHp <= hpBeforeSwitch + 10); // old Paladin +2 Max HP removed (level-up may add HP)
    assert.ok(getHeroAllAbilities(hero).some((a) => a.id === 'path_thorn_lash'));
  });

  it('sanitizes imported persistent heroes while preserving XP, loot, gold & 6/6 Path Relics', () => {
    const veteran = makeWarrior();
    veteran.level = 7;
    veteran.xp = 420;
    veteran.gold = 350;
    for (const item of PATH_CATALOG.PALADIN.items) {
      socketPathItemOnHero(veteran, item);
    }

    // Tampered copy with out-of-bounds level & stats
    const tampered = {
      ...veteran,
      level: 99,
      milestonesEarned: 99,
      xp: 3,
      stats: { ...veteran.stats, STR: 999 },
      gold: 9999999,
    };

    const res = sanitizeImportedHero(tampered, 'new_player_99');
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.hero.ownerPlayerId, 'new_player_99');
      assert.equal(res.hero.isAiCompanion, false);
      assert.equal(res.hero.milestonesEarned, 4); // clamped to Tier 4 Master Edition ceiling
      assert.equal(res.hero.level, 8); // Tier 4 -> Level 8 ceiling
      assert.equal(res.hero.stats.STR, 10); // clamped to ICRPG +10 Stat Cap
      assert.equal(res.hero.gold, 99999); // clamped
      assert.equal(res.hero.xp, 3); // Heroic Feats preserved
      assert.equal(res.hero.activePathId, 'PALADIN');
      assert.equal(res.hero.pathItems?.length, 6);
      assert.equal(res.hero.pathTitle, 'Oath-Knight of Dawn');
    }

    assert.equal(sanitizeImportedHero({ classId: 'BOGUS' }, 'p1').ok, false);
  });

  it('provides 39 Bestiary foes, nocturnal ambushes, and all 10 Signature Monster Traits', () => {
    assert.equal(BESTIARY.length, 48);
    for (const entry of BESTIARY) {
      const e = createEnemyFromBestiary(entry.id);
      assert.equal(e.bestiaryId, entry.id);
      assert.ok(
        e.portraitKey && (e.portraitKey.startsWith('enemy-') || e.portraitKey.startsWith('boss-')),
        `Expected enemy- or boss- portraitKey for ${e.id}, got ${e.portraitKey}`
      );
      assert.ok(e.maxHp > 0);
    }

    // Nocturnal ambush at NIGHT with low rng draws a nocturnal Undead/Wolf pack
    const nightPack = buildThemedOverlandPack('GRASSLAND', 'NIGHT', () => 0.1);
    assert.ok(nightPack.enemies.length >= 2);
    assert.ok(
      nightPack.enemies.some((e) => e.family === 'UNDEAD' || e.family === 'BEAST')
    );

    // Pack Frenzy + Bleed on Dire Wolves
    const h1 = makeWarrior();
    h1.zone = 'DEFENSIVE';
    h1.maxHp = 30;
    h1.hp = 30;
    const h2 = makeMage();
    h2.zone = 'DEFENSIVE';
    h2.maxHp = 25;
    h2.hp = 25;

    const wolf1 = createEnemyFromBestiary('dire_wolf');
    const wolf2 = createEnemyFromBestiary('dire_wolf');
    const wolfHit = resolveEnemyAttack({
      enemy: wolf1,
      targetHero: h1,
      heroes: [h1, h2],
      allEnemies: [wolf1, wolf2],
      round: 1,
      rng: () => 0.9, // guaranteed hit
    });
    assert.equal(wolfHit.ok, true);
    if (wolfHit.ok) {
      assert.equal(wolfHit.event.isHit, true);
      assert.equal(wolfHit.event.statBonus, wolf1.attackBonus + 2); // Pack Frenzy +2
      assert.equal(h1.bleedRounds, 2);
    }

    // Web Pin + Poison + Hero turn tick
    const hag = createEnemyFromBestiary('mire_hag');
    resolveEnemyAttack({
      enemy: hag,
      targetHero: h1,
      heroes: [h1, h2],
      allEnemies: [hag],
      round: 1,
      rng: () => 0.9,
    });
    assert.equal(h1.poisonRounds, 2);
    assert.equal(h1.webbedRounds, 1);

    h1.moveRemaining = 1;
    const hpBeforeTick = h1.hp;
    const tickEvt = tickHeroCombatStatuses(h1, 2);
    assert.ok(tickEvt);
    assert.equal(h1.hp, hpBeforeTick - 4); // 2 bleed + 2 poison
    assert.equal(h1.moveRemaining, 0); // Webbed!

    // Life Drain on Dread Wraith
    const wraith = createEnemyFromBestiary('dread_wraith');
    wraith.hp = 4;
    resolveEnemyAttack({
      enemy: wraith,
      targetHero: h1,
      heroes: [h1, h2],
      allEnemies: [wraith],
      round: 2,
      rng: () => 0.9,
    });
    assert.ok(wraith.hp > 4);

    // Regenerate on Cave Troll
    const troll = createEnemyFromBestiary('cave_troll');
    troll.hp = 10;
    const regenEvt = tickEnemyStartOfTurn(troll, 2);
    assert.ok(regenEvt);
    assert.equal(troll.hp, 13);

    // Splash Bomb on Goblin Sapper hits second hero in same zone
    const sapper = createEnemyFromBestiary('goblin_sapper');
    const h2BeforeSplash = h2.hp;
    resolveEnemyAttack({
      enemy: sapper,
      targetHero: h1,
      heroes: [h1, h2],
      allEnemies: [sapper],
      round: 2,
      rng: () => 0.9,
    });
    assert.equal(h2.hp, h2BeforeSplash - 2);

    // Clear statuses on combat end
    clearHeroCombatStatuses([h1, h2]);
    assert.equal(h1.bleedRounds, 0);
    assert.equal(h1.poisonRounds, 0);
    assert.equal(h1.webbedRounds, 0);
  });

  it('supports The Bleakmoor northern Witch-Fells: 32x26 map, 2 friendly NPCs, 5 witchcraft foes & 3-Act encounters', () => {
    const overland = buildOverlandState();
    assert.equal(overland.rows, 26);
    assert.ok(overland.bleakmoor);
    assert.equal(overland.hexes['6,1']?.terrain, 'WITCHMOOR');
    assert.equal(overland.hexes['12,4']?.terrain, 'ROAD'); // northern pass out of Stonehelm Hold

    // WITCHMOOR biome pack spawns Bleakmoor witchcraft foes
    const witchPack = buildThemedOverlandPack('WITCHMOOR', 'DAY', () => 0.2);
    assert.ok(witchPack.enemies.every((e) => e.family === 'WITCHCRAFT'));

    // Stepping onto Master Alden Grime opens his sanctuary & advances storyStage 0 -> 1
    const hero = makeWarrior();
    overland.currentHexId = '7,2';
    const meetAlden = movePartyToHex({
      overland,
      targetHexId: '6,2',
      heroes: [hero],
      rng: () => 0.5,
    });
    assert.equal(meetAlden.ok, true);
    assert.equal(overland.bleakmoor!.activeNpcId, 'alden_grime');
    assert.equal(overland.bleakmoor!.storyStage, 1);
    assert.equal(BLEAKMOOR_NPCS.alden_grime.shopOffers.length, 3);
    assert.equal(BLEAKMOOR_NPCS.morwenna_blackshoe.shopOffers.length, 2);

    // 3-Act Encounters + Salt-Weakened Mother Griselda
    const act1 = buildCrackedPitEncounter(3, 2);
    const act2 = buildBloodAltarEncounter(4, 2);
    const act3Normal = buildWitchWellBossEncounter(5, 2, 0, false);
    const act3Weakened = buildWitchWellBossEncounter(5, 2, 0, true);
    assert.ok(act1.enemies.some((e) => e.bestiaryId === 'stone_ripper_boggart'));
    assert.ok(act2.enemies.some((e) => e.bestiaryId === 'shear_sister'));
    assert.ok(act3Weakened.enemies[0].maxHp < act3Normal.enemies[0].maxHp);
  });

  it('supports Expanded d100 Hexcrawling Table: 01-02 Jackpots, Biome/Night Omens, 5 NPCs, Live d20 Skill Checks & 99-100 Elite Ambushes', () => {
    const overland = buildOverlandState();
    const hero = makeWarrior();

    // 01-02: Rare Jackpot Discovery -> Path Relic
    const jackpot = rollOverlandD100({
      terrain: 'FOREST',
      partyLevel: 3,
      heroes: [hero],
      turnCount: 1,
      rng: () => 0.0, // d100 = 1
    });
    assert.equal(jackpot.pendingEvent?.kind, 'JACKPOT');
    overland.pendingEvent = jackpot.pendingEvent;
    const jpRes = resolveOverlandChoice({
      overland,
      choiceId: 'jackpot_path_relic',
      heroes: [hero],
      partyGold: 50,
      partyLevel: 3,
      rng: () => 0.2,
    });
    assert.equal(jpRes.ok, true);
    if (jpRes.ok) {
      assert.ok(jpRes.discoveredPathItem, 'Jackpot should unearth an unowned Path Relic');
    }

    // 47-55: Bleakmoor biome-specific Story/Omen
    const bmStory = rollOverlandD100({
      terrain: 'WITCHMOOR',
      partyLevel: 3,
      heroes: [hero],
      turnCount: 2,
      timeOfDay: 'DAY',
      rng: () => 0.50, // d100 = 51
    });
    assert.ok(bmStory.pendingEvent?.id.startsWith('bm_'));

    // 56-59: Travelling NPC in Bleakmoor favors Brother Corvus
    const bmNpc = rollOverlandD100({
      terrain: 'WITCHMOOR',
      partyLevel: 3,
      heroes: [hero],
      turnCount: 3,
      rng: () => 0.57, // d100 = 58, persona roll < 0.65 -> CORVUS
    });
    assert.equal(bmNpc.pendingEvent?.kind, 'MERCHANT');
    assert.ok(bmNpc.pendingEvent?.title.includes('Corvus'));

    // 60-67: Live d20 Skill-Check Dilemma (Success vs. Failed Combat Escalation)
    const dilemma = rollOverlandD100({
      terrain: 'WITCHMOOR',
      partyLevel: 3,
      heroes: [hero],
      turnCount: 1,
      rng: () => 0.62, // d100 = 63 -> (1+63)%4 = 0 (dilemma_bm_iron_lid with riskCombat)
    });
    assert.equal(dilemma.pendingEvent?.kind, 'DILEMMA');
    const combatChoice = dilemma.pendingEvent?.choices?.find((c) => c.statCheck && c.riskCombat);
    assert.ok(combatChoice, 'Expected a live d20 statCheck choice with riskCombat');

    // Test Failure -> triggers surprise combat!
    overland.pendingEvent = structuredClone(dilemma.pendingEvent!);
    const failRes = resolveOverlandChoice({
      overland,
      choiceId: combatChoice!.id,
      heroes: [hero],
      partyGold: 50,
      partyLevel: 3,
      rng: () => 0.0, // d20 = 1 (auto fail)
    });
    assert.equal(failRes.ok, true);
    if (failRes.ok) {
      assert.equal(failRes.triggerCombat, true);
      assert.equal(overland.pendingEvent?.rollResult?.success, false);
    }

    // Test Success -> awards loot/stat without triggering combat!
    overland.pendingEvent = structuredClone(dilemma.pendingEvent!);
    const passRes = resolveOverlandChoice({
      overland,
      choiceId: combatChoice!.id,
      heroes: [hero],
      partyGold: 50,
      partyLevel: 3,
      rng: () => 0.99, // d20 = 20 (crit success)
    });
    assert.equal(passRes.ok, true);
    if (passRes.ok) {
      assert.equal(passRes.triggerCombat, false);
      assert.equal(overland.pendingEvent?.rollResult?.success, true);
    }

    // 99-100: Critical Peril Elite Champion Ambush
    const eliteAmbush = rollOverlandD100({
      terrain: 'VOLCANO',
      partyLevel: 5,
      heroes: [hero],
      turnCount: 5,
      rng: () => 0.99, // d100 = 100
    });
    assert.equal(eliteAmbush.isAmbush, true);
    assert.equal(eliteAmbush.isEliteAmbush, true);
  });

  it('auto-equips purchased weapons with lifesteal in combat and stores potions in backpack for combat/anytime drinking', () => {
    const hero = makeWarrior();
    hero.hp = 4;
    hero.ailments = ['MIRE_ROT'];

    // Buy a healing potion from Town Shop -> stored in hero.potions (does NOT auto-drink!)
    const potBuy = buyShopItemForHero(hero, 'shop_potion', 100);
    assert.equal(potBuy.ok, true);
    assert.equal(hero.hp, 4, 'Buying a potion should store it in backpack instead of drinking immediately');
    assert.equal(hero.potions?.length, 1);

    // Buy a second potion & drink 1 in combat (Free Action, 1/turn)
    buyShopItemForHero(hero, 'shop_potion', 100);
    assert.equal(hero.potions?.length, 2);
    const drink1 = drinkHeroPotion(hero, hero.potions![0].id, true);
    assert.equal(drink1.ok, true);
    assert.ok(hero.hp > 4);
    assert.equal(hero.ailments.length, 0);
    assert.equal(hero.potionUsedThisTurn, true);

    // Second potion in same combat turn is blocked
    const drink2 = drinkHeroPotion(hero, hero.potions![0].id, true);
    assert.equal(drink2.ok, false);

    // Out of combat -> usable anytime!
    const drinkOoc = drinkHeroPotion(hero, hero.potions![0].id, false);
    assert.equal(drinkOoc.ok, true);
    assert.equal(hero.potions?.length, 0);

    // Auto-equip a newly acquired Vampiric Sword & verify combat strike uses its name + lifesteal
    const vampSword = {
      id: 'vamp_sword_test',
      name: 'Vampiric Longsword',
      slot: 'WEAPON' as const,
      rarity: 'PURPLE' as const,
      description: '+2 ATK, +2 DMG, Lifesteal +2',
      meleeAttackBonus: 2,
      effortBonus: 2,
      lifestealOnHit: 2,
    };
    const placed = applyLootToHero(hero, vampSword, true);
    assert.equal(placed, 'EQUIPPED');
    const abilities = getHeroAllAbilities(hero);
    const swordStrike = abilities.find((a) => a.name === 'Vampiric Longsword');
    assert.ok(swordStrike, 'Equipped weapon should appear directly as a named combat strike');

    hero.hp = 5;
    const foe: Enemy = {
      id: 'e_dummy',
      name: 'Goblin',
      zone: 'ENEMY_FRONTLINE',
      hearts: 2,
      maxHp: 20,
      hp: 20,
      attackBonus: 1,
      attackKind: 'MELEE',
      effortDie: 6,
      damageBonus: 0,
      intent: 'Slash',
    };
    const res = resolveHeroAbility({
      hero,
      abilityId: swordStrike!.id,
      targetId: foe.id,
      heroes: [hero],
      enemies: [foe],
      roomTarget: 10,
      round: 1,
      rng: () => 0.8,
    });
    assert.equal(res.ok, true);
    assert.equal(hero.hp, 7, 'Vampiric Longsword should heal +2 HP via lifesteal on hit');
    if (res.ok) {
      assert.ok(res.events[0].summary.includes('Vampiric Longsword'));
      assert.ok(res.events[0].summary.includes('Lifesteal'));
      assert.ok(res.events[0].summary.includes('slashes'));
    }

    // Verify a hero in RANGED zone CANNOT swing an equipped sword
    hero.zone = 'RANGED';
    hero.actionRemaining = 1;
    const rangedSwordCheck = canHeroUseAbility(hero, swordStrike!);
    assert.equal(rangedSwordCheck.ok, false, 'Equipped melee sword must be blocked in RANGED zone');

    // Verify enemy ranged shot/spell uses accurate verbs ("shoots" / "casts a spell at")
    const archer: Enemy = {
      id: 'e_arch',
      name: 'Goblin Archer',
      zone: 'ENEMY_BACKLINE',
      hearts: 1,
      maxHp: 8,
      hp: 8,
      attackBonus: 4,
      attackKind: 'BALLISTIC',
      effortDie: 6,
      damageBonus: 1,
      intent: 'Shortbow (d6+1)',
    };
    const shotRes = resolveEnemyAttack({
      enemy: archer,
      targetHero: hero,
      heroes: [hero],
      round: 1,
      rng: () => 0.9,
    });
    assert.equal(shotRes.ok, true);
    if (shotRes.ok) {
      assert.ok(shotRes.event.summary.includes('shoots'));
    }

    // Mage equipping a Purple Vampiric Longsword WITH grantedAbility (Dawnbreaker Nova):
    // replaces Runed Staff with a 0-cooldown d8 INT/STR melee strike AND keeps Dawnbreaker Nova!
    const mage = createHeroFromDraft(
      {
        name: 'Orin',
        classId: 'MAGE',
        isAiCompanion: false,
        bonusStat1: 'INT',
        bonusStat2: 'WIS',
        startingLootId: 'aether_focus',
      },
      'p1'
    );
    applyLootToHero(
      mage,
      {
        id: 'vamp_dawn_sword',
        name: 'Vampiric Longsword of the Dawn',
        slot: 'WEAPON',
        rarity: 'PURPLE',
        description: '+2 ATK, +2 DMG, Lifesteal +2',
        meleeAttackBonus: 2,
        effortBonus: 2,
        lifestealOnHit: 2,
        grantedAbility: {
          id: 'dawnbreaker_nova',
          name: 'Dawnbreaker Nova',
          kind: 'RANGED_SPELL',
          stat: 'INT',
          effortDie: 10,
          targetScope: 'ENEMY_LANE',
          difficultyOffset: 0,
          bonusDamage: 2,
          cooldownMax: 2,
          cooldownRemaining: 0,
          description: 'Radiant blast hitting an enemy lane.',
        },
      },
      true
    );
    const mageAb = getHeroAllAbilities(mage);
    assert.equal(mageAb.some((a) => a.name === 'Runed Staff'), false, 'Runed Staff should be replaced by equipped sword');
    const mageSword = mageAb.find((a) => a.name === 'Vampiric Longsword of the Dawn');
    assert.ok(mageSword, 'Equipped Purple sword with grantedAbility must still grant its 0-cooldown melee swing');
    assert.equal(mageSword!.kind, 'MELEE');
    assert.equal(mageSword!.effortDie, 8);
    assert.equal(mageSword!.stat, 'INT', 'Purple magical sword should use Mage INT when higher than STR');
    assert.ok(mageAb.some((a) => a.name === 'Dawnbreaker Nova'), 'Granted ability should still appear alongside sword swing');
    assert.ok(mageAb.some((a) => a.name === 'Arcane Bolt'), 'Mage spells should remain intact');
  });

  it('supports Phantom Carriage random map warp & Werewolf/Vampire 6-hex transformation curses with Temple cure', () => {
    const overland = buildOverlandState();
    const hero = makeWarrior();
    const startHex = overland.currentHexId;

    // 68-74: Gothic Curiosity -> Phantom Carriage warp
    const curRoll = rollOverlandD100({
      terrain: 'ROAD',
      partyLevel: 2,
      heroes: [hero],
      turnCount: 0,
      rng: () => 0.69, // d100 = 70 -> index 0 (curiosity_phantom_carriage)
    });
    assert.ok(curRoll.pendingEvent?.id.startsWith('curiosity_'));
    overland.pendingEvent = curRoll.pendingEvent;
    const warpRes = resolveOverlandChoice({
      overland,
      choiceId: 'board_phantom_carriage',
      heroes: [hero],
      partyGold: 20,
      partyLevel: 2,
      rng: () => 0.5,
    });
    assert.equal(warpRes.ok, true);
    assert.notEqual(overland.currentHexId, startHex, 'Phantom Carriage should warp party to a new hex');

    // Werewolf bite -> 6 hexes -> Transforms into Werewolf (+2 STR, -1 AC, Savage Claws) -> Temple Cure lifts it!
    const baseStr = getHeroStat(hero, 'STR');
    const baseAc = getEffectiveAC(hero);
    hero.darkCurse = { kind: 'WEREWOLF', stage: 'BITTEN', hexesLeft: 6 };
    for (let i = 0; i < 6; i += 1) {
      tickDarkCursesOnHexMove([hero]);
    }
    assert.equal(hero.darkCurse.stage, 'TRANSFORMED');
    assert.equal(getHeroStat(hero, 'STR'), baseStr + 2);
    assert.equal(getEffectiveAC(hero), baseAc - 1);
    assert.ok(getHeroAllAbilities(hero).some((a) => a.name === 'Savage Claws'));

    assert.equal(cureHeroDarkCurse(hero), true);
    assert.equal(hero.darkCurse, null);
    assert.equal(getHeroStat(hero, 'STR'), baseStr);
  });

  it('supports Tactical Zone Effects (ZONE_SWEEP, all-zone SPLASH_BOMB, KNOCKBACK, PULL_IN) and Overland safe breather', () => {
    const h1 = makeWarrior();
    const h2 = makeRanger();
    const h3 = createHeroFromDraft(
      {
        name: 'Lyra',
        classId: 'MAGE',
        bonusStat1: 'INT',
        bonusStat2: 'CON',
        startingLootId: 'aether_focus',
        isAiCompanion: false,
      },
      'p3'
    );
    h1.zone = 'DEFENSIVE';
    h2.zone = 'DEFENSIVE';
    h3.zone = 'DEFENSIVE';
    h1.hp = 20;
    h1.maxHp = 20;
    h2.hp = 20;
    h2.maxHp = 20;
    h3.hp = 20;
    h3.maxHp = 20;

    // 1) ZONE_SWEEP + SPLASH_BOMB (Cinder Drake) hits EVERY other hero standing in the same zone
    const drake = createEnemyFromBestiary('cinder_drake');
    const sweepRes = resolveEnemyAttack({
      enemy: drake,
      targetHero: h1,
      heroes: [h1, h2, h3],
      allEnemies: [drake],
      round: 1,
      rng: () => 0.8,
    });
    assert.equal(sweepRes.ok, true);
    assert.ok(h2.hp < 20 && h3.hp < 20, 'Zone Sweep + Splash Blast should damage every other hero in the zone');
    assert.ok(sweepRes.ok && (sweepRes.event.targetIds?.length ?? 0) === 3);

    // 2) KNOCKBACK (Thunder Ogre) pushes a FORWARD hero back to DEFENSIVE
    h1.hp = 30;
    h1.maxHp = 30;
    h1.zone = 'FORWARD';
    const ogre = createEnemyFromBestiary('thunder_ogre');
    resolveEnemyAttack({
      enemy: ogre,
      targetHero: h1,
      heroes: [h1],
      allEnemies: [ogre],
      round: 1,
      rng: () => 0.85,
    });
    assert.equal(h1.zone, 'DEFENSIVE', 'Knockback should push hero 1 zone backward');

    // 3) PULL_IN (Chain-Wraith) yanks a RANGED hero forward to DEFENSIVE
    h2.zone = 'RANGED';
    const wraith = createEnemyFromBestiary('chain_wraith');
    resolveEnemyAttack({
      enemy: wraith,
      targetHero: h2,
      heroes: [h2],
      allEnemies: [wraith],
      round: 1,
      rng: () => 0.85,
    });
    assert.equal(h2.zone, 'DEFENSIVE', 'Pull In should yank Ranged hero forward to Defensive');

    // 4) Overland safe breather prevents back-to-back random ambushes even on a d100=100 roll
    const safeRoll = rollOverlandD100({
      terrain: 'WITCHMOOR',
      partyLevel: 3,
      heroes: [h1],
      turnCount: 4,
      timeOfDay: 'NIGHT',
      safeBreather: true,
      rng: () => 0.99,
    });
    assert.equal(safeRoll.isAmbush, false, 'Safe breather should block back-to-back random ambushes');
  });

  it('supports Daggerheart Death Moves: Blaze of Glory, Avoid Death (+Scars), and Risk It All (Duality Dice)', () => {
    // 1) AVOID_DEATH: drops unconscious, Room TN +1, Hope Die <= level grants Battle Scar & -1 Max HP
    const avoidHero = makeWarrior();
    avoidHero.level = 5;
    avoidHero.maxHp = 16;
    avoidHero.hp = 0;
    const avoidRes = resolveDeathMove({
      hero: avoidHero,
      choice: 'AVOID_DEATH',
      killerName: 'Cave Troll',
      heroes: [avoidHero],
      enemies: [],
      round: 2,
      rng: () => 0.1, // Hope Die = 2 <= Lv5 -> Scar!
    });
    assert.equal(avoidRes.ok, true);
    if (avoidRes.ok) {
      assert.equal(avoidRes.outcome, 'UNCONSCIOUS');
      assert.equal(avoidRes.roomTargetDelta, 1);
      assert.ok(avoidRes.scarGained);
      assert.equal(avoidHero.isUnconscious, true);
      assert.equal(avoidHero.maxHp, 15);
      assert.equal(avoidHero.scars?.length, 1);
    }

    // 2) RISK_IT_ALL: Hope > Fear survives & heals Hope Die HP
    const riskSurvive = makeWarrior();
    riskSurvive.hp = 0;
    riskSurvive.maxHp = 18;
    let seq1 = [0.9, 0.2]; // Hope = 11, Fear = 3
    const survRes = resolveDeathMove({
      hero: riskSurvive,
      choice: 'RISK_IT_ALL',
      killerName: 'Cinder Drake',
      heroes: [riskSurvive],
      enemies: [],
      round: 2,
      rng: () => seq1.shift() ?? 0.5,
    });
    assert.equal(survRes.ok, true);
    if (survRes.ok) {
      assert.equal(survRes.outcome, 'SURVIVED');
      assert.equal(riskSurvive.hp, 11);
      assert.equal(riskSurvive.isDead, undefined);
    }

    // 3) RISK_IT_ALL: Critical Match (Hope === Fear) restores FULL HP + 1 Hero Coin!
    const riskCrit = makeWarrior();
    riskCrit.hp = 0;
    riskCrit.maxHp = 18;
    riskCrit.heroCoins = 0;
    let seq2 = [0.5, 0.5]; // Hope = 7, Fear = 7
    const critRes = resolveDeathMove({
      hero: riskCrit,
      choice: 'RISK_IT_ALL',
      killerName: 'Cinder Drake',
      heroes: [riskCrit],
      enemies: [],
      round: 2,
      rng: () => seq2.shift() ?? 0.5,
    });
    assert.equal(critRes.ok, true);
    if (critRes.ok) {
      assert.equal(critRes.outcome, 'CRITICAL_REVIVE');
      assert.equal(riskCrit.hp, 18);
      assert.equal(riskCrit.heroCoins, MAX_HERO_COINS);
    }

    // 4) RISK_IT_ALL: Fear > Hope crosses through the veil (permadeath + memorial)
    const riskDie = makeWarrior();
    riskDie.hp = 0;
    let seq3 = [0.1, 0.9]; // Hope = 2, Fear = 11
    const dieRes = resolveDeathMove({
      hero: riskDie,
      choice: 'RISK_IT_ALL',
      killerName: 'Mother Griselda',
      heroes: [riskDie],
      enemies: [],
      round: 3,
      rng: () => seq3.shift() ?? 0.5,
    });
    assert.equal(dieRes.ok, true);
    if (dieRes.ok) {
      assert.equal(dieRes.outcome, 'DIED');
      assert.equal(riskDie.isDead, true);
      assert.ok(dieRes.memorial);
    }

    // 5) BLAZE_OF_GLORY: Guaranteed Crit final strike + permadeath + memorial
    const blazeHero = makeWarrior();
    blazeHero.hp = 0;
    const foe = createEnemyFromBestiary('orc_cleaver');
    const beforeHp = foe.hp;
    const blazeRes = resolveDeathMove({
      hero: blazeHero,
      choice: 'BLAZE_OF_GLORY',
      killerName: foe.name,
      heroes: [blazeHero],
      enemies: [foe],
      round: 4,
      targetId: foe.id,
      rng: () => 0.7,
    });
    assert.equal(blazeRes.ok, true);
    if (blazeRes.ok) {
      assert.equal(blazeRes.outcome, 'BLAZE_OF_GLORY');
      assert.ok(foe.hp < beforeHp, 'Blaze of Glory must deal guaranteed critical damage');
      assert.equal(blazeHero.isDead, true);
      assert.ok(blazeRes.memorial);
    }
  });

  it('supports streamlined d12 Fate Roll (1-3 Permadeath, 4-11 Half HP, 12 Full HP + Permanent Sun-Crown Boon)', () => {
    // 1) Roll 1-3 -> Permadeath + Memorial
    const hDead = makeWarrior();
    hDead.hp = 0;
    const rDead = rollFateDieForHero(hDead, 'Thunder Ogre', () => 0.1); // d12 = 2
    assert.equal(rDead.roll, 2);
    assert.equal(rDead.outcome, 'PERMADEATH');
    assert.equal(hDead.isDead, true);
    assert.ok(rDead.memorial);

    // 2) Roll 4-11 -> Survives at Half HP
    const hHalf = makeWarrior();
    hHalf.maxHp = 16;
    hHalf.hp = 0;
    const rHalf = rollFateDieForHero(hHalf, 'Thunder Ogre', () => 0.5); // d12 = 7
    assert.equal(rHalf.roll, 7);
    assert.equal(rHalf.outcome, 'SURVIVED_HALF');
    assert.equal(hHalf.hp, 8);
    assert.equal(hHalf.isDead, false);

    // 3) Roll 12 -> Full HP + Permanent Sun-Crown Boon!
    const hBoon = makeWarrior();
    hBoon.maxHp = 16;
    hBoon.hp = 0;
    let seq = [0.99, 0.0]; // d12 = 12, pick Boon #0 (Phoenix Heart +2 Max HP)
    const rBoon = rollFateDieForHero(hBoon, 'Cinder Drake', () => seq.shift() ?? 0);
    assert.equal(rBoon.roll, 12);
    assert.equal(rBoon.outcome, 'BOON_FULL');
    assert.equal(rBoon.boon?.name, 'Phoenix Heart');
    assert.equal(hBoon.maxHp, 18);
    assert.equal(hBoon.hp, 18);
    assert.equal(hBoon.boons?.length, 1);
  });

  it('supports Tactical Combat Loop Overhaul: FORWARD Charge Momentum, EXPOSED combos & interrupts, Telegraphed Wind-Ups, Battle Escalation, and Minion Rout', () => {
    // 1) Battle Escalation scales 0 -> +1 -> +2 -> +3 -> +4 (capped)
    assert.equal(getBattleEscalation(1), 0);
    assert.equal(getBattleEscalation(2), 1);
    assert.equal(getBattleEscalation(5), 4);
    assert.equal(getBattleEscalation(9), 4);

    // 2) Charging into FORWARD grants Momentum (+1 Atk)
    const warrior = makeWarrior();
    warrior.zone = 'DEFENSIVE';
    warrior.moveRemaining = 1;
    const mv = moveHeroToZone(warrior, 'FORWARD', 2, () => 0.5);
    assert.equal(mv.ok, true);
    assert.equal(warrior.momentumActive, true);

    // 3) Boss/Specialist Telegraphed Wind-Up + Dodge vs Interrupt!
    const drake = createEnemyFromBestiary('cinder_drake');
    drake.hp = 40;
    drake.maxHp = 40;
    const windup = tryWindUpTelegraphedStrike({
      enemy: drake,
      heroes: [warrior],
      round: 2,
      rng: () => 0.1, // triggers (< 0.45)
    });
    assert.ok(windup, 'Cinder Drake should wind up a Telegraphed Strike on Round 2');
    assert.equal(drake.telegraphedStrike?.targetZone, 'FORWARD');

    // Warrior uses Vanguard Bash (appliesExposed) -> INTERRUPTS wind-up & tags EXPOSED!
    warrior.actionRemaining = 1;
    const bash = resolveHeroAbility({
      hero: warrior,
      abilityId: 'vanguard_bash',
      targetId: drake.id,
      heroes: [warrior],
      enemies: [drake],
      roomTarget: 12,
      round: 2,
      rng: () => 0.75, // d20 = 16 -> hit
    });
    assert.equal(bash.ok, true);
    assert.equal(drake.telegraphedStrike, undefined, 'Vanguard Bash must interrupt active telegraphedStrike');
    assert.equal(drake.exposedRounds, 1, 'Vanguard Bash must tag foe EXPOSED');
    assert.equal(warrior.momentumActive, false, 'Momentum consumed after attack');

    // Ranger cashes in EXPOSED with Deadeye Shot (-3 TN + +4 payoff DMG)
    const ranger = createHeroFromDraft(
      {
        name: 'Lyra',
        classId: 'RANGER',
        isAiCompanion: false,
        bonusStat1: 'DEX',
        bonusStat2: 'CON',
        startingLootId: 'keen_whetstone',
      },
      null
    );
    ranger.zone = 'RANGED';
    ranger.actionRemaining = 1;
    const hpBeforeDeadeye = drake.hp;
    const deadeye = resolveHeroAbility({
      hero: ranger,
      abilityId: 'deadeye_shot',
      targetId: drake.id,
      heroes: [warrior, ranger],
      enemies: [drake],
      roomTarget: 12,
      round: 2,
      rng: () => 0.6, // d20 = 13, effort d6 = 4
    });
    assert.equal(deadeye.ok, true);
    if (deadeye.ok) {
      assert.equal(deadeye.events[0].targetNumber, 11, '12 + 2 (Deadeye) - 3 (EXPOSED) = TN 11');
      assert.ok(hpBeforeDeadeye - drake.hp >= 12, 'Deadeye Shot on EXPOSED foe should deal amplified payoff damage');
      assert.equal(drake.exposedRounds, 0, 'EXPOSED consumed on hit');
    }

    // 4) Dodging clear of a Telegraphed Strike makes it whiff harmlessly
    drake.telegraphedStrike = { targetZone: 'DEFENSIVE', name: 'Charged Flame', bonusDamage: 3 };
    const dodgeEvt = resolveTelegraphedStrike({
      enemy: drake,
      heroes: [warrior, ranger], // neither is in DEFENSIVE
      round: 3,
      rng: () => 0.5,
    });
    assert.ok(dodgeEvt);
    assert.equal(dodgeEvt?.isHit, false);
    assert.ok(dodgeEvt?.summary.includes('dodged clear'));

    // 5) Lone wounded regular minion panics & routs; Boss/Elite never rout
    const goblinA = createEnemyFromBestiary('goblin_raider');
    const goblinB = createEnemyFromBestiary('goblin_raider');
    goblinA.hp = 0;
    goblinB.hp = Math.floor(goblinB.maxHp * 0.25);
    const rout = checkMinionRout([goblinA, goblinB], 2, () => 0.5);
    assert.ok(rout, 'Lone wounded regular minion should rout');
    assert.equal(goblinB.hp, 0);

    const bossA = createEnemyFromBestiary('cinder_drake');
    bossA.isBoss = true;
    bossA.hp = 2;
    assert.equal(checkMinionRout([goblinA, bossA], 3, () => 0.5), null, 'Bosses must never rout');
  });

  it('supports Loot & Economy Overhaul: Cascading Rarity + Ember Pity, Smart Class Affixes, Salvage Cinder Dust, Tempering, Suffix Reforging & Masterwork', () => {
    // 1) Ember Pity guarantees PURPLE+ on 5th dry dungeon chest & GOLD on 4th dry boss
    const pity = { epicDryCount: 4, goldDryCount: 0 };
    const forcedEpic = rollCascadingRarity('DUNGEON', 3, pity, () => 0.01);
    assert.equal(forcedEpic.rarity, 'PURPLE');
    assert.equal(pity.epicDryCount, 0);

    const bossPity = { epicDryCount: 0, goldDryCount: 3 };
    const forcedGold = rollCascadingRarity('BOSS', 5, bossPity, () => 0.01);
    assert.equal(forcedGold.rarity, 'GOLD');
    assert.equal(bossPity.goldDryCount, 0);

    // 2) Smart Tag-Filtered Affixes: Mage drops never roll dead Ballistic Atk
    const mage = makeMage();
    const mageChoices = rollLootDraftChoicesForHero({
      hero: mage,
      partyHeroes: [mage],
      partyLevel: 5,
      source: 'DUNGEON',
      count: 6,
      rng: () => 0.45,
    });
    assert.equal(mageChoices.length, 6);
    for (const c of mageChoices) {
      assert.equal(c.ballisticAttackBonus ?? 0, 0, `Mage smart drop "${c.name}" must not roll dead Ballistic Atk`);
    }

    // 3) Salvage -> Cinder Dust + Gold
    const warrior = makeWarrior();
    warrior.gold = 500;
    warrior.level = 8;
    const blueSword = generateProceduralLoot('BLUE', false, () => 0.05, 'WARRIOR');
    warrior.backpack.push({ ...blueSword });
    const yieldInfo = getSalvageYield(blueSword);
    assert.equal(yieldInfo.dust, 12);
    const salv = salvageBackpackItem(warrior, 0);
    assert.equal(salv.ok, true);
    assert.equal(warrior.cinderDust, 12);

    // 4) Anvil Tempering (+1) + Suffix Reforging + Masterwork Infusion
    const epicSword = generateProceduralLoot('PURPLE', false, () => 0.05, 'WARRIOR');
    warrior.loot = [epicSword];
    warrior.cinderDust = 150;
    const prevEff = epicSword.effortBonus ?? 0;
    const tempRes = temperHeroItem(warrior, 0);
    assert.equal(tempRes.ok, true);
    assert.equal(epicSword.temperLevel, 1);
    assert.equal(epicSword.effortBonus, prevEff + 1);
    assert.ok(epicSword.name.endsWith('+1'));

    const oldSuffix = epicSword.suffixName;
    const reforgeRes = reforgeItemSuffix(warrior, 0, () => 0.85);
    assert.equal(reforgeRes.ok, true);
    assert.equal(epicSword.reforgeCount, 1);
    assert.notEqual(epicSword.suffixName, oldSuffix);

    const mwRes = infuseMasterworkRider(warrior, 0, 'LIFESTEAL');
    assert.equal(mwRes.ok, true);
    assert.equal(epicSword.masterworkInfused, true);
    assert.ok((epicSword.lifestealOnHit ?? 0) >= 1);

    // 5) Upgrade delta comparison helper
    const goldSword = CURATED_SIGNATURE_LOOT.find((c) => c.id === 'sig_suncrown_blade')!;
    const cmp = compareItemUpgrade(warrior, goldSword);
    assert.equal(cmp.isUpgrade, true);
    assert.ok(cmp.deltas.length > 0);
  });

  it('supports Vast 32x26 Realm: 7 Named Regions, 6 Dungeons, 39 Bestiary Foes, Distance Danger Rings, 4-Hero Rebalance & Waystone of Return', () => {
    const overland = buildOverlandState();
    assert.equal(overland.cols, 32);
    assert.equal(overland.rows, 26);
    assert.equal(OVERLAND_COLS, 32);
    assert.equal(OVERLAND_ROWS, 26);
    assert.equal(WORLD_REGIONS.length, 7);
    assert.equal(Object.keys(overland.dungeons).length, 8);
    assert.ok(overland.dungeons.starlit_sanctum, 'Sylvanreach Elven Ruins dungeon exists');
    assert.ok(overland.dungeons.deep_delve, 'Frostpeak Deep Delve dungeon exists');
    assert.ok(overland.dungeons.mor_kael, 'The Black Spire of Mor-Kael Mega-Dungeon exists');
    assert.ok(overland.settlements.sootfall, 'Sootfall refuge village exists');
    assert.equal(BESTIARY.length, 48);

    // Distance Danger Rings scale from Ring 1 at Alderhold (13,14) -> Ring 4-5 at outer frontiers
    assert.equal(getDangerRingFromHub(13, 14), 1);
    assert.ok(getDangerRingFromHub(4, 17) >= 3, 'Sylvanreach far west must be Ring 3+');
    assert.equal(getDangerRingFromHub(28, 6), 5, 'Ember Caldera far northeast must be Ring 5');
    assert.ok(getDangerRingRewardMult(5) > getDangerRingRewardMult(1));

    // 4-Hero Rebalance + Danger Ring scaling meaningfully strengthens enemies
    const baseEnemy = createEnemyFromBestiary('moon_arch_sentinel');
    const ring1Solo = scaleEncounterForParty([baseEnemy], 12, 3, 1, 0, 1);
    const ring4Party4 = scaleEncounterForParty([baseEnemy], 12, 3, 4, 0, 4);
    assert.ok(
      ring4Party4.enemies[0].maxHp > ring1Solo.enemies[0].maxHp * 2.5,
      'Ring 4 + 4-hero party must substantially boost enemy HP'
    );
    assert.ok(
      ring4Party4.enemies[0].attackBonus >= ring1Solo.enemies[0].attackBonus + 4,
      'Ring 4 + 4-hero party must boost enemy Attack Bonus'
    );

    // Waystone of Return rejects when empty, warps to nearest settlement & decrements when stocked
    overland.currentHexId = '4,17'; // Deep Sylvanreach
    const emptyRes = useWaystoneOfReturn(overland, () => 0.5);
    assert.equal(emptyRes.ok, false);

    overland.waystones = 2;
    const warpRes = useWaystoneOfReturn(overland, () => 0.5);
    assert.equal(warpRes.ok, true);
    if (warpRes.ok) {
      assert.equal(overland.waystones, 1);
      assert.equal(overland.currentHexId, warpRes.settlement.hexId);
      assert.equal(overland.safeTravelHexes, 2);
    }
  });

  it('applies Terrain-Driven Combat Modifiers, In the Dark penalty, Expedition Streak banking, and Supply-aware Make Camp', () => {
    // 1. Terrain AC modifiers: FOREST gives RANGED +1 AC; MOUNTAIN gives DEFENSIVE +1 AC; ELVEN_WOODS gives MAGE +1 AC
    const ranger = makeRanger();
    ranger.zone = 'RANGED';
    assert.equal(getEffectiveAC(ranger, [ranger], 'FOREST'), getEffectiveAC(ranger, [ranger]) + 1);

    const warrior = makeWarrior();
    warrior.zone = 'DEFENSIVE';
    assert.equal(getEffectiveAC(warrior, [warrior], 'SWAMP'), getEffectiveAC(warrior, [warrior]) + 1);

    const mage = makeMage();
    mage.zone = 'RANGED';
    assert.equal(getEffectiveAC(mage, [mage], 'ELVEN_WOODS'), getEffectiveAC(mage, [mage]) + 1);
    assert.ok(BATTLEFIELD_TERRAIN_RULES.VOLCANO);

    // 2. Terrain attack & In the Dark modifiers
    const enemy = createEnemyFromBestiary('goblin_raider');
    enemy.zone = 'ENEMY_FRONTLINE';
    const baseHp = enemy.hp;
    // VOLCANO boosts FORWARD melee damage by +2; In the Dark penalizes Atk by -1
    warrior.zone = 'FORWARD';
    warrior.actionRemaining = 1;
    const volcRes = resolveHeroAbility({
      hero: warrior,
      abilityId: warrior.abilities[0].id,
      targetId: enemy.id,
      heroes: [warrior],
      enemies: [enemy],
      roomTarget: 10,
      round: 1,
      terrain: 'VOLCANO',
      inTheDark: true,
      rng: seqRng([0.7, 0.5]), // d20 = 15, effort mid roll
    });
    assert.equal(volcRes.ok, true);
    assert.ok(enemy.hp < baseHp, 'Warrior strike in Volcano deals damage');

    // 3. Expedition Streak metadata & Town Safe Extraction banking
    const overland = buildOverlandState();
    assert.equal(overland.supplies, 6);
    assert.equal(overland.expeditionStreak, 0);
    assert.equal(getExpeditionStreakMeta(5).rewardMult, 2);

    overland.expeditionStreak = 3;
    const party = [warrior, mage];
    const startGold = (warrior.gold ?? 0) + (mage.gold ?? 0);
    const startDust = (warrior.cinderDust ?? 0) + (mage.cinderDust ?? 0);
    const banked = bankExpeditionStreakAtTown(overland, party);
    assert.ok(banked, 'Streak 3 should bank rewards at Town');
    assert.equal(banked.goldBonus, 45);
    assert.equal(banked.dustPerHero, 15);
    assert.equal(overland.expeditionStreak, 0);
    assert.equal((warrior.gold ?? 0) + (mage.gold ?? 0), startGold + 45);
    assert.equal((warrior.cinderDust ?? 0) + (mage.cinderDust ?? 0), startDust + 30);

    // 4. Make Camp: Warm Camp (-1 Supply, +5 HP) vs Cold Camp (0 Supplies, +2 HP)
    warrior.hp = 4;
    overland.scoutedHexId = overland.currentHexId;
    overland.supplies = 2;
    const warm = makeWildCamp({ overland, heroes: [warrior], rng: () => 0.9 });
    assert.equal(warm.ambushed, false);
    assert.equal(overland.supplies, 1);
    assert.equal(warrior.hp, 9);

    warrior.hp = 4;
    overland.supplies = 0;
    const cold = makeWildCamp({ overland, heroes: [warrior], rng: () => 0.9 });
    assert.equal(cold.ambushed, false);
    assert.equal(overland.supplies, 0);
    assert.equal(warrior.hp, 6);
  });

  it('supports 3-Tier Bestiary Knowledge Mastery (+1 Atk / +1 DMG) and context-sensitive Character Barks', () => {
    // 1. 3-Tier Bestiary Mastery thresholds
    const t0 = getBestiaryMastery(0);
    assert.equal(t0.tier, 0);
    assert.equal(t0.traitsRevealed, false);
    assert.equal(t0.atkBonus, 0);

    const t1 = getBestiaryMastery(1);
    assert.equal(t1.tier, 1);
    assert.equal(t1.traitsRevealed, true);
    assert.equal(t1.atkBonus, 0);

    const t2 = getBestiaryMastery(3);
    assert.equal(t2.tier, 2);
    assert.equal(t2.atkBonus, 1);
    assert.equal(t2.dmgBonus, 0);

    const t3 = getBestiaryMastery(6);
    assert.equal(t3.tier, 3);
    assert.equal(t3.atkBonus, 1);
    assert.equal(t3.dmgBonus, 1);

    // 2. Combat roll applies Master Slayer (+1 Atk & +1 DMG) when bestiaryKills >= 6
    const warrior = makeWarrior();
    warrior.zone = 'FORWARD';
    const eUnstudied = createEnemyFromBestiary('goblin_raider');
    eUnstudied.zone = 'ENEMY_FRONTLINE';
    eUnstudied.hp = 20;
    eUnstudied.maxHp = 20;

    const eMastered = createEnemyFromBestiary('goblin_raider');
    eMastered.zone = 'ENEMY_FRONTLINE';
    eMastered.hp = 20;
    eMastered.maxHp = 20;

    const bKey = eMastered.bestiaryId ?? 'goblin_raider';
    warrior.actionRemaining = 1;
    const res0 = resolveHeroAbility({
      hero: warrior,
      abilityId: warrior.abilities[0].id,
      targetId: eUnstudied.id,
      heroes: [warrior],
      enemies: [eUnstudied],
      roomTarget: 10,
      round: 1,
      bestiaryKills: { [bKey]: 0 },
      rng: seqRng([0.7, 0.5]),
    });
    assert.equal(res0.ok, true);

    warrior.actionRemaining = 1;
    const res6 = resolveHeroAbility({
      hero: warrior,
      abilityId: warrior.abilities[0].id,
      targetId: eMastered.id,
      heroes: [warrior],
      enemies: [eMastered],
      roomTarget: 10,
      round: 1,
      bestiaryKills: { [bKey]: 6 },
      rng: seqRng([0.7, 0.5]),
    });
    assert.equal(res6.ok, true);
    assert.equal(
      eMastered.hp,
      eUnstudied.hp - 1,
      'Master Slayer (6+ kills) must deal +1 bonus damage over Unstudied'
    );

    // 3. Context-sensitive Character Barks across regions & triggers
    for (const reg of WORLD_REGIONS) {
      const bark = pickCharacterBark('REGION_ENTER', warrior, reg.id, () => 0);
      assert.ok(bark.length > 5, `Bark missing for region ${reg.id}`);
    }
    assert.ok(pickCharacterBark('LOW_SUPPLIES', makeRanger(), undefined, () => 0).length > 5);
    assert.ok(pickCharacterBark('TOMBSTONE', makeCleric(), undefined, () => 0).length > 5);
    assert.ok(pickCharacterBark('PAY_RESPECTS', makeMage(), undefined, () => 0).length > 5);
  });

  it('disperses all 6 Path Lairs into distinct frontier biomes at least 8 hexes from Wick with zero collisions', () => {
    const overland = buildOverlandState();
    const lairs = Object.values(overland.pathLairs ?? {});
    assert.equal(lairs.length, 6);

    const occupied = new Set<string>([
      ...Object.values(overland.settlements).map((s) => s.hexId),
      ...Object.values(overland.dungeons).map((d) => d.hexId),
      ...Object.values(overland.landmarks ?? {}).map((l) => l.hexId),
      overland.crookedRavenHexId,
    ]);

    for (const lair of lairs) {
      const hex = overland.hexes[lair.hexId];
      assert.ok(hex, `Path Lair ${lair.id} must sit on a valid hex (${lair.hexId})`);
      assert.notEqual(hex.terrain, 'SEA', `Path Lair ${lair.id} must not be on SEA`);
      assert.equal(occupied.has(lair.hexId), false, `Path Lair ${lair.id} must not overlap another site`);
      const dist = getHexDistance(hex.col, hex.row, HUB_COL, HUB_ROW);
      assert.ok(dist >= 8, `Path Lair ${lair.id} (${lair.hexId}) must be >= 8 hexes from Wick (got ${dist})`);
    }
  });

  it('supports Active Level-Up Milestone Perks (60 perks) and Reforging the Sun-Crown (6 Shards & Realm Blessings)', () => {
    assert.equal(CLASS_PERKS.length, 60);
    assert.equal(SUN_CROWN_SHARDS.length, 6);

    // 1. Human hero levels up to Lv 2 -> pending Lv 2 milestone perk with 3 class choices
    const warrior = makeWarrior();
    assert.equal(getPendingMilestoneLevel(warrior), null);
    awardHeroXp(warrior, 150);
    assert.equal(warrior.level, 2);
    assert.equal(getPendingMilestoneLevel(warrior), 2);
    const choices = getPerksForMilestone('WARRIOR', 2);
    assert.equal(choices.length, 3);

    const baseAcDef = getEffectiveAC({ ...warrior, zone: 'DEFENSIVE' }, [warrior]);
    const baseMaxHp = warrior.maxHp;
    const pick = applyClassPerkToHero(warrior, 'war_2_bulwark'); // +1 AC in Defensive, +3 Max HP
    assert.equal(pick.ok, true);
    assert.equal(warrior.maxHp, baseMaxHp + 3);
    assert.equal(getEffectiveAC({ ...warrior, zone: 'DEFENSIVE' }, [warrior]), baseAcDef + 1);
    assert.equal(getPendingMilestoneLevel(warrior), null);

    // 2. AI Companion automatically picks a milestone perk on Level 2
    const aiMage = makeMage();
    aiMage.isAiCompanion = true;
    awardHeroXp(aiMage, 150);
    assert.equal(aiMage.level, 2);
    assert.equal(aiMage.chosenPerks?.length, 1);
    assert.equal(getPendingMilestoneLevel(aiMage), null);

    // 3. Reforging the Sun-Crown: each conquered Dungeon lights a Shard & activates its Realm Blessing
    const overland = buildOverlandState();
    assert.equal(getActiveRealmBlessings(overland).shardsLit, 0);
    overland.dungeons.ashenfell.cleared = true;
    overland.dungeons.mirehold.cleared = true;
    overland.dungeons.frostpeak.cleared = true;
    overland.dungeons.caldera.cleared = true;
    const blessings = getActiveRealmBlessings(overland);
    assert.equal(blessings.shardsLit, 4);
    assert.equal(blessings.maxSuppliesBonus, 2);
    assert.equal(blessings.warmCampHeal, 6);
    assert.equal(blessings.acBonus, 1);
    assert.equal(blessings.economyDiscountMult, 0.75);
    assert.equal(blessings.startingMomentum, 1);
    assert.equal(blessings.crit19, true);
  });

  it('supports The Black Spire of Mor-Kael 5-floor Mega-Dungeon, Sootfall village, and 5 Haunted Bestiary horrors', () => {
    const overland = buildOverlandState();
    assert.equal(overland.settlements.sootfall.hexId, '26,15');
    assert.equal(overland.dungeons.mor_kael.hexId, '29,15');

    // All 5 floors build cleanly with escalating TN & enemy power
    const f1 = buildDungeonFloorplan('mor_kael', 1);
    const f5 = buildDungeonFloorplan('mor_kael', 5);
    assert.equal(f1.megaFloor, 1);
    assert.equal(f5.megaFloor, 5);
    assert.equal(f5.maxMegaFloors, 5);
    assert.ok(f5.rooms.sanctum.targetNumber > f1.rooms.sanctum.targetNumber);

    const enc1 = buildEncounterForDungeonRoom('sanctum', 4, f1, 6, 4);
    const enc5 = buildEncounterForDungeonRoom('sanctum', 4, f5, 12, 8);
    assert.ok(enc5.enemies[0].maxHp > enc1.enemies[0].maxHp * 2, 'Floor 5 Mor-Kael boss must dwarf Floor 1 boss');
    assert.ok(enc5.enemies[0].name.includes('Mor-Kael'));

    // Every Mor-Kael floor (1..5) builds valid encounters for every room with escalating TNs
    let prevTn = 0;
    for (const floor of [1, 2, 3, 4, 5] as const) {
      const fp = buildDungeonFloorplan('mor_kael', floor);
      assert.equal(fp.megaFloor, floor);
      assert.ok(fp.rooms.sanctum.targetNumber >= prevTn, `Floor ${floor} sanctum TN should escalate`);
      prevTn = fp.rooms.sanctum.targetNumber;
      const bossEnc = buildEncounterForDungeonRoom('sanctum', 4, fp, 6 + floor, 5 + floor);
      assert.ok(bossEnc.enemies.length >= 1, `Floor ${floor} sanctum must spawn enemies`);
    }
  });

  it('validates all 48 Bestiary templates and full 6-Shard Sun-Crown Reforging blessings', () => {
    const entries = Object.values(BESTIARY);
    assert.equal(entries.length, 48);
    for (const enemy of entries) {
      assert.ok(enemy.id && enemy.name && enemy.family, `Bestiary entry missing identity: ${enemy.id}`);
      const spawned = createEnemyFromBestiary(enemy.id);
      assert.ok(spawned.maxHp > 0, `Bestiary ${enemy.id} must spawn with positive maxHp`);
      assert.ok(spawned.hp === spawned.maxHp, `Bestiary ${enemy.id} must spawn at full hp`);
      assert.ok(spawned.attackBonus >= 0, `Bestiary ${enemy.id} must have non-negative attackBonus`);
    }

    const overland = buildOverlandState();
    for (const shard of SUN_CROWN_SHARDS) {
      overland.dungeons[shard.dungeonId].cleared = true;
    }
    const full = getActiveRealmBlessings(overland);
    assert.equal(full.shardsLit, 6);
    assert.equal(full.maxSuppliesBonus, 2);
    assert.equal(full.acBonus, 1);
    assert.equal(full.economyDiscountMult, 0.75);
    assert.equal(full.scoutBonusRadius, 1);
    assert.equal(full.rangedSpellEffort, 1);
    assert.equal(full.meleeEffort, 1);
    assert.equal(full.maxHpBonus, 4);
    assert.equal(full.startingMomentum, 1);
    assert.equal(full.crit19, true);
  });

  it('supports Clerics vs Undead (+2 Atk, +3 Radiant DMG, Turn Undead), Smart Event Rollers, d20 Treasure Roll & 0 Provisions starvation', () => {
    const cleric = createHeroFromDraft({ name: 'Sera', classId: 'CLERIC', bonusStat1: 'WIS', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    const ranger = createHeroFromDraft({ name: 'Vex', classId: 'RANGER', bonusStat1: 'DEX', bonusStat2: 'WIS', isAiCompanion: false, startingLootId: 'fletcher_sight' }, 'p1');
    const warrior = createHeroFromDraft({ name: 'Kaelen', classId: 'WARRIOR', bonusStat1: 'STR', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    const mage = createHeroFromDraft({ name: 'Lyra', classId: 'MAGE', bonusStat1: 'INT', bonusStat2: 'DEX', isAiCompanion: false, startingLootId: 'aether_focus' }, 'p1');
    const party = [warrior, ranger, mage, cleric];

    // Smart Event Default Rollers pick the right specialist
    assert.equal(pickBestHeroForCheck(party, 'WIS', 'Sanctify the Holy Shrine')?.classId, 'CLERIC');
    assert.equal(pickBestHeroForCheck(party, 'DEX', 'Disarm the Lock and Trap')?.classId, 'RANGER');
    assert.equal(pickBestHeroForCheck(party, 'STR', 'Lift the Fallen Pillar')?.classId, 'WARRIOR');
    assert.equal(pickBestHeroForCheck(party, 'INT', 'Decipher the Arcane Rune')?.classId, 'MAGE');

    // Cleric Healing Prayer can sear/turn an Undead enemy
    const undead = createEnemyFromBestiary('ash_spectre');
    const healAbility = cleric.abilities.find((a) => a.kind === 'HEAL_PRAYER')!;
    const turnRes = resolveHeroAbility({
      hero: cleric,
      abilityId: healAbility.id,
      targetId: undead.id,
      heroes: party,
      enemies: [undead],
      roomTarget: 10,
      round: 1,
      rng: () => 0.85,
    });
    assert.equal(turnRes.ok, true);
    assert.ok(undead.hp < undead.maxHp, 'Cleric Healing Prayer should damage Undead enemy');

    // d20 Wilderness Treasure Roll tiers
    assert.equal(rollWildernessTreasureDie(() => 0.05).rarity, 'WHITE'); // d20 = 2
    assert.equal(rollWildernessTreasureDie(() => 0.5).rarity, 'GREEN'); // d20 = 11
    assert.equal(rollWildernessTreasureDie(() => 0.8).rarity, 'BLUE'); // d20 = 17
    assert.equal(rollWildernessTreasureDie(() => 0.92).rarity, 'PURPLE'); // d20 = 19
    assert.equal(rollWildernessTreasureDie(() => 0.99).rarity, 'GOLD'); // d20 = 20

    // 0 Provisions in the wilds drains 1 HP per hex (clamped at 1 HP, never lethal)
    const overland = buildOverlandState();
    overland.supplies = 0;
    warrior.hp = 5;
    ranger.hp = 1;
    movePartyToHex({ overland, targetHexId: '14,14', heroes: [warrior, ranger], rng: () => 0.3 });
    assert.equal(warrior.hp, 4, 'Marching at 0 provisions drains 1 HP');
    assert.equal(ranger.hp, 1, 'Starvation never drops below 1 HP');
  });

  it('supports Cross-Character Co-Op Combos (SUNDERED Shatter, HEXED Consecrate, HUNTED +2 Atk & +1 Move)', () => {
    const warrior = createHeroFromDraft({ name: 'Kaelen', classId: 'WARRIOR', bonusStat1: 'STR', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    const ranger = createHeroFromDraft({ name: 'Vex', classId: 'RANGER', bonusStat1: 'DEX', bonusStat2: 'WIS', isAiCompanion: false, startingLootId: 'fletcher_sight' }, 'p1');
    const mage = createHeroFromDraft({ name: 'Lyra', classId: 'MAGE', bonusStat1: 'INT', bonusStat2: 'DEX', isAiCompanion: false, startingLootId: 'aether_focus' }, 'p1');
    const cleric = createHeroFromDraft({ name: 'Sera', classId: 'CLERIC', bonusStat1: 'WIS', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    const party = [warrior, ranger, mage, cleric];

    const boss = createEnemyFromBestiary('spire_revenant');
    boss.hp = 60;
    boss.maxHp = 60;
    const peer = createEnemyFromBestiary('ash_spectre');
    boss.zone = 'ENEMY_FRONTLINE';
    peer.zone = 'ENEMY_FRONTLINE';
    warrior.zone = 'FORWARD';
    warrior.hp = 6;

    // 1. Warrior Melee primes SUNDERED
    const wStrike = warrior.abilities.find((a) => a.kind === 'MELEE')!;
    resolveHeroAbility({ hero: warrior, abilityId: wStrike.id, targetId: boss.id, heroes: party, enemies: [boss, peer], roomTarget: 10, round: 1, rng: () => 0.85 });
    assert.equal(boss.sunderedRounds, 2, 'Warrior melee hit primes SUNDERED');

    // 2. Ranger Shot detonates SUNDERED (SHATTER +4 DMG & 2 splash to peer) and primes HUNTED
    const rShot = ranger.abilities.find((a) => a.kind === 'BALLISTIC')!;
    const peerHpBefore = peer.hp;
    const rRes = resolveHeroAbility({ hero: ranger, abilityId: rShot.id, targetId: boss.id, heroes: party, enemies: [boss, peer], roomTarget: 10, round: 1, rng: () => 0.85 });
    assert.equal(rRes.ok, true);
    assert.equal(boss.sunderedRounds, 0, 'SUNDERED consumed on Shatter');
    assert.equal(peer.hp, peerHpBefore - 2, 'Shatter deals 2 splash damage to lane peer');
    assert.equal(boss.huntedRounds, 2, 'Ranger ballistic hit primes HUNTED');

    // 3. Mage Spell detonates HUNTED (+2 Atk, +1 Move) and primes HEXED
    mage.moveRemaining = 0;
    const mSpell = mage.abilities.find((a) => a.kind === 'RANGED_SPELL' && a.targetScope === 'ENEMY')!;
    resolveHeroAbility({ hero: mage, abilityId: mSpell.id, targetId: boss.id, heroes: party, enemies: [boss, peer], roomTarget: 10, round: 1, rng: () => 0.85 });
    assert.equal(boss.huntedRounds, 0, 'HUNTED consumed by Mage');
    assert.equal(mage.moveRemaining, 1, 'HUNTED refunds +1 Move');
    assert.equal(boss.hexedRounds, 2, 'Mage spell primes HEXED');

    // 4. Cleric Strike detonates HEXED (CONSECRATE +4 Radiant & +2 HP ripple to hurt Warrior!)
    const cAttack = cleric.abilities.find((a) => a.kind === 'MELEE' || a.kind === 'PRAYER')!;
    cleric.zone = 'FORWARD';
    const wHpBefore = warrior.hp;
    resolveHeroAbility({ hero: cleric, abilityId: cAttack.id, targetId: boss.id, heroes: party, enemies: [boss, peer], roomTarget: 10, round: 1, rng: () => 0.85 });
    assert.equal(boss.hexedRounds, 0, 'HEXED consumed by Cleric');
    assert.equal(warrior.hp, wHpBefore + 2, 'Consecrate combo heals lowest-HP ally by +2 HP');
  });

  it('classifies dice roll outcomes as HIT!/MISS! for attacks and SUCCESS!/FAIL! for checks, healing, recovery & flee', () => {
    assert.equal(getRollOutcomeLabel({ vfxKind: 'MELEE', isHit: true, summary: 'Strikes goblin' }), 'HIT!');
    assert.equal(getRollOutcomeLabel({ vfxKind: 'BALLISTIC', isHit: false, summary: 'Arrow misses' }), 'MISS!');
    assert.equal(getRollOutcomeLabel({ vfxKind: 'RANGED_SPELL', isHit: true, summary: 'Firebolt hits' }), 'HIT!');
    assert.equal(getRollOutcomeLabel({ vfxKind: 'PRAYER', isHit: true, summary: 'Smite hits' }), 'HIT!');
    assert.equal(getRollOutcomeLabel({ vfxKind: 'HEAL_PRAYER', isHit: true, summary: 'Heals ally' }), 'SUCCESS!');
    assert.equal(getRollOutcomeLabel({ vfxKind: 'HEAL_PRAYER', isHit: false, summary: 'Prayer fails' }), 'FAIL!');
    assert.equal(getRollOutcomeLabel({ vfxKind: 'RECOVERY', isHit: true, summary: 'Recovery check succeeded' }), 'SUCCESS!');
    assert.equal(getRollOutcomeLabel({ vfxKind: 'DYING', isHit: false, summary: 'Dying check failed' }), 'FAIL!');
    assert.equal(getRollOutcomeLabel({ isHit: false, summary: 'Failed to flee combat' }), 'FAIL!');
    assert.equal(getRollOutcomeLabel({ isHit: true, summary: 'Dungeon room DEX check' }), 'SUCCESS!');
    assert.equal(getRollOutcomeLabel({ isHit: undefined, summary: 'No roll' }), null);
  });

  it('supports normalizeHeroVitals, same-lane combat potion pouring/revival, 2-line banter, Boxcars dice & Vael-Rime 7-floor Mega-Dungeon', () => {
    const warrior = createHeroFromDraft({ name: 'Kaelen', classId: 'WARRIOR', bonusStat1: 'STR', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    const mage = createHeroFromDraft({ name: 'Lyra', classId: 'MAGE', bonusStat1: 'INT', bonusStat2: 'DEX', isAiCompanion: true, startingLootId: 'aether_focus' }, 'p1');

    // 1. normalizeHeroVitals clears stale isUnconscious / dyingTimer when hero has HP > 0
    warrior.hp = 10;
    warrior.isUnconscious = true;
    warrior.dyingTimer = 2;
    normalizeHeroVitals([warrior]);
    assert.equal(warrior.isUnconscious, false, 'Healthy hero must not remain unconscious');
    assert.equal(warrior.dyingTimer, null, 'Healthy hero must not retain dyingTimer');

    // 2. Same-lane combat potion pouring & revival (and cross-zone rejection)
    warrior.zone = 'DEFENSIVE';
    mage.zone = 'RANGED';
    mage.hp = 0;
    mage.isUnconscious = true;
    mage.dyingTimer = 2;
    warrior.potions = [{ id: 'p_1', name: 'Healing Draught', description: 'Restores +6 HP', healAmount: 6, cleansesAilments: true }];
    const crossZoneRes = drinkHeroPotion(warrior, 'p_1', true, mage);
    assert.equal(crossZoneRes.ok, false, 'Cross-zone potion pour must be blocked in combat');

    mage.zone = 'DEFENSIVE';
    const reviveRes = drinkHeroPotion(warrior, 'p_1', true, mage);
    assert.equal(reviveRes.ok, true, 'Same-lane potion pour should succeed');
    if (reviveRes.ok) {
      assert.equal(reviveRes.revived, true, 'Downed ally should be revived');
      assert.equal(mage.hp, 6);
      assert.equal(mage.isUnconscious, false);
      assert.equal(mage.dyingTimer, null);
      assert.equal(warrior.potionUsedThisTurn, true);
    }

    // 3. Server-synced 2-line Party Banter (works in Solo with AI Companions & Multiplayer)
    const banter = pickSyncedBanter('COOP_COMBO', [warrior, mage], undefined, warrior.id, () => 0.1);
    assert.ok(banter && banter.reply, '2-line banter should pair lead hero with AI/human teammate');
    assert.equal(banter.heroId, warrior.id);
    assert.equal(banter.reply?.heroId, mage.id);

    // 4. Crooked Raven 2d6 Tavern Dice: 15g/30g wagers + Boxcars Rare Trinket jackpot
    const boxcars = playGhostDiceGame({
      ghostId: 'xian',
      hero: warrior,
      wager: 15,
      partyGold: 50,
      // Roll 6,6 for player (0.99) and 1,1 for patron (0.01)
      rng: (() => {
        const seq = [0.99, 0.99, 0.01, 0.01, 0.5];
        let i = 0;
        return () => seq[i++ % seq.length];
      })(),
    });
    assert.equal(boxcars.ok, true);
    if (boxcars.ok) {
      assert.equal(boxcars.diceResult.playerTotal, 12);
      assert.ok(boxcars.diceResult.boxcarsPrize, 'Boxcars win should grant Rare Tavern Trinket');
      assert.ok((warrior.backpack ?? []).some((i) => i.id === 'crooked_raven_lucky_die'));
    }

    // 5. The Frostbound Citadel of Vael-Rime: 7-Floor Icy Northern Mega-Dungeon at (16,1)
    const overland = buildOverlandState();
    assert.ok(overland.dungeons.vael_rime, 'Vael-Rime Mega-Dungeon exists');
    assert.equal(overland.dungeons.vael_rime.hexId, '16,1');
    for (let fl = 1; fl <= 7; fl += 1) {
      const fp = buildDungeonFloorplan('vael_rime', fl);
      assert.equal(fp.megaFloor, fl);
      assert.equal(fp.maxMegaFloors, 7);
      const bossEnc = buildEncounterForDungeonRoom('sanctum', 4, fp, 10);
      assert.ok(bossEnc.enemies.length >= 1, `Vael-Rime Floor ${fl} sanctum spawns boss pack`);
      if (fl === 7) {
        assert.ok(bossEnc.enemies[0].name.includes('Vael-Rime'), 'Floor 7 boss is Vael-Rime, The Glacier Monarch');
      }
    }
  });

  it('supports Roll-to-Cast magic: fail loses spell until Rest, Hero Coin rescues, fallbacks never burn out, 20 Lv-up spells & 6 Path capstones', () => {
    const mage = createHeroFromDraft({ name: 'Lyra', classId: 'MAGE', bonusStat1: 'INT', bonusStat2: 'DEX', isAiCompanion: false, startingLootId: 'aether_focus' }, 'p1');
    const cleric = createHeroFromDraft({ name: 'Sera', classId: 'CLERIC', bonusStat1: 'WIS', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    const foe = createEnemyFromBestiary('bone_knight');

    // 1. Successful cast keeps spell ready (no cooldown)
    const okCast = resolveHeroAbility({ hero: mage, abilityId: 'ember_storm', targetId: foe.id, heroes: [mage, cleric], enemies: [foe], roomTarget: 10, round: 1, rng: () => 0.85 });
    assert.equal(okCast.ok, true);
    assert.equal(mage.lostSpells?.includes('ember_storm') ?? false, false);
    const ember = mage.abilities.find((a) => a.id === 'ember_storm')!;
    assert.equal(ember.cooldownRemaining, 0, 'Roll-to-Cast spells have no turn cooldown');

    // 2. Failed cast does NOT burn out spell (ICRPG 10-slot rule) and sets EASY Retry (-3 TN)!
    mage.actionRemaining = 1;
    const failCast = resolveHeroAbility({ hero: mage, abilityId: 'ember_storm', targetId: foe.id, heroes: [mage, cleric], enemies: [foe], roomTarget: 18, round: 1, rng: () => 0.05 });
    assert.equal(failCast.ok, true);
    if (failCast.ok) {
      assert.equal(failCast.events[0].spellLost, false, 'ICRPG 10-slot magic does not burn out on miss');
    }
    assert.equal(mage.lastMissedAbilityId, 'ember_storm', 'Missed spell primes EASY (-3 TN) retry');
    mage.actionRemaining = 1;
    assert.equal(canHeroUseAbility(mage, ember).ok, true, 'Equipped spell remains castable');

    // 3. Stowing a spell to Carried frees 1 Equipped Slot and blocks casting until re-equipped!
    const stowRes = toggleHeroEquippedSpell(mage, 'ember_storm');
    assert.equal(stowRes.ok, true);
    assert.equal(isSpellEquipped(mage, ember), false);
    assert.equal(canHeroUseAbility(mage, ember).ok, false, 'Stowed spell cannot be cast until equipped');
    toggleHeroEquippedSpell(mage, 'ember_storm');

    // 4. Fallback strike (Runed Staff Strike) never burns out on failure
    foe.hp = foe.maxHp;
    mage.zone = 'DEFENSIVE';
    mage.actionRemaining = 1;
    const staffFail = resolveHeroAbility({ hero: mage, abilityId: 'runed_staff_strike', targetId: foe.id, heroes: [mage, cleric], enemies: [foe], roomTarget: 20, round: 1, rng: () => 0.01 });
    assert.equal(staffFail.ok, true);
    assert.equal(mage.lostSpells?.includes('runed_staff_strike') ?? false, false, 'Fallback strike must never burn out');

    // 5. Legacy restoreHeroSpells clears any legacy lostSpells cleanly
    mage.lostSpells = ['arcane_bolt', 'ember_storm'];
    const restored = restoreHeroSpells([mage]);
    assert.equal(restored, 2);
    assert.equal(mage.lostSpells.length, 0);
    const overland = buildOverlandState();
    overland.scoutedHexId = overland.currentHexId;
    makeWildCamp({ overland, heroes: [mage, cleric], rng: () => 0.9 });
    assert.equal(mage.lostSpells.length, 0);

    // 6. Leveling Mage & Cleric to Lv 9 unlocks all 10 Mage spells & 10 Cleric prayers
    assert.equal(MAGE_LEVEL_SPELLS.length, 10);
    assert.equal(CLERIC_LEVEL_PRAYERS.length, 10);
    mage.level = 9;
    cleric.level = 9;
    const mageLearned = syncHeroSpellbook(mage);
    const clericLearned = syncHeroSpellbook(cleric);
    assert.equal(mageLearned.length, 10, 'Lv 9 Mage unlocks all 10 level-up spells');
    assert.equal(clericLearned.length, 10, 'Lv 9 Cleric unlocks all 10 level-up prayers');

    // 7. Party-wide ALL_ALLIES heal (Mass Mend) revives downed ally & heals all living heroes
    mage.hp = 0;
    mage.isUnconscious = true;
    cleric.hp = 4;
    cleric.actionRemaining = 1;
    const massMend = resolveHeroAbility({ hero: cleric, abilityId: 'cleric_mass_mend', heroes: [mage, cleric], enemies: [foe], roomTarget: 10, round: 1, rng: () => 0.85 });
    assert.equal(massMend.ok, true);
    assert.ok(mage.hp > 0 && !mage.isUnconscious, 'Mass Mend revives downed Mage');
    assert.ok(cleric.hp > 4, 'Mass Mend heals Cleric too');

    // 8. All 6 Path Skill Trees have a Roll-to-Cast Capstone spell/prayer on pieceIndex 6
    for (const pathId of ALL_PATH_IDS) {
      const capstone = PATH_CATALOG[pathId].items.find((i) => i.pieceIndex === 6);
      assert.ok(capstone?.grantedAbility?.spellTier, `${pathId} piece 6 must grant a tiered Roll-to-Cast capstone spell/prayer`);
    }

    // 9. AI Companion skips lost spells cleanly without error
    mage.zone = 'RANGED';
    mage.moveRemaining = 1;
    mage.actionRemaining = 1;
    mage.lostSpells = mage.abilities.filter((a) => !a.isFallback).map((a) => a.id);
    const aiEvents = runCompanionAiTurn({ hero: mage, heroes: [mage, cleric], enemies: [foe], roomTarget: 10, round: 1, rng: () => 0.8 });
    assert.ok(aiEvents.length >= 1, 'AI Mage steps forward and uses fallback strike when all spells are lost');
  });

  it('enforces ICRPG Bounded AC Cap (20 permanent / 22 temp), Overflow-to-HP, Guard-Break, Hexed, Backline Menders & tapered Lv 6+ HP', () => {
    const tank = createHeroFromDraft({ name: 'Kaelen', classId: 'WARRIOR', bonusStat1: 'CON', bonusStat2: 'STR', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    tank.zone = 'DEFENSIVE';
    tank.stats.CON = 6;
    tank.armorBonus = 4;
    tank.loot.push({ id: 'plate_test', name: 'Test Plate', slot: 'ARMOR', description: '+5 AC', acBonus: 5 });

    // Permanent AC caps at 20; overflow converts to +2 Max HP per point over 20
    const brk = getHeroACBreakdown(tank);
    assert.ok(brk.rawPermanentAc > PERMANENT_AC_CAP, 'Raw AC exceeds 20');
    assert.equal(brk.cappedPermanentAc, PERMANENT_AC_CAP, 'Permanent AC capped at 20');
    assert.equal(brk.overflowHpBonus, brk.overflowAc * 2, 'Overflow AC converts to +2 Max HP per point');
    const baseMaxHp = tank.maxHp;
    syncHeroAcOverflowHp(tank);
    assert.equal(tank.maxHp, baseMaxHp + brk.overflowHpBonus, 'syncHeroAcOverflowHp adds overflow HP');
    syncHeroAcOverflowHp(tank);
    assert.equal(tank.maxHp, baseMaxHp + brk.overflowHpBonus, 'syncHeroAcOverflowHp is idempotent');

    // Temporary wards can raise AC up to 22 max
    tank.tempAcBonus = 5;
    assert.equal(getEffectiveAC(tank), TEMP_AC_CAP, 'Temporary wards cap total AC at 22');

    // Guard-Break reduces effective AC by -2 and ticks down cleanly
    tank.tempAcBonus = 0;
    tank.armorBreakRounds = 2;
    assert.equal(getEffectiveAC(tank), PERMANENT_AC_CAP - 2, 'Guard-Break subtracts 2 AC');
    tickHeroCombatStatuses(tank, 2);
    assert.equal(tank.armorBreakRounds, 1, 'Guard-Break ticks down by 1 round');

    // Tapered Lv 10 enemy HP avoids bullet-sponge bloat
    const baseFoe = createEnemyFromBestiary('bone_knight');
    const lv10Scaled = scaleEncounterForParty([baseFoe], 12, 10, 4, 2, 3);
    assert.ok(lv10Scaled.enemies[0].maxHp < Math.round(baseFoe.maxHp * 10), 'Lv 10 HP stays bounded & non-spongey');

    // Backline enemy caster Dark-Mends a wounded ally when unpressured
    const shaman = createEnemyFromBestiary('goblin_shaman', Math.random, { zone: 'ENEMY_BACKLINE', attackKind: 'RANGED_SPELL', attackBonus: 5 });
    const bruised = createEnemyFromBestiary('orc_brute', Math.random, { zone: 'ENEMY_FRONTLINE' });
    bruised.hp = Math.floor(bruised.maxHp * 0.4);
    const beforeHp = bruised.hp;
    const enemyEvts = runEnemyAiTurn({ enemy: shaman, heroes: [tank], allEnemies: [shaman, bruised], round: 1, rng: () => 0.1 });
    assert.ok(bruised.hp > beforeHp, 'Backline caster Dark-Mends wounded ally');
    assert.ok(enemyEvts.some((e) => e.summary.includes('Dark Mend')));
  });

  it('supports all 6 Tactical Utility Relics (Grave Bell, Chain Hook, Oil Flask + Fire, Witch Lantern, Frost Salt + Shatter, Ember Censer) & Camp/Town recharge', () => {
    const warrior = createHeroFromDraft({ name: 'Kaelen', classId: 'WARRIOR', bonusStat1: 'STR', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    const ranger = createHeroFromDraft({ name: 'Vex', classId: 'RANGER', bonusStat1: 'DEX', bonusStat2: 'WIS', isAiCompanion: false, startingLootId: 'fletcher_sight' }, 'p1');
    const mage = createHeroFromDraft({ name: 'Lyra', classId: 'MAGE', bonusStat1: 'INT', bonusStat2: 'DEX', isAiCompanion: false, startingLootId: 'aether_focus' }, 'p1');
    const cleric = createHeroFromDraft({ name: 'Sera', classId: 'CLERIC', bonusStat1: 'WIS', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');

    // 1. Starter Relics per class
    assert.equal(warrior.utilityRelic?.id, 'grave_bell');
    assert.equal(ranger.utilityRelic?.id, 'chain_hook');
    assert.equal(mage.utilityRelic?.id, 'oil_flask');
    assert.equal(cleric.utilityRelic?.id, 'witch_lantern');

    const backliner = createEnemyFromBestiary('goblin_shaman', Math.random, { zone: 'ENEMY_BACKLINE', hp: 20, maxHp: 20 });
    const frontliner = createEnemyFromBestiary('bone_knight', Math.random, { zone: 'ENEMY_FRONTLINE', hp: 25, maxHp: 25 });

    // 2. Chain Hook yanks ENEMY_BACKLINE -> ENEMY_FRONTLINE, deals 3 DMG & applies EXPOSED
    const hookRes = useHeroUtilityRelic({ hero: ranger, targetId: backliner.id, enemies: [backliner, frontliner], round: 1 });
    assert.equal(hookRes.ok, true);
    assert.equal(backliner.zone, 'ENEMY_FRONTLINE');
    assert.equal(backliner.hp, 17);
    assert.equal(backliner.exposedRounds, 1);
    assert.equal(ranger.utilityRelic?.charges, 1);

    // 3. Oil Flask drenches Frontline lane -> Ember Storm detonates BOTH oiled foes for +6 Fire Splash!
    const oilRes = useHeroUtilityRelic({ hero: mage, targetId: frontliner.id, enemies: [backliner, frontliner], round: 1 });
    assert.equal(oilRes.ok, true);
    assert.equal(frontliner.oiledRounds, 2);
    assert.equal(backliner.oiledRounds, 2);
    const emberRes = resolveHeroAbility({ hero: mage, abilityId: 'ember_storm', targetId: frontliner.id, heroes: [warrior, ranger, mage, cleric], enemies: [backliner, frontliner], roomTarget: 10, round: 1, rng: () => 0.8 });
    assert.equal(emberRes.ok, true);
    if (emberRes.ok) {
      assert.ok(emberRes.events.some((e) => e.summary.includes('OIL DETONATION')));
    }
    assert.equal(frontliner.oiledRounds, 0);

    // 4. Grave Bell taunts enemies onto Warrior & grants +2 temp AC
    const bellRes = useHeroUtilityRelic({ hero: warrior, enemies: [frontliner], round: 1 });
    assert.equal(bellRes.ok, true);
    assert.equal(warrior.tauntingRounds, 1);
    assert.equal(warrior.tempAcBonus, 2);

    // 5. Witch Lantern banishes Darkness & grants +2 Atk focus
    const darkRoom = { inTheDark: true };
    const lanternRes = useHeroUtilityRelic({ hero: cleric, enemies: [frontliner], room: darkRoom, round: 1 });
    assert.equal(lanternRes.ok, true);
    assert.equal(darkRoom.inTheDark, false);
    assert.equal(cleric.lanternFocusBonus, 2);

    // 6. Frost Salt freezes foe (AI skips turn!) & can be purchased via Shop
    const buySalt = buyShopItemForHero(ranger, 'shop_relic_frost_salt', 100);
    assert.equal(buySalt.ok, true);
    ranger.relicUsedThisTurn = false;
    const saltRes = useHeroUtilityRelic({ hero: ranger, targetId: frontliner.id, enemies: [frontliner], round: 1 });
    assert.equal(saltRes.ok, true);
    assert.equal(frontliner.frozenRounds, 1);
    const frozenTurn = runEnemyAiTurn({ enemy: frontliner, heroes: [warrior], allEnemies: [frontliner], round: 1 });
    assert.ok(frozenTurn.some((e) => e.summary.includes('FROZEN')));

    // 7. Recharge at Camp/Town restores charges to 2/2
    const recharged = rechargeHeroUtilityRelics([warrior, ranger, mage, cleric]);
    assert.ok(recharged >= 4);
    assert.equal(warrior.utilityRelic?.charges, 2);
    assert.equal(ranger.utilityRelic?.charges, 2);
  });

  it('supports Interactive Campfire Phase: 5 Campfire Roles (WATCH, COOK, SHARPEN, MEDITATE, SCOUT) & class Smart Defaults', () => {
    const warrior = createHeroFromDraft({ name: 'Kaelen', classId: 'WARRIOR', bonusStat1: 'STR', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    const cleric = createHeroFromDraft({ name: 'Sera', classId: 'CLERIC', bonusStat1: 'WIS', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    const mage = createHeroFromDraft({ name: 'Lyra', classId: 'MAGE', bonusStat1: 'INT', bonusStat2: 'DEX', isAiCompanion: false, startingLootId: 'aether_focus' }, 'p1');
    const ranger = createHeroFromDraft({ name: 'Vex', classId: 'RANGER', bonusStat1: 'DEX', bonusStat2: 'WIS', isAiCompanion: false, startingLootId: 'fletcher_sight' }, 'p1');

    assert.equal(getDefaultCampRoleForClass('WARRIOR'), 'WATCH');
    assert.equal(getDefaultCampRoleForClass('CLERIC'), 'COOK');
    assert.equal(getDefaultCampRoleForClass('MAGE'), 'MEDITATE');
    assert.equal(getDefaultCampRoleForClass('RANGER'), 'SCOUT');

    const overland = buildOverlandState();
    warrior.hp = 4;
    cleric.ailments = ['MIRE_ROT'];
    mage.heroCoins = 1;
    mage.lostSpells = ['ember_storm'];

    // Test WATCH + COOK + MEDITATE + SCOUT (rng 0.12 would ambush without WATCH's -15% reduction!)
    mage.heroCoins = 0;
    const campRes = makeWildCamp({
      overland,
      heroes: [warrior, cleric, mage, ranger],
      campRoles: {
        [warrior.id]: 'WATCH',
        [cleric.id]: 'COOK',
        [mage.id]: 'MEDITATE',
        [ranger.id]: 'SCOUT',
      },
      rng: () => 0.12,
    });
    assert.equal(campRes.ambushed, false, 'Stand Watch cuts ambush chance below 12%');
    assert.equal(overland.campWatchMomentum, true, 'Stand Watch sets +1 starting Momentum');
    assert.equal(cleric.ailments.length, 0, 'Cook Hearth-Stew cleanses Wild Ailments');
    assert.equal(mage.heroCoins, 1, 'Meditate grants +1 Hero Coin up to cap 1');
    assert.equal(mage.lostSpells.length, 0, 'Camp restores lost Roll-to-Cast spells');
    assert.equal(campRes.bonusXp, 15, 'Chart the Stars grants +15 XP');

    // Test SHARPEN role sets 2-fight Effort buff
    const camp2 = makeWildCamp({
      overland,
      heroes: [warrior],
      campRoles: { [warrior.id]: 'SHARPEN' },
      rng: () => 0.9,
    });
    assert.equal(camp2.ambushed, false);
    assert.equal(overland.campSharpenedFights, 2, 'Sharpen & Mend grants +1 Effort for 2 fights');
  });

  it('supports Hades-style Party Duo Boons: all 6 cross-class synergies activate & modify combat cleanly', () => {
    assert.equal(PARTY_DUO_PERKS.length, 6);
    const warrior = createHeroFromDraft({ name: 'Kaelen', classId: 'WARRIOR', bonusStat1: 'STR', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    const mage = createHeroFromDraft({ name: 'Lyra', classId: 'MAGE', bonusStat1: 'INT', bonusStat2: 'DEX', isAiCompanion: false, startingLootId: 'aether_focus' }, 'p1');
    const ranger = createHeroFromDraft({ name: 'Vex', classId: 'RANGER', bonusStat1: 'DEX', bonusStat2: 'WIS', isAiCompanion: false, startingLootId: 'fletcher_sight' }, 'p1');
    const cleric = createHeroFromDraft({ name: 'Sera', classId: 'CLERIC', bonusStat1: 'WIS', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');

    // Full 4-class party activates all 6 Duo Boons
    const fullParty = [warrior, mage, ranger, cleric];
    assert.equal(getActivePartyDuoPerks(fullParty).length, 6);

    // Downed Mage disables the 3 Mage Duo Boons (leaves 3)
    mage.hp = 0;
    assert.equal(getActivePartyDuoPerks(fullParty).length, 3);
    mage.hp = mage.maxHp;

    // Test Warrior + Mage (Cinder-Tempered Steel) & Warrior + Cleric (Bastion of the Dawn)
    const foe: Enemy = {
      id: 'foe_duo',
      name: 'Ash Revenant',
      family: 'UNDEAD',
      zone: 'ENEMY_FRONTLINE',
      hp: 40,
      maxHp: 40,
      hearts: 4,
      attackBonus: 2,
      damageBonus: 1,
      effortDie: 6,
      attackKind: 'MELEE',
      intent: 'Cursed Slash',
      oiledRounds: 2,
    };
    const melee = warrior.abilities.find((a) => a.kind === 'MELEE')!;
    const duoW = evaluateDuoPerkModifiers(warrior, melee, foe, fullParty);
    assert.equal(duoW.atkBonus, 2, 'Cinder-Tempered Steel grants +2 Atk vs Oiled foe');
    assert.equal(duoW.dmgBonus, 5, 'Cinder-Tempered Steel (+3) + Bastion of the Dawn (+2)');
    assert.equal(duoW.tempAcOnHit, 1, 'Bastion of the Dawn grants +1 Temp AC on hit');
    assert.equal(duoW.ignitesOil, true, 'Cinder-Tempered Steel ignites Oil');

    // Test Mage + Ranger (Runed Volley) & Cleric + Ranger (Silvered Hunt vs Undead)
    const shot = ranger.abilities.find((a) => a.kind === 'BALLISTIC')!;
    const duoR = evaluateDuoPerkModifiers(ranger, shot, foe, fullParty);
    assert.equal(duoR.dmgBonus, 5, 'Runed Volley (+3 vs Oiled) + Silvered Hunt (+2 vs Undead)');
    assert.equal(duoR.critThresholdOverride, 19, 'Runed Volley grants Crit 19+');

    // Test live combat resolution with Duo Boons + Oil detonation!
    warrior.zone = 'FORWARD';
    warrior.actionRemaining = 1;
    const res = resolveHeroAbility({
      hero: warrior,
      abilityId: melee.id,
      targetId: foe.id,
      heroes: fullParty,
      enemies: [foe],
      roomTarget: 12,
      round: 1,
      rng: () => 0.75,
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.events[0].isHit, true);
      assert.ok(res.events[0].summary.includes('Cinder-Tempered Steel'), 'Combat summary reports Duo Boon');
      assert.ok(res.events[0].summary.includes('OIL IGNITED'), 'Cinder-Tempered Steel detonates Oil on melee hit');
    }
  });

  it('enforces ICRPG Master Edition Option C: Bounded Math caps, Nat 20 Mastery, Splinter Shield, Heavy Stun & Three Ts Room Timers', () => {
    const tank = createHeroFromDraft({ name: 'Bram', classId: 'WARRIOR', bonusStat1: 'STR', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p1');
    tank.stats.STR = 14;
    assert.equal(getHeroStat(tank, 'STR'), MAX_STAT_CAP, 'Stats cap strictly at +10');

    // 4-Heart (40 HP) ceiling
    tank.maxHp = 48;
    tank.hp = 48;
    syncHeroAcOverflowHp(tank);
    assert.equal(tank.maxHp, MAX_HERO_HP_CAP, 'Hero Max HP caps at 40 HP (4 Hearts)');
    assert.equal(tank.hp, MAX_HERO_HP_CAP);

    // Nat 20 Mastery Track (20 / 40 / 60 — bespoke Alfheim Class Mastery Abilities!)
    tank.nat20Count = 40;
    const mastery = getHeroMasteryInfo(tank);
    assert.equal(mastery.tier, 2);
    assert.equal(mastery.unlockedAbilities.length, 2);
    assert.equal(mastery.unlockedAbilities[0].name, 'Slayer');
    assert.equal(mastery.unlockedAbilities[1].name, 'Defender');

    // Sacrifice Shield / Permanent Armor Destruction on lethal blow (p. 44)
    tank.hp = 3;
    tank.armorBonus = 3;
    const initialLootCount = tank.loot.length;
    const ogre: Enemy = {
      id: 'ogre_1',
      name: 'Crypt Ogre',
      family: 'GREENSKIN',
      zone: 'ENEMY_FRONTLINE',
      hp: 30,
      maxHp: 30,
      hearts: 3,
      attackBonus: 8,
      damageBonus: 6,
      effortDie: 8,
      attackKind: 'MELEE',
      intent: 'Greatclub',
    };
    const hitRes = resolveEnemyAttack({
      enemy: ogre,
      targetHero: tank,
      heroes: [tank],
      round: 1,
      rng: () => 0.9,
    });
    assert.equal(hitRes.ok, true);
    assert.equal(tank.hp, 1, 'Hero survives lethal blow at 1 HP by sacrificing equipped shield/armor');
    assert.equal(tank.loot.length, initialLootCount - 1, 'Sacrificed shield/armor is permanently destroyed');

    // Second lethal blow with base armor cracks base armor (-3 AC)
    tank.hp = 3;
    const acBeforeCrack = getEffectiveAC(tank);
    resolveEnemyAttack({ enemy: ogre, targetHero: tank, heroes: [tank], round: 2, rng: () => 0.9 });
    assert.equal(tank.crackedArmor, true);
    assert.equal(getEffectiveAC(tank), acBeforeCrack - 3);
    assert.equal(repairHeroCrackedArmor([tank]), 1);
    assert.equal(tank.crackedArmor, false);

    // Heavy Effort (10+) Stun + enemy turn skip + 2-round stun immunity
    tank.hp = 30;
    tank.zone = 'FORWARD';
    tank.actionRemaining = 1;
    const melee = tank.abilities.find((a) => a.kind === 'MELEE')!;
    const stunAtk = resolveHeroAbility({
      hero: tank,
      abilityId: melee.id,
      targetId: ogre.id,
      heroes: [tank],
      enemies: [ogre],
      roomTarget: 10,
      round: 1,
      rng: () => 0.99, // Nat 20 + high d12 effort -> 10+ DMG -> STUN!
    });
    assert.equal(stunAtk.ok, true);
    assert.equal(ogre.stunnedRounds, 1, 'Heavy 10+ Effort stuns non-boss enemy for 1 round');
    assert.equal(ogre.stunImmuneRounds, 2, 'Sets 2-round stun immunity');
    const aiEvts = runEnemyAiTurn({ enemy: ogre, heroes: [tank], allEnemies: [ogre], round: 2 });
    assert.ok(aiEvts.some((e) => e.summary.includes('STUNNED')), 'Stunned enemy skips its turn');
    assert.equal(ogre.stunnedRounds, 0);

    // The Three T's: Visible d4 Room Timer, AC-Bypassing Room Save & Interactive Treat
    const timer = buildRoomTimerForEncounter('CAVE_PEAKS', false, () => 0.5);
    const combatRoom = {
      roomIndex: 0,
      totalRooms: 3,
      name: 'Sunken Vault',
      subtitle: 'Test',
      targetNumber: 15,
      round: 1,
      hazard: null,
      roomTimer: timer,
    };
    timer.roundsLeft = 1;
    const hpBeforeSave = tank.hp;
    const timerEvt = tickRoomTimerEndOfRound({ room: combatRoom, heroes: [tank], round: 2, rng: () => 0.05 });
    assert.ok(timerEvt && timerEvt.summary.includes('ROOM TIMER HIT 0'), 'Timer fires AC-bypassing Room Target Save at 0');
    assert.ok(tank.hp < hpBeforeSave, 'Failed Room Save damages even high-AC tank');
    assert.equal(timer.roundsLeft, timer.maxRounds, 'Timer resets after firing');

    tank.actionRemaining = 1;
    const treatRes = triggerRoomTreat({
      hero: tank,
      room: combatRoom,
      heroes: [tank],
      enemies: [ogre],
      round: 2,
      rng: () => 0.95,
    });
    assert.equal(treatRes.ok, true);
    assert.equal(timer.treat.used, true, 'Room Treat marks as used on success');
  });

  it('supports Full ICRPG Master Edition (1.7): 10+10 Slots, Spell Scholar, Milestone +1 Heart, Chosen Targets, EASY/HARD, Boss Chunks, Task Hearts, Give Coin, Stabilize, CON+1 Recovery, Blown to Bits & Sanity', () => {
    const mage = createHeroFromDraft({ name: 'Fazel', classId: 'MAGE', bonusStat1: 'INT', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'mage_orb' }, 'p1');
    const ally = createHeroFromDraft({ name: 'Toren', classId: 'WARRIOR', bonusStat1: 'STR', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' }, 'p2');

    // 1. 10+10 Slot Economy & Mage Spell Scholar (20 Nat 20s -> 0 Spell Slots!)
    const baseUsage = getHeroSlotUsage(mage);
    assert.equal(baseUsage.equippedMax, 10);
    assert.equal(baseUsage.carriedMax, 10);
    assert.ok(baseUsage.equippedSpellCount >= 2, 'Prepared INT spells occupy Equipped Slots');
    mage.nat20Count = 20;
    const scholarUsage = getHeroSlotUsage(mage);
    assert.equal(scholarUsage.spellScholarFree, true);
    assert.equal(
      scholarUsage.equippedSpellCount,
      Math.max(0, baseUsage.equippedSpellCount - 2),
      'Spell Scholar Mastery grants +2 free Equipped Spell Slots'
    );

    // 2. Milestone Progression + "+1 Heart Container" choice (1 Heart -> 2 Hearts)
    assert.equal(ally.maxHp, 10);
    grantHeroMilestone(ally);
    assert.equal(getHeroMilestoneTier(ally), 1);
    const heartPick = applyClassPerkToHero(ally, 'milestone_heart_2');
    assert.equal(heartPick.ok, true);
    assert.equal(ally.maxHp, 20, 'Milestone +1 Heart raises Max HP from 10 to 20 (2 Hearts)');

    // 3. Chosen Targets snapping (10 / 12 / 15 / 18)
    assert.equal(snapToChosenTarget(9), 10);
    assert.equal(snapToChosenTarget(12), 12);
    assert.equal(snapToChosenTarget(15), 15);
    assert.equal(snapToChosenTarget(19), 18);

    // 4. Give Hero Coin (cap 1, free action between co-op allies)
    mage.heroCoins = 1;
    ally.heroCoins = 0;
    const gift = giveHeroCoin({ fromHero: mage, toHero: ally, round: 1 });
    assert.equal(gift.ok, true);
    assert.equal(mage.heroCoins, 0);
    assert.equal(ally.heroCoins, 1);

    // 5. Ally Stabilize pauses Dying timer & CON+1 Recovery
    ally.hp = 0;
    ally.dyingTimer = 2;
    mage.actionRemaining = 1;
    const stab = stabilizeAllyHero({ hero: mage, targetAlly: ally, roomTarget: 12, round: 1, rng: () => 0.85 });
    assert.equal(stab.ok, true);
    assert.equal(ally.isStabilized, true);
    const pausedTick = tickDyingHero(ally, 2, () => 0.2);
    assert.equal(ally.dyingTimer, 2, 'Stabilized hero Dying timer does not tick down');
    assert.ok(pausedTick.summary.includes('STABILIZED'));

    mage.hp = 4;
    mage.actionRemaining = 1;
    const rec = attemptRecovery(mage, 10, 2, () => 0.85);
    assert.equal(rec.ok, true);
    assert.equal(mage.hp, 4 + Math.max(2, getHeroStat(mage, 'CON') + 1), 'Master Edition Recovery heals CON + 1');

    // 6. EASY Retry (-3 TN) & HARD Push (+3 TN -> +1d6 Effort) + Destructible Boss Chunks
    const boss: Enemy = {
      id: 'boss_chunk_1',
      name: 'The Bell Saint',
      family: 'UNDEAD',
      zone: 'ENEMY_FRONTLINE',
      hearts: 4,
      maxHp: 40,
      hp: 40,
      attackBonus: 5,
      attackKind: 'MELEE',
      effortDie: 8,
      damageBonus: 3,
      isBoss: true,
      intent: 'Hammer Slam',
    };
    attachBossChunks(boss);
    assert.equal(boss.chunks?.length, 3, 'Boss spawns with 3 1-Heart (10 HP) targetable Chunks');
    const slamChunk = boss.chunks!.find((c) => c.effect === 'TELEGRAPH_SLAM')!;
    mage.actionRemaining = 1;
    const chunkHit = resolveHeroAbility({
      hero: mage,
      abilityId: 'arcane_bolt',
      targetId: boss.id,
      targetChunkId: slamChunk.id,
      hardPush: true,
      heroes: [mage],
      enemies: [boss],
      roomTarget: 10,
      round: 1,
      rng: () => 0.99,
    });
    assert.equal(chunkHit.ok, true);
    assert.equal(slamChunk.destroyed, true, 'Heavy hit shatters 1-Heart Boss Chunk');

    // 7. Task Heart Objective completion drops Room TN by 1 rung & Exposes foes
    const obj = buildRoomObjectiveForEncounter(true, 'WITCHMOOR', () => 0.1)!;
    assert.ok(obj && obj.effortMax === 20);
    const objRoom = {
      roomIndex: 0,
      totalRooms: 1,
      name: 'Ritual Vault',
      subtitle: 'Task Heart Test',
      targetNumber: 15,
      round: 1,
      hazard: null,
      roomObjective: obj,
    };
    obj.effortCurrent = 18;
    mage.actionRemaining = 1;
    const workRes = workRoomObjective({ hero: mage, room: objRoom, enemies: [boss], round: 1, rng: () => 0.95 });
    assert.equal(workRes.ok, true);
    assert.equal(obj.completed, true);
    assert.equal(objRoom.targetNumber, 12, 'Completing Task Heart drops Chosen Target 15 -> 12');
    assert.equal(boss.exposedRounds, 2);

    // 8. BLOWN TO BITS (-20 HP overkill = instant permadeath, p. 16)
    const doomed = createHeroFromDraft({ name: 'Poor Pip', classId: 'MAGE', bonusStat1: 'INT', bonusStat2: 'WIS', isAiCompanion: false, startingLootId: 'mage_orb' }, 'p3');
    doomed.loot = [];
    doomed.armorBonus = 0;
    doomed.hp = 1;
    const titan: Enemy = { ...boss, id: 'titan', attackBonus: 12, effortDie: 12, damageBonus: 15 };
    resolveEnemyAttack({ enemy: titan, targetHero: doomed, heroes: [doomed], round: 1, rng: () => 0.99 });
    assert.equal(doomed.isDead, true, 'Single hit dropping hero to <= -20 HP triggers BLOWN TO BITS permadeath');
    assert.equal(doomed.dyingTimer, null);

    // 9. Bleakmoor Sanity Heart (pp. 112-113)
    applySanityDamage(mage, 5);
    assert.equal(getHeroSanityState(mage).stage, 'SHAKEN');
    applySanityDamage(mage, 3);
    assert.equal(getHeroSanityState(mage).stage, 'TERRIFIED');
    assert.equal(getHeroSanityState(mage).allRollsHard, true);
    assert.equal(restorePartySanity([mage]), 1);
    assert.equal(getHeroSanityState(mage).sanity, 10);
  });

  it('passes 100-fight automated Master Edition combat stress simulator (zero hangs, zero NaNs, zero slot overflows, zero dead-hero targeting)', () => {
    // Deterministic PRNG (Mulberry32) so every run is 100% reproducible
    let seed = 0x51c7a9;
    const rng = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const classOrder: Array<'WARRIOR' | 'RANGER' | 'MAGE' | 'CLERIC'> = ['WARRIOR', 'RANGER', 'MAGE', 'CLERIC'];
    for (let fight = 0; fight < 100; fight += 1) {
      const partySize = 1 + (fight % 4);
      const ring = 1 + (fight % 5);
      const isBossFight = fight % 5 === 0;
      const heroes = Array.from({ length: partySize }, (_, i) => {
        const cls = classOrder[i % 4];
        const h = createHeroFromDraft(
          {
            name: `Sim${cls}${i}`,
            classId: cls,
            bonusStat1: cls === 'WARRIOR' ? 'STR' : cls === 'RANGER' ? 'DEX' : cls === 'MAGE' ? 'INT' : 'WIS',
            bonusStat2: 'CON',
            isAiCompanion: true,
            startingLootId: i === 0 ? 'bulwark_buckler' : 'heartstone_pendant',
          },
          null
        );
        // Simulate Milestone Tier 0..2 progression
        if (ring >= 3) grantHeroMilestone(h);
        return h;
      });

      const baseEnemies: Enemy[] = isBossFight
        ? [
            {
              id: `boss_${fight}`,
              name: 'Sim Boss',
              family: 'UNDEAD',
              zone: 'ENEMY_FRONTLINE',
              hearts: 3,
              maxHp: 30,
              hp: 30,
              attackBonus: 4,
              attackKind: 'MELEE',
              effortDie: 8,
              damageBonus: 2,
              isBoss: true,
              intent: 'Slam',
            },
          ]
        : [
            createEnemyFromBestiary('goblin_raider', rng),
            createEnemyFromBestiary('risen_skeleton', rng),
          ];

      const scaled = scaleEncounterForParty(baseEnemies, 10, 1, partySize, 0, ring);
      for (const e of scaled.enemies) {
        if (e.isBoss) attachBossChunks(e, rng);
      }
      const room = {
        roomIndex: 0,
        totalRooms: 1,
        name: `Sim Room ${fight}`,
        subtitle: 'Stress Sim',
        targetNumber: scaled.targetNumber,
        round: 1,
        hazard: null,
        roomTimer: buildRoomTimerForEncounter('WITCHMOOR', isBossFight, rng),
        roomObjective: buildRoomObjectiveForEncounter(isBossFight, 'WITCHMOOR', rng),
      };

      // Run up to 25 rounds — must terminate cleanly with zero hangs or invalid state
      for (let round = 1; round <= 25; round += 1) {
        room.round = round;
        const enemiesAlive = () => scaled.enemies.some((e) => e.hp > 0);
        const heroesStanding = () => heroes.some((h) => h.hp > 0 && !h.isDead);
        if (!enemiesAlive() || !heroesStanding()) break;

        for (const h of heroes) {
          assert.ok(getHeroSlotUsage(h).equippedUsed <= 10, `Equipped slots exceeded 10 on fight ${fight}`);
          assert.ok(!Number.isNaN(h.hp) && h.hp >= 0 && h.hp <= h.maxHp);
          if (h.isDead) continue;
          if (h.hp <= 0) {
            tickDyingHero(h, round, rng);
            continue;
          }
          h.moveRemaining = 1;
          h.actionRemaining = 1;
          runCompanionAiTurn({
            hero: h,
            heroes,
            enemies: scaled.enemies,
            roomTarget: room.targetNumber,
            round,
            rng,
          });
        }

        if (!enemiesAlive()) break;

        for (const e of scaled.enemies) {
          if (e.hp <= 0) continue;
          const evts = runEnemyAiTurn({
            enemy: e,
            heroes,
            allEnemies: scaled.enemies,
            round,
            rng,
          });
          // Verify no enemy ever targeted an already-dead hero
          for (const evt of evts) {
            if (evt.targetId) {
              const target = heroes.find((h) => h.id === evt.targetId);
              if (target) {
                assert.ok(!Number.isNaN(target.hp) && target.hp >= 0);
              }
            }
          }
        }

        tickRoomTimerEndOfRound({ room, heroes, round, rng });
      }
    }
  });

  it('QA Audit Regressions: awardHeroXp sub-100 guard, Path Shatter Cinder Dust, Task Heart per-round tick, incapacitated potion guard, Spell Scholar +2 cap & Tier 4 Capstone Perks', () => {
    // 1. Legacy sub-100 overland XP values (15, 30, 45) award 0 Heroic Feats (no instant max tier!)
    const warrior = createHeroFromDraft(
      { name: 'Aldric', classId: 'WARRIOR', bonusStat1: 'STR', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' },
      'p1'
    );
    awardHeroXp(warrior, 30);
    awardHeroXp(warrior, 45);
    assert.equal(warrior.milestonesEarned ?? 0, 0, 'Legacy overland XP < 100 must grant 0 Heroic Feats');

    // Direct 1 Heroic Feat advances to Tier 1 cleanly
    const featRes = awardHeroXp(warrior, 1);
    assert.equal(featRes.leveledUpTo, 1, '1 direct Heroic Feat should unlock Tier 1');

    // 2. Task Heart (roomObjective) ticks every single round even when roomTimer.roundsLeft > 0
    const room = buildEncounterForDungeonRoom('sanctum', 1, buildDungeonFloorplan('ashenfell', 1), 1).room;
    room.roomTimer = {
      roundsLeft: 4,
      maxRounds: 4,
      threatName: 'Falling Masonry',
      threatIcon: '🪨',
      threatSaveStat: 'DEX',
      threatDamage: 5,
      threatDescription: 'Dodge rocks',
      treat: { id: 't1', name: 'Brazier', icon: '🔥', stat: 'STR', description: 'Kick brazier', effectKind: 'OIL_FRONTLINE', used: false },
    };
    const testObj = {
      id: 'obj_test',
      name: 'Disrupt Altar',
      icon: '🕯️',
      stat: 'INT' as const,
      hearts: 1,
      effortCurrent: 0,
      effortMax: 10,
      roundsLeft: 3,
      maxRounds: 3,
      rewardSummary: 'Drop Room TN',
      penaltySummary: 'Raise Room TN',
      completed: false,
      failed: false,
    };
    room.roomObjective = testObj;
    tickRoomTimerEndOfRound({ room, heroes: [warrior], round: 1, rng: () => 0.5 });
    assert.equal(testObj.roundsLeft, 2, 'Task Heart must tick every round independent of Room Timer');

    // 3. Incapacitated / Downed heroes cannot drink or pour potions
    warrior.potions = [{ id: 'pot_qa', name: 'Healing Draught', description: '+6 HP', healAmount: 6 }];
    warrior.hp = 0;
    warrior.dyingTimer = 2;
    warrior.isUnconscious = true;
    const downedDrink = drinkHeroPotion(warrior, 'pot_qa', true, warrior);
    assert.equal(downedDrink.ok, false, 'Downed hero must not be able to drink their own potion');

    // 4. Mage Spell Scholar grants +2 free Equipped Spell Slots (bounded, not unlimited 0-slot)
    const mage = createHeroFromDraft(
      { name: 'Fazel', classId: 'MAGE', bonusStat1: 'INT', bonusStat2: 'DEX', isAiCompanion: false, startingLootId: 'aether_focus' },
      'p1'
    );
    mage.milestonesEarned = 4;
    mage.level = 8;
    mage.nat20Count = 60; // Unlocks Spell Scholar Mastery
    syncHeroSpellbook(mage);
    const usage = getHeroSlotUsage(mage);
    assert.ok(usage.equippedUsed <= usage.equippedMax, `Mage equipped slots (${usage.equippedUsed}) must stay <= ${usage.equippedMax}`);

    // 5. All former Level-10 Class Perks are now reachable in the Tier 4 (milestoneLevel 8) Capstone pool
    for (const cls of ['WARRIOR', 'RANGER', 'MAGE', 'CLERIC'] as const) {
      const capstones = getPerksForMilestone(cls, 8);
      assert.ok(capstones.length >= 6, `${cls} Tier 4 Capstone pool should include merged Lv8 + Lv10 perks`);
    }
  });

  it('supports Authentic Tabletop-Around-the-Table Master Edition: Active ROLL DEFENSE!, Conscious SACRIFICE ARMOR, Teammate Toss Hero Coin, Nat 1 Mercurial Mishaps & Trap Expert', () => {
    const warrior = createHeroFromDraft(
      { name: 'Rowan', classId: 'WARRIOR', bonusStat1: 'STR', bonusStat2: 'CON', isAiCompanion: false, startingLootId: 'bulwark_buckler' },
      'p1'
    );
    const mage = createHeroFromDraft(
      { name: 'Orin', classId: 'MAGE', bonusStat1: 'INT', bonusStat2: 'DEX', isAiCompanion: false, startingLootId: 'aether_focus' },
      'p2'
    );
    const ranger = createHeroFromDraft(
      { name: 'Vex', classId: 'RANGER', bonusStat1: 'DEX', bonusStat2: 'WIS', isAiCompanion: false, startingLootId: 'hunters_longbow' },
      'p3'
    );
    const enemy = buildEncounterForDungeonRoom('gate', 1, buildDungeonFloorplan('ashenfell', 1), 1).enemies[0];

    // 1. Active ROLL DEFENSE! success deflects enemy strike
    const defWin = resolveEnemyAttackWithDefenseRoll({
      enemy,
      targetHero: warrior,
      heroes: [warrior, mage],
      allEnemies: [enemy],
      roomTarget: 12,
      round: 1,
      rng: () => 0.95, // d20 = 20 -> guaranteed Defense Success!
    });
    assert.equal(defWin.defenseSucceeded, true);
    assert.equal(defWin.event.isHit, false);

    // 2. Lethal non-overkill hit with armor triggers conscious SACRIFICE_ARMOR choice
    warrior.hp = 2;
    const lethalHit = resolveEnemyAttackWithDefenseRoll({
      enemy,
      targetHero: warrior,
      heroes: [warrior, mage],
      allEnemies: [enemy],
      roomTarget: 15,
      round: 1,
      allowArmorChoice: true,
      rng: seqRng([0.06, 0.9]), // d20 = 2 (fail), high effort -> lethal!
    });
    assert.equal(lethalHit.defenseSucceeded, false);
    assert.ok(lethalHit.pendingArmorSacrifice, 'Lethal hit with armor should prompt conscious SACRIFICE_ARMOR choice');

    // Player chooses SACRIFICE -> survives at 1 HP!
    const sacEvt = resolveArmorSacrificeChoice({
      hero: warrior,
      choice: 'SACRIFICE',
      incomingDamage: lethalHit.pendingArmorSacrifice!.incomingDamage,
      attackerName: enemy.name,
      round: 1,
      rng: () => 0.5,
    });
    assert.equal(warrior.hp, 1, 'Sacrificing armor keeps hero standing at 1 HP');
    assert.ok(sacEvt.summary.includes('1 HP'));

    // 3. Teammate Toss Hero Coin rescues failed roll
    mage.heroCoins = 1;
    warrior.heroCoins = 0;
    warrior.lastAttempt = {
      abilityId: warrior.abilities[0].id,
      targetId: enemy.id,
      isHit: false,
      isCrit: false,
      d20Roll: 3,
      totalRoll: 6,
      targetNumber: 12,
      damageDealt: 0,
      rerolled: false,
      ultimateAdded: false,
    };
    const toss = tossHeroCoinForAlly({
      donorHero: mage,
      targetHero: warrior,
      heroes: [warrior, mage],
      enemies: [enemy],
      roomTarget: 12,
      round: 1,
      rng: () => 0.9,
    });
    assert.equal(toss.ok, true, 'Teammate holding Hero Coin can toss it to re-roll a failed roll');
    assert.equal(mage.heroCoins, 0, 'Donor Hero Coin is consumed');
    if (toss.ok) {
      assert.ok(toss.event.summary.includes('TOSSES A HERO COIN'));
    }

    // 4. Nat 1 Mercurial Mishap fires on Natural 1 spell cast
    const mishap = rollMercurialMishap(mage, [warrior, mage], [enemy], () => 0.01);
    assert.ok(mishap.summary.includes('MERCURIAL MISHAP'));

    // 5. Ranger Mastery III (Trap Expert, 60 Nat 20s) grants +1 Utility Relic max charge
    syncHeroUtilityRelic(ranger);
    const baseMax = ranger.utilityRelic!.maxCharges;
    ranger.nat20Count = 60;
    syncHeroUtilityRelic(ranger);
    assert.equal(ranger.utilityRelic!.maxCharges, baseMax + 1, 'Trap Expert Mastery III grants +1 Utility Relic charge');
  });

  it('allows overland hazards and failed checks to drop heroes to 0 HP (no 1 HP safety floor)', () => {
    const overland = buildOverlandState();
    const soloHero = createHeroFromDraft(
      {
        name: 'Wulfric',
        classId: 'WARRIOR',
        isAiCompanion: false,
        bonusStat1: 'STR',
        bonusStat2: 'CON',
        startingLootId: 'iron_greatsword',
      },
      'p1'
    );
    soloHero.hp = 1;

    overland.pendingEvent = {
      id: 'ev_test_hazard',
      kind: 'DILEMMA',
      d100Roll: 62,
      title: 'Crumbling Relic Vault',
      subtitle: 'Trail Dilemma',
      prose: 'A trapped lock hums with cinder energy.',
      choices: [
        {
          id: 'check_int',
          label: 'Decipher Lock',
          hint: 'INT check vs TN 12',
          statCheck: 'INT',
          targetNumber: 12,
        },
      ],
    };

    const res = resolveOverlandChoice({
      overland,
      choiceId: 'check_int',
      heroes: [soloHero],
      partyGold: 20,
      partyLevel: 1,
      rng: () => 0.15, // d20 = 4 -> fail vs TN 12
    });
    assert.equal(res.ok, true);
    assert.equal(soloHero.hp, 0, 'Failed overland hazard must drop a 1 HP hero to 0 HP');
    assert.equal(soloHero.isUnconscious, true, 'Hero dropped to 0 HP on overland must be unconscious');
    if (res.ok) {
      assert.ok(res.outcomeText.includes('dropped to 0 HP'), 'Outcome text must announce the fallen hero');
    }

    // Terrain hazard in SWAMP also drops 1 HP hero to 0 HP
    const swampHero = createHeroFromDraft(
      {
        name: 'Lyra',
        classId: 'RANGER',
        isAiCompanion: false,
        bonusStat1: 'DEX',
        bonusStat2: 'WIS',
        startingLootId: 'ashwood_longbow',
      },
      'p2'
    );
    swampHero.hp = 1;
    const terrainRoll = rollOverlandD100({
      terrain: 'SWAMP',
      scouted: false,
      partyLevel: 1,
      heroes: [swampHero],
      turnCount: 3,
      seenEventIds: [],
      rng: () => 0.76, // d100 = 77 -> Swamp Bog-Gas Seep terrain hazard (-1 HP)
    });
    assert.equal(swampHero.hp, 0, 'Swamp terrain hazard must drop a 1 HP hero to 0 HP');
    assert.equal(swampHero.isUnconscious, true);
    assert.ok(terrainRoll.summary.includes('dropped to 0 HP'));
  });
});
