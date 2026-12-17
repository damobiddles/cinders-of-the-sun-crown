import {
  BLEAKMOOR_NPCS,
  MOR_KAEL_FLOOR_META,
  VAEL_RIME_FLOOR_META,
  OVERLAND_COLS,
  PATH_CATALOG,
  SUN_CROWN_SHARDS,
  WARD_MASTER_SIGNET,
  addPotionToHero,
  advanceBountiesOnDungeonClear,
  advanceBountiesOnKills,
  advanceQuestsOnDungeonClear,
  applyClassPerkToHero,
  applyLootToHero,
  bankExpeditionStreakAtTown,
  buildInitialLandmarks,
  buildInitialPathLairs,
  buildInitialRoamingBosses,
  buildOverlandAmbush,
  buildPathLairEncounter,
  buyMerchantOffer,
  checkMinionRout,
  cleanseHeroAilments,
  clearHeroCombatStatuses,
  cureHeroDarkCurse,
  drinkHeroPotion,
  generateProceduralLoot,
  getActiveRealmBlessings,
  getDangerRingFromHub,
  getDangerRingRewardMult,
  getExpeditionStreakMeta,
  getHeroAllAbilities,
  getSalvageYield,
  infuseMasterworkRider,
  makeWildCamp,
  reforgeItemSuffix,
  resolveOverlandChoice,
  resolveDeathMove,
  rollFateDieForHero,
  revealAroundHex,
  rollExplodingRarity,
  rollLootDraftChoicesForHero,
  rollUnownedPathItem,
  salvageBackpackItem,
  scoutWildHex,
  socketPathItemOnHero,
  switchHeroPathAndShatter,
  temperHeroItem,
  tickHeroCombatStatuses,
  attemptFleeCombat,
  attemptRecovery,
  autoOptimizeLoadout,
  awardHeroXp,
  buildDungeonFloorplan,
  buildEncounterForDungeonRoom,
  buildOverlandState,
  buildRoomEncounter,
  buyShopItemForHero,
  canMoveToDungeonRoom,
  chargePartyServiceGold,
  createHeroFromDraft,
  equipFromBackpack,
  executeTwoWayTrade,
  applySanityDamage,
  getAverageGearScore,
  getAveragePartyLevel,
  getEffectiveAC,
  getHeroMasteryInfo,
  getHeroMilestoneTier,
  getHeroSlotUsage,
  getHeroStat,
  getValidHeroTargetsForEnemy,
  resolveArmorSacrificeChoice,
  resolveEnemyAttackWithDefenseRoll,
  rollDie,
  syncHeroSpellbook,
  tickEnemyStartOfTurn,
  tossHeroCoinForAlly,
  tryWindUpTelegraphedStrike,
  getRegionForHex,
  giveItemToAlly,
  givePotionToAlly,
  moveHeroToZone,
  movePartyToHex,
  normalizeHeroVitals,
  pickSyncedBanter,
  playGhostDiceGame,
  rechargeHeroUtilityRelics,
  attachBossChunks,
  buildRoomObjectiveForEncounter,
  buildRoomTimerForEncounter,
  giveHeroCoin,
  repairHeroCrackedArmor,
  restorePartySanity,
  stabilizeAllyHero,
  tickRoomTimerEndOfRound,
  toggleHeroEquippedSpell,
  triggerRoomTreat,
  workRoomObjective,
  resolveHeroAbility,
  resolveRoomChoice,
  restoreHeroSpells,
  runCompanionAiTurn,
  runEnemyAiTurn,
  sanitizeImportedHero,
  sellBackpackItem,
  spendHeroCoin,
  splitGoldAcrossParty,
  syncHeroAcOverflowHp,
  syncPartyGoldTotal,
  tickDyingHero,
  transferGoldBetweenHeroes,
  turnInGhostQuest,
  uid,
  unequipToBackpack,
  unlockCodex,
  useHeroUtilityRelic,
  useWaystoneOfReturn,
  UTILITY_RELIC_CATALOG,
  type CampRole,
  type UtilityRelicId,
  type CombatEvent,
  type GameMode,
  type GameRoomState,
  type Hero,
  type HeroClassId,
  type HeroDraftInput,
  type HexTraceMarker,
  type DeathMoveChoice,
  type VictoryHeroSummary,
  type LootCard,
  type MasterworkRider,
  type PlayerZone,
  type TerrainType,
  type TurnActorRef,
  type VoteKind,
} from '@four-zones/shared';
import { loadCampaignFromDisk, saveCampaignToDisk } from './campaignStore.js';

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function buildTurnOrder(room: GameRoomState): TurnActorRef[] {
  if (room.phase === 'COMBAT') {
    const isBoss = room.enemies.some((e) => e.isBoss);
    for (const e of room.enemies) {
      if (e.isBoss) attachBossChunks(e);
    }
    if (!room.room.roomTimer) {
      room.room.roomTimer = buildRoomTimerForEncounter(room.room.terrain, isBoss);
    }
    if (room.room.roomObjective === undefined && room.room.round <= 1) {
      room.room.roomObjective = buildRoomObjectiveForEncounter(isBoss, room.room.terrain);
    }
    // ICRPG Master Edition (pp. 6, 85): Roll d20 Initiative vs GM ("Pray the GM doesn't win!")
    if (room.room.gmWonInitiative === undefined) {
      const partyInit = 1 + Math.floor(Math.random() * 20);
      const gmInit = 1 + Math.floor(Math.random() * 20) + (isBoss ? 2 : 0);
      room.room.gmWonInitiative = gmInit > partyInit;
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: room.room.round,
        actorName: 'Initiative',
        actorSide: 'GM',
        d20Roll: gmInit,
        targetNumber: partyInit,
        summary: room.room.gmWonInitiative
          ? `🎲 GM WINS INITIATIVE (GM ${gmInit} vs Party ${partyInit}) — Foes strike first!`
          : `🎲 PARTY WINS INITIATIVE (Party ${partyInit} vs GM ${gmInit}) — Heroes act first!`,
      });
    }
  }
  const orderedHeroes = [
    ...room.heroes.filter((h) => !h.isAiCompanion),
    ...room.heroes.filter((h) => h.isAiCompanion),
  ];
  const heroActors: TurnActorRef[] = orderedHeroes.map((h) => ({ side: 'HERO', id: h.id }));
  const enemyActors: TurnActorRef[] = room.enemies
    .filter((e) => e.hp > 0)
    .map((e) => ({ side: 'ENEMY', id: e.id }));
  return room.room.gmWonInitiative ? [...enemyActors, ...heroActors] : [...heroActors, ...enemyActors];
}

function appendLog(room: GameRoomState, ...events: CombatEvent[]): void {
  const syncStart = Date.now() + 140;
  for (const evt of events) {
    if (
      evt.syncStartAt === undefined &&
      (evt.d20Roll !== undefined || evt.effortRoll !== undefined || Boolean(evt.targetId))
    ) {
      evt.syncStartAt = syncStart;
    }
  }
  room.combatLog.push(...events);
  if (room.combatLog.length > 120) {
    room.combatLog = room.combatLog.slice(-120);
  }
}

export class RoomManager {
  private rooms = new Map<string, GameRoomState>();

  getRoom(roomCode: string): GameRoomState | undefined {
    return this.rooms.get(roomCode.toUpperCase());
  }

  createRoom(
    playerName: string,
    mode: GameMode,
    rawHero?: unknown,
    tableName?: string
  ): { room: GameRoomState; playerId: string; hostToken: string } {
    let code = generateRoomCode();
    while (this.rooms.has(code)) {
      code = generateRoomCode();
    }
    const playerId = uid('plr');
    const hostToken = `${uid('htok')}_${uid('sec')}`;
    const cleanHost = playerName.trim() || 'Adventurer';
    const cleanTableName = (tableName ?? '').trim().slice(0, 40) || `${cleanHost}'s Table`;
    const encounter = buildRoomEncounter(0, mode === 'DUNGEON' ? 3 : 1, 1);

    const room: GameRoomState = {
      roomCode: code,
      tableName: cleanTableName,
      hostToken,
      mode,
      phase: 'LOBBY',
      players: [
        {
          playerId,
          name: cleanHost,
          connected: true,
          isHost: true,
        },
      ],
      leaderPlayerId: playerId,
      heroes: [],
      enemies: encounter.enemies,
      room: encounter.room,
      dungeon: null,
      overland: null,
      partyGold: 0,
      momentum: 0,
      turnOrder: [],
      activeTurnIndex: 0,
      activeVote: null,
      pendingTrade: null,
      chatMessages: [],
      combatLog: [],
      lootDraft: null,
    };
    this.rooms.set(code, room);
    if (rawHero) {
      this.importSavedHero(code, playerId, rawHero);
    }
    saveCampaignToDisk(room);
    return { room, playerId, hostToken };
  }

  quickStartRoom(
    playerName: string,
    classId: HeroClassId,
    rawHero?: unknown,
    tableName?: string
  ): { ok: true; room: GameRoomState; playerId: string; hostToken: string } | { ok: false; reason: string } {
    const { room, playerId, hostToken } = this.createRoom(playerName, 'CAMPAIGN', undefined, tableName);
    const presets: Record<HeroClassId, Omit<HeroDraftInput, 'isAiCompanion'>> = {
      WARRIOR: {
        name: playerName.trim() || 'Kaelen',
        classId: 'WARRIOR',
        portraitId: 'warrior-1',
        bonusStat1: 'STR',
        bonusStat2: 'CON',
        startingLootId: 'bulwark_buckler',
      },
      RANGER: {
        name: playerName.trim() || 'Vex',
        classId: 'RANGER',
        portraitId: 'ranger-1',
        bonusStat1: 'DEX',
        bonusStat2: 'WIS',
        startingLootId: 'fletcher_sight',
      },
      MAGE: {
        name: playerName.trim() || 'Lyra',
        classId: 'MAGE',
        portraitId: 'mage-default',
        bonusStat1: 'INT',
        bonusStat2: 'DEX',
        startingLootId: 'aether_focus',
      },
      CLERIC: {
        name: playerName.trim() || 'Sera',
        classId: 'CLERIC',
        portraitId: 'cleric-1',
        bonusStat1: 'WIS',
        bonusStat2: 'CON',
        startingLootId: 'bulwark_buckler',
      },
    };

    let activeClass: HeroClassId = classId;
    if (rawHero) {
      const imp = this.importSavedHero(room.roomCode, playerId, rawHero);
      if (imp.ok && room.heroes[0]) {
        activeClass = room.heroes[0].classId;
      }
    }
    if (room.heroes.length === 0) {
      const chosenDraft = presets[classId] ?? presets.WARRIOR;
      this.addHero(room.roomCode, playerId, {
        ...chosenDraft,
        isAiCompanion: false,
      });
    }

    const aiFallbacks: Record<HeroClassId, { name: string; portraitId: string }> = {
      WARRIOR: { name: 'Toren', portraitId: 'warrior-2' },
      RANGER: { name: 'Nadia', portraitId: 'ranger-2' },
      MAGE: { name: 'Orin', portraitId: 'mage-default' },
      CLERIC: { name: 'Amina', portraitId: 'cleric-2' },
    };

    const otherClasses: HeroClassId[] = (['WARRIOR', 'RANGER', 'MAGE', 'CLERIC'] as HeroClassId[]).filter(
      (c) => c !== activeClass
    );
    for (const c of otherClasses) {
      this.addHero(room.roomCode, playerId, {
        ...presets[c],
        name: aiFallbacks[c].name,
        portraitId: aiFallbacks[c].portraitId,
        isAiCompanion: true,
      });
    }

    const startRes = this.startGame(room.roomCode, playerId);
    if (!startRes.ok) return startRes;
    return { ok: true, room: startRes.room, playerId, hostToken };
  }

  joinRoom(
    roomCode: string,
    playerName: string,
    rawHero?: unknown
  ): { ok: true; room: GameRoomState; playerId: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (room.players.length >= 4) return { ok: false, reason: 'Room is full (max 4 players).' };

    const playerId = uid('plr');
    room.players.push({
      playerId,
      name: playerName.trim() || `Player ${room.players.length + 1}`,
      connected: true,
      isHost: false,
    });

    // If the joining player brought one of their personal characters, seat them immediately!
    if (rawHero) {
      if (room.phase === 'LOBBY') {
        this.importSavedHero(room.roomCode, playerId, rawHero);
      } else {
        // Prefer replacing the AI companion of the same class (or first available AI companion)
        const check = sanitizeImportedHero(rawHero, playerId);
        if (check.ok) {
          const sameClassAi = room.heroes.find(
            (h) => h.isAiCompanion && h.classId === check.hero.classId
          );
          this.dropInWithSavedHero(room.roomCode, playerId, rawHero, sameClassAi?.id);
        }
      }
    }

    return { ok: true, room, playerId };
  }

  reconnectPlayer(roomCode: string, playerId: string): GameRoomState | null {
    const room = this.getRoom(roomCode);
    if (!room) return null;
    const player = room.players.find((p) => p.playerId === playerId);
    if (!player) return null;
    player.connected = true;
    room.awaitingClashAck = false;
    // Restore any hero that was auto-handed to AI on disconnect
    for (const h of room.heroes) {
      if (h.originalOwnerPlayerId === playerId && h.isAiCompanion) {
        h.ownerPlayerId = playerId;
        h.isAiCompanion = false;
      }
    }
    if (!room.leaderPlayerId) {
      room.leaderPlayerId = playerId;
    }
    return room;
  }

  setPlayerDisconnected(roomCode: string, playerId: string): GameRoomState | null {
    const room = this.getRoom(roomCode);
    if (!room) return null;
    const player = room.players.find((p) => p.playerId === playerId);
    if (player) player.connected = false;

    // Auto-AI Takeover so combat never stalls when a friend disconnects
    for (const h of room.heroes) {
      if (h.ownerPlayerId === playerId && !h.isAiCompanion) {
        h.originalOwnerPlayerId = playerId;
        h.isAiCompanion = true;
      }
    }

    // Auto-transfer Party Leadership if Leader disconnected
    if (room.leaderPlayerId === playerId) {
      const nextLeader = room.players.find((p) => p.connected && p.playerId !== playerId);
      if (nextLeader) {
        room.leaderPlayerId = nextLeader.playerId;
      }
    }

    // Clear disconnected player's vote so active votes don't deadlock
    if (room.activeVote && room.activeVote.votesByPlayerId[playerId]) {
      delete room.activeVote.votesByPlayerId[playerId];
      if (Object.keys(room.activeVote.votesByPlayerId).length === 0) {
        room.activeVote = null;
      }
    }

    // Cancel pending trade if either participant disconnected
    if (
      room.pendingTrade &&
      (room.pendingTrade.from.playerId === playerId || room.pendingTrade.to.playerId === playerId)
    ) {
      room.pendingTrade = null;
    }

    return room;
  }

  loadSavedCampaign(
    roomCode: string,
    playerName: string,
    hostToken?: string,
    fallbackSnapshot?: GameRoomState
  ): { ok: true; room: GameRoomState; playerId: string } | { ok: false; reason: string } {
    const normalizedCode = roomCode.trim().toUpperCase();
    let room = this.getRoom(normalizedCode);
    let restoredFromClient = false;
    if (!room) {
      const loaded = loadCampaignFromDisk(normalizedCode);
      if (loaded) {
        room = loaded;
      } else if (
        hostToken &&
        fallbackSnapshot &&
        typeof fallbackSnapshot === 'object' &&
        Array.isArray(fallbackSnapshot.heroes) &&
        fallbackSnapshot.heroes.length > 0
      ) {
        // Re-hydrate seamlessly from the host's private browser snapshot (survives Render restarts/redeploys!)
        room = {
          ...fallbackSnapshot,
          roomCode: normalizedCode,
          hostToken,
        };
        restoredFromClient = true;
      } else {
        return {
          ok: false,
          reason:
            'This older campaign expired when the server restarted. Delete it with the trash icon — all new saves now persist safely on your device!',
        };
      }

      // Auto-migrate legacy heroes in removed 'OPEN' zone cleanly to 'DEFENSIVE'
      for (const h of room.heroes) {
        if ((h.zone as string) === 'OPEN') {
          h.zone = 'DEFENSIVE';
        }
      }

      // Auto-heal duplicate TOMBSTONE/BOSS_SCAR cairns & lingering permadead heroes from earlier saves
      if (room.overland?.hexTraces && room.overland.hexTraces.length > 0) {
        const seenTraces = new Set<string>();
        room.overland.hexTraces = room.overland.hexTraces.filter((t) => {
          if (t.kind !== 'TOMBSTONE' && t.kind !== 'BOSS_SCAR') return true;
          const key = `${t.hexId}::${t.kind}::${t.title}`;
          if (seenTraces.has(key)) return false;
          seenTraces.add(key);
          return true;
        });
      }
      if (room.memorialHall && room.memorialHall.length > 0) {
        const seenMem = new Set<string>();
        room.memorialHall = room.memorialHall.filter((m) => {
          const key = `${m.heroName}::${m.classId}::${(m.fallenAt ?? '').slice(0, 10)}`;
          if (seenMem.has(key)) return false;
          seenMem.add(key);
          return true;
        });
      }
      if (room.phase !== 'COMBAT' && room.heroes.some((h) => h.isDead)) {
        this.prunePermadeadHeroes(room);
      }

      // Auto-migrate older 24x20 overland saves cleanly into the expanded 32x26 Vast Realm
      if (room.overland && room.overland.cols !== OVERLAND_COLS) {
        const old = room.overland;
        const fresh = buildOverlandState();
        fresh.bestiaryKills = old.bestiaryKills ?? {};
        fresh.unlockedCodexIds = Array.from(
          new Set([...fresh.unlockedCodexIds, ...(old.unlockedCodexIds ?? [])])
        );
        fresh.quests = old.quests ?? fresh.quests;
        fresh.bounties = old.bounties ?? fresh.bounties;
        fresh.waystones = old.waystones ?? 0;
        fresh.turnCount = old.turnCount ?? 0;
        fresh.overlandLog.push(
          'The realm expands! New frontiers — Sylvanreach Elven Ruins & Frostpeak Deep Delve — now lie open on your map.'
        );
        room.overland = fresh;
        if (room.phase === 'TOWN') {
          room.overland.activeSettlementId = 'alderhold';
        }
      }
    }
    // Security: require the creator's private hostToken so strangers cannot hijack saved campaigns
    if (!room.hostToken || !hostToken || room.hostToken !== hostToken) {
      return { ok: false, reason: 'Only the campaign creator can resume this saved campaign.' };
    }
    this.rooms.set(room.roomCode, room);
    if (restoredFromClient) {
      saveCampaignToDisk(room);
    }
    room.awaitingClashAck = false;
    room.activeVote = null;
    room.pendingTrade = null;
    if (!room.chatMessages) room.chatMessages = [];
    const needsGoldMigration = room.heroes.some((h) => h.gold === undefined);
    for (const h of room.heroes) {
      if (!h.ailments) h.ailments = [];
      if (!h.backpack) h.backpack = [];
      if (h.gold === undefined) h.gold = 0;
      if (!h.pathItems) h.pathItems = [];
      if (h.activePathId === undefined) h.activePathId = null;
      if (h.pathTitle === undefined) h.pathTitle = null;
    }
    if (needsGoldMigration && (room.partyGold ?? 0) > 0) {
      splitGoldAcrossParty(room.heroes, room.partyGold);
    }
    room.partyGold = syncPartyGoldTotal(room.heroes);
    if (!room.leaderPlayerId) {
      room.leaderPlayerId = room.players.find((p) => p.isHost)?.playerId ?? room.players[0]?.playerId ?? null;
    }
    if (room.overland) {
      if (!room.overland.crookedRavenHexId) room.overland.crookedRavenHexId = '8,7';
      if (room.overland.crookedRavenDiscovered === undefined) room.overland.crookedRavenDiscovered = false;
      if (room.overland.inCrookedRaven === undefined) room.overland.inCrookedRaven = false;
      if (!room.overland.landmarks) {
        room.overland.landmarks = buildInitialLandmarks();
        for (const lm of Object.values(room.overland.landmarks)) {
          if (room.overland.hexes[lm.hexId]) {
            room.overland.hexes[lm.hexId].landmarkId = lm.id;
            room.overland.hexes[lm.hexId].passable = true;
          }
        }
      }
      if (!room.overland.roamingBosses) {
        room.overland.roamingBosses = buildInitialRoamingBosses();
      }
      if (!room.overland.pathLairs) {
        room.overland.pathLairs = buildInitialPathLairs();
        for (const lair of Object.values(room.overland.pathLairs)) {
          if (room.overland.hexes[lair.hexId]) {
            room.overland.hexes[lair.hexId].passable = true;
          }
        }
      }
      if (!room.overland.treasureHexIds) {
        room.overland.treasureHexIds = [];
      }
      if (!room.overland.seenEventIds) {
        room.overland.seenEventIds = [];
      }
    }
    const existingHost = room.players.find((p) => p.isHost);
    if (existingHost) {
      existingHost.connected = true;
      if (playerName.trim()) existingHost.name = playerName.trim();
      return { ok: true, room, playerId: existingHost.playerId };
    }
    const playerId = uid('plr');
    room.players.push({
      playerId,
      name: playerName.trim() || 'Adventurer',
      connected: true,
      isHost: true,
    });
    return { ok: true, room, playerId };
  }

  setGameMode(
    roomCode: string,
    playerId: string,
    mode: GameMode
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    const player = room.players.find((p) => p.playerId === playerId);
    if (!player?.isHost) return { ok: false, reason: 'Only the host can change mode.' };
    if (room.phase !== 'LOBBY') return { ok: false, reason: 'Game already started.' };
    room.mode = mode;
    room.room.totalRooms = mode === 'DUNGEON' ? 3 : 1;
    return { ok: true, room };
  }

  addHero(
    roomCode: string,
    playerId: string,
    draft: HeroDraftInput
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (room.phase !== 'LOBBY') return { ok: false, reason: 'Cannot add heroes after start.' };
    if (room.heroes.length >= 4) return { ok: false, reason: 'Party is full (max 4 heroes).' };

    const hero = createHeroFromDraft(draft, playerId);
    room.heroes.push(hero);
    return { ok: true, room };
  }

  removeHero(
    roomCode: string,
    playerId: string,
    heroId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (room.phase !== 'LOBBY') return { ok: false, reason: 'Cannot remove heroes after start.' };
    const player = room.players.find((p) => p.playerId === playerId);
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };
    if (!player?.isHost && hero.ownerPlayerId !== playerId) {
      return { ok: false, reason: 'Not authorized to remove this hero.' };
    }
    room.heroes = room.heroes.filter((h) => h.id !== heroId);
    return { ok: true, room };
  }

  startGame(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    const player = room.players.find((p) => p.playerId === playerId);
    if (!player?.isHost) return { ok: false, reason: 'Only the host can start the run.' };
    if (room.heroes.length === 0) return { ok: false, reason: 'Add at least 1 hero first.' };

    if (room.mode === 'CAMPAIGN') {
      const overland = buildOverlandState();
      room.overland = overland;
      room.dungeon = null;
      room.enemies = [];
      room.partyGold = syncPartyGoldTotal(room.heroes);
      room.phase = 'OVERLAND';
      room.turnOrder = [];
      room.activeTurnIndex = 0;
      room.combatLog = [
        {
          id: uid('evt'),
          timestamp: Date.now(),
          round: 1,
          actorName: 'AI Game Master',
          actorSide: 'GM',
          summary: 'Realm Campaign begun in Wick! Explore the hex map, visit towns, and conquer the realm’s Dungeons.',
        },
      ];
      saveCampaignToDisk(room);
      return { ok: true, room };
    }

    if (room.mode === 'DUNGEON') {
      const dungeon = buildDungeonFloorplan('ashenfell');
      const gate = dungeon.rooms[dungeon.currentRoomId];
      room.dungeon = dungeon;
      room.enemies = [];
      room.room = {
        roomIndex: gate.backdropIndex,
        totalRooms: 7,
        name: gate.name,
        subtitle: gate.subtitle,
        targetNumber: gate.targetNumber,
        round: 1,
        hazard: null,
      };
      room.phase = 'EXPLORE';
      room.turnOrder = [];
      room.activeTurnIndex = 0;
      room.combatLog = [
        {
          id: uid('evt'),
          timestamp: Date.now(),
          round: 1,
          actorName: 'AI Game Master',
          actorSide: 'GM',
          summary: `You arrive at ${gate.name}. Explore the Watchtower Ashenfell floorplan!`,
        },
      ];
      return { ok: true, room };
    }

    const totalRooms = 1;
    const enc = buildRoomEncounter(0, totalRooms, room.heroes.length);
    room.dungeon = null;
    room.room = enc.room;
    room.enemies = enc.enemies;
    this.applyCombatEnvironment(room);
    room.phase = 'COMBAT';
    room.turnOrder = buildTurnOrder(room);
    room.activeTurnIndex = 0;
    room.combatLog = [
      {
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: 'AI Game Master',
        actorSide: 'GM',
        summary: `Entered ${room.room.name} (Room Target ${room.room.targetNumber}). ${room.room.subtitle}`,
      },
    ];
    this.prepareActiveHeroTurn(room);
    return { ok: true, room };
  }

  private prepareActiveHeroTurn(room: GameRoomState): void {
    normalizeHeroVitals(room.heroes);
    const blessings = getActiveRealmBlessings(room.overland);
    for (const h of room.heroes) {
      syncHeroAcOverflowHp(h, blessings);
    }
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return;
    const hero = room.heroes.find((h) => h.id === actor.id);
    if (!hero) return;
    hero.moveRemaining = 1;
    hero.actionRemaining = 1;
    hero.potionUsedThisTurn = false;
    hero.relicUsedThisTurn = false;
    hero.tempAcBonus = 0;
    hero.lastAttempt = null;
    for (const ab of getHeroAllAbilities(hero)) {
      if (ab.cooldownRemaining > 0) ab.cooldownRemaining -= 1;
    }
    const statusEvt = tickHeroCombatStatuses(hero, room.room.round);
    if (statusEvt) {
      appendLog(room, statusEvt);
      if (hero.hp <= 0 && !hero.isDead) {
        this.processZeroHpHeroes(room, 'Bleed / Poison');
        this.checkEncounterOutcome(room);
      }
    }
  }

  private applyPathMasteryCombatStart(room: GameRoomState): void {
    for (const h of room.heroes) {
      if ((h.pathItems?.length ?? 0) >= 6) {
        h.heroCoins = Math.min(3, (h.heroCoins ?? 0) + 1);
      }
    }
    if (room.overland?.campWatchMomentum) {
      room.momentum = Math.min(3, (room.momentum ?? 0) + 1);
      room.overland.campWatchMomentum = false;
    }
  }

  private triggerPathDiscovery(
    room: GameRoomState,
    sourceLabel: string,
    preferredPathId?: keyof typeof PATH_CATALOG
  ): void {
    if (room.pendingPathDiscovery) return;
    const item = rollUnownedPathItem(room.heroes, preferredPathId);
    if (!item) return;
    const finder =
      room.heroes.find((h) => !h.isAiCompanion && h.activePathId === item.pathId) ??
      room.heroes.find((h) => !h.isAiCompanion) ??
      room.heroes[0];
    if (!finder) return;
    room.pendingPathDiscovery = {
      id: uid('pdisc'),
      item,
      finderHeroId: finder.id,
      sourceLabel,
    };
    const def = PATH_CATALOG[item.pathId];
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorName: 'Path Relic',
      actorSide: 'GM',
      summary: `PATH RELIC DISCOVERED (${sourceLabel}): ${item.name} — Piece ${item.pieceIndex}/6 of the ${def.name} Path!`,
    });
  }

  private canControlHero(room: GameRoomState, playerId: string, heroId: string): boolean {
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return false;
    if (hero.ownerPlayerId === playerId && !hero.isAiCompanion) return true;
    const player = room.players.find((p) => p.playerId === playerId);
    const isLeaderOrHost = Boolean(player && (player.playerId === room.leaderPlayerId || player.isHost));
    return isLeaderOrHost && hero.isAiCompanion;
  }

  private getConnectedHumanIds(room: GameRoomState): string[] {
    return room.players.filter((p) => p.connected).map((p) => p.playerId);
  }

  private isPartyLeader(room: GameRoomState, playerId: string): boolean {
    if (this.getConnectedHumanIds(room).length <= 1) return true;
    if (room.leaderPlayerId) return room.leaderPlayerId === playerId;
    return room.players.some((p) => p.playerId === playerId && p.isHost);
  }

  private submitPartyVote(
    room: GameRoomState,
    playerId: string,
    kind: VoteKind,
    optionId: string,
    optionLabel: string
  ): 'EXECUTE' | 'VOTED' {
    const connected = this.getConnectedHumanIds(room);
    if (connected.length <= 1) {
      room.activeVote = null;
      return 'EXECUTE';
    }
    if (!room.activeVote || room.activeVote.kind !== kind) {
      const proposer = room.players.find((p) => p.playerId === playerId);
      room.activeVote = {
        id: uid('vote'),
        kind,
        proposerName: proposer?.name ?? 'Adventurer',
        votesByPlayerId: {},
        optionLabels: {},
        startedAt: Date.now(),
      };
    }
    room.activeVote.votesByPlayerId[playerId] = optionId;
    room.activeVote.optionLabels[optionId] = optionLabel;

    let tally = 0;
    for (const pid of connected) {
      if (room.activeVote.votesByPlayerId[pid] === optionId) tally += 1;
    }
    if (tally > connected.length / 2) {
      room.activeVote = null;
      return 'EXECUTE';
    }
    return 'VOTED';
  }

  private grantVictoryRewards(
    room: GameRoomState,
    xpAmount: number,
    goldAmount: number
  ): VictoryHeroSummary[] {
    splitGoldAcrossParty(room.heroes, goldAmount);
    room.partyGold = syncPartyGoldTotal(room.heroes);
    const levelUps: string[] = [];
    const heroSummaries: VictoryHeroSummary[] = [];

    for (const h of room.heroes) {
      const oldLevel = h.level ?? 1;
      const oldMaxHp = h.maxHp;
      const oldEffort = h.effortBonusLevel ?? 0;
      const oldStats = { ...h.stats };

      const { leveledUpTo, learnedSpells } = awardHeroXp(h, xpAmount);
      const perks: string[] = [];
      if (leveledUpTo) {
        levelUps.push(`★ ${h.name} unlocked Milestone Tier ${leveledUpTo} (Choose a Class Perk or +1 Heart)!`);
        if (h.maxHp > oldMaxHp) perks.push(`+${h.maxHp - oldMaxHp} Max HP (Full Heal)`);
        for (const k of ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'] as const) {
          if (h.stats[k] > oldStats[k]) perks.push(`+${h.stats[k] - oldStats[k]} ${k}`);
        }
        if ((h.effortBonusLevel ?? 0) > oldEffort) {
          perks.push(`+${(h.effortBonusLevel ?? 0) - oldEffort} Effort Damage`);
        }
        for (const sp of learnedSpells) {
          perks.push(`Learned: ${sp}`);
        }
      }

      heroSummaries.push({
        heroId: h.id,
        name: h.name,
        classId: h.classId,
        portraitId: h.portraitId,
        oldLevel,
        newLevel: h.level ?? 1,
        xpGained: xpAmount,
        xp: h.xp ?? 0,
        xpToNext: h.xpToNext ?? 100,
        levelUpPerks: perks,
      });
    }

    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorName: 'AI Game Master',
      actorSide: 'GM',
      summary:
        xpAmount > 0
          ? `Rewards: +${xpAmount} Heroic Feat${xpAmount === 1 ? '' : 's'} & +${goldAmount}g.${levelUps.length > 0 ? ' ' + levelUps.join(' ') : ''}`
          : `Rewards: +${goldAmount}g.${levelUps.length > 0 ? ' ' + levelUps.join(' ') : ''}`,
    });

    return heroSummaries;
  }

  private tagFinalBlow(room: GameRoomState): { heroName: string; enemyName: string } {
    for (let i = room.combatLog.length - 1; i >= 0; i -= 1) {
      const evt = room.combatLog[i];
      if (
        evt.actorSide === 'HERO' &&
        evt.targetId &&
        evt.vfxKind !== 'HEAL_PRAYER' &&
        evt.vfxKind !== 'MOVE' &&
        evt.vfxKind !== 'RECOVERY'
      ) {
        const enemy = room.enemies.find((e) => e.id === evt.targetId);
        evt.isFinalBlow = true;
        if (enemy) {
          evt.targetSnapshot = {
            id: enemy.id,
            name: enemy.name,
            hp: enemy.hp,
            maxHp: enemy.maxHp,
            isBoss: enemy.isBoss,
            attackKind: enemy.attackKind,
          };
        }
        return {
          heroName: evt.actorName,
          enemyName: enemy?.name ?? 'the final foe',
        };
      }
    }
    return {
      heroName: room.heroes[0]?.name ?? 'The Party',
      enemyName: room.enemies[0]?.name ?? 'the final foe',
    };
  }

  private pushChronicle(
    room: GameRoomState,
    kind: 'START' | 'SHARD' | 'BOSS' | 'MORKAEL' | 'DEATH' | 'BOON' | 'VICTORY',
    title: string,
    detail: string
  ): void {
    if (!room.overland) return;
    if (!room.overland.chronicle) room.overland.chronicle = [];
    room.overland.chronicle.push({
      id: uid('chr'),
      turn: room.overland.turnCount ?? 1,
      kind,
      title,
      detail,
      location: room.overland.currentHexId,
      timestamp: Date.now(),
    });
    if (room.overland.chronicle.length > 60) {
      room.overland.chronicle = room.overland.chronicle.slice(-60);
    }
  }

  private stampHexTrace(
    room: GameRoomState,
    trace: Omit<HexTraceMarker, 'id' | 'hexId' | 'createdAt'>
  ): void {
    if (!room.overland) return;
    if (!room.overland.hexTraces) room.overland.hexTraces = [];
    const hexId = room.overland.currentHexId;
    if (
      (trace.kind === 'BOSS_SCAR' || trace.kind === 'TOMBSTONE') &&
      room.overland.hexTraces.some((t) => t.hexId === hexId && t.kind === trace.kind && t.title === trace.title)
    ) {
      return;
    }
    room.overland.hexTraces.push({
      id: uid('trc'),
      hexId,
      createdAt: Date.now(),
      ...trace,
    });
  }

  private applyCombatEnvironment(room: GameRoomState, explicitTerrain?: TerrainType): void {
    let terrain: TerrainType | undefined = explicitTerrain;
    if (!terrain && room.dungeon) {
      const dId = room.dungeon.dungeonId;
      if (dId === 'starlit_sanctum') terrain = 'ELVEN_WOODS';
      else if (dId === 'deep_delve') terrain = 'CAVE_PEAKS';
      else if (dId === 'mirehold') terrain = 'SWAMP';
      else if (dId === 'caldera') terrain = 'VOLCANO';
      else if (dId === 'ashenfell') terrain = 'BARREN';
      else if (dId === 'witch_crypt') terrain = 'WITCHMOOR';
    }
    if (!terrain && room.overland) {
      terrain = room.overland.hexes[room.overland.currentHexId]?.terrain;
    }
    room.room.terrain = terrain;
    const supplies = room.overland?.supplies ?? 6;
    room.room.inTheDark = Boolean(room.overland && supplies <= 0);

    // Apply Expedition Streak enemy ferocity scaling
    const streak = room.overland?.expeditionStreak ?? 0;
    if (streak > 0) {
      const meta = getExpeditionStreakMeta(streak);
      if (meta.enemyAtkBonus > 0 || meta.enemyDmgBonus > 0) {
        for (const e of room.enemies) {
          e.attackBonus += meta.enemyAtkBonus;
          e.damageBonus += meta.enemyDmgBonus;
        }
      }
    }

    // Apply Reforged Sun-Crown starting Momentum blessing (Caldera Shard)
    const blessings = getActiveRealmBlessings(room.overland);
    if (blessings.startingMomentum > 0) {
      room.momentum = Math.max(room.momentum ?? 0, blessings.startingMomentum);
    }
  }

  private checkEncounterOutcome(room: GameRoomState): boolean {
    normalizeHeroVitals(room.heroes);
    const routEvt = checkMinionRout(room.enemies, room.room.round);
    if (routEvt) {
      appendLog(room, routEvt);
    }
    const allEnemiesDown = room.enemies.every((e) => e.hp <= 0);
    if (allEnemiesDown) {
      room.pendingTablePrompt = null;
      clearHeroCombatStatuses(room.heroes);
      if (room.overland) {
        if (!room.overland.bestiaryKills) room.overland.bestiaryKills = {};
        for (const e of room.enemies) {
          if (e.bestiaryId) {
            room.overland.bestiaryKills[e.bestiaryId] =
              (room.overland.bestiaryKills[e.bestiaryId] ?? 0) + 1;
          }
        }
      }
      const finalBlow = this.tagFinalBlow(room);

      if (room.mode === 'CAMPAIGN' && room.overland && room.overland.pendingCombatReturnPhase === 'OVERLAND') {
        const lvl = getAveragePartyLevel(room.heroes);
        const curHex = room.overland.hexes[room.overland.currentHexId];
        const dangerRing = curHex ? (curHex.dangerRing ?? getDangerRingFromHub(curHex.col, curHex.row)) : 1;
        const ringMult = getDangerRingRewardMult(dangerRing);
        room.overland.expeditionStreak = Math.min(5, (room.overland.expeditionStreak ?? 0) + 1);
        const streakMeta = getExpeditionStreakMeta(room.overland.expeditionStreak);
        if (streakMeta.epicPityBonus > 0) {
          if (!room.lootPity) room.lootPity = { epicDryCount: 0, goldDryCount: 0 };
          room.lootPity.epicDryCount += streakMeta.epicPityBonus;
        }
        let xpGain = Math.round((65 + lvl * 15) * ringMult * streakMeta.rewardMult);
        let goldGain = Math.round((25 + lvl * 8) * ringMult * streakMeta.rewardMult);
        const bMsgs = advanceBountiesOnKills(room.overland, room.enemies);
        if (room.overland.expeditionStreak >= 2) {
          const pct = Math.round((streakMeta.rewardMult - 1) * 100);
          bMsgs.push(
            `🔥 Expedition Streak ${room.overland.expeditionStreak}/5 (${streakMeta.label}): +${pct}% Gold! Return to Town to bank ${room.overland.expeditionStreak * 15}g & ${room.overland.expeditionStreak * 5} Cinder Dust.`
          );
        }

        // Rare Waystone of Return drop from Bosses (30%) & Elites (15%) when below max stack (3)
        const hadBoss = room.enemies.some((e) => e.isBoss);
        const hadElite = room.enemies.some((e) => Boolean(e.affix));
        const curWaystones = room.overland.waystones ?? 0;
        if (curWaystones < 3 && ((hadBoss && Math.random() < 0.3) || (hadElite && Math.random() < 0.15))) {
          room.overland.waystones = curWaystones + 1;
          bMsgs.push(`✨ Rare Frontier Drop: Found a Waystone of Return! (${room.overland.waystones}/3)`);
        }

        // Path Lair Guardian Defeated -> Guaranteed Path Relic!
        if (room.overland.activePathLairId && room.overland.pathLairs) {
          const lair = room.overland.pathLairs[room.overland.activePathLairId];
          room.overland.activePathLairId = null;
          if (lair && !lair.cleared) {
            lair.cleared = true;
            xpGain += 55;
            goldGain += 45;
            const note = `PATH LAIR CLEARED: ${lair.name}! ${lair.guardianName} yields a sacred Path Relic!`;
            bMsgs.push(note);
            this.triggerPathDiscovery(room, lair.name, lair.pathId);
          }
        }

        // Roaming Mini-Boss Trophy Bonus!
        if (room.overland.activeRoamingBossId && room.overland.roamingBosses) {
          const boss = room.overland.roamingBosses[room.overland.activeRoamingBossId];
          room.overland.activeRoamingBossId = null;
          if (boss && !boss.defeated) {
            boss.defeated = true;
            xpGain += 60;
            goldGain += 50;
            const recipient = room.heroes[Math.floor(Math.random() * Math.max(1, room.heroes.length))];
            const { rarity, exploded } = rollExplodingRarity(lvl + 2, true);
            const relic = generateProceduralLoot(rarity, exploded);
            if (recipient) applyLootToHero(recipient, relic);
            const note = `ROAMING TERROR SLAIN: ${boss.name}! +50g Trophy Bounty & ${relic.name} (${relic.rarity ?? 'BLUE'}${exploded ? ' • EXPLODED!' : ''}) awarded to ${recipient?.name ?? 'the party'}!`;
            bMsgs.push(note);
            this.stampHexTrace(room, {
              kind: 'BOSS_SCAR',
              title: boss.name,
              epitaph: `Slain here on Turn ${room.overland.turnCount ?? 1} — scorched earth marks the battle.`,
            });
            if (Math.random() < 0.6) {
              this.triggerPathDiscovery(room, boss.name);
            }
          }
        }

        // Bleakmoor 3-Act Witch-Hunt Story Progression!
        if (room.overland.bleakmoor?.pendingBleakmoorSite) {
          const bm = room.overland.bleakmoor;
          const site = bm.pendingBleakmoorSite;
          bm.pendingBleakmoorSite = null;
          if (site === 'CRACKED_PIT' && !bm.pitCleared) {
            bm.pitCleared = true;
            if (bm.storyStage < 2) bm.storyStage = 2;
            xpGain += 45;
            goldGain += 35;
            revealAroundHex(room.overland, bm.npcHexes.morwenna_blackshoe, 1);
            bMsgs.push(
              'ACT I COMPLETE — THE CRACKED WITCH-PIT CLEARED! Speak with Morwenna Blackshoe at the Malkin Standing Stones to locate the coven’s Blood-Altar.'
            );
          } else if (site === 'BLOOD_ALTAR' && !bm.altarCleared) {
            bm.altarCleared = true;
            if (bm.storyStage < 3) bm.storyStage = 3;
            xpGain += 65;
            goldGain += 55;
            revealAroundHex(room.overland, bm.siteHexes.witchWell, 1);
            bMsgs.push(
              'ACT II COMPLETE — MALKIN BLOOD-ALTAR SHATTERED! Mother Griselda has fled north into the Pendle Witch-Well!'
            );
          } else if (site === 'WITCH_WELL' && !bm.griseldaBound) {
            bm.griseldaBound = true;
            bm.storyStage = 4;
            xpGain += 120;
            goldGain += 150;
            unlockCodex(room.overland, 'mother_griselda');
            const recipient = room.heroes[0];
            if (recipient) {
              applyLootToHero(recipient, { ...WARD_MASTER_SIGNET });
            }
            bMsgs.push(
              `ACT III COMPLETE — MOTHER GRISELDA BOUND IN IRON! +150g, +1 Heroic Feat & ${WARD_MASTER_SIGNET.name} awarded to ${recipient?.name ?? 'the party'}!`
            );
            this.stampHexTrace(room, {
              kind: 'BOSS_SCAR',
              title: 'Mother Griselda',
              epitaph: `Bound in cold iron at the Pendle Witch-Well on Turn ${room.overland.turnCount ?? 1}.`,
            });
          }
        }

        if (bMsgs.length > 0) room.overland.overlandLog.push(...bMsgs);
        // Pure ICRPG Milestone Moments (p. 75): Only Roaming Bosses grant a Heroic Feat; roadside fights award Gold & Loot!
        const overlandFeats = room.enemies.some((e) => e.isBoss) ? 1 : 0;
        const heroSummaries = this.grantVictoryRewards(room, overlandFeats, goldGain);
        // Pure ICRPG Master Edition: Prune permadead heroes (already immortalized in Memorial Hall) and revive unconscious survivors at 1 HP
        this.prunePermadeadHeroes(room);
        for (const h of room.heroes) {
          if (h.hp <= 0 || h.isUnconscious) {
            h.hp = 1;
            h.dyingTimer = null;
            h.isUnconscious = false;
            h.isStabilized = false;
          } else {
            h.hp = Math.min(h.maxHp, h.hp + 2);
            h.dyingTimer = null;
          }
        }
        room.pendingFateRolls = null;
        room.lastVictorySummary = {
          id: uid('vic'),
          encounterTitle: room.room.name || 'Wilderness Ambush',
          finalBlowHeroName: finalBlow.heroName,
          finalBlowEnemyName: finalBlow.enemyName,
          goldGained: goldGain,
          xpGained: overlandFeats,
          bountyNotes: bMsgs,
          heroes: heroSummaries,
          hasLootDraft: false,
        };
        room.phase = 'OVERLAND';
        room.enemies = [];
        saveCampaignToDisk(room);
        return true;
      }

      if ((room.mode === 'DUNGEON' || room.mode === 'CAMPAIGN') && room.dungeon) {
        const current = room.dungeon.rooms[room.dungeon.currentRoomId];
        if (current) current.cleared = true;
        if (current?.id === 'crypt' && !room.dungeon.hasSunKey) {
          room.dungeon.hasSunKey = true;
          room.dungeon.storyJournal.push(
            "From the guardian's pedestal you claim the gleaming Vault Key!"
          );
        }
        if (current?.id === 'armory') {
          room.dungeon.storyJournal.push(
            'Among the shattered weapon racks you find Valkor’s old orders: "Hold the bridge at all costs."'
          );
        }
        const lvl = getAveragePartyLevel(room.heroes);
        const bountyNotes: string[] = [];
        if (room.mode === 'CAMPAIGN' && room.overland) {
          const bMsgs = advanceBountiesOnKills(room.overland, room.enemies);
          if (bMsgs.length > 0) {
            room.overland.overlandLog.push(...bMsgs);
            bountyNotes.push(...bMsgs);
          }
        }
        if (current?.kind === 'BOSS') {
          let streakMult = 1;
          if (room.mode === 'CAMPAIGN' && room.overland) {
            room.overland.expeditionStreak = Math.min(5, (room.overland.expeditionStreak ?? 0) + 1);
            const sMeta = getExpeditionStreakMeta(room.overland.expeditionStreak);
            streakMult = sMeta.rewardMult;
            if (sMeta.epicPityBonus > 0) {
              if (!room.lootPity) room.lootPity = { epicDryCount: 0, goldDryCount: 0 };
              room.lootPity.epicDryCount += sMeta.epicPityBonus;
            }
          }
          const isMorKael = room.dungeon.dungeonId === 'mor_kael';
          const isVaelRime = room.dungeon.dungeonId === 'vael_rime';
          const maxMega = isVaelRime ? 7 : 5;
          const megaFloor = Math.max(1, Math.min(maxMega, room.dungeon.megaFloor ?? 1));
          const floorMult = isVaelRime
            ? VAEL_RIME_FLOOR_META[megaFloor as 1 | 2 | 3 | 4 | 5 | 6 | 7].rewardMult
            : isMorKael
              ? MOR_KAEL_FLOOR_META[megaFloor as 1 | 2 | 3 | 4 | 5].rewardMult
              : 1;
          const isFirstTimeBossClear = (() => {
            if (!room.overland) return true;
            if (isVaelRime) {
              return megaFloor < maxMega
                ? (room.overland.vaelRimeFloorUnlocked ?? 1) <= megaFloor
                : !room.overland.dungeons.vael_rime?.cleared;
            }
            if (isMorKael) {
              return megaFloor < maxMega
                ? (room.overland.morKaelFloorUnlocked ?? 1) <= megaFloor
                : !room.overland.dungeons.mor_kael?.cleared;
            }
            const dId = room.dungeon.dungeonId;
            return dId ? !room.overland.dungeons[dId]?.cleared : true;
          })();
          const xpGain = isFirstTimeBossClear ? 1 : 0;
          const goldGain = Math.round((90 + lvl * 15) * streakMult * floorMult);
          // Pure ICRPG Milestone Moment: First-time Dungeon / Mega-Dungeon Floor Boss clears grant +1 Heroic Feat (no boss farming!)
          const heroSummaries = this.grantVictoryRewards(room, xpGain, goldGain);
          this.reviveSurvivingDownedHeroes(room);
          room.awaitingClashAck = false;

          // Special Multi-Floor Mega-Dungeon Boss flow (Mor-Kael 5-Floor & Vael-Rime 7-Floor)
          if ((isMorKael || isVaelRime) && room.mode === 'CAMPAIGN' && room.overland) {
            const meta = isVaelRime
              ? VAEL_RIME_FLOOR_META[megaFloor as 1 | 2 | 3 | 4 | 5 | 6 | 7]
              : MOR_KAEL_FLOOR_META[megaFloor as 1 | 2 | 3 | 4 | 5];
            const bonusRarity = megaFloor === maxMega ? 'GOLD' : megaFloor >= 3 ? 'PURPLE' : 'BLUE';
            const luckyHero = room.heroes.find((h) => !h.isDead) ?? room.heroes[0];
            if (luckyHero) {
              const bossRelic = generateProceduralLoot(bonusRarity, megaFloor >= 4, undefined, luckyHero.classId);
              applyLootToHero(luckyHero, bossRelic);
              bountyNotes.push(`🏆 Floor ${megaFloor} Vault Drop: ${bossRelic.name} (${bonusRarity}) awarded to ${luckyHero.name}!`);
            }
            if (megaFloor < maxMega) {
              const nextFloor = megaFloor + 1;
              if (isVaelRime) {
                room.overland.vaelRimeFloorUnlocked = Math.max(room.overland.vaelRimeFloorUnlocked ?? 1, nextFloor);
              } else {
                room.overland.morKaelFloorUnlocked = Math.max(room.overland.morKaelFloorUnlocked ?? 1, nextFloor);
              }
              const megaLabel = isVaelRime ? 'The Frostbound Citadel of Vael-Rime' : 'The Black Spire of Mor-Kael';
              const cpNote = `⬇ CHECKPOINT UNLOCKED: Floor ${nextFloor}/${maxMega} of ${megaLabel}! Descend now or retreat to town to recover.`;
              room.overland.overlandLog.push(cpNote);
              bountyNotes.push(cpNote);
              room.lastVictorySummary = {
                id: uid('vic'),
                encounterTitle: `${isVaelRime ? 'Vael-Rime' : 'Mor-Kael'} Floor ${megaFloor} Cleared — ${meta.bossName} Defeated!`,
                finalBlowHeroName: finalBlow.heroName,
                finalBlowEnemyName: finalBlow.enemyName,
                goldGained: goldGain,
                xpGained: xpGain,
                bountyNotes,
                heroes: heroSummaries,
                hasLootDraft: false,
              };
              room.phase = 'EXPLORE';
              room.enemies = [];
              saveCampaignToDisk(room);
              return true;
            }
            // Final Mega-Boss Vanquished!
            if (isVaelRime) {
              room.overland.vaelRimeCleared = true;
              const loc = room.overland.dungeons.vael_rime;
              if (loc) loc.cleared = true;
              this.stampHexTrace(room, {
                kind: 'BOSS_SCAR',
                title: 'Vael-Rime, The Glacier Monarch',
                epitaph: `Vanquished on Floor 7 of The Frostbound Citadel on Turn ${room.overland.turnCount ?? 1}.`,
              });
              const winNote = '❄️ VAEL-RIME VANQUISHED! The Glacier Monarch shatters and the northern blizzard breaks!';
              room.overland.overlandLog.push(winNote);
              bountyNotes.push(winNote);
              this.pushChronicle(
                room,
                'VICTORY',
                'Vael-Rime, The Glacier Monarch Vanquished!',
                `${finalBlow.heroName} struck the final blow on Floor 7 of The Frostbound Citadel, breaking the endless northern winter.`
              );
            } else {
              room.overland.morKaelCleared = true;
              const loc = room.overland.dungeons.mor_kael;
              if (loc) loc.cleared = true;
              this.stampHexTrace(room, {
                kind: 'BOSS_SCAR',
                title: 'Mor-Kael, The Hollow Sovereign',
                epitaph: `Vanquished atop Floor 5 of The Black Spire on Turn ${room.overland.turnCount ?? 1}.`,
              });
              const winNote = '👑 MOR-KAEL VANQUISHED! The Hollow Sovereign falls and the eastern ash-sky breaks!';
              room.overland.overlandLog.push(winNote);
              bountyNotes.push(winNote);
              this.pushChronicle(
                room,
                'VICTORY',
                'Mor-Kael, The Hollow Sovereign Vanquished!',
                `${finalBlow.heroName} struck the final blow atop Floor 5 of The Black Spire, shattering the eastern darkness.`
              );
            }
            room.lastVictorySummary = {
              id: uid('vic'),
              encounterTitle: isVaelRime
                ? 'Vael-Rime, The Glacier Monarch Vanquished!'
                : 'Mor-Kael, The Hollow Sovereign Vanquished!',
              finalBlowHeroName: finalBlow.heroName,
              finalBlowEnemyName: finalBlow.enemyName,
              goldGained: goldGain,
              xpGained: xpGain,
              bountyNotes,
              heroes: heroSummaries,
              hasLootDraft: false,
            };
            room.phase = 'OVERLAND';
            room.dungeon = null;
            room.enemies = [];
            room.overland.pendingCombatReturnPhase = 'OVERLAND';
            saveCampaignToDisk(room);
            return true;
          }

          if (room.mode === 'CAMPAIGN' && room.overland) {
            const loc = room.overland.dungeons[room.dungeon.dungeonId];
            const newlyCleared = Boolean(loc && !loc.cleared);
            if (loc) loc.cleared = true;
            if (newlyCleared) {
              const shard = SUN_CROWN_SHARDS.find((s) => s.dungeonId === room.dungeon!.dungeonId);
              if (shard) {
                const shardNote = `👑 SUN-CROWN SHARD RELIT: ${shard.shardName} — ${shard.blessingSummary}!`;
                room.overland.overlandLog.push(shardNote);
                bountyNotes.push(shardNote);
                this.pushChronicle(
                  room,
                  'SHARD',
                  `Relit ${shard.shardName}`,
                  `Conquered ${loc?.name ?? 'Dungeon'} and restored ${shard.blessingSummary}.`
                );
              }
              if (room.dungeon.dungeonId === 'deep_delve') {
                for (const h of room.heroes) {
                  if (h.isDead) continue;
                  h.maxHp = Math.min(40, h.maxHp + 4);
                  h.hp = Math.min(h.maxHp, h.hp + 4);
                }
              }
            }
            this.stampHexTrace(room, {
              kind: 'BOSS_SCAR',
              title: `${loc?.name ?? 'Dungeon'} Cleared`,
              epitaph: `Conquered on Turn ${room.overland.turnCount ?? 1}. Silence holds over the entrance.`,
            });
            this.triggerPathDiscovery(room, loc?.name ?? 'Dungeon Boss');
            const qMsgs = advanceQuestsOnDungeonClear(room.overland, room.dungeon.dungeonId);
            const bDungeonMsgs = advanceBountiesOnDungeonClear(room.overland, room.dungeon.dungeonId);
            if (qMsgs.length > 0) {
              room.overland.overlandLog.push(...qMsgs);
              bountyNotes.push(...qMsgs);
            }
            if (bDungeonMsgs.length > 0) {
              room.overland.overlandLog.push(...bDungeonMsgs);
              bountyNotes.push(...bDungeonMsgs);
            }
            room.lastVictorySummary = {
              id: uid('vic'),
              encounterTitle: `${loc?.name ?? 'Dungeon'} Boss Conquered!`,
              finalBlowHeroName: finalBlow.heroName,
              finalBlowEnemyName: finalBlow.enemyName,
              goldGained: goldGain,
              xpGained: xpGain,
              bountyNotes,
              heroes: heroSummaries,
              hasLootDraft: false,
            };
            const allCleared = SUN_CROWN_SHARDS.every((s) => room.overland!.dungeons[s.dungeonId]?.cleared);
            if (allCleared) {
              room.phase = 'VICTORY';
              appendLog(room, {
                id: uid('evt'),
                timestamp: Date.now(),
                round: room.room.round,
                actorName: 'AI Game Master',
                actorSide: 'GM',
                summary: 'REALM CONQUERED! All six Sun-Crown Shards have been relit and the Sun-Crown is reforged!',
              });
            } else {
              room.phase = 'OVERLAND';
              room.dungeon = null;
              room.enemies = [];
              room.overland.pendingCombatReturnPhase = 'OVERLAND';
              room.overland.overlandLog.push(`Conquered ${loc?.name ?? 'Dungeon'}!`);
            }
            saveCampaignToDisk(room);
            return true;
          }

          room.lastVictorySummary = {
            id: uid('vic'),
            encounterTitle: 'Dungeon Boss Conquered!',
            finalBlowHeroName: finalBlow.heroName,
            finalBlowEnemyName: finalBlow.enemyName,
            goldGained: goldGain,
            xpGained: xpGain,
            bountyNotes,
            heroes: heroSummaries,
            hasLootDraft: false,
          };
          room.phase = 'VICTORY';
          room.dungeon.storyJournal.push(
            'The Boss falls as the dark curse lifts!'
          );
          appendLog(room, {
            id: uid('evt'),
            timestamp: Date.now(),
            round: room.room.round,
            actorName: 'AI Game Master',
            actorSide: 'GM',
            summary: 'VICTORY! The Dungeon Boss is defeated!',
          });
          return true;
        }

        let dungeonStreakMult = 1;
        if (room.mode === 'CAMPAIGN' && room.overland) {
          room.overland.expeditionStreak = Math.min(5, (room.overland.expeditionStreak ?? 0) + 1);
          const sMeta = getExpeditionStreakMeta(room.overland.expeditionStreak);
          dungeonStreakMult = sMeta.rewardMult;
          if (sMeta.epicPityBonus > 0) {
            if (!room.lootPity) room.lootPity = { epicDryCount: 0, goldDryCount: 0 };
            room.lootPity.epicDryCount += sMeta.epicPityBonus;
          }
        }
        const xpGain = 0;
        const goldGain = Math.round((30 + lvl * 6) * dungeonStreakMult);
        // Normal dungeon rooms award Gold & Loot; defeat the Dungeon Boss for a Milestone Heroic Feat!
        const heroSummaries = this.grantVictoryRewards(room, xpGain, goldGain);
        room.lastVictorySummary = {
          id: uid('vic'),
          encounterTitle: current?.name ?? room.room.name,
          finalBlowHeroName: finalBlow.heroName,
          finalBlowEnemyName: finalBlow.enemyName,
          goldGained: goldGain,
          xpGained: xpGain,
          bountyNotes,
          heroes: heroSummaries,
          hasLootDraft: true,
        };

        room.phase = 'LOOT_DRAFT';
        this.prunePermadeadHeroes(room);
        for (const h of room.heroes) {
          if (h.hp <= 0 || h.isUnconscious) {
            h.hp = 1;
            h.dyingTimer = null;
            h.isUnconscious = false;
            h.isStabilized = false;
          } else {
            h.hp = Math.min(h.maxHp, h.hp + 3);
            h.dyingTimer = null;
          }
        }
        room.pendingFateRolls = null;
        if (!room.lootPity) room.lootPity = { epicDryCount: 0, goldDryCount: 0 };
        const ownedNames = new Set<string>();
        for (const hh of room.heroes) {
          for (const it of [...hh.loot, ...(hh.backpack ?? [])]) ownedNames.add(it.name);
        }
        const lootSource = room.enemies.some((e) => e.isBoss)
          ? 'BOSS'
          : room.enemies.some((e) => Boolean(e.affix))
            ? 'ELITE'
            : 'DUNGEON';
        const currentHexRing = room.overland?.hexes[room.overland.currentHexId]?.dangerRing ?? 1;
        const dungeonFloor = room.dungeon?.megaFloor ?? 1;
        // Location-driven ICRPG loot tier: Danger Ring (1..5) + Dungeon Floor Depth (no level gating!)
        const locationLootTier = Math.max(
          lvl,
          Math.min(15, (currentHexRing - 1) * 3 + 1 + (dungeonFloor - 1) * 2)
        );
        const choicesByHeroId: Record<string, LootCard[]> = {};
        const pickedByHeroId: Record<string, string | null> = {};
        for (const h of room.heroes) {
          choicesByHeroId[h.id] = rollLootDraftChoicesForHero({
            hero: h,
            partyHeroes: room.heroes,
            partyLevel: locationLootTier,
            source: lootSource,
            ownedNames,
            pity: room.lootPity,
            count: 3,
          });
          if (h.isAiCompanion) {
            const pick = choicesByHeroId[h.id][0];
            applyLootToHero(h, { ...pick });
            pickedByHeroId[h.id] = pick.id;
          } else {
            pickedByHeroId[h.id] = null;
          }
        }
        room.lootDraft = { choicesByHeroId, pickedByHeroId };
        appendLog(room, {
          id: uid('evt'),
          timestamp: Date.now(),
          round: room.room.round,
          actorName: 'AI Game Master',
          actorSide: 'GM',
          summary: `${room.room.name} cleared! Heroes catch their breath (+3 HP) and open the Loot Chest.`,
        });
        return true;
      }

      if (room.mode === 'SKIRMISH' || room.room.roomIndex + 1 >= room.room.totalRooms) {
        room.phase = 'VICTORY';
        appendLog(room, {
          id: uid('evt'),
          timestamp: Date.now(),
          round: room.room.round,
          actorName: 'AI Game Master',
          actorSide: 'GM',
          summary: 'VICTORY! All foes are vanquished and the dungeon is conquered!',
        });
      }
      return true;
    }

    const allHeroesLost =
      room.heroes.length === 0 ||
      room.heroes.every((h) => h.hp <= 0 || Boolean(h.isUnconscious) || Boolean(h.isDead));
    if (allHeroesLost) {
      room.phase = 'DEFEAT';
      room.awaitingClashAck = false;
      room.pendingTablePrompt = null;
      room.pendingFateRolls = null;
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: room.room.round,
        actorName: 'AI Game Master',
        actorSide: 'GM',
        summary: 'DEFEAT! The party has fallen — surviving downed companions can be hauled back to Wick Temple (-25% rescue gold toll).',
      });
      saveCampaignToDisk(room);
      return true;
    }
    return false;
  }

  private checkOverlandDefeat(room: GameRoomState, causeSummary?: string): boolean {
    const allHeroesLost =
      room.heroes.length === 0 ||
      room.heroes.every((h) => h.hp <= 0 || Boolean(h.isUnconscious) || Boolean(h.isDead));
    if (!allHeroesLost) return false;
    room.phase = 'DEFEAT';
    room.awaitingClashAck = false;
    room.pendingTablePrompt = null;
    room.pendingFateRolls = null;
    if (room.overland) {
      room.overland.pendingEvent = null;
    }
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: 'AI Game Master',
      actorSide: 'GM',
      summary: causeSummary
        ? `DEFEAT! ${causeSummary} The party has fallen in the wilds — surviving unconscious companions can be hauled back to Wick Temple (-25% rescue gold toll).`
        : 'DEFEAT! The party has fallen in the wilds — surviving unconscious companions can be hauled back to Wick Temple (-25% rescue gold toll).',
    });
    saveCampaignToDisk(room);
    return true;
  }

  private prunePermadeadHeroes(room: GameRoomState): void {
    const deadHeroes = room.heroes.filter((h) => h.isDead);
    if (deadHeroes.length === 0) return;
    const deadIds = new Set(deadHeroes.map((h) => h.id));
    for (const dead of deadHeroes) {
      this.recordHeroPermadeath(room, dead, room.room.name || 'Battle');
    }
    const living = room.heroes.filter((h) => !h.isDead);
    if (living.length > 0) {
      room.heroes = living;
      room.partyGold = syncPartyGoldTotal(room.heroes);
      if (room.lootDraft) {
        for (const deadId of deadIds) {
          delete room.lootDraft.choicesByHeroId[deadId];
          delete room.lootDraft.pickedByHeroId[deadId];
        }
      }
    }
  }

  private reviveSurvivingDownedHeroes(room: GameRoomState, bonusHeal = 0): void {
    this.prunePermadeadHeroes(room);
    for (const h of room.heroes) {
      if (h.isDead) continue;
      if (h.hp <= 0 || h.isUnconscious || h.dyingTimer !== null) {
        h.hp = 1;
        h.dyingTimer = null;
        h.isUnconscious = false;
        h.isStabilized = false;
      } else if (bonusHeal > 0) {
        h.hp = Math.min(h.maxHp, h.hp + bonusHeal);
        h.dyingTimer = null;
      }
    }
  }

  private recordHeroPermadeath(room: GameRoomState, hero: Hero, killerName: string): void {
    if (!room.memorialHall) room.memorialHall = [];
    const memorialId = `mem_${hero.id}`;
    if (room.memorialHall.some((m) => m.id === memorialId)) {
      return;
    }
    const tier = getHeroMilestoneTier(hero);
    room.memorialHall.unshift({
      id: memorialId,
      heroName: hero.name,
      classId: hero.classId,
      level: hero.level ?? 1,
      portraitId: hero.portraitId,
      cause: killerName,
      finalDeed: `Fell to ${killerName} at Tier ${tier} (${hero.maxHp} Max HP).`,
      fallenAt: new Date().toISOString(),
    });
    this.pushChronicle(
      room,
      'DEATH',
      `${hero.name} Crossed the Veil`,
      `Fell in battle against ${killerName}. Immortalized in The Crooked Raven Memorial Hall.`
    );
    this.stampHexTrace(room, {
      kind: 'TOMBSTONE',
      title: `${hero.name} (Tier ${tier} ${hero.classId.charAt(0) + hero.classId.slice(1).toLowerCase()})`,
      epitaph: `Fell to ${killerName} on Turn ${room.overland?.turnCount ?? 1}.`,
      classId: hero.classId,
    });
    const survivors = room.heroes.filter((h) => h.id !== hero.id && !h.isDead);
    if (survivors.length > 0 && (hero.gold ?? 0) > 0) {
      survivors[0].gold = (survivors[0].gold ?? 0) + (hero.gold ?? 0);
      hero.gold = 0;
      room.partyGold = syncPartyGoldTotal(room.heroes);
    }
  }

  private processZeroHpHeroes(room: GameRoomState, killerName: string): void {
    if (room.phase !== 'COMBAT') return;
    for (const h of room.heroes) {
      if (h.isDead) {
        this.recordHeroPermadeath(room, h, killerName);
        continue;
      }
      if (h.hp > 0) continue;
      h.hp = 0;
      h.bleedRounds = 0;
      h.poisonRounds = 0;
      h.tauntingRounds = 0;
      // Preserve or roll ICRPG 1d4 Dying Timer (never wipe it to null!)
      const justDowned = h.dyingTimer === null && !h.isUnconscious;
      if (h.dyingTimer === null) {
        h.dyingTimer = 1 + Math.floor(Math.random() * 4);
      }
      h.isUnconscious = true;
      if (justDowned) {
        appendLog(room, {
          id: uid('evt'),
          timestamp: Date.now(),
          round: room.room.round,
          actorId: h.id,
          actorName: h.name,
          actorSide: 'HERO',
          vfxKind: 'DYING',
          summary: `💀 ${h.name} is DOWNED by ${killerName} — Dying Timer: ${h.dyingTimer} round${h.dyingTimer === 1 ? '' : 's'}! Heal, Pour Potion, or Stabilize (INT/WIS) before 0!`,
        });
      }
    }
  }

  rollHeroFate(
    roomCode: string,
    playerId: string,
    heroId: string
  ):
    | { ok: true; room: GameRoomState; roll: number; outcome: 'PERMADEATH' | 'SURVIVED_HALF' | 'BOON_FULL' }
    | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.pendingFateRolls) {
      return { ok: false, reason: 'No pending Fate Rolls.' };
    }
    const entry = room.pendingFateRolls.entries.find((e) => e.heroId === heroId);
    if (!entry) return { ok: false, reason: 'Hero not in Fate Roll list.' };
    if (entry.roll !== undefined) return { ok: false, reason: `${entry.heroName} already rolled.` };
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };
    if (!this.canControlHero(room, playerId, hero.id) && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: `Waiting for ${hero.name}'s player or Party Leader to roll.` };
    }

    const res = rollFateDieForHero(hero, room.pendingFateRolls.killerName);
    entry.roll = res.roll;
    entry.outcome = res.outcome;
    entry.boon = res.boon ?? null;
    entry.summary = res.summary;

    if (res.outcome === 'BOON_FULL' && res.boon) {
      this.pushChronicle(
        room,
        'BOON',
        `${hero.name} Defied Death (d12 = 12!)`,
        `Rose at full HP with the permanent Sun-Crown Boon: ${res.boon.name}!`
      );
    }
    if (res.memorial) {
      this.pushChronicle(
        room,
        'DEATH',
        `${hero.name} Crossed the Veil`,
        `Fell in battle against ${room.pendingFateRolls.killerName} (d12 = ${res.roll}). Immortalized in The Crooked Raven Memorial Hall.`
      );
      if (!room.memorialHall) room.memorialHall = [];
      room.memorialHall.unshift(res.memorial);
      this.stampHexTrace(room, {
        kind: 'TOMBSTONE',
        title: `${hero.name} (Lv ${hero.level ?? 1} ${hero.classId.charAt(0) + hero.classId.slice(1).toLowerCase()})`,
        epitaph: `Fell to ${room.pendingFateRolls.killerName} on Turn ${room.overland?.turnCount ?? 1}.`,
        classId: hero.classId,
      });
      const survivors = room.heroes.filter((h) => h.id !== hero.id && !h.isDead);
      if (survivors.length > 0 && (hero.gold ?? 0) > 0) {
        survivors[0].gold = (survivors[0].gold ?? 0) + (hero.gold ?? 0);
        hero.gold = 0;
        room.partyGold = syncPartyGoldTotal(room.heroes);
      }
    }

    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      vfxKind: res.outcome === 'PERMADEATH' ? 'DYING' : 'RECOVERY',
      summary: res.summary,
      d20Roll: res.roll,
    });
    saveCampaignToDisk(room);
    return { ok: true, room, roll: res.roll, outcome: res.outcome };
  }

  finishFateRolls(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.pendingFateRolls) {
      return { ok: false, reason: 'No pending Fate Rolls.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const allRolled = room.pendingFateRolls.entries.every((e) => e.roll !== undefined);
    if (!allRolled) {
      return { ok: false, reason: 'Every fallen hero must toss the d12 Fate Die first.' };
    }

    const context = room.pendingFateRolls.context;
    const deadHeroIds = new Set(room.heroes.filter((h) => h.isDead).map((h) => h.id));
    room.pendingFateRolls = null;
    room.heroes = room.heroes.filter((h) => !h.isDead);
    if (room.lootDraft && deadHeroIds.size > 0) {
      for (const deadId of deadHeroIds) {
        delete room.lootDraft.choicesByHeroId[deadId];
        delete room.lootDraft.pickedByHeroId[deadId];
        if (room.lootDraft.placementByHeroId) {
          delete room.lootDraft.placementByHeroId[deadId];
        }
      }
    }

    if (context === 'DEFEAT') {
      return this.recoverFromDefeat(roomCode, playerId);
    }

    // Victory context: if somehow all heroes permadied, recruit an Alderhold heir
    if (room.heroes.length === 0) {
      const hostPlayer = room.players.find((p) => p.isHost) ?? room.players[0];
      room.heroes.push(
        createHeroFromDraft(
          {
            name: `${hostPlayer?.name ?? 'Wick'}'s Heir`,
            classId: 'WARRIOR',
            portraitId: 'warrior-1',
            bonusStat1: 'STR',
            bonusStat2: 'CON',
            startingLootId: 'bulwark_buckler',
            isAiCompanion: false,
          },
          hostPlayer?.playerId ?? null
        )
      );
    }
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  resolveHeroDeathMove(
    roomCode: string,
    playerId: string,
    choice: DeathMoveChoice,
    abilityId?: string,
    targetId?: string
  ): { ok: true; room: GameRoomState; outcome: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT' || !room.pendingDeathMove) {
      return { ok: false, reason: 'No pending Death Move.' };
    }
    const pending = room.pendingDeathMove;
    const hero = room.heroes.find((h) => h.id === pending.heroId);
    if (!hero) {
      room.pendingDeathMove = null;
    room.pendingTablePrompt = null;
      return { ok: false, reason: 'Hero not found.' };
    }
    if (!this.canControlHero(room, playerId, hero.id) && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: `Waiting for ${hero.name}'s player to choose their Death Move.` };
    }

    const res = resolveDeathMove({
      hero,
      choice,
      killerName: pending.killerName,
      heroes: room.heroes,
      enemies: room.enemies,
      round: room.room.round,
      abilityId,
      targetId,
    });
    if (!res.ok) return res;

    if (res.roomTargetDelta) {
      room.room.targetNumber += res.roomTargetDelta;
    }
    if (res.memorial) {
      this.pushChronicle(
        room,
        'DEATH',
        `${hero.name} Crossed the Veil`,
        `Fell in battle against ${pending.killerName}. Immortalized in The Crooked Raven Memorial Hall.`
      );
      if (!room.memorialHall) room.memorialHall = [];
      room.memorialHall.unshift(res.memorial);
      this.stampHexTrace(room, {
        kind: 'TOMBSTONE',
        title: `${hero.name} (Lv ${hero.level ?? 1} ${hero.classId.charAt(0) + hero.classId.slice(1).toLowerCase()})`,
        epitaph: `Fell to ${pending.killerName} on Turn ${room.overland?.turnCount ?? 1}.`,
        classId: hero.classId,
      });
      // Transfer fallen hero's gold pouch to surviving party members
      const survivors = room.heroes.filter((h) => h.id !== hero.id && !h.isDead);
      if (survivors.length > 0 && (hero.gold ?? 0) > 0) {
        survivors[0].gold = (survivors[0].gold ?? 0) + (hero.gold ?? 0);
        hero.gold = 0;
        room.partyGold = syncPartyGoldTotal(room.heroes);
      }
    }

    appendLog(room, res.event);
    room.pendingDeathMove = null;
    room.pendingTablePrompt = null;
    // Check if another human hero also dropped to 0 HP on the same Zone Sweep
    this.processZeroHpHeroes(room, pending.killerName);

    if (!this.checkEncounterOutcome(room)) {
      const currentActor = room.turnOrder[room.activeTurnIndex];
      if (
        currentActor?.side === 'HERO' &&
        currentActor.id === hero.id &&
        (hero.isDead || hero.isUnconscious)
      ) {
        this.advanceTurn(room);
      }
    }
    saveCampaignToDisk(room);
    return { ok: true, room, outcome: res.outcome };
  }

  recoverFromDefeat(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'DEFEAT') {
      return { ok: false, reason: 'Party is not defeated.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    if (room.players.length > 1 && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader (Crown) can regroup the party.' };
    }

    // Remove permanently dead heroes (already immortalized in memorialHall)
    room.heroes = room.heroes.filter((h) => !h.isDead);

    // Revive unconscious survivors at 50% HP with a 25% rescue gold toll
    let totalToll = 0;
    for (const h of room.heroes) {
      h.isUnconscious = false;
      h.dyingTimer = null;
      h.bleedRounds = 0;
      h.poisonRounds = 0;
      h.webbedRounds = 0;
      h.hp = Math.min(h.maxHp, Math.max(h.hp, Math.ceil(h.maxHp * 0.5), 4));
      const toll = Math.floor((h.gold ?? 0) * 0.25);
      h.gold = Math.max(0, (h.gold ?? 0) - toll);
      totalToll += toll;
    }

    // If every hero crossed through the veil into permadeath, recruit a fresh Alderhold recruit so the campaign continues
    if (room.heroes.length === 0) {
      const hostPlayer = room.players.find((p) => p.isHost) ?? room.players[0];
      const recruit = createHeroFromDraft(
        {
          name: `${hostPlayer?.name ?? 'Wick'}'s Heir`,
          classId: 'WARRIOR',
          portraitId: 'warrior-1',
          bonusStat1: 'STR',
          bonusStat2: 'CON',
          startingLootId: 'bulwark_buckler',
          isAiCompanion: false,
        },
        hostPlayer?.playerId ?? null
      );
      room.heroes.push(recruit);
    }

    room.partyGold = syncPartyGoldTotal(room.heroes);
    room.enemies = [];
    room.pendingDeathMove = null;
    room.pendingTablePrompt = null;
    room.awaitingClashAck = false;
    room.momentum = 0;

    if (room.mode === 'CAMPAIGN' && room.overland) {
      room.dungeon = null;
      const alderhold = Object.values(room.overland.settlements).find((s) => s.isHub);
      if (alderhold) {
        room.overland.currentHexId = alderhold.hexId;
      }
      room.overland.safeTravelHexes = 2;
      room.overland.expeditionStreak = 0;
      room.overland.supplies = Math.max(room.overland.supplies ?? 0, 4);
      room.phase = 'OVERLAND';
      const note = `Dawn-Wardens dragged the fallen party back to Wick Temple (-${totalToll}g rescue toll). Survivors wake at 50% HP.`;
      room.overland.overlandLog.push(note);
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: 'AI Game Master',
        actorSide: 'GM',
        summary: note,
      });
    } else if (room.dungeon) {
      room.dungeon.currentRoomId = 'gate';
      room.phase = 'EXPLORE';
    } else {
      room.phase = 'LOBBY';
    }

    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  heroMove(
    roomCode: string,
    playerId: string,
    targetZone: PlayerZone
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Not in combat.' };
    if (room.pendingTablePrompt) return { ok: false, reason: 'Resolve the active tabletop roll first!' };
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return { ok: false, reason: 'Not a hero turn.' };
    if (!this.canControlHero(room, playerId, actor.id)) {
      return { ok: false, reason: 'Not your hero.' };
    }
    const hero = room.heroes.find((h) => h.id === actor.id)!;
    const res = moveHeroToZone(hero, targetZone, room.room.round);
    if (!res.ok) return res;
    appendLog(room, res.event);
    this.maybeAutoEndHeroTurn(room);
    return { ok: true, room };
  }

  private maybeAutoEndHeroTurn(room: GameRoomState): void {
    if (room.phase !== 'COMBAT' || room.awaitingClashAck) return;
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return;
    const hero = room.heroes.find((h) => h.id === actor.id);
    if (!hero || hero.isAiCompanion) return;
    if (hero.moveRemaining > 0 || hero.actionRemaining > 0) return;

    // Pause auto-end if the hero still has a usable Free Action (Hero Coin or Potion while hurt)
    const last = hero.lastAttempt;
    const lastAbility = last ? getHeroAllAbilities(hero).find((a) => a.id === last.abilityId) : undefined;
    const hasLivingUltTarget = Boolean(
      last &&
        lastAbility &&
        lastAbility.kind !== 'HEAL_PRAYER' &&
        (room.enemies.some((e) => e.id === last.targetId && e.hp > 0) ||
          (lastAbility.targetScope === 'ENEMY_LANE' && room.enemies.some((e) => e.hp > 0)))
    );
    const hasUsableCoin = Boolean(
      hero.heroCoins > 0 &&
        last &&
        lastAbility &&
        ((!last.isHit && !last.rerolled) || (last.isHit && !last.ultimateAdded && hasLivingUltTarget))
    );
    const hasUsablePotion = Boolean(
      (hero.potions?.length ?? 0) > 0 && !hero.potionUsedThisTurn && hero.hp < hero.maxHp
    );
    if (hasUsableCoin || hasUsablePotion) return;

    this.advanceTurn(room);
  }

  heroUseAbility(
    roomCode: string,
    playerId: string,
    abilityId: string,
    targetId?: string,
    hardPush?: boolean,
    targetChunkId?: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Not in combat.' };
    if (room.pendingTablePrompt) return { ok: false, reason: 'Resolve the active tabletop roll first!' };
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return { ok: false, reason: 'Not a hero turn.' };
    if (!this.canControlHero(room, playerId, actor.id)) {
      return { ok: false, reason: 'Not your hero.' };
    }
    const hero = room.heroes.find((h) => h.id === actor.id)!;
    const isSurge = (room.momentum ?? 0) >= 3;
    const res = resolveHeroAbility({
      hero,
      abilityId,
      targetId,
      targetChunkId,
      hardPush,
      heroes: room.heroes,
      enemies: room.enemies,
      roomTarget: room.room.targetNumber,
      round: room.room.round,
      bonusEffort: (isSurge ? 2 : 0) + ((room.overland?.campSharpenedFights ?? 0) > 0 ? 1 : 0),
      terrain: room.room.terrain,
      inTheDark: room.room.inTheDark,
      bestiaryKills: room.overland?.bestiaryKills,
      realmBlessings: getActiveRealmBlessings(room.overland),
    });
    if (!res.ok) return res;
    const comboTriggered = res.events.some(
      (e) => Boolean(e.summary && e.summary.includes('CO-OP COMBO'))
    );
    const critTriggered = res.events.some((e) => Boolean(e.isCrit));
    if (comboTriggered) {
      room.latestBark = pickSyncedBanter('COOP_COMBO', room.heroes, undefined, hero.id);
    } else if (critTriggered) {
      room.latestBark = pickSyncedBanter('NAT_20', room.heroes, undefined, hero.id);
    }
    if (isSurge) {
      room.momentum = 0;
      res.events.push({
        id: uid('evt'),
        timestamp: Date.now(),
        round: room.room.round,
        actorName: 'Dawn Surge',
        actorSide: 'GM',
        summary: 'DAWN SURGE! Party Momentum unleashes +2 Effort!',
      });
    } else if (res.events.some((e) => e.isHit)) {
      room.momentum = Math.min(3, (room.momentum ?? 0) + 1);
    }
    appendLog(room, ...res.events);
    const hasClash = res.events.some(
      (e) =>
        (e.actorSide === 'HERO' || e.actorSide === 'ENEMY') &&
        Boolean(e.targetId) &&
        e.vfxKind !== 'HEAL_PRAYER' &&
        e.vfxKind !== 'MOVE' &&
        e.vfxKind !== 'RECOVERY'
    );
    if (!this.checkEncounterOutcome(room) && hasClash) {
      room.awaitingClashAck = true;
    } else if (room.phase !== 'COMBAT') {
      room.awaitingClashAck = false;
    } else {
      this.maybeAutoEndHeroTurn(room);
    }
    return { ok: true, room };
  }

  heroRecovery(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Not in combat.' };
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return { ok: false, reason: 'Not a hero turn.' };
    if (!this.canControlHero(room, playerId, actor.id)) {
      return { ok: false, reason: 'Not your hero.' };
    }
    const hero = room.heroes.find((h) => h.id === actor.id)!;
    const res = attemptRecovery(hero, room.room.targetNumber, room.room.round);
    if (!res.ok) return res;
    appendLog(room, res.event);
    this.maybeAutoEndHeroTurn(room);
    return { ok: true, room };
  }

  heroGiveCoin(
    roomCode: string,
    playerId: string,
    fromHeroId: string,
    toHeroId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (!this.canControlHero(room, playerId, fromHeroId)) {
      return { ok: false, reason: 'You do not control that Character.' };
    }
    const fromHero = room.heroes.find((h) => h.id === fromHeroId);
    const toHero = room.heroes.find((h) => h.id === toHeroId);
    if (!fromHero || !toHero) return { ok: false, reason: 'Character not found.' };
    const res = giveHeroCoin({ fromHero, toHero, round: room.room.round });
    if (!res.ok) return res;
    appendLog(room, res.event);
    return { ok: true, room };
  }

  heroStabilizeAlly(
    roomCode: string,
    playerId: string,
    targetHeroId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Not in combat.' };
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return { ok: false, reason: 'Not a hero turn.' };
    if (!this.canControlHero(room, playerId, actor.id)) {
      return { ok: false, reason: 'Not your hero.' };
    }
    const hero = room.heroes.find((h) => h.id === actor.id)!;
    const targetAlly = room.heroes.find((h) => h.id === targetHeroId);
    if (!targetAlly) return { ok: false, reason: 'Ally not found.' };
    const res = stabilizeAllyHero({
      hero,
      targetAlly,
      roomTarget: room.room.targetNumber,
      round: room.room.round,
    });
    if (!res.ok) return res;
    appendLog(room, res.event);
    this.maybeAutoEndHeroTurn(room);
    return { ok: true, room };
  }

  heroWorkObjective(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Not in combat.' };
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return { ok: false, reason: 'Not a hero turn.' };
    if (!this.canControlHero(room, playerId, actor.id)) {
      return { ok: false, reason: 'Not your hero.' };
    }
    const hero = room.heroes.find((h) => h.id === actor.id)!;
    const res = workRoomObjective({
      hero,
      room: room.room,
      enemies: room.enemies,
      round: room.room.round,
    });
    if (!res.ok) return res;
    appendLog(room, res.event);
    this.maybeAutoEndHeroTurn(room);
    return { ok: true, room };
  }

  heroGivePotion(
    roomCode: string,
    playerId: string,
    fromHeroId: string,
    toHeroId: string,
    potionId: string
  ): { ok: true; room: GameRoomState; potionName: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (!this.canControlHero(room, playerId, fromHeroId)) {
      return { ok: false, reason: 'You do not control that Character.' };
    }
    const fromHero = room.heroes.find((h) => h.id === fromHeroId);
    const toHero = room.heroes.find((h) => h.id === toHeroId);
    if (!fromHero || !toHero) return { ok: false, reason: 'Character not found.' };
    const res = givePotionToAlly(fromHero, toHero, potionId);
    if (!res.ok) return res;
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorId: fromHero.id,
      actorName: fromHero.name,
      actorSide: 'HERO',
      targetId: toHero.id,
      summary: `🧪 ${fromHero.name} handed ${res.potionName} to ${toHero.name}.`,
    });
    if (room.mode === 'CAMPAIGN' && room.overland) {
      saveCampaignToDisk(room);
    }
    return { ok: true, room, potionName: res.potionName };
  }

  heroToggleEquipSpell(
    roomCode: string,
    playerId: string,
    heroId: string,
    abilityId: string
  ): { ok: true; room: GameRoomState; equipped: boolean; abilityName: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (room.phase === 'COMBAT') {
      return { ok: false, reason: 'Cannot swap Equipped Spells mid-combat — prepare your 10 Equipped Slots in Town, Overland, or Camp!' };
    }
    if (!this.canControlHero(room, playerId, heroId)) {
      return { ok: false, reason: 'You do not control that Character.' };
    }
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Character not found.' };
    const res = toggleHeroEquippedSpell(hero, abilityId);
    if (!res.ok) return res;
    if (room.mode === 'CAMPAIGN' && room.overland) {
      saveCampaignToDisk(room);
    }
    return { ok: true, room, equipped: res.equipped, abilityName: res.abilityName };
  }

  heroFlee(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Not in combat.' };
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return { ok: false, reason: 'Not a hero turn.' };
    if (!this.canControlHero(room, playerId, actor.id)) {
      return { ok: false, reason: 'Not your hero.' };
    }
    const hero = room.heroes.find((h) => h.id === actor.id)!;
    normalizeHeroVitals(room.heroes);
    if (hero.isDead || hero.hp <= 0 || hero.isUnconscious || hero.dyingTimer !== null) {
      return { ok: false, reason: `${hero.name} is downed and cannot flee!` };
    }
    const res = attemptFleeCombat({
      hero,
      enemies: room.enemies,
      roomTarget: room.room.targetNumber,
      round: room.room.round,
    });
    if (!res.ok) return res;
    appendLog(room, res.event);

    if (res.fled) {
      room.enemies = [];
      room.momentum = 0;
      room.awaitingClashAck = false;
      room.pendingTablePrompt = null;
      room.pendingFateRolls = null;
      this.reviveSurvivingDownedHeroes(room);
      if (room.mode === 'CAMPAIGN' && room.overland) {
        if (room.overland.pendingCombatReturnPhase === 'EXPLORE' && room.dungeon) {
          room.dungeon.currentRoomId = 'gate';
          room.phase = 'EXPLORE';
        } else {
          room.phase = 'OVERLAND';
        }
        saveCampaignToDisk(room);
      } else if (room.mode === 'DUNGEON' && room.dungeon) {
        room.dungeon.currentRoomId = 'gate';
        room.phase = 'EXPLORE';
      } else {
        room.phase = 'LOBBY';
      }
    } else {
      this.advanceTurn(room);
    }

    return { ok: true, room };
  }

  heroSpendCoin(
    roomCode: string,
    playerId: string,
    mode: 'REROLL' | 'ULTIMATE'
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Not in combat.' };
    const actor = room.turnOrder[room.activeTurnIndex];
    // Find the active hero OR (if turn already stepped while Clash Overlay is open) the player's hero who just made lastAttempt
    let hero: Hero | undefined;
    if (actor && actor.side === 'HERO' && this.canControlHero(room, playerId, actor.id)) {
      hero = room.heroes.find((h) => h.id === actor.id);
    }
    if (!hero) {
      hero = room.heroes.find(
        (h) =>
          !h.isDead &&
          (h.heroCoins ?? 0) > 0 &&
          this.canControlHero(room, playerId, h.id) &&
          Boolean(
            h.lastAttempt &&
              (mode === 'REROLL'
                ? !h.lastAttempt.isHit && !h.lastAttempt.rerolled
                : h.lastAttempt.isHit && !h.lastAttempt.ultimateAdded)
          )
      );
    }
    if (!hero) {
      return { ok: false, reason: 'No eligible Character turn or recent roll to spend a Hero Coin on.' };
    }
    const res = spendHeroCoin({
      hero,
      mode,
      enemies: room.enemies,
      heroes: room.heroes,
      roomTarget: room.room.targetNumber,
      round: room.room.round,
    });
    if (!res.ok) return res;
    if (res.event.isCrit) {
      room.latestBark = pickSyncedBanter('NAT_20', room.heroes, undefined, hero.id);
    }
    appendLog(room, res.event);
    const hasClash =
      res.event.actorSide === 'HERO' &&
      Boolean(res.event.targetId) &&
      res.event.vfxKind !== 'HEAL_PRAYER' &&
      res.event.vfxKind !== 'MOVE' &&
      res.event.vfxKind !== 'RECOVERY';
    if (!this.checkEncounterOutcome(room) && hasClash) {
      room.awaitingClashAck = true;
    } else if (room.phase !== 'COMBAT') {
      room.awaitingClashAck = false;
    } else {
      this.maybeAutoEndHeroTurn(room);
    }
    return { ok: true, room };
  }

  endHeroTurn(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Not in combat.' };
    if (room.pendingTablePrompt) return { ok: false, reason: 'Resolve the active tabletop roll first!' };
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return { ok: false, reason: 'Not a hero turn.' };
    if (!this.canControlHero(room, playerId, actor.id)) {
      return { ok: false, reason: 'Not your hero.' };
    }
    room.awaitingClashAck = false;
    this.advanceTurn(room);
    return { ok: true, room };
  }

  advanceTurn(room: GameRoomState): void {
    if (room.phase !== 'COMBAT') return;

    // Clear 1-turn OPEN Momentum on the outgoing hero
    const prevActor = room.turnOrder[room.activeTurnIndex];
    if (prevActor?.side === 'HERO') {
      const prevHero = room.heroes.find((h) => h.id === prevActor.id);
      if (prevHero) prevHero.momentumActive = false;
    }

    let safety = 0;
    while (safety < 20) {
      safety += 1;
      room.activeTurnIndex += 1;
      if (room.activeTurnIndex >= room.turnOrder.length) {
        // End of round: trigger Room Hazard if due, then increment round
        room.room.round += 1;
        this.applyRoomHazard(room);
        if (this.checkEncounterOutcome(room)) return;
        room.turnOrder = buildTurnOrder(room);
        room.activeTurnIndex = 0;
      }

      const actor = room.turnOrder[room.activeTurnIndex];
      if (!actor) return;

      if (actor.side === 'ENEMY') {
        const enemy = room.enemies.find((e) => e.id === actor.id);
        if (!enemy || enemy.hp <= 0) continue; // skip defeated enemy
        return; // stop here so server can pace the enemy AI turn
      }

      const hero = room.heroes.find((h) => h.id === actor.id);
      if (!hero) continue;
      if (hero.hp <= 0) {
        if ((hero.dyingTimer ?? 0) > 0) {
          // Authentic Tabletop: human-controlled dying heroes physically click to roll their own Dying d20!
          if (!hero.isAiCompanion && !hero.isStabilized && hero.ownerPlayerId) {
            const now = Date.now();
            room.pendingTablePrompt = {
              id: uid('prm'),
              kind: 'ROLL_DYING',
              heroId: hero.id,
              heroName: hero.name,
              ownerPlayerId: hero.ownerPlayerId,
              actorName: 'Dying Check',
              statLabel: 'DYING (Nat 20 = Rise at 1 HP!)',
              statBonus: 0,
              targetNumber: 20,
              createdAt: now,
              expiresAt: now + 20_000,
            };
            return;
          }
          const evt = tickDyingHero(hero, room.room.round);
          appendLog(room, evt);
          if (hero.isDead) {
            this.recordHeroPermadeath(room, hero, room.room.name);
          }
          if (this.checkEncounterOutcome(room)) return;
          if (hero.hp > 0) {
            this.prepareActiveHeroTurn(room);
            return;
          }
        }
        continue;
      }

      this.prepareActiveHeroTurn(room);
      return;
    }
  }

  private applyRoomHazard(room: GameRoomState): void {
    // Tick ICRPG Master Edition visible d4 Room Timer (AC-bypassing Room Target Save on 0)
    const timer = room.room.roomTimer;
    const livingHumans = room.heroes.filter((h) => !h.isDead && h.hp > 0 && !h.isAiCompanion && Boolean(h.ownerPlayerId));
    if (timer && timer.roundsLeft <= 1 && livingHumans.length > 0) {
      // Auto-resolve AI companions now, then prompt each human hero to click & roll their own Room Save!
      const aiHeroes = room.heroes.filter((h) => h.isAiCompanion);
      const savedThreat = {
        stat: timer.threatSaveStat,
        damage: timer.threatDamage,
        threatName: timer.threatName,
        threatIcon: timer.threatIcon,
      };
      const timerEvt = tickRoomTimerEndOfRound({
        room: room.room,
        heroes: aiHeroes,
        round: room.room.round,
      });
      if (timerEvt && aiHeroes.length > 0) {
        appendLog(room, timerEvt);
        this.processZeroHpHeroes(room, savedThreat.threatName);
      }
      const first = livingHumans[0];
      const rest = livingHumans.slice(1).map((h) => ({
        heroId: h.id,
        stat: savedThreat.stat,
        damage: savedThreat.damage,
        threatName: savedThreat.threatName,
        threatIcon: savedThreat.threatIcon,
      }));
      const baseMod =
        savedThreat.stat === 'DEFENSE'
          ? Math.min(10, Math.max(0, getEffectiveAC(first, room.heroes, room.room.terrain) - 10))
          : getHeroStat(first, savedThreat.stat);
      const statBonus = baseMod + getHeroMasteryInfo(first).saveBonus;
      const now = Date.now();
      room.pendingTablePrompt = {
        id: uid('prm'),
        kind: 'ROLL_ROOM_SAVE',
        heroId: first.id,
        heroName: first.name,
        ownerPlayerId: first.ownerPlayerId!,
        actorName: `${savedThreat.threatIcon} ${savedThreat.threatName}`,
        statLabel: savedThreat.stat,
        statBonus,
        targetNumber: room.room.targetNumber,
        incomingDamage: savedThreat.damage,
        roomSaveQueue: rest,
        createdAt: now,
        expiresAt: now + 20_000,
      };
    } else {
      const timerEvt = tickRoomTimerEndOfRound({
        room: room.room,
        heroes: room.heroes,
        round: room.room.round,
      });
      if (timerEvt) {
        appendLog(room, timerEvt);
        this.processZeroHpHeroes(room, room.room.roomTimer?.threatName ?? 'Room Surge');
      }
    }

    const hz = room.room.hazard;
    if (!hz) return;
    if (room.room.round < hz.nextTriggerRound) return;
    hz.nextTriggerRound += hz.everyNRounds;

    const victims = room.heroes.filter(
      (h) => h.hp > 0 && (hz.targetZone === 'ALL_PLAYERS' || h.zone === hz.targetZone)
    );
    for (const h of victims) {
      h.hp = Math.max(0, h.hp - hz.damage);
    }
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorName: 'Room Hazard',
      actorSide: 'GM',
      targetIds: victims.map((v) => v.id),
      vfxKind: 'HAZARD',
      summary:
        victims.length > 0
          ? `${hz.name} strikes ${hz.targetZone}! Hits ${victims.map((v) => v.name).join(', ')} for ${hz.damage} damage.`
          : `${hz.name} strikes ${hz.targetZone}, but no heroes were caught there!`,
    });
    this.processZeroHpHeroes(room, hz.name);
  }

  stepAutomatedTurn(roomCode: string): { acted: boolean; room: GameRoomState | null } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { acted: false, room: null };
    if (room.pendingTablePrompt || room.awaitingClashAck) return { acted: false, room };
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor) return { acted: false, room };

    if (actor.side === 'ENEMY') {
      const enemy = room.enemies.find((e) => e.id === actor.id);
      let hasClash = false;
      if (enemy && enemy.hp > 0) {
        // Authentic Tabletop Player-Facing Active Defense:
        // Only prompt ROLL_DEFENSE when this enemy is making a direct attack against a human-controlled hero
        // (after running start-of-turn Regen/Stun/Exposed decay & Boss Telegraph wind-ups first!)
        const canPromptDefense =
          !enemy.telegraphedStrike &&
          !(enemy.intent ?? '').toLowerCase().includes('heal');
        if (canPromptDefense) {
          const validTargets = getValidHeroTargetsForEnemy(enemy.attackKind, room.heroes);
          const taunting = validTargets.find((h) => (h.tauntingRounds ?? 0) > 0);
          const chosenTarget = taunting ?? validTargets[0];
          if (chosenTarget && !chosenTarget.isAiCompanion && chosenTarget.ownerPlayerId) {
            const wasIncapacitated = (enemy.stunnedRounds ?? 0) > 0 || (enemy.frozenRounds ?? 0) > 0;
            const startEvt = tickEnemyStartOfTurn(enemy, room.room.round);
            if (startEvt) appendLog(room, startEvt);
            if (wasIncapacitated) {
              if (!this.checkEncounterOutcome(room)) this.advanceTurn(room);
              return { acted: true, room };
            }
            const telegraphEvt = tryWindUpTelegraphedStrike({
              enemy,
              heroes: room.heroes,
              round: room.room.round,
            });
            if (telegraphEvt) {
              appendLog(room, telegraphEvt);
              if (!this.checkEncounterOutcome(room)) this.advanceTurn(room);
              return { acted: true, room };
            }
            const ac = getEffectiveAC(
              chosenTarget,
              room.heroes,
              room.room.terrain,
              getActiveRealmBlessings(room.overland)
            );
            const defenseMod = Math.min(10, Math.max(0, ac - 10));
            const enemyAtkExtra = Math.max(0, Math.min(4, Math.floor((enemy.attackBonus ?? 0) / 2)));
            const brokenSunder = Boolean(enemy.chunks?.some((c) => c.destroyed && c.effect === 'SUNDER_CLAW'));
            const defenseTn = Math.min(20, Math.max(10, room.room.targetNumber + enemyAtkExtra - (brokenSunder ? 2 : 0)));
            const now = Date.now();
            room.pendingTablePrompt = {
              id: uid('prm'),
              kind: 'ROLL_DEFENSE',
              heroId: chosenTarget.id,
              heroName: chosenTarget.name,
              ownerPlayerId: chosenTarget.ownerPlayerId,
              actorName: enemy.name,
              actorId: enemy.id,
              statLabel: 'DEFENSE',
              statBonus: defenseMod,
              targetNumber: defenseTn,
              enemyAttackData: { enemyId: enemy.id },
              createdAt: now,
              expiresAt: now + 20_000,
            };
            return { acted: true, room };
          }
        }

        const events = runEnemyAiTurn({
          enemy,
          heroes: room.heroes,
          allEnemies: room.enemies,
          round: room.room.round,
          terrain: room.room.terrain,
          realmBlessings: getActiveRealmBlessings(room.overland),
        });
        appendLog(room, ...events);
        if (events.some((e) => e.snuffedTorch) && room.overland && (room.overland.supplies ?? 0) > 0) {
          room.overland.supplies = Math.max(0, (room.overland.supplies ?? 0) - 1);
          if (room.overland.supplies === 0) {
            room.room.inTheDark = true;
          }
        }
        this.processZeroHpHeroes(room, enemy.name);
        hasClash = events.some(
          (e) =>
            (e.actorSide === 'HERO' || e.actorSide === 'ENEMY') &&
            Boolean(e.targetId) &&
            e.vfxKind !== 'HEAL_PRAYER' &&
            e.vfxKind !== 'MOVE' &&
            e.vfxKind !== 'RECOVERY'
        );
      }
      if (!this.checkEncounterOutcome(room)) {
        this.advanceTurn(room);
        if (hasClash) room.awaitingClashAck = true;
      } else {
        room.awaitingClashAck = false;
      }
      return { acted: true, room };
    }

    const hero = room.heroes.find((h) => h.id === actor.id);
    if (!hero || hero.hp <= 0 || hero.isDead) {
      // Never stall combat if an automated/downed hero is at activeTurnIndex!
      if (!this.checkEncounterOutcome(room)) {
        this.advanceTurn(room);
      }
      return { acted: true, room };
    }
    if (hero.isAiCompanion) {
      const events = runCompanionAiTurn({
        hero,
        heroes: room.heroes,
        enemies: room.enemies,
        roomTarget: room.room.targetNumber,
        round: room.room.round,
        terrain: room.room.terrain,
        inTheDark: room.room.inTheDark,
        bestiaryKills: room.overland?.bestiaryKills,
        realmBlessings: getActiveRealmBlessings(room.overland),
      });
      appendLog(room, ...events);
      const hasClash = events.some(
        (e) =>
          (e.actorSide === 'HERO' || e.actorSide === 'ENEMY') &&
          Boolean(e.targetId) &&
          e.vfxKind !== 'HEAL_PRAYER' &&
          e.vfxKind !== 'MOVE' &&
          e.vfxKind !== 'RECOVERY'
      );
      if (!this.checkEncounterOutcome(room)) {
        this.advanceTurn(room);
        if (hasClash) room.awaitingClashAck = true;
      } else {
        room.awaitingClashAck = false;
      }
      return { acted: true, room };
    }

    return { acted: false, room };
  }

  continueClash(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    if (!room.awaitingClashAck) {
      return { ok: true, room };
    }
    const connected = this.getConnectedHumanIds(room);
    if (connected.length > 1) {
      const isLeader = room.leaderPlayerId === playerId;
      // Allow Party Leader, attacking hero's owner, OR attacked hero's owner (on enemy clash) to continue
      const lastClash = [...room.combatLog]
        .reverse()
        .find((e) => (e.actorSide === 'HERO' || e.actorSide === 'ENEMY') && Boolean(e.targetId));
      const clashHero =
        lastClash?.actorSide === 'HERO' && lastClash.actorId
          ? room.heroes.find((h) => h.id === lastClash.actorId)
          : lastClash?.actorSide === 'ENEMY' && lastClash.targetId
            ? room.heroes.find((h) => h.id === lastClash.targetId)
            : null;
      const ownsClashHero = Boolean(clashHero && clashHero.ownerPlayerId === playerId && !clashHero.isAiCompanion);
      if (!isLeader && !ownsClashHero) {
        return { ok: false, reason: 'Waiting for the active player or Party Leader to continue.' };
      }
    }
    room.awaitingClashAck = false;
    this.maybeAutoEndHeroTurn(room);
    return { ok: true, room };
  }

  forceClearClashAck(roomCode: string): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.awaitingClashAck) return;
    room.awaitingClashAck = false;
    this.maybeAutoEndHeroTurn(room);
  }

  resolveTablePrompt(
    roomCode: string,
    playerId: string,
    promptId: string,
    choice?: 'SACRIFICE' | 'TAKE_HIT',
    isAutoTimeout = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Combat is not active.' };
    const prompt = room.pendingTablePrompt;
    if (!prompt || prompt.id !== promptId) {
      return { ok: false, reason: 'That table prompt has already resolved.' };
    }
    if (!isAutoTimeout && prompt.ownerPlayerId !== playerId && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: `Waiting for ${prompt.heroName}'s player to roll.` };
    }

    const hero = room.heroes.find((h) => h.id === prompt.heroId);
    room.pendingTablePrompt = null;

    if (!hero) {
      if (!this.checkEncounterOutcome(room)) this.advanceTurn(room);
      return { ok: true, room };
    }

    if (prompt.kind === 'ROLL_DYING') {
      const evt = tickDyingHero(hero, room.room.round);
      appendLog(room, evt);
      if (hero.isDead) {
        this.recordHeroPermadeath(room, hero, room.room.name);
      }
      if (!this.checkEncounterOutcome(room)) {
        if (hero.hp > 0) {
          this.prepareActiveHeroTurn(room);
        } else {
          this.advanceTurn(room);
        }
      }
      return { ok: true, room };
    }

    if (prompt.kind === 'ROLL_DEFENSE') {
      const enemy = room.enemies.find((e) => e.id === prompt.enemyAttackData?.enemyId);
      if (!enemy || enemy.hp <= 0) {
        if (!this.checkEncounterOutcome(room)) this.advanceTurn(room);
        return { ok: true, room };
      }
      const res = resolveEnemyAttackWithDefenseRoll({
        enemy,
        targetHero: hero,
        heroes: room.heroes,
        allEnemies: room.enemies,
        roomTarget: room.room.targetNumber,
        round: room.room.round,
        terrain: room.room.terrain,
        realmBlessings: getActiveRealmBlessings(room.overland),
        allowArmorChoice: !isAutoTimeout,
      });
      appendLog(room, res.event);
      if (res.event.snuffedTorch && room.overland && (room.overland.supplies ?? 0) > 0) {
        room.overland.supplies = Math.max(0, (room.overland.supplies ?? 0) - 1);
        if (room.overland.supplies === 0) {
          room.room.inTheDark = true;
        }
      }
      if (res.pendingArmorSacrifice) {
        const now = Date.now();
        room.pendingTablePrompt = {
          id: uid('prm'),
          kind: 'SACRIFICE_ARMOR',
          heroId: hero.id,
          heroName: hero.name,
          ownerPlayerId: prompt.ownerPlayerId,
          actorName: enemy.name,
          actorId: enemy.id,
          statLabel: 'SACRIFICE ARMOR?',
          statBonus: 0,
          targetNumber: 0,
          incomingDamage: res.pendingArmorSacrifice.incomingDamage,
          armorItemName: res.pendingArmorSacrifice.armorItemName,
          armorWillDestroy: res.pendingArmorSacrifice.armorWillDestroy,
          enemyAttackData: { enemyId: enemy.id },
          createdAt: now,
          expiresAt: now + 20_000,
        };
        return { ok: true, room };
      }
      this.processZeroHpHeroes(room, enemy.name);
      if (!this.checkEncounterOutcome(room)) {
        this.advanceTurn(room);
        room.awaitingClashAck = true;
      } else {
        room.awaitingClashAck = false;
      }
      return { ok: true, room };
    }

    if (prompt.kind === 'SACRIFICE_ARMOR') {
      // Safe AFK default: TAKE_HIT so prized Gold armor is never permanently destroyed while AFK!
      const finalChoice: 'SACRIFICE' | 'TAKE_HIT' = isAutoTimeout ? 'TAKE_HIT' : (choice ?? 'TAKE_HIT');
      const evt = resolveArmorSacrificeChoice({
        hero,
        choice: finalChoice,
        incomingDamage: prompt.incomingDamage ?? 1,
        attackerName: prompt.actorName,
        round: room.room.round,
      });
      appendLog(room, evt);
      this.processZeroHpHeroes(room, prompt.actorName);
      if (!this.checkEncounterOutcome(room)) {
        this.advanceTurn(room);
      }
      return { ok: true, room };
    }

    if (prompt.kind === 'ROLL_ROOM_SAVE') {
      const d20 = rollDie(20);
      if (d20 === 20) hero.nat20Count = (hero.nat20Count ?? 0) + 1;
      const total = d20 + prompt.statBonus;
      const tn = prompt.targetNumber;
      const saved = d20 === 20 || (d20 !== 1 && total >= tn);
      const dmg = prompt.incomingDamage ?? 5;
      let sanityTag = '';
      if (!saved) {
        hero.hp = Math.max(0, hero.hp - dmg);
        if (hero.hp === 0 && hero.dyingTimer === null) {
          hero.dyingTimer = rollDie(4);
        }
        if (room.room.terrain === 'WITCHMOOR' || prompt.statLabel === 'WIS') {
          const s = applySanityDamage(hero, 1);
          sanityTag = ` [🧠 Sanity ${s.sanity}/10]`;
        }
      }
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: room.room.round,
        actorId: hero.id,
        actorName: prompt.actorName,
        actorSide: 'GM',
        targetId: hero.id,
        vfxKind: 'HAZARD',
        d20Roll: d20,
        statBonus: prompt.statBonus,
        targetNumber: tn,
        isHit: saved,
        summary: saved
          ? `🛡️ ${hero.name} SAVED vs ${prompt.actorName} (${prompt.statLabel} ${total} vs TN ${tn})!`
          : `⚠️ ${hero.name} FAILED ${prompt.statLabel} Save vs ${prompt.actorName} (${total} vs TN ${tn}) — −${dmg} HP${sanityTag}${hero.hp === 0 ? ' [DOWN!]' : ''}!`,
      });
      this.processZeroHpHeroes(room, prompt.actorName);
      if (this.checkEncounterOutcome(room)) return { ok: true, room };

      const queue = prompt.roomSaveQueue ?? [];
      while (queue.length > 0) {
        const nextEntry = queue.shift()!;
        const nextHero = room.heroes.find((h) => h.id === nextEntry.heroId && !h.isDead && h.hp > 0);
        if (nextHero && nextHero.ownerPlayerId) {
          const baseMod =
            nextEntry.stat === 'DEFENSE'
              ? Math.min(10, Math.max(0, getEffectiveAC(nextHero, room.heroes, room.room.terrain) - 10))
              : getHeroStat(nextHero, nextEntry.stat);
          const now = Date.now();
          room.pendingTablePrompt = {
            id: uid('prm'),
            kind: 'ROLL_ROOM_SAVE',
            heroId: nextHero.id,
            heroName: nextHero.name,
            ownerPlayerId: nextHero.ownerPlayerId,
            actorName: `${nextEntry.threatIcon} ${nextEntry.threatName}`,
            statLabel: nextEntry.stat,
            statBonus: baseMod + getHeroMasteryInfo(nextHero).saveBonus,
            targetNumber: room.room.targetNumber,
            incomingDamage: nextEntry.damage,
            roomSaveQueue: queue,
            createdAt: now,
            expiresAt: now + 20_000,
          };
          return { ok: true, room };
        }
      }
      return { ok: true, room };
    }

    if (!this.checkEncounterOutcome(room)) this.advanceTurn(room);
    return { ok: true, room };
  }

  autoResolveExpiredPrompt(roomCode: string): void {
    const room = this.getRoom(roomCode);
    if (!room || !room.pendingTablePrompt) return;
    this.resolveTablePrompt(roomCode, room.pendingTablePrompt.ownerPlayerId, room.pendingTablePrompt.id, undefined, true);
  }

  tossHeroCoin(
    roomCode: string,
    playerId: string,
    donorHeroId: string,
    targetHeroId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Combat is not active.' };
    if (!this.canControlHero(room, playerId, donorHeroId)) {
      return { ok: false, reason: 'You do not control that hero.' };
    }
    const donorHero = room.heroes.find((h) => h.id === donorHeroId);
    const targetHero = room.heroes.find((h) => h.id === targetHeroId);
    if (!donorHero || !targetHero) return { ok: false, reason: 'Hero not found.' };
    const res = tossHeroCoinForAlly({
      donorHero,
      targetHero,
      heroes: room.heroes,
      enemies: room.enemies,
      roomTarget: room.room.targetNumber,
      round: room.room.round,
    });
    if (!res.ok) return res;
    appendLog(room, res.event);
    this.checkEncounterOutcome(room);
    return { ok: true, room };
  }

  pickLoot(
    roomCode: string,
    playerId: string,
    heroId: string,
    lootId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'LOOT_DRAFT' || !room.lootDraft) {
      return { ok: false, reason: 'Not in loot draft.' };
    }
    if (!this.canControlHero(room, playerId, heroId)) {
      return { ok: false, reason: 'Not your hero.' };
    }
    if (room.lootDraft.pickedByHeroId[heroId]) {
      return { ok: false, reason: 'Already picked loot for this hero.' };
    }
    const choices = room.lootDraft.choicesByHeroId[heroId] ?? [];
    const card = choices.find((c) => c.id === lootId);
    if (!card) return { ok: false, reason: 'Invalid loot choice.' };

    const hero = room.heroes.find((h) => h.id === heroId)!;
    const slots = getHeroSlotUsage(hero);
    const canEquipDirectly =
      slots.equippedUsed < slots.equippedMax &&
      hero.loot.filter((i) => i.slot === card.slot).length < (card.slot === 'TRINKET' ? 2 : 1);
    if (!canEquipDirectly && slots.carriedUsed >= slots.carriedMax) {
      // Strict 10 Carried cap without Loot Draft dead-ends: auto-salvage overflow pick into Cinder Dust!
      const sal = this.salvageLootDraftPick(roomCode, playerId, heroId, lootId);
      if (!sal.ok) return sal;
      return { ok: true, room: sal.room };
    }
    const placement = applyLootToHero(hero, { ...card }, card.slot === 'WEAPON');
    room.lootDraft.pickedByHeroId[heroId] = card.id;
    if (!room.lootDraft.placementByHeroId) {
      room.lootDraft.placementByHeroId = {};
    }
    room.lootDraft.placementByHeroId[heroId] = placement;

    // Keep the Loot Chest open even after the final hero picks so everyone can admire their loot!
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  salvageLootDraftPick(
    roomCode: string,
    playerId: string,
    heroId: string,
    lootId: string
  ): { ok: true; room: GameRoomState; summary: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'LOOT_DRAFT' || !room.lootDraft) {
      return { ok: false, reason: 'Not in loot draft.' };
    }
    if (!this.canControlHero(room, playerId, heroId)) {
      return { ok: false, reason: 'Not your hero.' };
    }
    if (room.lootDraft.pickedByHeroId[heroId]) {
      return { ok: false, reason: 'Already claimed loot for this hero.' };
    }
    const choices = room.lootDraft.choicesByHeroId[heroId] ?? [];
    const card = choices.find((c) => c.id === lootId);
    if (!card) return { ok: false, reason: 'Invalid loot choice.' };

    const hero = room.heroes.find((h) => h.id === heroId)!;
    const { dust, gold } = getSalvageYield(card);
    hero.cinderDust = (hero.cinderDust ?? 0) + dust;
    hero.gold = (hero.gold ?? 0) + gold;
    room.partyGold = syncPartyGoldTotal(room.heroes);
    room.lootDraft.pickedByHeroId[heroId] = card.id;
    if (!room.lootDraft.placementByHeroId) room.lootDraft.placementByHeroId = {};
    room.lootDraft.placementByHeroId[heroId] = 'SALVAGED';

    const summary = `${hero.name} salvaged ${card.name} for +${dust} Cinder Dust & +${gold}g!`;
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorName: hero.name,
      actorSide: 'HERO',
      summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room, summary };
  }

  finishLootDraft(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'LOOT_DRAFT' || !room.lootDraft) {
      return { ok: false, reason: 'Not in loot draft.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const allPicked = room.heroes.every((h) => room.lootDraft!.pickedByHeroId[h.id] !== null);
    if (!allPicked) {
      return { ok: false, reason: 'Every hero must choose a Loot Card before continuing.' };
    }
    if (room.players.length > 1 && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader (Crown) can continue after everyone has looted.' };
    }

    room.lootDraft = null;
    if ((room.mode === 'DUNGEON' || room.mode === 'CAMPAIGN') && room.dungeon) {
      room.phase = 'EXPLORE';
      room.enemies = [];
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: 'AI Game Master',
        actorSide: 'GM',
        summary: 'Loot claimed! Choose your next chamber on the floorplan.',
      });
      saveCampaignToDisk(room);
    } else {
      const nextIdx = room.room.roomIndex + 1;
      const enc = buildRoomEncounter(nextIdx, room.room.totalRooms, room.heroes.length);
      room.room = enc.room;
      room.enemies = enc.enemies;
      room.phase = 'COMBAT';
      room.lastVictorySummary = null;
      room.pendingTablePrompt = null;
      room.awaitingClashAck = false;
      room.turnOrder = buildTurnOrder(room);
      room.activeTurnIndex = 0;
      this.prepareActiveHeroTurn(room);
    }

    return { ok: true, room };
  }

  moveToDungeonRoom(
    roomCode: string,
    playerId: string,
    targetRoomId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'EXPLORE' || !room.dungeon) {
      return { ok: false, reason: 'Not exploring the dungeon.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const check = canMoveToDungeonRoom(room.dungeon, targetRoomId);
    if (!check.ok) return check;

    const target = room.dungeon.rooms[targetRoomId];
    if (!bypassVote && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader (Crown) can navigate dungeon rooms.' };
    }
    room.activeVote = null;

    const firstVisit = !target.visited;
    room.dungeon.currentRoomId = targetRoomId;
    target.visited = true;

    if (firstVisit) {
      room.dungeon.storyJournal.push(`Entered ${target.name}: ${target.description}`);
      // Burn 1 Torch/Supply every 2 newly explored dungeon chambers
      if (room.overland && (room.overland.supplies ?? 0) > 0) {
        const visitedCount = Object.values(room.dungeon.rooms).filter((r) => r.visited).length;
        if (visitedCount > 1 && visitedCount % 2 === 0) {
          room.overland.supplies = Math.max(0, (room.overland.supplies ?? 0) - 1);
          if (room.overland.supplies === 0) {
            room.dungeon.storyJournal.push('🕯 Pitch Darkness! Your last torch gutters out (-2 Atk in combat until restocked in Town).');
          } else if (room.overland.supplies === 1) {
            room.dungeon.storyJournal.push('🕯 Low Torchlight: only 1 Torch & Ration Pack left!');
          }
        }
      }
    }

    if ((target.kind === 'COMBAT' || target.kind === 'BOSS') && !target.cleared) {
      const partyLevel = getAveragePartyLevel(room.heroes);
      const gearScore = getAverageGearScore(room.heroes);
      const livingSize = Math.max(1, room.heroes.filter((h) => !h.isDead).length);
      const enc = buildEncounterForDungeonRoom(
        targetRoomId,
        livingSize,
        room.dungeon,
        partyLevel,
        gearScore
      );
      room.room = enc.room;
      room.enemies = enc.enemies;
      if (room.overland) room.overland.pendingCombatReturnPhase = 'EXPLORE';
      this.applyCombatEnvironment(room);
      room.phase = 'COMBAT';
      room.lastVictorySummary = null;
      room.pendingTablePrompt = null;
      room.awaitingClashAck = false;
      room.turnOrder = buildTurnOrder(room);
      room.activeTurnIndex = 0;
      this.prepareActiveHeroTurn(room);
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: 'AI Game Master',
        actorSide: 'GM',
        summary: `Ambush in ${target.name} (Room Target ${enc.room.targetNumber})! ${target.subtitle}`,
      });
    } else {
      room.room = {
        roomIndex: target.backdropIndex,
        totalRooms: 7,
        name: target.name,
        subtitle: target.subtitle,
        targetNumber: target.targetNumber,
        round: 1,
        hazard: null,
      };
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: 'AI Game Master',
        actorSide: 'GM',
        summary: `Moved to ${target.name}.`,
      });
    }

    return { ok: true, room };
  }

  chooseDungeonOption(
    roomCode: string,
    playerId: string,
    choiceId: string,
    actorHeroId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'EXPLORE' || !room.dungeon) {
      return { ok: false, reason: 'Not exploring the dungeon.' };
    }
    if (!bypassVote && !this.canControlHero(room, playerId, actorHeroId)) {
      return { ok: false, reason: 'You do not control that hero.' };
    }
    if (!bypassVote) {
      const curRoom = room.dungeon.rooms[room.dungeon.currentRoomId];
      const choiceObj = curRoom?.choices.find((c) => c.id === choiceId);
      const voteRes = this.submitPartyVote(
        room,
        playerId,
        'DUNGEON_CHOICE',
        `${choiceId}::${actorHeroId}`,
        choiceObj?.label ?? 'Dungeon Choice'
      );
      if (voteRes === 'VOTED') return { ok: true, room };
    } else {
      room.activeVote = null;
    }
    const res = resolveRoomChoice({
      dungeon: room.dungeon,
      heroes: room.heroes,
      choiceId,
      actorHeroId,
    });
    if (!res.ok) return res;
    appendLog(room, res.event);
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  overlandMoveHex(
    roomCode: string,
    playerId: string,
    targetHexId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'OVERLAND' || !room.overland) {
      return { ok: false, reason: 'Not on the overland map.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const targetHex = room.overland.hexes[targetHexId];
    if (!targetHex) return { ok: false, reason: 'Invalid hex.' };
    if (!bypassVote && !this.isPartyLeader(room, playerId)) {
      const sName = targetHex.settlementId ? room.overland.settlements[targetHex.settlementId]?.name : null;
      const dName = targetHex.dungeonId ? room.overland.dungeons[targetHex.dungeonId]?.name : null;
      const label = sName ?? dName ?? targetHex.terrain;
      const p = room.players.find((pl) => pl.playerId === playerId);
      room.overland.mapPing = {
        hexId: targetHexId,
        playerName: p?.name ?? 'Teammate',
        label,
        timestamp: Date.now(),
      };
      return { ok: true, room };
    }
    room.activeVote = null;
    room.overland.mapPing = null;
    const prevHex = room.overland.hexes[room.overland.currentHexId];
    const prevRegion = prevHex ? getRegionForHex(prevHex.col, prevHex.row) : null;
    const res = movePartyToHex({
      overland: room.overland,
      targetHexId,
      heroes: room.heroes,
    });
    if (!res.ok) return res;

    const nextRegion = getRegionForHex(targetHex.col, targetHex.row);
    if (prevRegion && nextRegion !== prevRegion) {
      room.latestBark = pickSyncedBanter('REGION_ENTER', room.heroes, nextRegion);
    }

    appendLog(room, res.event);
    if (res.goldGain > 0) {
      this.grantVictoryRewards(room, 0, res.goldGain);
    }
    if (this.checkOverlandDefeat(room, res.event.summary)) {
      return { ok: true, room };
    }
    if (res.event.actorName === 'Buried Treasure' && Math.random() < 0.5) {
      this.triggerPathDiscovery(room, 'Buried Treasure');
    }

    if (res.ambush) {
      room.overland.pendingCombatReturnPhase = 'OVERLAND';
      room.room = {
        roomIndex: 0,
        totalRooms: 1,
        name: res.ambush.title,
        subtitle: 'Overland Hex Encounter',
        targetNumber: res.ambush.targetNumber,
        round: 1,
        hazard: null,
      };
      room.enemies = res.ambush.enemies;
      this.applyCombatEnvironment(room, targetHex.terrain);
      room.phase = 'COMBAT';
      room.lastVictorySummary = null;
      room.pendingTablePrompt = null;
      room.awaitingClashAck = false;
      room.turnOrder = buildTurnOrder(room);
      room.activeTurnIndex = 0;
      this.applyPathMasteryCombatStart(room);
      this.prepareActiveHeroTurn(room);
    }

    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  overlandEnterTown(
    roomCode: string,
    playerId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'OVERLAND' || !room.overland) {
      return { ok: false, reason: 'Not on the overland map.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const hex = room.overland.hexes[room.overland.currentHexId];
    const isRaven = room.overland.currentHexId === room.overland.crookedRavenHexId;
    if (!isRaven && !hex?.settlementId) return { ok: false, reason: 'No settlement on this hex.' };
    if (!bypassVote && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader (Crown) can lead the party into town.' };
    }
    room.activeVote = null;
    const banked = bankExpeditionStreakAtTown(room.overland, room.heroes);
    if (banked) {
      room.partyGold = syncPartyGoldTotal(room.heroes);
      room.overland.overlandLog.push(banked.summary);
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: 'Safe Extraction',
        actorSide: 'GM',
        summary: banked.summary,
      });
    }
    if (isRaven) {
      room.overland.crookedRavenDiscovered = true;
      room.overland.inCrookedRaven = true;
      room.overland.activeSettlementId = null;
      unlockCodex(room.overland, 'history_dawnwatch');
      unlockCodex(room.overland, 'ghost_stefan');
      unlockCodex(room.overland, 'ghost_banjo_liblo');
      room.phase = 'TOWN';
      saveCampaignToDisk(room);
      return { ok: true, room };
    }
    room.overland.inCrookedRaven = false;
    room.overland.activeSettlementId = hex.settlementId!;
    room.phase = 'TOWN';
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  overlandLeaveTown(
    roomCode: string,
    playerId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN' || !room.overland) {
      return { ok: false, reason: 'Not in town.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    if (!bypassVote && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader (Crown) can lead the party out of town.' };
    }
    room.activeVote = null;
    room.overland.activeSettlementId = null;
    room.overland.inCrookedRaven = false;
    room.phase = 'OVERLAND';
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  overlandResolveEvent(
    roomCode: string,
    playerId: string,
    choiceId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'OVERLAND' || !room.overland) {
      return { ok: false, reason: 'Not on the overland map.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    if (!bypassVote && room.overland.pendingEvent && !room.overland.pendingEvent.resolved) {
      const choiceObj = room.overland.pendingEvent.choices?.find((c) => c.id === choiceId);
      const voteRes = this.submitPartyVote(
        room,
        playerId,
        'OVERLAND_EVENT_CHOICE',
        choiceId,
        choiceObj?.label ?? choiceId
      );
      if (voteRes === 'VOTED') return { ok: true, room };
    } else {
      room.activeVote = null;
    }
    const prevTotal = syncPartyGoldTotal(room.heroes);
    const res = resolveOverlandChoice({
      overland: room.overland,
      choiceId,
      heroes: room.heroes,
      partyGold: prevTotal,
      partyLevel: getAveragePartyLevel(room.heroes),
    });
    if (!res.ok) return res;
    const goldDelta = res.newGold - prevTotal;
    if (goldDelta > 0) {
      splitGoldAcrossParty(room.heroes, goldDelta);
    } else if (goldDelta < 0) {
      const payer = room.heroes.find((h) => h.ownerPlayerId === playerId) ?? room.heroes[0] ?? null;
      chargePartyServiceGold(room.heroes, payer, Math.abs(goldDelta));
    }
    room.partyGold = syncPartyGoldTotal(room.heroes);
    // Overland events award Gold, Loot & Lore (Milestones come from Bosses, Dungeons & Bounties!)
    if (this.checkOverlandDefeat(room, res.outcomeText)) {
      return { ok: true, room };
    }
    if (res.discoveredPathItem) {
      const discoverer =
        room.heroes.find((h) => h.ownerPlayerId === playerId) ?? room.heroes[0];
      if (discoverer) {
        room.pendingPathDiscovery = {
          id: uid('pd'),
          item: res.discoveredPathItem,
          finderHeroId: discoverer.id,
          sourceLabel: 'd100 Rare Reliquary',
        };
      }
    }
    if (res.triggerCombat) {
      const hex = room.overland.hexes[room.overland.currentHexId];
      const terrain = hex?.terrain ?? 'GRASSLAND';
      const ambush = buildOverlandAmbush(
        terrain,
        getAveragePartyLevel(room.heroes),
        Math.max(1, room.heroes.filter((h) => !h.isDead).length),
        getAverageGearScore(room.heroes),
        room.overland.timeOfDay
      );
      room.overland.pendingEvent = null;
      room.overland.pendingCombatReturnPhase = 'OVERLAND';
      room.room = {
        roomIndex: 0,
        totalRooms: 1,
        name: `Failed Check Ambush: ${ambush.title}`,
        subtitle: 'Overland Skill-Check Escalation',
        targetNumber: ambush.targetNumber,
        round: 1,
        hazard: null,
      };
      room.enemies = ambush.enemies;
      this.applyCombatEnvironment(room, terrain);
      room.phase = 'COMBAT';
      room.combatLog.push({
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: 'Overland Table',
        actorSide: 'GM',
        summary: res.outcomeText,
      });
      room.turnOrder = buildTurnOrder(room);
      room.activeTurnIndex = 0;
      this.applyPathMasteryCombatStart(room);
      this.prepareActiveHeroTurn(room);
    }
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  overlandBuyMerchantItem(
    roomCode: string,
    playerId: string,
    offerId: string,
    heroId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'OVERLAND' || !room.overland) {
      return { ok: false, reason: 'Not on the overland map.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const hero = room.heroes.find((h) => h.id === heroId) ?? room.heroes[0];
    if (!hero) return { ok: false, reason: 'No hero selected.' };
    if (!this.canControlHero(room, playerId, hero.id)) {
      return { ok: false, reason: 'You can only spend gold for your own hero (or AI companions as Leader).' };
    }
    const res = buyMerchantOffer({
      overland: room.overland,
      offerId,
      hero,
      partyGold: hero.gold ?? 0,
    });
    if (!res.ok) return res;
    hero.gold = res.newGold;
    room.partyGold = syncPartyGoldTotal(room.heroes);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: res.summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  overlandDismissEvent(
    roomCode: string,
    playerId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.overland) return { ok: false, reason: 'Room not found.' };
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    if (!bypassVote && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader (Crown) can close this event.' };
    }
    room.activeVote = null;
    room.overland.pendingEvent = null;
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  overlandScout(
    roomCode: string,
    playerId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'OVERLAND' || !room.overland) {
      return { ok: false, reason: 'Not on the overland map.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const hex = room.overland.hexes[room.overland.currentHexId];
    if (!hex || hex.settlementId || hex.dungeonId) {
      return { ok: false, reason: 'You can only scout out in the wilds.' };
    }
    if (!bypassVote && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader (Crown) can scout ahead.' };
    }
    room.activeVote = null;
    const res = scoutWildHex({
      overland: room.overland,
      heroes: room.heroes,
      revealFn: (id, radius) => revealAroundHex(room.overland!, id, radius),
    });
    if (!res.ok) return res;
    // Overland events award Gold, Loot & Lore (Milestones come from Bosses, Dungeons & Bounties!)
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: 'Scout Ahead',
      actorSide: 'GM',
      summary: res.summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  overlandCamp(
    roomCode: string,
    playerId: string,
    bypassVote = false,
    campRoles?: Record<string, CampRole>
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'OVERLAND' || !room.overland) {
      return { ok: false, reason: 'Not on the overland map.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const hex = room.overland.hexes[room.overland.currentHexId];
    if (!hex || hex.settlementId || hex.dungeonId) {
      return { ok: false, reason: 'You can only make camp out in the wilds.' };
    }
    if (!bypassVote) {
      const optId = campRoles ? `CAMP::${JSON.stringify(campRoles)}` : 'CONFIRM';
      const voteRes = this.submitPartyVote(room, playerId, 'OVERLAND_CAMP', optId, 'Make Camp in the Wilds');
      if (voteRes === 'VOTED') return { ok: true, room };
    } else {
      room.activeVote = null;
    }
    const res = makeWildCamp({
      overland: room.overland,
      heroes: room.heroes,
      campRoles,
    });
    if (!res.ambushed) {
      room.latestBark = pickSyncedBanter('CAMPFIRE_REST', room.heroes);
    // Campfire rests heal, restore Sanity & grant tactical buffs (no trash XP)
    }
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: 'Wilderness Camp',
      actorSide: 'GM',
      vfxKind: res.ambushed ? undefined : 'HEAL_PRAYER',
      summary: res.summary,
    });

    if (res.ambushed) {
      const partyLevel = getAveragePartyLevel(room.heroes);
      const ambush = buildOverlandAmbush(
        hex.terrain,
        partyLevel,
        Math.max(1, room.heroes.filter((h) => !h.isDead).length),
        getAverageGearScore(room.heroes)
      );
      room.overland.pendingCombatReturnPhase = 'OVERLAND';
      room.room = {
        roomIndex: 0,
        totalRooms: 1,
        name: `Night-Watch ${ambush.title}`,
        subtitle: 'Campfire Ambush!',
        targetNumber: ambush.targetNumber,
        round: 1,
        hazard: null,
      };
      room.enemies = ambush.enemies;
      this.applyCombatEnvironment(room, hex.terrain);
      room.phase = 'COMBAT';
      room.lastVictorySummary = null;
      room.pendingTablePrompt = null;
      room.awaitingClashAck = false;
      room.turnOrder = buildTurnOrder(room);
      room.activeTurnIndex = 0;
      this.prepareActiveHeroTurn(room);
    }

    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  overlandEnterDungeon(
    roomCode: string,
    playerId: string,
    bypassVote = false,
    requestedFloor?: number
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'OVERLAND' || !room.overland) {
      return { ok: false, reason: 'Not on the overland map.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const hex = room.overland.hexes[room.overland.currentHexId];
    if (!hex?.dungeonId) return { ok: false, reason: 'No dungeon on this hex.' };
    if (!bypassVote) {
      const dName = room.overland.dungeons[hex.dungeonId]?.name ?? 'Dungeon';
      const optId = requestedFloor ? `FLOOR::${requestedFloor}` : 'CONFIRM';
      const voteRes = this.submitPartyVote(room, playerId, 'ENTER_DUNGEON', optId, `Enter ${dName}${requestedFloor ? ` (Floor ${requestedFloor})` : ''}`);
      if (voteRes === 'VOTED') return { ok: true, room };
    } else {
      room.activeVote = null;
    }
    const codexMap: Record<string, string> = {
      ashenfell: 'warden_valkor',
      mirehold: 'warden_skarr',
      frostpeak: 'warden_kragos',
      caldera: 'warden_ignis',
      mor_kael: 'history_mor_kael',
      vael_rime: 'history_vael_rime',
    };
    const unlocked = unlockCodex(room.overland, codexMap[hex.dungeonId]);
    const maxMorKael = Math.max(1, Math.min(5, room.overland.morKaelFloorUnlocked ?? 1));
    const maxVaelRime = Math.max(1, Math.min(7, room.overland.vaelRimeFloorUnlocked ?? 1));
    const chosenFloor =
      hex.dungeonId === 'vael_rime'
        ? Math.max(1, Math.min(maxVaelRime, requestedFloor ?? maxVaelRime))
        : hex.dungeonId === 'mor_kael'
          ? Math.max(1, Math.min(maxMorKael, requestedFloor ?? maxMorKael))
          : 1;
    const dungeon = buildDungeonFloorplan(hex.dungeonId, chosenFloor);
    const gate = dungeon.rooms[dungeon.currentRoomId];
    room.dungeon = dungeon;
    room.overland.pendingCombatReturnPhase = 'EXPLORE';
    room.room = {
      roomIndex: gate.backdropIndex,
      totalRooms: Object.keys(dungeon.rooms).length,
      name: gate.name,
      subtitle: gate.subtitle,
      targetNumber: gate.targetNumber,
      round: 1,
      hazard: null,
    };
    room.enemies = [];
    room.phase = 'EXPLORE';
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: 'AI Game Master',
      actorSide: 'GM',
      summary: `Entered ${dungeon.title}!${unlocked ? ` (Codex: ${unlocked.title})` : ''}`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  townAction(
    roomCode: string,
    playerId: string,
    action: 'PUB_REST' | 'TEMPLE_HEAL' | 'SHRINE_CLEANSE' | 'TEMPLE_LIFT_CURSE' | 'BUY_ITEM',
    heroId?: string,
    itemId?: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN' || !room.overland) {
      return { ok: false, reason: 'Not in a town.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    if (!bypassVote && action !== 'BUY_ITEM' && action !== 'TEMPLE_LIFT_CURSE') {
      const label =
        action === 'PUB_REST'
          ? 'Rest at Tavern (Party)'
          : action === 'TEMPLE_HEAL'
            ? 'Temple Healing (Party)'
            : 'Shrine Cleanse (Party)';
      const voteRes = this.submitPartyVote(room, playerId, 'TOWN_SERVICE', action, label);
      if (voteRes === 'VOTED') return { ok: true, room };
    } else if (action !== 'BUY_ITEM' && action !== 'TEMPLE_LIFT_CURSE') {
      room.activeVote = null;
    }

    const payerHero = room.heroes.find((h) => h.ownerPlayerId === playerId) ?? room.heroes[0] ?? null;

    if (action === 'TEMPLE_LIFT_CURSE') {
      const target = room.heroes.find((h) => h.id === heroId) ?? room.heroes.find((h) => h.darkCurse);
      if (!target || !target.darkCurse) {
        return { ok: false, reason: 'No hero carries a Werewolf or Vampire curse.' };
      }
      const charge = chargePartyServiceGold(room.heroes, payerHero, 20);
      if (!charge.ok) return { ok: false, reason: 'Temple Exorcism costs 20g total.' };
      room.partyGold = syncPartyGoldTotal(room.heroes);
      const kindName = target.darkCurse.kind === 'WEREWOLF' ? 'Werewolf' : 'Vampire';
      cureHeroDarkCurse(target);
      room.overland.overlandLog.push(
        `Dawn-Priests lift the ${kindName} curse from ${target.name} (-20g)!`
      );
      saveCampaignToDisk(room);
      return { ok: true, room };
    }

    if (action === 'PUB_REST') {
      const charge = chargePartyServiceGold(room.heroes, payerHero, 15);
      if (!charge.ok) return { ok: false, reason: 'Inn Sleep & Rest costs 15g total.' };
      room.partyGold = charge.totalRemaining;
      for (const h of room.heroes) {
        if (h.isDead) continue;
        h.hp = h.maxHp;
        h.dyingTimer = null;
        h.isUnconscious = false;
        h.tempAcBonus = 0;
        for (const ab of h.abilities) ab.cooldownRemaining = 0;
      }
      normalizeHeroVitals(room.heroes);
      const restoredSpells = restoreHeroSpells(room.heroes);
      const rechargedRelics = rechargeHeroUtilityRelics(room.heroes);
      repairHeroCrackedArmor(room.heroes);
      restorePartySanity(room.heroes);
      const sName =
        room.overland.settlements[room.overland.activeSettlementId ?? '']?.name ?? 'Local Tavern';
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: sName,
        actorSide: 'GM',
        vfxKind: 'HEAL_PRAYER',
        summary: `Party sleeps, rests & drinks at ${sName} (-15g split — Full HP${restoredSpells > 0 ? `, ✨ ${restoredSpells} Spells & Prayers Restored` : ''}${rechargedRelics > 0 ? `, 🪝 Utility Relics Recharged` : ''} & all cooldowns cleared!).`,
      });
      saveCampaignToDisk(room);
      return { ok: true, room };
    }

    if (action === 'TEMPLE_HEAL') {
      const charge = chargePartyServiceGold(room.heroes, payerHero, 20);
      if (!charge.ok) return { ok: false, reason: 'Temple Blessing costs 20g total.' };
      room.partyGold = charge.totalRemaining;
      for (const h of room.heroes) {
        if (h.isDead) continue;
        h.hp = h.maxHp;
        h.dyingTimer = null;
        h.isUnconscious = false;
      }
      normalizeHeroVitals(room.heroes);
      const cleansed = cleanseHeroAilments(room.heroes);
      const restoredSpells = restoreHeroSpells(room.heroes);
      const rechargedRelics = rechargeHeroUtilityRelics(room.heroes);
      repairHeroCrackedArmor(room.heroes);
      restorePartySanity(room.heroes);
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: 'Temple of the Dawn',
        actorSide: 'GM',
        vfxKind: 'HEAL_PRAYER',
        summary: `Dawn-Priests restore the entire party to Full HP (-20g split)${cleansed > 0 ? `, cleanse ${cleansed} Wild Ailment(s)` : ''}${restoredSpells > 0 ? `, and ✨ restore ${restoredSpells} Spells & Prayers` : ''}${rechargedRelics > 0 ? ' & recharge Utility Relics' : ''}!`,
      });
      saveCampaignToDisk(room);
      return { ok: true, room };
    }

    if (action === 'SHRINE_CLEANSE') {
      const settlement = room.overland.settlements[room.overland.activeSettlementId ?? ''];
      if (!settlement?.hasShrine) {
        return { ok: false, reason: 'This settlement has no Regional Shrine.' };
      }
      const hasAilments = room.heroes.some((h) => !h.isDead && (h.ailments?.length ?? 0) > 0);
      if (!hasAilments) {
        return { ok: false, reason: 'No party members are suffering from Wild Ailments.' };
      }
      const charge = chargePartyServiceGold(room.heroes, payerHero, 10);
      if (!charge.ok) return { ok: false, reason: 'Shrine Cleansing costs 10g total.' };
      const cleansed = cleanseHeroAilments(room.heroes);
      room.partyGold = charge.totalRemaining;
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: `${settlement.name} Shrine`,
        actorSide: 'GM',
        vfxKind: 'HEAL_PRAYER',
        summary: `The Regional Shrine at ${settlement.name} purifies ${cleansed} Wild Ailment(s) (-10g split)!`,
      });
      saveCampaignToDisk(room);
      return { ok: true, room };
    }

    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero || !itemId) return { ok: false, reason: 'Select a hero and item.' };
    if (!this.canControlHero(room, playerId, hero.id)) {
      return { ok: false, reason: 'You can only shop for your own hero (or AI companions as Leader).' };
    }
    if (itemId === 'shop_supplies_pack') {
      const blessings = getActiveRealmBlessings(room.overland);
      const maxSupplies = 8 + blessings.maxSuppliesBonus;
      const cost = Math.round(20 * blessings.economyDiscountMult);
      const curSupplies = room.overland.supplies ?? 6;
      if (curSupplies >= maxSupplies) {
        return { ok: false, reason: `Your party already carries the maximum of ${maxSupplies} Supplies.` };
      }
      if ((hero.gold ?? 0) < cost) {
        return { ok: false, reason: `Torch & Ration Pack costs ${cost}g (${hero.name} has ${hero.gold ?? 0}g).` };
      }
      hero.gold = (hero.gold ?? 0) - cost;
      room.overland.supplies = Math.min(maxSupplies, curSupplies + 4);
      room.partyGold = syncPartyGoldTotal(room.heroes);
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: hero.name,
        actorSide: 'HERO',
        summary: `🕯 ${hero.name} stocked a Torch & Ration Pack (-${cost}g)! Party Supplies: ${room.overland.supplies}/${maxSupplies}.`,
      });
      saveCampaignToDisk(room);
      return { ok: true, room };
    }
    if (itemId === 'shop_waystone_return') {
      const curWaystones = room.overland.waystones ?? 0;
      if (curWaystones >= 3) {
        return { ok: false, reason: 'Your party already carries the maximum of 3 Waystones of Return.' };
      }
      if ((hero.gold ?? 0) < 120) {
        return { ok: false, reason: `Waystone of Return costs 120g (${hero.name} has ${hero.gold ?? 0}g).` };
      }
      hero.gold = (hero.gold ?? 0) - 120;
      room.overland.waystones = curWaystones + 1;
      room.partyGold = syncPartyGoldTotal(room.heroes);
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: 1,
        actorName: hero.name,
        actorSide: 'HERO',
        summary: `✨ ${hero.name} purchased a Waystone of Return (-120g)! Party now carries ${room.overland.waystones}/3.`,
      });
      saveCampaignToDisk(room);
      return { ok: true, room };
    }
    const res = buyShopItemForHero(hero, itemId, hero.gold ?? 0);
    if (!res.ok) return res;
    hero.gold = res.newGold;
    room.partyGold = syncPartyGoldTotal(room.heroes);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: res.summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  useOverlandWaystone(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState; settlementName: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.overland) return { ok: false, reason: 'Campaign map not found.' };
    if (room.phase === 'COMBAT') {
      return { ok: false, reason: 'Waystones of Return cannot be used during Combat!' };
    }
    if (room.phase === 'EXPLORE' || room.phase === 'LOOT_DRAFT') {
      return { ok: false, reason: 'You must leave the dungeon onto the Overland map before using a Waystone of Return!' };
    }
    if (room.phase !== 'OVERLAND') {
      return { ok: false, reason: 'Waystones of Return can only be used while travelling on the Overland map.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const res = useWaystoneOfReturn(room.overland);
    if (!res.ok) return res;
    appendLog(room, res.event);
    saveCampaignToDisk(room);
    return { ok: true, room, settlementName: res.settlement.name };
  }

  overlandPayRespects(
    roomCode: string,
    playerId: string,
    traceId: string
  ): { ok: true; room: GameRoomState; heroId: string; title: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'OVERLAND' || !room.overland) {
      return { ok: false, reason: 'Not on the overland map.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const trace = (room.overland.hexTraces ?? []).find(
      (t) => t.id === traceId && t.hexId === room.overland!.currentHexId && t.kind === 'TOMBSTONE'
    );
    if (!trace) return { ok: false, reason: 'No fallen character tombstone found here.' };
    if (trace.paidRespects) {
      return { ok: false, reason: 'Your party has already paid respects at this cairn.' };
    }
    const living = room.heroes.filter((h) => !h.isDead && h.hp > 0);
    const beneficiary =
      living.find((h) => this.canControlHero(room, playerId, h.id) && h.heroCoins < 3) ??
      living.find((h) => h.heroCoins < 3) ??
      living[0];
    if (!beneficiary) return { ok: false, reason: 'No living character available.' };

    trace.paidRespects = true;
    const wasMaxed = (beneficiary.heroCoins ?? 0) >= 3;
    beneficiary.heroCoins = Math.min(3, (beneficiary.heroCoins ?? 0) + 1);
    const summary = wasMaxed
      ? `🕯 ${beneficiary.name} pays respects at ${trace.title}'s cairn (Hero Coins already maxed at 3/3).`
      : `🕯 ${beneficiary.name} pays respects at ${trace.title}'s cairn (+1 Hero Coin).`;
    room.overland.overlandLog.push(summary);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorId: beneficiary.id,
      actorName: beneficiary.name,
      actorSide: 'HERO',
      summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room, heroId: beneficiary.id, title: trace.title };
  }

  heroChoosePerk(
    roomCode: string,
    playerId: string,
    heroId: string,
    perkId: string
  ): { ok: true; room: GameRoomState; perkName: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Character not found.' };
    if (!this.canControlHero(room, playerId, hero.id) && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: `Only ${hero.name}'s player or the Party Leader can choose this perk.` };
    }
    const res = applyClassPerkToHero(hero, perkId);
    if (!res.ok) return res;
    const summary = `✨ ${hero.name} unlocked Level ${res.perk.milestoneLevel} Perk: ${res.perk.name} (${res.perk.summary})!`;
    if (room.overland) room.overland.overlandLog.push(summary);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round || 1,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room, perkName: res.perk.name };
  }

  dungeonDescendMegaFloor(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    const dId = room?.dungeon?.dungeonId;
    if (!room || room.phase !== 'EXPLORE' || !room.dungeon || (dId !== 'mor_kael' && dId !== 'vael_rime')) {
      return { ok: false, reason: 'Not exploring a multi-floor Mega-Dungeon.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    if (room.players.length > 1 && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader (Crown) can lead the descent to the next floor.' };
    }
    const maxFloors = dId === 'vael_rime' ? 7 : 5;
    const curFloor = room.dungeon.megaFloor ?? 1;
    if (curFloor >= maxFloors) return { ok: false, reason: `Already on Floor ${maxFloors} (Final Boss Vault).` };
    if (!room.dungeon.rooms.sanctum?.cleared) {
      return { ok: false, reason: 'Defeat this floor’s Boss before descending to the next floor.' };
    }
    const nextFloor = curFloor + 1;
    if (room.overland) {
      if (dId === 'vael_rime') {
        room.overland.vaelRimeFloorUnlocked = Math.max(room.overland.vaelRimeFloorUnlocked ?? 1, nextFloor);
      } else {
        room.overland.morKaelFloorUnlocked = Math.max(room.overland.morKaelFloorUnlocked ?? 1, nextFloor);
      }
    }
    for (const h of room.heroes) {
      if (h.isDead) continue;
      h.hp = Math.min(h.maxHp, Math.max(1, h.hp) + 4);
      h.dyingTimer = null;
      h.isUnconscious = false;
      h.isStabilized = false;
    }
    const nextDungeon = buildDungeonFloorplan(dId, nextFloor);
    const gate = nextDungeon.rooms[nextDungeon.currentRoomId];
    room.dungeon = nextDungeon;
    room.room = {
      roomIndex: gate.backdropIndex,
      totalRooms: Object.keys(nextDungeon.rooms).length,
      name: gate.name,
      subtitle: gate.subtitle,
      targetNumber: gate.targetNumber,
      round: 1,
      hazard: null,
    };
    const isVaelRime = dId === 'vael_rime';
    const maxMega = isVaelRime ? 7 : 5;
    const megaLabel = isVaelRime ? 'The Frostbound Citadel of Vael-Rime' : 'The Black Spire of Mor-Kael';
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: isVaelRime ? 'Frostbound Citadel' : 'The Black Spire',
      actorSide: 'GM',
      summary: `⬇ Descended to Floor ${nextFloor}/${maxMega} of ${megaLabel} (+4 HP checkpoint breather)!`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  innPlayDice(
    roomCode: string,
    playerId: string,
    ghostId: string,
    heroId: string,
    wager: number
  ): { ok: true; room: GameRoomState; diceResult: ReturnType<typeof playGhostDiceGame> extends infer R ? R extends { ok: true; diceResult: infer D } ? D : never : never } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN' || !room.overland) {
      return { ok: false, reason: 'Not in The Crooked Raven.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const hero = room.heroes.find((h) => h.id === heroId) ?? room.heroes[0];
    if (!hero) return { ok: false, reason: 'No hero selected.' };
    if (!this.canControlHero(room, playerId, hero.id)) {
      return { ok: false, reason: 'Only that hero’s owner can wager their gold.' };
    }

    const res = playGhostDiceGame({
      ghostId,
      hero,
      wager,
      partyGold: hero.gold ?? 0,
    });
    if (!res.ok) return res;
    hero.gold = res.newGold;
    room.partyGold = syncPartyGoldTotal(room.heroes);
    appendLog(room, res.event);
    saveCampaignToDisk(room);
    return { ok: true, room, diceResult: res.diceResult };
  }

  innAcceptQuest(
    roomCode: string,
    playerId: string,
    questId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN' || !room.overland) {
      return { ok: false, reason: 'Not in The Crooked Raven.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const q = (room.overland.quests ?? []).find((x) => x.id === questId);
    if (!q || q.status !== 'AVAILABLE') return { ok: false, reason: 'Quest unavailable.' };
    q.status = 'ACTIVE';
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: 'The Crooked Raven',
      actorSide: 'GM',
      summary: `Accepted Quest: "${q.title}" — ${q.description}`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  innTurnInQuest(
    roomCode: string,
    playerId: string,
    questId: string,
    heroId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN' || !room.overland) {
      return { ok: false, reason: 'Not in The Crooked Raven.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const q = (room.overland.quests ?? []).find((x) => x.id === questId);
    if (!q || q.status !== 'READY') return { ok: false, reason: 'Quest is not ready to turn in.' };
    const hero = room.heroes.find((h) => h.id === heroId) ?? room.heroes[0];
    if (!hero) return { ok: false, reason: 'No hero selected.' };

    const reward = turnInGhostQuest(q, hero);
    // Turning in a Crooked Raven Ghost Quest grants +1 Milestone Heroic Feat!
    this.grantVictoryRewards(room, 1, reward.gold);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: reward.summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  leaveDungeonToOverland(
    roomCode: string,
    playerId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.mode !== 'CAMPAIGN' || room.phase !== 'EXPLORE' || !room.dungeon || !room.overland) {
      return { ok: false, reason: 'Can only retreat from a dungeon entrance in Campaign mode.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    if (room.dungeon.currentRoomId !== 'gate') {
      return { ok: false, reason: 'Move back to the Dungeon Entrance first to retreat.' };
    }
    if (!bypassVote && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader (Crown) can retreat to the Overland Map.' };
    }
    room.activeVote = null;
    room.phase = 'OVERLAND';
    room.dungeon = null;
    room.enemies = [];
    room.overland.pendingCombatReturnPhase = 'OVERLAND';
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: 'AI Game Master',
      actorSide: 'GM',
      summary: 'The party retreats back to the Overland Realm Map.',
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  private assertCanManageHeroInventory(
    room: GameRoomState,
    playerId: string,
    heroId: string
  ): { ok: true } | { ok: false; reason: string } {
    if (!this.canControlHero(room, playerId, heroId)) {
      return { ok: false, reason: 'Not authorized to manage this hero.' };
    }
    if (room.phase === 'COMBAT') {
      const actor = room.turnOrder[room.activeTurnIndex];
      if (!actor || actor.side !== 'HERO' || actor.id !== heroId) {
        return { ok: false, reason: 'During combat, only the currently acting hero can manage gear.' };
      }
    }
    return { ok: true };
  }

  heroEquipItem(
    roomCode: string,
    playerId: string,
    heroId: string,
    backpackIndex: number
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    const auth = this.assertCanManageHeroInventory(room, playerId, heroId);
    if (!auth.ok) return auth;
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };

    const inCombat = room.phase === 'COMBAT';
    if (inCombat && hero.actionRemaining <= 0) {
      return { ok: false, reason: 'Swapping equipped gear in combat costs 1 Action.' };
    }

    const res = equipFromBackpack(hero, backpackIndex);
    if (!res.ok) return res;
    if (inCombat) hero.actionRemaining -= 1;

    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: `${hero.name} equips item from backpack${res.swappedOut ? ` (stowed ${res.swappedOut.name})` : ''}.`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  heroUnequipItem(
    roomCode: string,
    playerId: string,
    heroId: string,
    equippedIndex: number
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    const auth = this.assertCanManageHeroInventory(room, playerId, heroId);
    if (!auth.ok) return auth;
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };

    const inCombat = room.phase === 'COMBAT';
    if (inCombat && hero.actionRemaining <= 0) {
      return { ok: false, reason: 'Unequipping gear in combat costs 1 Action.' };
    }

    const res = unequipToBackpack(hero, equippedIndex);
    if (!res.ok) return res;
    if (inCombat) hero.actionRemaining -= 1;

    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: `${hero.name} moves ${res.item.name} to backpack.`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  heroGiveItem(
    roomCode: string,
    playerId: string,
    fromHeroId: string,
    toHeroId: string,
    source: 'BACKPACK' | 'EQUIPPED',
    index: number
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    const auth = this.assertCanManageHeroInventory(room, playerId, fromHeroId);
    if (!auth.ok) return auth;

    const fromHero = room.heroes.find((h) => h.id === fromHeroId);
    const toHero = room.heroes.find((h) => h.id === toHeroId);
    if (!fromHero || !toHero) return { ok: false, reason: 'Hero not found.' };

    const res = giveItemToAlly({
      fromHero,
      toHero,
      source,
      index,
      inCombat: room.phase === 'COMBAT',
    });
    if (!res.ok) return res;

    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorId: fromHero.id,
      actorName: fromHero.name,
      actorSide: 'HERO',
      summary: `${fromHero.name} passes ${res.item.name} to ${toHero.name} (${res.placement === 'EQUIPPED' ? 'Equipped' : 'Backpack'}).`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  heroUpdateProfile(
    roomCode: string,
    playerId: string,
    heroId: string,
    updates: { name?: string; portraitId?: string }
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (!this.canControlHero(room, playerId, heroId)) {
      return { ok: false, reason: 'Not authorized to customize this hero.' };
    }
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };

    const trimmedName = updates.name?.trim();
    if (trimmedName) {
      hero.name = trimmedName.slice(0, 28);
    }
    if (updates.portraitId !== undefined) {
      hero.portraitId = updates.portraitId || undefined;
    }
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  heroOptimizeLoadout(
    roomCode: string,
    playerId: string,
    heroId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (room.phase === 'COMBAT') {
      return { ok: false, reason: 'Auto-Optimize Loadout is only available outside combat.' };
    }
    if (!this.canControlHero(room, playerId, heroId)) {
      return { ok: false, reason: 'Not authorized to manage this hero.' };
    }
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };

    autoOptimizeLoadout(hero);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: `${hero.name} optimized their equipped loadout!`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  townSellItem(
    roomCode: string,
    playerId: string,
    heroId: string,
    backpackIndex: number
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN' || !room.overland) {
      return { ok: false, reason: 'Must be in a town shop to sell items.' };
    }
    if (!this.canControlHero(room, playerId, heroId)) {
      return { ok: false, reason: 'Not authorized to sell for this hero.' };
    }
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };

    const res = sellBackpackItem(hero, backpackIndex, hero.gold ?? 0);
    if (!res.ok) return res;
    hero.gold = res.newGold;
    room.partyGold = syncPartyGoldTotal(room.heroes);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: res.summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  salvageHeroBackpackItem(
    roomCode: string,
    playerId: string,
    heroId: string,
    backpackIndex: number
  ): { ok: true; room: GameRoomState; summary: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (!this.canControlHero(room, playerId, heroId)) {
      return { ok: false, reason: 'Not authorized for this hero.' };
    }
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };

    const res = salvageBackpackItem(hero, backpackIndex);
    if (!res.ok) return res;
    room.partyGold = syncPartyGoldTotal(room.heroes);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: res.summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room, summary: res.summary };
  }

  forgeTemperItem(
    roomCode: string,
    playerId: string,
    heroId: string,
    equippedIndex: number
  ): { ok: true; room: GameRoomState; summary: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN') return { ok: false, reason: 'Must be at a Town Forge to temper gear.' };
    if (!this.canControlHero(room, playerId, heroId)) return { ok: false, reason: 'Not authorized for this hero.' };
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };

    const res = temperHeroItem(hero, equippedIndex);
    if (!res.ok) return res;
    room.partyGold = syncPartyGoldTotal(room.heroes);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: res.summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room, summary: res.summary };
  }

  forgeReforgeSuffix(
    roomCode: string,
    playerId: string,
    heroId: string,
    equippedIndex: number
  ): { ok: true; room: GameRoomState; summary: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN') return { ok: false, reason: 'Must be at a Town Forge to reforge gear.' };
    if (!this.canControlHero(room, playerId, heroId)) return { ok: false, reason: 'Not authorized for this hero.' };
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };

    const res = reforgeItemSuffix(hero, equippedIndex);
    if (!res.ok) return res;
    room.partyGold = syncPartyGoldTotal(room.heroes);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: res.summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room, summary: res.summary };
  }

  forgeMasterworkInfuse(
    roomCode: string,
    playerId: string,
    heroId: string,
    equippedIndex: number,
    rider: MasterworkRider
  ): { ok: true; room: GameRoomState; summary: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN') return { ok: false, reason: 'Must be at a Town Forge for Masterwork Infusion.' };
    if (!this.canControlHero(room, playerId, heroId)) return { ok: false, reason: 'Not authorized for this hero.' };
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };

    const res = infuseMasterworkRider(hero, equippedIndex, rider);
    if (!res.ok) return res;
    room.partyGold = syncPartyGoldTotal(room.heroes);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: res.summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room, summary: res.summary };
  }

  templeCleanseScar(
    roomCode: string,
    playerId: string,
    heroId: string
  ): { ok: true; room: GameRoomState; summary: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN') return { ok: false, reason: 'Must be at a Town Temple to cleanse a Battle Scar.' };
    if (!this.canControlHero(room, playerId, heroId)) return { ok: false, reason: 'Not authorized for this hero.' };
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };
    if (!hero.scars || hero.scars.length === 0) {
      return { ok: false, reason: `${hero.name} has no Battle Scars to cleanse.` };
    }
    const cost = 50 * Math.max(1, hero.level ?? 1);
    if ((hero.gold ?? 0) < cost) {
      return { ok: false, reason: `Need ${cost}g to cleanse a Battle Scar (have ${hero.gold ?? 0}g).` };
    }
    hero.gold = (hero.gold ?? 0) - cost;
    const removed = hero.scars.pop()!;
    hero.maxHp += 1;
    hero.hp = Math.min(hero.maxHp, hero.hp + 1);
    room.partyGold = syncPartyGoldTotal(room.heroes);
    const summary = `☀ Temple priests cleansed "${removed}" from ${hero.name} (+1 Max HP restored, -${cost}g)!`;
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: hero.name,
      actorSide: 'HERO',
      summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room, summary };
  }

  innBuyGhostRound(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN' || !room.overland) {
      return { ok: false, reason: 'Must be in The Crooked Raven.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const payerHero = room.heroes.find((h) => h.ownerPlayerId === playerId) ?? room.heroes[0] ?? null;
    const charge = chargePartyServiceGold(room.heroes, payerHero, 15);
    if (!charge.ok) {
      return { ok: false, reason: 'Buying a spectral round costs 15g total.' };
    }
    room.partyGold = charge.totalRemaining;
    let gainedCoins = 0;
    let alreadyMaxed = 0;
    for (const h of room.heroes) {
      if (h.isDead) continue;
      h.hp = h.maxHp;
      h.dyingTimer = null;
      h.isUnconscious = false;
      h.bleedRounds = 0;
      h.poisonRounds = 0;
      h.webbedRounds = 0;
      if ((h.heroCoins ?? 0) < 3) {
        h.heroCoins = Math.min(3, (h.heroCoins ?? 0) + 1);
        gainedCoins += 1;
      } else {
        alreadyMaxed += 1;
      }
    }
    cleanseHeroAilments(room.heroes);
    const coinNote =
      gainedCoins === 0
        ? 'Hero Coins already maxed (3/3) for everyone'
        : alreadyMaxed > 0
          ? `+1 Hero Coin (${alreadyMaxed} already at 3/3 max)`
          : '+1 Hero Coin for every character';
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: 'The Crooked Raven',
      actorSide: 'GM',
      summary: `Xian, Stephan, Banjo, Mellion, Liblo, Stink & the whole Crooked Raven raise a glass! Full HP restored, ailments cleansed & ${coinNote} (-15g)!`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  bountyAccept(
    roomCode: string,
    playerId: string,
    bountyId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN' || !room.overland) {
      return { ok: false, reason: 'Must be in a town tavern.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const b = (room.overland.bounties ?? []).find((x) => x.id === bountyId);
    if (!b || b.status !== 'AVAILABLE') return { ok: false, reason: 'Bounty unavailable.' };
    b.status = 'ACTIVE';
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: b.settlementName,
      actorSide: 'GM',
      summary: `Accepted Bounty: "${b.title}" — ${b.description}`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  bountyTurnIn(
    roomCode: string,
    playerId: string,
    bountyId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN' || !room.overland) {
      return { ok: false, reason: 'Must be in a town tavern.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const b = (room.overland.bounties ?? []).find((x) => x.id === bountyId);
    if (!b || b.status !== 'READY') return { ok: false, reason: 'Bounty not ready to turn in.' };
    b.status = 'COMPLETED';
    // Turning in a completed Town Bounty grants +1 Milestone Heroic Feat!
    this.grantVictoryRewards(room, 1, b.rewardGold);
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  // ===== 2–4 Player Co-Op Methods =====

  private executeResolvedVote(
    roomCode: string,
    playerId: string,
    kind: VoteKind,
    chosenOption: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    if (kind === 'OVERLAND_HEX') {
      return this.overlandMoveHex(roomCode, playerId, chosenOption, true);
    }
    if (kind === 'ENTER_TOWN') {
      return this.overlandEnterTown(roomCode, playerId, true);
    }
    if (kind === 'LEAVE_TOWN') {
      return this.overlandLeaveTown(roomCode, playerId, true);
    }
    if (kind === 'ENTER_DUNGEON') {
      const floorNum = chosenOption.startsWith('FLOOR::') ? Number(chosenOption.slice(7)) : undefined;
      return this.overlandEnterDungeon(roomCode, playerId, true, Number.isFinite(floorNum) ? floorNum : undefined);
    }
    if (kind === 'ENTER_PATH_LAIR') {
      return this.overlandEnterPathLair(roomCode, playerId, true);
    }
    if (kind === 'DUNGEON_ROOM') {
      return this.moveToDungeonRoom(roomCode, playerId, chosenOption, true);
    }
    if (kind === 'OVERLAND_EVENT_CHOICE') {
      return this.overlandResolveEvent(roomCode, playerId, chosenOption, true);
    }
    if (kind === 'OVERLAND_SCOUT') {
      return this.overlandScout(roomCode, playerId, true);
    }
    if (kind === 'OVERLAND_CAMP') {
      let parsedRoles: Record<string, CampRole> | undefined;
      if (chosenOption.startsWith('CAMP::')) {
        try {
          parsedRoles = JSON.parse(chosenOption.slice(6)) as Record<string, CampRole>;
        } catch {
          parsedRoles = undefined;
        }
      }
      return this.overlandCamp(roomCode, playerId, true, parsedRoles);
    }
    if (kind === 'OVERLAND_DISMISS_EVENT') {
      return this.overlandDismissEvent(roomCode, playerId, true);
    }
    if (kind === 'DUNGEON_CHOICE') {
      const [choiceId, actorHeroId] = chosenOption.split('::');
      return this.chooseDungeonOption(roomCode, playerId, choiceId, actorHeroId ?? '', true);
    }
    if (kind === 'DUNGEON_LEAVE') {
      return this.leaveDungeonToOverland(roomCode, playerId, true);
    }
    if (kind === 'TOWN_SERVICE') {
      return this.townAction(
        roomCode,
        playerId,
        chosenOption as 'PUB_REST' | 'TEMPLE_HEAL' | 'SHRINE_CLEANSE',
        undefined,
        undefined,
        true
      );
    }
    if (kind === 'BLEAKMOOR_CLOSE_NPC') {
      return this.closeBleakmoorNpc(roomCode, playerId, true);
    }
    if (kind === 'BLEAKMOOR_REVEAL') {
      return this.morwennaRevealWitchSites(roomCode, playerId, true);
    }
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    room.activeVote = null;
    return { ok: true, room };
  }

  castActiveVote(
    roomCode: string,
    playerId: string,
    optionId?: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeVote) return { ok: false, reason: 'No active party vote.' };
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const vote = room.activeVote;
    const chosen = optionId ?? Object.values(vote.votesByPlayerId)[0];
    if (!chosen) return { ok: false, reason: 'No option selected.' };
    const label = vote.optionLabels[chosen] ?? chosen;
    const voteRes = this.submitPartyVote(room, playerId, vote.kind, chosen, label);
    if (voteRes === 'EXECUTE') {
      return this.executeResolvedVote(roomCode, playerId, vote.kind, chosen);
    }
    return { ok: true, room };
  }

  cancelActiveVote(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeVote) return { ok: false, reason: 'No active party vote.' };
    const isLeader = room.leaderPlayerId === playerId;
    const hasVoted = Boolean(room.activeVote.votesByPlayerId[playerId]);
    if (!isLeader && !hasVoted) {
      return { ok: false, reason: 'Only the Party Leader or a voter can cancel this proposal.' };
    }
    room.activeVote = null;
    return { ok: true, room };
  }

  leaderForceVote(
    roomCode: string,
    playerId: string,
    optionId?: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.activeVote) return { ok: false, reason: 'No active party vote.' };
    if (room.leaderPlayerId !== playerId) {
      return { ok: false, reason: 'Only the Party Leader can force-march a vote.' };
    }
    const vote = room.activeVote;
    const chosenOption = optionId ?? Object.values(vote.votesByPlayerId)[0];
    if (!chosenOption) return { ok: false, reason: 'No destination selected.' };
    return this.executeResolvedVote(roomCode, playerId, vote.kind, chosenOption);
  }

  claimAiHero(
    roomCode: string,
    playerId: string,
    heroId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    const player = room.players.find((p) => p.playerId === playerId);
    if (!player) return { ok: false, reason: 'Player not in room.' };
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };
    const hostOwnedCount = room.heroes.filter(
      (h) => !h.isAiCompanion && h.ownerPlayerId === hero.ownerPlayerId
    ).length;
    const isSpareHostHero =
      !hero.isAiCompanion && hero.ownerPlayerId === room.leaderPlayerId && hostOwnedCount > 1;
    if (!hero.isAiCompanion && !isSpareHostHero) {
      return { ok: false, reason: `${hero.name} is already controlled by another player.` };
    }
    hero.ownerPlayerId = playerId;
    hero.originalOwnerPlayerId = playerId;
    hero.isAiCompanion = false;
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorName: player.name,
      actorSide: 'GM',
      summary: `${player.name} joined the table and took command of ${hero.name}!`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  townRecruitHero(
    roomCode: string,
    playerId: string,
    draft: HeroDraftInput
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const ownsHero = room.heroes.some((h) => h.ownerPlayerId === playerId && !h.isAiCompanion);
    const inTown = room.phase === 'TOWN';
    if (!inTown && ownsHero) {
      return { ok: false, reason: 'Visit a Town Tavern (Wick or Sootfall) to recruit new characters.' };
    }
    const livingCount = room.heroes.filter((h) => !h.isDead).length;
    if (livingCount >= 4) {
      return { ok: false, reason: 'Party is full (4 living characters). Dismiss a character first.' };
    }
    if (inTown && ownsHero && room.players.length > 1 && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader can recruit new characters at the Tavern.' };
    }
    // Remove permadead corpses if at 4 total entries so roster stays at max 4
    if (room.heroes.length >= 4) {
      const deadIdx = room.heroes.findIndex((h) => h.isDead);
      if (deadIdx >= 0) room.heroes.splice(deadIdx, 1);
    }
    const livingPool = room.heroes.filter((h) => !h.isDead);
    const avgTier =
      livingPool.length > 0
        ? Math.floor(livingPool.reduce((s, h) => s + getHeroMilestoneTier(h), 0) / livingPool.length)
        : 0;
    const recruitTier = Math.max(0, Math.min(4, avgTier));
    const hero = createHeroFromDraft(draft, draft.isAiCompanion ? 'AI' : playerId);
    hero.originalOwnerPlayerId = draft.isAiCompanion ? undefined : playerId;
    if (recruitTier > 0) {
      hero.milestonesEarned = recruitTier;
      hero.level = recruitTier * 2;
      hero.xpToNext = recruitTier >= 4 ? 0 : recruitTier + 1;
      hero.maxHp = Math.min(40, 10 + Math.floor(recruitTier / 2) * 10);
      hero.hp = hero.maxHp;
      syncHeroSpellbook(hero);
    }
    room.heroes.push(hero);
    room.partyGold = syncPartyGoldTotal(room.heroes);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: hero.name,
      actorSide: 'HERO',
      summary: `🍺 ${hero.name} (Tier ${recruitTier} ${hero.classId}) joined the party!`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  townDismissHero(
    roomCode: string,
    playerId: string,
    heroId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'TOWN') {
      return { ok: false, reason: 'Must be at a Town Tavern to dismiss a character.' };
    }
    if (room.players.length > 1 && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader can dismiss a character.' };
    }
    const idx = room.heroes.findIndex((h) => h.id === heroId);
    if (idx < 0) return { ok: false, reason: 'Character not found.' };
    const target = room.heroes[idx];
    const remainingLiving = room.heroes.filter((h) => h.id !== heroId && !h.isDead).length;
    if (remainingLiving < 1) {
      return { ok: false, reason: 'You must keep at least 1 living character in your party.' };
    }
    room.heroes.splice(idx, 1);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: 'Town Tavern',
      actorSide: 'GM',
      summary: `👋 ${target.name} parted ways with the company at the tavern.`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  passLeadership(
    roomCode: string,
    playerId: string,
    targetPlayerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (room.leaderPlayerId !== playerId) {
      return { ok: false, reason: 'Only the current Party Leader can pass the crown.' };
    }
    const target = room.players.find((p) => p.playerId === targetPlayerId && p.connected);
    if (!target) return { ok: false, reason: 'Target player is not connected.' };
    room.leaderPlayerId = target.playerId;
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorName: 'Party Crown',
      actorSide: 'GM',
      summary: `${target.name} is now the Party Leader!`,
    });
    return { ok: true, room };
  }

  giftGoldToAlly(
    roomCode: string,
    playerId: string,
    fromHeroId: string,
    toHeroId: string,
    amount: number
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (!this.canControlHero(room, playerId, fromHeroId)) {
      return { ok: false, reason: 'You do not control that hero.' };
    }
    const fromHero = room.heroes.find((h) => h.id === fromHeroId);
    const toHero = room.heroes.find((h) => h.id === toHeroId);
    if (!fromHero || !toHero) return { ok: false, reason: 'Hero not found.' };
    const res = transferGoldBetweenHeroes(fromHero, toHero, amount);
    if (!res.ok) return res;
    room.pendingTrade = null;
    room.partyGold = syncPartyGoldTotal(room.heroes);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorName: fromHero.name,
      actorSide: 'HERO',
      summary: res.summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  tradePropose(
    roomCode: string,
    playerId: string,
    fromHeroId: string,
    toHeroId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (room.phase === 'COMBAT') return { ok: false, reason: 'Cannot open a 2-way trade during combat.' };
    if (room.pendingTrade) return { ok: false, reason: 'Another trade is already in progress.' };
    if (!this.canControlHero(room, playerId, fromHeroId)) {
      return { ok: false, reason: 'You do not control that hero.' };
    }
    const fromHero = room.heroes.find((h) => h.id === fromHeroId);
    const toHero = room.heroes.find((h) => h.id === toHeroId);
    if (!fromHero || !toHero || fromHero.id === toHero.id) {
      return { ok: false, reason: 'Select a valid teammate to trade with.' };
    }
    const toPlayerId = toHero.isAiCompanion
      ? room.leaderPlayerId ?? playerId
      : toHero.ownerPlayerId ?? playerId;

    room.pendingTrade = {
      id: uid('trd'),
      from: { heroId: fromHero.id, playerId, gold: 0, backpackIndices: [], equippedIndices: [], accepted: false },
      to: { heroId: toHero.id, playerId: toPlayerId, gold: 0, backpackIndices: [], equippedIndices: [], accepted: false },
      createdAt: Date.now(),
    };
    return { ok: true, room };
  }

  tradeUpdateOffer(
    roomCode: string,
    playerId: string,
    gold: number,
    backpackIndices: number[],
    equippedIndices: number[] = []
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.pendingTrade) return { ok: false, reason: 'No active trade.' };
    const side =
      room.pendingTrade.from.playerId === playerId
        ? room.pendingTrade.from
        : room.pendingTrade.to.playerId === playerId
          ? room.pendingTrade.to
          : null;
    if (!side) return { ok: false, reason: 'You are not a participant in this trade.' };
    const hero = room.heroes.find((h) => h.id === side.heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };

    const cleanGold = Math.max(0, Math.min(hero.gold ?? 0, Math.floor(gold || 0)));
    const safeBp = Array.isArray(backpackIndices) ? backpackIndices : [];
    const safeEq = Array.isArray(equippedIndices) ? equippedIndices : [];
    const cleanIdx = [...new Set(safeBp)].filter(
      (i) => Number.isInteger(i) && i >= 0 && i < (hero.backpack?.length ?? 0)
    );
    const cleanEq = [...new Set(safeEq)].filter(
      (i) => Number.isInteger(i) && i >= 0 && i < (hero.loot?.length ?? 0)
    );
    side.gold = cleanGold;
    side.backpackIndices = cleanIdx;
    side.equippedIndices = cleanEq;
    // Reset both acceptance locks whenever either side modifies the offer
    room.pendingTrade.from.accepted = false;
    room.pendingTrade.to.accepted = false;
    return { ok: true, room };
  }

  tradeToggleAccept(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.pendingTrade) return { ok: false, reason: 'No active trade.' };
    const trade = room.pendingTrade;
    if (trade.from.playerId === playerId && trade.to.playerId === playerId) {
      // Same player (e.g. Leader trading with an AI companion) -> accept both
      trade.from.accepted = true;
      trade.to.accepted = true;
    } else if (trade.from.playerId === playerId) {
      trade.from.accepted = !trade.from.accepted;
    } else if (trade.to.playerId === playerId) {
      trade.to.accepted = !trade.to.accepted;
    } else {
      return { ok: false, reason: 'You are not a participant in this trade.' };
    }

    if (trade.from.accepted && trade.to.accepted) {
      const fromHero = room.heroes.find((h) => h.id === trade.from.heroId);
      const toHero = room.heroes.find((h) => h.id === trade.to.heroId);
      if (!fromHero || !toHero) {
        room.pendingTrade = null;
        return { ok: false, reason: 'Trade hero no longer exists.' };
      }
      const res = executeTwoWayTrade(fromHero, toHero, trade.from, trade.to);
      if (!res.ok) {
        trade.from.accepted = false;
        trade.to.accepted = false;
        return res;
      }
      room.pendingTrade = null;
      room.partyGold = syncPartyGoldTotal(room.heroes);
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: room.room.round,
        actorName: 'Party Trade',
        actorSide: 'GM',
        summary: res.summary,
      });
      saveCampaignToDisk(room);
    }
    return { ok: true, room };
  }

  tradeCancel(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.pendingTrade) return { ok: false, reason: 'No active trade.' };
    const t = room.pendingTrade;
    if (t.from.playerId !== playerId && t.to.playerId !== playerId && room.leaderPlayerId !== playerId) {
      return { ok: false, reason: 'Not authorized to cancel this trade.' };
    }
    room.pendingTrade = null;
    return { ok: true, room };
  }

  sendChatMessage(
    roomCode: string,
    playerId: string,
    text: string,
    isCallout = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    const player = room.players.find((p) => p.playerId === playerId);
    if (!player) return { ok: false, reason: 'Player not in room.' };
    const trimmed = text.trim().slice(0, 240);
    if (!trimmed) return { ok: false, reason: 'Message cannot be empty.' };
    if (!room.chatMessages) room.chatMessages = [];
    const hero = room.heroes.find((h) => h.ownerPlayerId === playerId && !h.isAiCompanion);
    room.chatMessages.push({
      id: uid('msg'),
      senderPlayerId: playerId,
      senderName: player.name,
      heroName: hero?.name,
      text: trimmed,
      isCallout,
      timestamp: Date.now(),
    });
    if (room.chatMessages.length > 50) {
      room.chatMessages = room.chatMessages.slice(-50);
    }
    return { ok: true, room };
  }

  // ===== Character Paths & Path Lairs =====

  overlandEnterPathLair(
    roomCode: string,
    playerId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'OVERLAND' || !room.overland) {
      return { ok: false, reason: 'Not on the overland map.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    const lair = Object.values(room.overland.pathLairs ?? {}).find(
      (l) => l.hexId === room.overland!.currentHexId && !l.cleared
    );
    if (!lair) {
      return { ok: false, reason: 'No active Path Lair on this hex.' };
    }
    if (!bypassVote) {
      const voteRes = this.submitPartyVote(
        room,
        playerId,
        'ENTER_PATH_LAIR',
        lair.id,
        `Challenge ${lair.name}`
      );
      if (voteRes === 'VOTED') return { ok: true, room };
    } else {
      room.activeVote = null;
    }

    const partyLevel = getAveragePartyLevel(room.heroes);
    const enc = buildPathLairEncounter(
      lair,
      partyLevel,
      Math.max(1, room.heroes.filter((h) => !h.isDead).length)
    );
    room.overland.activePathLairId = lair.id;
    room.overland.pendingCombatReturnPhase = 'OVERLAND';
    room.room = {
      roomIndex: 0,
      totalRooms: 1,
      name: enc.title,
      subtitle: `${lair.guardianName} — ${lair.guardianTitle}`,
      targetNumber: enc.targetNumber,
      round: 1,
      hazard: null,
    };
    room.enemies = enc.enemies;
    this.applyCombatEnvironment(room);
    room.phase = 'COMBAT';
    room.turnOrder = buildTurnOrder(room);
    room.activeTurnIndex = 0;
    this.applyPathMasteryCombatStart(room);
    this.prepareActiveHeroTurn(room);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: 1,
      actorName: lair.guardianName,
      actorSide: 'GM',
      summary: `PATH LAIR CHALLENGE: ${lair.guardianName} steps forth to guard the ${PATH_CATALOG[lair.pathId].name} Path relic!`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  resolvePathDiscovery(
    roomCode: string,
    playerId: string,
    action: 'FOLLOW_OR_SOCKET' | 'GIFT' | 'SWITCH_AND_SHATTER' | 'DECLINE',
    targetHeroId?: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.pendingPathDiscovery) {
      return { ok: false, reason: 'No pending Path Relic discovery.' };
    }
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }

    const disc = room.pendingPathDiscovery;
    const finder = room.heroes.find((h) => h.id === disc.finderHeroId) ?? room.heroes[0];
    if (!finder) {
      room.pendingPathDiscovery = null;
      return { ok: false, reason: 'Finder hero not found.' };
    }

    if (action === 'DECLINE') {
      room.pendingPathDiscovery = null;
      appendLog(room, {
        id: uid('evt'),
        timestamp: Date.now(),
        round: room.room.round,
        actorName: finder.name,
        actorSide: 'HERO',
        summary: `The party leaves ${disc.item.name} undisturbed for now.`,
      });
      saveCampaignToDisk(room);
      return { ok: true, room };
    }

    const recipient =
      action === 'GIFT' && targetHeroId
        ? room.heroes.find((h) => h.id === targetHeroId) ?? finder
        : finder;

    let summary = '';
    if (action === 'SWITCH_AND_SHATTER') {
      const sw = switchHeroPathAndShatter(recipient, disc.item);
      summary = sw.summary;
    } else {
      const sock = socketPathItemOnHero(recipient, disc.item);
      if (!sock.ok) return sock;
      summary = sock.summary;
    }

    room.pendingPathDiscovery = null;
    if (room.overland) {
      room.overland.overlandLog.push(summary);
    }
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorId: recipient.id,
      actorName: recipient.name,
      actorSide: 'HERO',
      vfxKind: 'HEAL_PRAYER',
      summary,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  // ===== Persistent Hero Roster Import & Live Drop-In =====

  importSavedHero(
    roomCode: string,
    playerId: string,
    rawHero: unknown
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (room.phase !== 'LOBBY') return { ok: false, reason: 'Use Drop-In to bring a saved hero into a live game.' };
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    if (room.heroes.length >= 4) return { ok: false, reason: 'Party is full (max 4 heroes).' };

    const check = sanitizeImportedHero(rawHero, playerId);
    if (!check.ok) return check;
    const hero = check.hero;
    if (room.heroes.some((h) => h.id === hero.id)) {
      hero.id = uid('hero');
    }
    room.heroes.push(hero);
    room.partyGold = syncPartyGoldTotal(room.heroes);
    return { ok: true, room };
  }

  dropInWithSavedHero(
    roomCode: string,
    playerId: string,
    rawHero: unknown,
    replaceAiHeroId?: string
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    const player = room.players.find((p) => p.playerId === playerId);
    if (!player) return { ok: false, reason: 'Player not in room.' };

    const check = sanitizeImportedHero(rawHero, playerId);
    if (!check.ok) return check;
    const hero = check.hero;
    if (room.heroes.some((h) => h.id === hero.id)) {
      hero.id = uid('hero');
    }

    const aiTarget = replaceAiHeroId
      ? room.heroes.find((h) => h.id === replaceAiHeroId && h.isAiCompanion)
      : room.heroes.find((h) => h.isAiCompanion);

    if (aiTarget) {
      const idx = room.heroes.findIndex((h) => h.id === aiTarget.id);
      room.heroes.splice(idx, 1, hero);
      if (room.phase === 'COMBAT') {
        room.turnOrder = room.turnOrder.map((t) =>
          t.side === 'HERO' && t.id === aiTarget.id ? { side: 'HERO', id: hero.id } : t
        );
      }
    } else if (room.heroes.length < 4) {
      room.heroes.push(hero);
      if (room.phase === 'COMBAT') {
        room.turnOrder.push({ side: 'HERO', id: hero.id });
      }
    } else {
      return { ok: false, reason: 'All 4 hero seats are already taken by human players.' };
    }

    room.partyGold = syncPartyGoldTotal(room.heroes);
    appendLog(room, {
      id: uid('evt'),
      timestamp: Date.now(),
      round: room.room.round,
      actorId: hero.id,
      actorName: player.name,
      actorSide: 'GM',
      summary: `${player.name} rode into the realm with their veteran hero ${hero.name} (Lv ${hero.level} ${hero.classId}${hero.pathTitle ? ` • ${hero.pathTitle}` : ''})!`,
    });
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  closeBleakmoorNpc(
    roomCode: string,
    playerId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.overland?.bleakmoor) return { ok: false, reason: 'Bleakmoor not active.' };
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    if (!bypassVote && !this.isPartyLeader(room, playerId)) {
      return { ok: false, reason: 'Only the Party Leader (Crown) can leave the sanctuary.' };
    }
    room.activeVote = null;
    room.overland.bleakmoor.activeNpcId = null;
    return { ok: true, room };
  }

  buyBleakmoorOffer(
    roomCode: string,
    playerId: string,
    heroId: string,
    offerId: string
  ): { ok: true; room: GameRoomState; message: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.overland?.bleakmoor) return { ok: false, reason: 'Bleakmoor not active.' };
    const npcId = room.overland.bleakmoor.activeNpcId;
    if (!npcId) return { ok: false, reason: 'No Bleakmoor NPC is currently open.' };
    const npc = BLEAKMOOR_NPCS[npcId];
    const offer = npc.shopOffers.find((o) => o.id === offerId);
    if (!offer) return { ok: false, reason: 'Offer not found.' };
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };
    const isHost = room.players.some((p) => p.playerId === playerId && p.isHost);
    if (hero.ownerPlayerId !== playerId && !(isHost && hero.isAiCompanion)) {
      return { ok: false, reason: 'You can only spend gold for your own hero.' };
    }
    if ((hero.gold ?? 0) < offer.cost) {
      return { ok: false, reason: `${hero.name} needs ${offer.cost}g (has ${hero.gold ?? 0}g).` };
    }
    hero.gold -= offer.cost;
    room.partyGold = syncPartyGoldTotal(room.heroes);

    let message = `${hero.name} bought ${offer.name} (-${offer.cost}g).`;
    if (offer.kind === 'TONIC') {
      const stored = addPotionToHero(hero, {
        name: offer.name,
        healAmount: hero.maxHp,
        cleansesAilments: true,
        grantsHeroCoin: true,
        description: offer.description,
      });
      if (!stored.ok) {
        hero.gold += offer.cost;
        room.partyGold = syncPartyGoldTotal(room.heroes);
        return stored;
      }
      message = `${hero.name} stowed ${offer.name} in Backpack (${hero.potions?.length ?? 1}/5) (-${offer.cost}g).`;
      room.overland.overlandLog.push(
        `${hero.name} stowed ${offer.name} from ${npc.name} in Backpack (${hero.potions?.length ?? 1}/5) (-${offer.cost}g) — drink in combat or anytime!`
      );
    } else if (offer.loot) {
      const slotDest = applyLootToHero(hero, { ...offer.loot }, offer.loot.slot === 'WEAPON');
      message = `${hero.name} bought ${offer.name} (-${offer.cost}g) [${slotDest === 'EQUIPPED' ? 'Equipped!' : 'Backpack'}].`;
      room.overland.overlandLog.push(
        `${hero.name} bought ${offer.name} from ${npc.name} (-${offer.cost}g) [${slotDest === 'EQUIPPED' ? 'Equipped!' : 'Backpack'}].`
      );
    }
    setImmediate(() => saveCampaignToDisk(room));
    return { ok: true, room, message };
  }

  useUtilityRelic(
    roomCode: string,
    playerId: string,
    targetId?: string
  ): { ok: true; room: GameRoomState; summary: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Utility Relics are used during combat.' };
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return { ok: false, reason: 'Not a hero turn.' };
    const hero = room.heroes.find((h) => h.id === actor.id);
    if (!hero) return { ok: false, reason: 'Hero not found.' };
    if (!this.canControlHero(room, playerId, hero.id)) {
      return { ok: false, reason: 'You can only use relics for your own character.' };
    }
    const res = useHeroUtilityRelic({
      hero,
      targetId,
      enemies: room.enemies,
      room: room.room,
      round: room.room.round,
    });
    if (!res.ok) return res;
    appendLog(room, res.event);
    if (!this.checkEncounterOutcome(room)) {
      this.maybeAutoEndHeroTurn(room);
    }
    saveCampaignToDisk(room);
    return { ok: true, room, summary: res.event.summary };
  }

  useRoomTreat(
    roomCode: string,
    playerId: string
  ): { ok: true; room: GameRoomState; summary: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || room.phase !== 'COMBAT') return { ok: false, reason: 'Room Treats are used during combat.' };
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return { ok: false, reason: 'Not a hero turn.' };
    const hero = room.heroes.find((h) => h.id === actor.id);
    if (!hero) return { ok: false, reason: 'Hero not found.' };
    if (!this.canControlHero(room, playerId, hero.id)) {
      return { ok: false, reason: 'You can only trigger Room Treats on your own character turn.' };
    }
    const res = triggerRoomTreat({
      hero,
      room: room.room,
      heroes: room.heroes,
      enemies: room.enemies,
      round: room.room.round,
    });
    if (!res.ok) return res;
    appendLog(room, res.event);
    if (!this.checkEncounterOutcome(room)) {
      this.maybeAutoEndHeroTurn(room);
    }
    saveCampaignToDisk(room);
    return { ok: true, room, summary: res.event.summary };
  }

  equipUtilityRelic(
    roomCode: string,
    playerId: string,
    heroId: string,
    relicId: UtilityRelicId
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    if (room.phase === 'COMBAT') return { ok: false, reason: 'Swap Utility Relics out of combat.' };
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };
    if (!this.canControlHero(room, playerId, hero.id)) {
      return { ok: false, reason: 'You can only manage your own character.' };
    }
    if (!(hero.ownedRelics ?? []).includes(relicId)) {
      return { ok: false, reason: `${hero.name} does not own that Utility Relic.` };
    }
    const def = UTILITY_RELIC_CATALOG[relicId];
    const prevCharges = hero.utilityRelic?.charges ?? def.maxCharges;
    hero.utilityRelic = {
      id: relicId,
      charges: Math.min(def.maxCharges, prevCharges),
      maxCharges: def.maxCharges,
    };
    saveCampaignToDisk(room);
    return { ok: true, room };
  }

  drinkPotion(
    roomCode: string,
    playerId: string,
    heroId: string,
    potionId?: string,
    targetHeroId?: string
  ): { ok: true; room: GameRoomState; summary: string } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, reason: 'Room not found.' };
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false, reason: 'Hero not found.' };
    if (!this.canControlHero(room, playerId, hero.id)) {
      return { ok: false, reason: 'You can only use potions for your own character.' };
    }
    const inCombat = room.phase === 'COMBAT';
    if (inCombat) {
      const actor = room.turnOrder[room.activeTurnIndex];
      if (!actor || actor.side !== 'HERO' || actor.id !== hero.id) {
        return { ok: false, reason: 'In combat, you can use a potion on your own turn (Free Action).' };
      }
    }
    const targetHero = targetHeroId ? room.heroes.find((h) => h.id === targetHeroId) ?? null : null;
    if (targetHeroId && !targetHero) {
      return { ok: false, reason: 'Target ally not found.' };
    }
    const res = drinkHeroPotion(hero, potionId, inCombat, targetHero);
    if (!res.ok) return res;

    if (inCombat) {
      room.combatLog.push({
        id: uid('evt'),
        timestamp: Date.now(),
        round: room.room.round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: targetHero?.id ?? hero.id,
        vfxKind: 'RECOVERY',
        summary: res.summary,
        finalValue: res.healed,
      });
      this.maybeAutoEndHeroTurn(room);
    } else if (room.overland) {
      room.overland.overlandLog.push(res.summary);
    }
    saveCampaignToDisk(room);
    return { ok: true, room, summary: res.summary };
  }

  morwennaRevealWitchSites(
    roomCode: string,
    playerId: string,
    bypassVote = false
  ): { ok: true; room: GameRoomState } | { ok: false; reason: string } {
    const room = this.getRoom(roomCode);
    if (!room || !room.overland?.bleakmoor) return { ok: false, reason: 'Bleakmoor not active.' };
    if (!room.players.some((p) => p.playerId === playerId)) {
      return { ok: false, reason: 'Player not in room.' };
    }
    if (!bypassVote) {
      const voteRes = this.submitPartyVote(
        room,
        playerId,
        'BLEAKMOOR_REVEAL',
        'CONFIRM',
        'Mark Witch-Sites on Map'
      );
      if (voteRes === 'VOTED') return { ok: true, room };
    } else {
      room.activeVote = null;
    }
    const bm = room.overland.bleakmoor;
    revealAroundHex(room.overland, bm.npcHexes.alden_grime, 1);
    revealAroundHex(room.overland, bm.siteHexes.crackedPit, 1);
    revealAroundHex(room.overland, bm.siteHexes.bloodAltar, 1);
    revealAroundHex(room.overland, bm.siteHexes.witchWell, 1);
    if (bm.storyStage === 0) bm.storyStage = 1;
    unlockCodex(room.overland, 'thirteen_pits');
    unlockCodex(room.overland, 'mother_griselda');
    room.overland.overlandLog.push(
      'Morwenna Blackshoe traces ash across your map, revealing the Cracked Witch-Pit, Malkin Blood-Altar, and Pendle Witch-Well!'
    );
    saveCampaignToDisk(room);
    return { ok: true, room };
  }
}
