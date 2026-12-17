import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import { Server } from 'socket.io';
import type { GameMode, GameRoomState, HeroClassId, HeroDraftInput, PlayerZone } from '@four-zones/shared';
import { RoomManager } from './roomManager.js';
import { flushPendingSavesSync } from './campaignStore.js';

function publicRoom(
  room: GameRoomState,
  fullHexes = false
): GameRoomState & { _preserveOverland?: boolean; _preserveHexes?: boolean } {
  const { hostToken: _secret, ...safe } = room;
  if (!fullHexes && safe.overland) {
    if (safe.phase === 'COMBAT') {
      return { ...safe, overland: null, _preserveOverland: true };
    }
    // Strip the massive 832-hex map (~140 KB) by default when only heroes/supplies/town/camp/combat state changed!
    return { ...safe, overland: { ...safe.overland, hexes: {} }, _preserveHexes: true };
  }
  return safe;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
  : '*';

const app = express();
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: allowedOrigins },
  perMessageDeflate: { threshold: 1024 },
  pingInterval: 15000,
  pingTimeout: 10000,
});

const rooms = new RoomManager();
const activeTimers = new Map<string, NodeJS.Timeout>();

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'cinders-of-the-sun-crown' });
});

// Privacy: Never list other players' saved campaigns publicly
app.get('/api/campaigns', (_req, res) => {
  res.json({ campaigns: [] });
});

// Serve built client in production if present
const clientDist = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDist));

function clearRoomTimer(roomCode: string): void {
  const existing = activeTimers.get(roomCode);
  if (existing) {
    clearTimeout(existing);
    activeTimers.delete(roomCode);
  }
}

function broadcastAndScheduleAi(roomCode: string, fullHexes = false): void {
  const room = rooms.getRoom(roomCode);
  if (!room) {
    clearRoomTimer(roomCode);
    return;
  }
  io.to(room.roomCode).emit('room:state', publicRoom(room, fullHexes));

  if (room.phase !== 'COMBAT') {
    clearRoomTimer(room.roomCode);
    return;
  }

  // Pause combat automatically when 0 human players remain connected (prevents unattended offline permadeath)
  const hasConnectedHuman = room.players.some((p) => p.connected);
  if (!hasConnectedHuman) {
    clearRoomTimer(room.roomCode);
    return;
  }

  // Always clear prior timer before arming a fresh watchdog, table prompt timer, or AI turn
  clearRoomTimer(room.roomCode);

  // Tabletop Prompt 20s AFK safety timer: pauses AI until the targeted human clicks Roll/Choose (or times out safely)
  if (room.pendingTablePrompt) {
    const msLeft = Math.max(1_000, room.pendingTablePrompt.expiresAt - Date.now());
    const promptTimer = setTimeout(() => {
      activeTimers.delete(room.roomCode);
      const cur = rooms.getRoom(room.roomCode);
      if (cur && cur.phase === 'COMBAT' && cur.pendingTablePrompt) {
        rooms.autoResolveExpiredPrompt(cur.roomCode);
        broadcastAndScheduleAi(cur.roomCode);
      }
    }, msLeft);
    activeTimers.set(room.roomCode, promptTimer);
    return;
  }

  // Safety watchdog: if awaitingClashAck stays stuck for >10s (e.g. dropped client ack), auto-resume combat!
  if (room.awaitingClashAck) {
    const watchdog = setTimeout(() => {
      activeTimers.delete(room.roomCode);
      const cur = rooms.getRoom(room.roomCode);
      if (cur && cur.phase === 'COMBAT' && cur.awaitingClashAck) {
        rooms.forceClearClashAck(cur.roomCode);
        broadcastAndScheduleAi(cur.roomCode);
      }
    }, 10_000);
    activeTimers.set(room.roomCode, watchdog);
    return;
  }

  const actor = room.turnOrder[room.activeTurnIndex];
  if (!actor) return;

  const actorHero = actor.side === 'HERO' ? room.heroes.find((h) => h.id === actor.id) : undefined;
  const isAutomated =
    actor.side === 'ENEMY' ||
    Boolean(actorHero?.isAiCompanion) ||
    Boolean(actorHero && (actorHero.hp <= 0 || actorHero.isDead));

  if (!isAutomated) return;

  const delayMs = actor.side === 'ENEMY' ? 850 : 650;
  const timer = setTimeout(() => {
    activeTimers.delete(room.roomCode);
    const curRoom = rooms.getRoom(room.roomCode);
    if (!curRoom || !curRoom.players.some((p) => p.connected)) return;
    const { acted } = rooms.stepAutomatedTurn(room.roomCode);
    if (acted) {
      broadcastAndScheduleAi(room.roomCode);
    }
  }, delayMs);
  activeTimers.set(room.roomCode, timer);
}

io.on('connection', (socket) => {
  let boundRoom: string | null = null;
  let boundPlayerId: string | null = null;

  // Lightweight server clock-sync ping so every client animates dice at the exact same instant
  socket.on(
    'sync:ping',
    (
      payload: { clientSentAt: number },
      cb?: (res: { clientSentAt: number; serverNow: number }) => void
    ) => {
      cb?.({ clientSentAt: payload?.clientSentAt ?? Date.now(), serverNow: Date.now() });
    }
  );

  socket.on(
    'room:create',
    (
      payload: { playerName: string; mode: GameMode; hero?: unknown; tableName?: string },
      cb: (res: { ok: boolean; roomCode?: string; tableName?: string; playerId?: string; hostToken?: string; error?: string }) => void
    ) => {
      const { room, playerId, hostToken } = rooms.createRoom(
        payload.playerName,
        payload.mode,
        payload.hero,
        payload.tableName
      );
      boundRoom = room.roomCode;
      boundPlayerId = playerId;
      socket.join(room.roomCode);
      cb({ ok: true, roomCode: room.roomCode, tableName: room.tableName, playerId, hostToken });
      io.to(room.roomCode).emit('room:state', publicRoom(room, true));
    }
  );

  socket.on(
    'room:quickStart',
    (
      payload: { playerName: string; classId: HeroClassId; hero?: unknown; tableName?: string },
      cb: (res: { ok: boolean; roomCode?: string; tableName?: string; playerId?: string; hostToken?: string; error?: string }) => void
    ) => {
      const res = rooms.quickStartRoom(
        payload.playerName,
        payload.classId,
        payload.hero,
        payload.tableName
      );
      if (!res.ok) return cb({ ok: false, error: res.reason });
      boundRoom = res.room.roomCode;
      boundPlayerId = res.playerId;
      socket.join(res.room.roomCode);
      cb({
        ok: true,
        roomCode: res.room.roomCode,
        tableName: res.room.tableName,
        playerId: res.playerId,
        hostToken: res.hostToken,
      });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room, true));
    }
  );

  socket.on(
    'room:join',
    (
      payload: { roomCode: string; playerName: string; hero?: unknown },
      cb: (res: { ok: boolean; roomCode?: string; tableName?: string; playerId?: string; error?: string }) => void
    ) => {
      const res = rooms.joinRoom(payload.roomCode, payload.playerName, payload.hero);
      if (!res.ok) return cb({ ok: false, error: res.reason });
      boundRoom = res.room.roomCode;
      boundPlayerId = res.playerId;
      socket.join(res.room.roomCode);
      cb({ ok: true, roomCode: res.room.roomCode, tableName: res.room.tableName, playerId: res.playerId });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room, true));
    }
  );

  socket.on(
    'room:reconnect',
    (
      payload: { roomCode: string; playerId: string },
      cb?: (res: { ok: boolean; error?: string }) => void
    ) => {
      if (!payload?.roomCode || !payload?.playerId) {
        return cb?.({ ok: false, error: 'Missing reconnect details.' });
      }
      const room = rooms.reconnectPlayer(payload.roomCode, payload.playerId);
      if (!room) return cb?.({ ok: false, error: 'Session expired.' });
      boundRoom = room.roomCode;
      boundPlayerId = payload.playerId;
      socket.join(room.roomCode);
      cb?.({ ok: true });
      broadcastAndScheduleAi(room.roomCode, true);
    }
  );

  socket.on('lobby:setMode', (payload: { mode: GameMode }, cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.setGameMode(boundRoom, boundPlayerId, payload.mode);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on('lobby:addHero', (payload: HeroDraftInput, cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.addHero(boundRoom, boundPlayerId, payload);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on(
    'lobby:importHero',
    (payload: { hero: unknown }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.importSavedHero(boundRoom, boundPlayerId, payload?.hero);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on('lobby:removeHero', (payload: { heroId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.removeHero(boundRoom, boundPlayerId, payload.heroId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on('lobby:start', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.startGame(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    broadcastAndScheduleAi(res.room.roomCode, true);
  });

  socket.on('combat:move', (payload: { zone: PlayerZone }, cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.heroMove(boundRoom, boundPlayerId, payload.zone);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    broadcastAndScheduleAi(res.room.roomCode);
  });

  socket.on(
    'combat:useAbility',
    (
      payload: { abilityId: string; targetId?: string; hardPush?: boolean; targetChunkId?: string },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.heroUseAbility(
        boundRoom,
        boundPlayerId,
        payload.abilityId,
        payload.targetId,
        payload.hardPush,
        payload.targetChunkId
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'combat:giveHeroCoin',
    (payload: { fromHeroId: string; toHeroId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.heroGiveCoin(boundRoom, boundPlayerId, payload.fromHeroId, payload.toHeroId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'combat:stabilizeAlly',
    (payload: { targetHeroId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.heroStabilizeAlly(boundRoom, boundPlayerId, payload.targetHeroId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on('combat:workObjective', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.heroWorkObjective(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    broadcastAndScheduleAi(res.room.roomCode);
  });

  socket.on(
    'hero:givePotion',
    (
      payload: { fromHeroId: string; toHeroId: string; potionId: string },
      cb?: (r: { ok: boolean; potionName?: string; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.heroGivePotion(
        boundRoom,
        boundPlayerId,
        payload.fromHeroId,
        payload.toHeroId,
        payload.potionId
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, potionName: res.potionName });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'hero:toggleEquipSpell',
    (
      payload: { heroId: string; abilityId: string },
      cb?: (r: { ok: boolean; equipped?: boolean; abilityName?: string; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.heroToggleEquipSpell(boundRoom, boundPlayerId, payload.heroId, payload.abilityId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, equipped: res.equipped, abilityName: res.abilityName });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on('combat:recovery', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.heroRecovery(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    broadcastAndScheduleAi(res.room.roomCode);
  });

  socket.on('combat:flee', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.heroFlee(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    broadcastAndScheduleAi(res.room.roomCode);
  });

  socket.on('combat:heroCoin', (payload: { mode: 'REROLL' | 'ULTIMATE' }, cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.heroSpendCoin(boundRoom, boundPlayerId, payload.mode);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    // Dismiss any prior miss clash on all co-op screens before broadcasting the live reroll/ultimate clash!
    io.to(res.room.roomCode).emit('room:clashAck', { awaitingClashAck: false });
    broadcastAndScheduleAi(res.room.roomCode);
  });

  socket.on('combat:endTurn', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.endHeroTurn(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    broadcastAndScheduleAi(res.room.roomCode);
  });

  socket.on('combat:continueClash', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.continueClash(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    // Fast-path ack so all co-op screens dismiss the clash overlay simultaneously
    io.to(res.room.roomCode).emit('room:clashAck', { awaitingClashAck: false });
    broadcastAndScheduleAi(res.room.roomCode);
  });

  socket.on(
    'combat:resolveTablePrompt',
    (
      payload: { promptId: string; choice?: 'SACRIFICE' | 'TAKE_HIT' },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId || !payload?.promptId) return;
      const res = rooms.resolveTablePrompt(boundRoom, boundPlayerId, payload.promptId, payload.choice);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'combat:tossHeroCoin',
    (
      payload: { donorHeroId: string; targetHeroId: string },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId || !payload?.donorHeroId || !payload?.targetHeroId) return;
      const res = rooms.tossHeroCoin(boundRoom, boundPlayerId, payload.donorHeroId, payload.targetHeroId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'table:react',
    (payload: { emoji: string; label: string }) => {
      if (!boundRoom || !boundPlayerId || !payload?.emoji || !payload?.label) return;
      const room = rooms.getRoom(boundRoom);
      if (!room) return;
      const player = room.players.find((p) => p.playerId === boundPlayerId);
      const hero = room.heroes.find((h) => h.ownerPlayerId === boundPlayerId && !h.isAiCompanion);
      io.to(room.roomCode).emit('room:tableReaction', {
        id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        playerName: player?.name ?? 'Player',
        heroName: hero?.name,
        emoji: String(payload.emoji).slice(0, 6),
        label: String(payload.label).slice(0, 24),
        timestamp: Date.now(),
      });
    }
  );

  socket.on('combat:recoverFromDefeat', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) {
      return cb?.({ ok: false, error: 'Reconnecting to server — please click again in a moment.' });
    }
    const res = rooms.recoverFromDefeat(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    broadcastAndScheduleAi(res.room.roomCode);
  });

  socket.on(
    'loot:pick',
    (payload: { heroId: string; lootId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.pickLoot(boundRoom, boundPlayerId, payload.heroId, payload.lootId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'loot:salvagePick',
    (payload: { heroId: string; lootId: string }, cb?: (r: { ok: boolean; error?: string; summary?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.salvageLootDraftPick(boundRoom, boundPlayerId, payload.heroId, payload.lootId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, summary: res.summary });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'hero:salvageItem',
    (payload: { heroId: string; backpackIndex: number }, cb?: (r: { ok: boolean; error?: string; summary?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.salvageHeroBackpackItem(boundRoom, boundPlayerId, payload.heroId, payload.backpackIndex);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, summary: res.summary });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'forge:temper',
    (payload: { heroId: string; equippedIndex: number }, cb?: (r: { ok: boolean; error?: string; summary?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.forgeTemperItem(boundRoom, boundPlayerId, payload.heroId, payload.equippedIndex);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, summary: res.summary });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'forge:reforge',
    (payload: { heroId: string; equippedIndex: number }, cb?: (r: { ok: boolean; error?: string; summary?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.forgeReforgeSuffix(boundRoom, boundPlayerId, payload.heroId, payload.equippedIndex);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, summary: res.summary });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'forge:masterwork',
    (
      payload: { heroId: string; equippedIndex: number; rider: 'CRIT' | 'LIFESTEAL' | 'EFFORT' },
      cb?: (r: { ok: boolean; error?: string; summary?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.forgeMasterworkInfuse(
        boundRoom,
        boundPlayerId,
        payload.heroId,
        payload.equippedIndex,
        payload.rider
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, summary: res.summary });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'temple:cleanseScar',
    (payload: { heroId: string }, cb?: (r: { ok: boolean; error?: string; summary?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.templeCleanseScar(boundRoom, boundPlayerId, payload.heroId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, summary: res.summary });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on('loot:finish', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) {
      return cb?.({ ok: false, error: 'Reconnecting to server — please click again in a moment.' });
    }
    const res = rooms.finishLootDraft(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    broadcastAndScheduleAi(res.room.roomCode);
  });

  socket.on(
    'dungeon:moveToRoom',
    (payload: { targetRoomId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.moveToDungeonRoom(boundRoom, boundPlayerId, payload.targetRoomId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'dungeon:chooseOption',
    (
      payload: { choiceId: string; heroId: string },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.chooseDungeonOption(
        boundRoom,
        boundPlayerId,
        payload.choiceId,
        payload.heroId
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'campaign:load',
    (
      payload: { roomCode: string; playerName: string; hostToken?: string; snapshot?: GameRoomState },
      cb?: (res: { ok: boolean; roomCode?: string; playerId?: string; error?: string }) => void
    ) => {
      if (!payload?.roomCode || !payload?.playerName) {
        return cb?.({ ok: false, error: 'Missing campaign code or player name.' });
      }
      const res = rooms.loadSavedCampaign(
        payload.roomCode,
        payload.playerName,
        payload.hostToken,
        payload.snapshot
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      boundRoom = res.room.roomCode;
      boundPlayerId = res.playerId;
      socket.join(res.room.roomCode);
      cb?.({ ok: true, roomCode: res.room.roomCode, playerId: res.playerId });
      broadcastAndScheduleAi(res.room.roomCode, true);
    }
  );

  socket.on(
    'overland:moveHex',
    (payload: { targetHexId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const beforeRoom = rooms.getRoom(boundRoom);
      const prevVisited = new Set<string>();
      if (beforeRoom?.overland) {
        for (const h of Object.values(beforeRoom.overland.hexes)) {
          if (h.visited) prevVisited.add(h.id);
        }
      }
      const res = rooms.overlandMoveHex(boundRoom, boundPlayerId, payload.targetHexId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      const ov = res.room.overland;
      if (res.room.activeVote) {
        io.to(res.room.roomCode).emit('room:vote', { activeVote: res.room.activeVote });
      } else if (
        res.room.phase === 'OVERLAND' &&
        ov &&
        !ov.pendingEvent &&
        !ov.inCrookedRaven &&
        !ov.bleakmoor?.activeNpcId &&
        !res.room.pendingPathDiscovery
      ) {
        // Fast-path compact delta (~1-2 KB instead of ~95 KB full 480-hex map!)
        const newlyVisitedHexIds: string[] = [];
        for (const h of Object.values(ov.hexes)) {
          if (h.visited && !prevVisited.has(h.id)) newlyVisitedHexIds.push(h.id);
        }
        io.to(res.room.roomCode).emit('room:overlandStep', {
          currentHexId: ov.currentHexId,
          newlyVisitedHexIds,
          timeOfDay: ov.timeOfDay,
          weather: ov.weather,
          turnCount: ov.turnCount,
          scoutedHexId: ov.scoutedHexId ?? null,
          mapPing: ov.mapPing ?? null,
          latestLogEntry: ov.overlandLog[ov.overlandLog.length - 1] ?? null,
          heroes: res.room.heroes,
          partyGold: res.room.partyGold,
          unlockedCodexIds: ov.unlockedCodexIds,
          roamingBosses: ov.roamingBosses,
          treasureHexIds: ov.treasureHexIds,
        });
      } else {
        broadcastAndScheduleAi(res.room.roomCode, true);
      }
    }
  );

  socket.on('overland:enterTown', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.overlandEnterTown(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on('overland:leaveTown', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.overlandLeaveTown(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on(
    'overland:enterDungeon',
    (
      payloadOrCb?: { startFloor?: number } | ((r: { ok: boolean; error?: string }) => void),
      maybeCb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const cb = typeof payloadOrCb === 'function' ? payloadOrCb : maybeCb;
      const startFloor =
        typeof payloadOrCb === 'object' && payloadOrCb ? payloadOrCb.startFloor : undefined;
      const res = rooms.overlandEnterDungeon(boundRoom, boundPlayerId, false, startFloor);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on('dungeon:descendFloor', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.dungeonDescendMegaFloor(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on(
    'overland:resolveEvent',
    (payload: { choiceId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) {
        return cb?.({ ok: false, error: 'Reconnecting to server — please click again in a moment.' });
      }
      const res = rooms.overlandResolveEvent(boundRoom, boundPlayerId, payload.choiceId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode, true);
    }
  );

  socket.on(
    'overland:buyMerchantItem',
    (
      payload: { offerId: string; heroId: string },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) {
        return cb?.({ ok: false, error: 'Reconnecting to server — please click again in a moment.' });
      }
      const res = rooms.overlandBuyMerchantItem(
        boundRoom,
        boundPlayerId,
        payload.offerId,
        payload.heroId
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on('overland:dismissEvent', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) {
      return cb?.({ ok: false, error: 'Reconnecting to server — please click again in a moment.' });
    }
    const res = rooms.overlandDismissEvent(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on('overland:scout', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.overlandScout(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room, true));
  });

  socket.on(
    'overland:camp',
    (
      payloadOrCb?: { campRoles?: Record<string, string> } | ((r: { ok: boolean; error?: string }) => void),
      maybeCb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const isLegacyCb = typeof payloadOrCb === 'function';
      const cb = isLegacyCb ? payloadOrCb : maybeCb;
      const campRoles = !isLegacyCb ? (payloadOrCb?.campRoles as never) : undefined;
      const res = rooms.overlandCamp(boundRoom, boundPlayerId, false, campRoles);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'overland:useWaystone',
    (cb?: (r: { ok: boolean; error?: string; settlementName?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.useOverlandWaystone(boundRoom, boundPlayerId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, settlementName: res.settlementName });
      broadcastAndScheduleAi(res.room.roomCode, true);
    }
  );

  socket.on(
    'overland:payRespects',
    (
      payload: { traceId: string },
      cb?: (r: { ok: boolean; error?: string; heroId?: string; title?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.overlandPayRespects(boundRoom, boundPlayerId, payload?.traceId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, heroId: res.heroId, title: res.title });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'hero:choosePerk',
    (
      payload: { heroId: string; perkId: string },
      cb?: (r: { ok: boolean; error?: string; perkName?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.heroChoosePerk(boundRoom, boundPlayerId, payload?.heroId, payload?.perkId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, perkName: res.perkName });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on('overland:enterPathLair', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.overlandEnterPathLair(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    if (res.room.activeVote) {
      io.to(res.room.roomCode).emit('room:vote', { activeVote: res.room.activeVote });
    } else {
      broadcastAndScheduleAi(res.room.roomCode);
    }
  });

  socket.on(
    'path:resolveDiscovery',
    (
      payload: {
        action: 'FOLLOW_OR_SOCKET' | 'GIFT' | 'SWITCH_AND_SHATTER' | 'DECLINE';
        targetHeroId?: string;
      },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.resolvePathDiscovery(
        boundRoom,
        boundPlayerId,
        payload.action,
        payload.targetHeroId
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'town:action',
    (
      payload: {
        action: 'PUB_REST' | 'TEMPLE_HEAL' | 'SHRINE_CLEANSE' | 'TEMPLE_LIFT_CURSE' | 'BUY_ITEM';
        heroId?: string;
        itemId?: string;
      },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.townAction(
        boundRoom,
        boundPlayerId,
        payload.action,
        payload.heroId,
        payload.itemId
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'inn:playDice',
    (
      payload: { ghostId: string; heroId: string; wager: number },
      cb?: (r: { ok: boolean; diceResult?: unknown; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.innPlayDice(
        boundRoom,
        boundPlayerId,
        payload.ghostId,
        payload.heroId,
        payload.wager
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, diceResult: res.diceResult });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'inn:acceptQuest',
    (payload: { questId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.innAcceptQuest(boundRoom, boundPlayerId, payload.questId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'inn:turnInQuest',
    (
      payload: { questId: string; heroId: string },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.innTurnInQuest(boundRoom, boundPlayerId, payload.questId, payload.heroId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on('inn:buyGhostRound', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.innBuyGhostRound(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on(
    'bounty:accept',
    (payload: { bountyId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.bountyAccept(boundRoom, boundPlayerId, payload.bountyId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'bounty:turnIn',
    (payload: { bountyId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.bountyTurnIn(boundRoom, boundPlayerId, payload.bountyId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on('dungeon:leaveToOverland', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.leaveDungeonToOverland(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on(
    'hero:equipItem',
    (payload: { heroId: string; backpackIndex: number }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.heroEquipItem(boundRoom, boundPlayerId, payload.heroId, payload.backpackIndex);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'hero:unequipItem',
    (payload: { heroId: string; equippedIndex: number }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.heroUnequipItem(boundRoom, boundPlayerId, payload.heroId, payload.equippedIndex);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'hero:giveItem',
    (
      payload: {
        fromHeroId: string;
        toHeroId: string;
        source: 'BACKPACK' | 'EQUIPPED';
        index: number;
      },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.heroGiveItem(
        boundRoom,
        boundPlayerId,
        payload.fromHeroId,
        payload.toHeroId,
        payload.source,
        payload.index
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'hero:optimizeLoadout',
    (payload: { heroId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.heroOptimizeLoadout(boundRoom, boundPlayerId, payload.heroId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'hero:updateProfile',
    (
      payload: { heroId: string; name?: string; portraitId?: string },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.heroUpdateProfile(boundRoom, boundPlayerId, payload.heroId, {
        name: payload.name,
        portraitId: payload.portraitId,
      });
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'town:sellItem',
    (payload: { heroId: string; backpackIndex: number }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.townSellItem(boundRoom, boundPlayerId, payload.heroId, payload.backpackIndex);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'coop:claimHero',
    (payload: { heroId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.claimAiHero(boundRoom, boundPlayerId, payload.heroId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'coop:dropInHero',
    (
      payload: { hero: unknown; replaceAiHeroId?: string },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.dropInWithSavedHero(
        boundRoom,
        boundPlayerId,
        payload?.hero,
        payload?.replaceAiHeroId
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'town:recruitHero',
    (payload: { draft: HeroDraftInput }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.townRecruitHero(boundRoom, boundPlayerId, payload.draft);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'town:dismissHero',
    (payload: { heroId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.townDismissHero(boundRoom, boundPlayerId, payload.heroId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'coop:passLeadership',
    (payload: { targetPlayerId: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.passLeadership(boundRoom, boundPlayerId, payload.targetPlayerId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'coop:leaderForceVote',
    (payload: { optionId?: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.leaderForceVote(boundRoom, boundPlayerId, payload?.optionId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'coop:giftGold',
    (
      payload: { fromHeroId: string; toHeroId: string; amount: number },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.giftGoldToAlly(
        boundRoom,
        boundPlayerId,
        payload.fromHeroId,
        payload.toHeroId,
        payload.amount
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'trade:propose',
    (
      payload: { fromHeroId: string; toHeroId: string },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.tradePropose(boundRoom, boundPlayerId, payload.fromHeroId, payload.toHeroId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'trade:update',
    (
      payload: { gold: number; backpackIndices: number[]; equippedIndices?: number[] },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.tradeUpdateOffer(
        boundRoom,
        boundPlayerId,
        payload.gold,
        payload.backpackIndices,
        payload.equippedIndices ?? []
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on('trade:toggleAccept', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.tradeToggleAccept(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on('trade:cancel', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.tradeCancel(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on(
    'chat:send',
    (payload: { text: string; isCallout?: boolean }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.sendChatMessage(boundRoom, boundPlayerId, payload.text, Boolean(payload.isCallout));
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      // Fast-path delta: send only the new chat message (~180 bytes) instead of full 384-hex state
      const latest = res.room.chatMessages?.[res.room.chatMessages.length - 1];
      if (latest) {
        io.to(res.room.roomCode).emit('room:chat', { message: latest });
      }
    }
  );

  socket.on('bleakmoor:closeNpc', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.closeBleakmoorNpc(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
  });

  socket.on(
    'bleakmoor:buyOffer',
    (
      payload: { heroId: string; offerId: string },
      cb?: (r: { ok: boolean; error?: string; message?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.buyBleakmoorOffer(boundRoom, boundPlayerId, payload.heroId, payload.offerId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, message: res.message });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'combat:useRelic',
    (
      payload: { targetId?: string } | undefined,
      cb?: (r: { ok: boolean; summary?: string; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.useUtilityRelic(boundRoom, boundPlayerId, payload?.targetId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, summary: res.summary });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'combat:useRoomTreat',
    (cb?: (r: { ok: boolean; summary?: string; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.useRoomTreat(boundRoom, boundPlayerId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, summary: res.summary });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on(
    'hero:equipRelic',
    (
      payload: { heroId: string; relicId: string },
      cb?: (r: { ok: boolean; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.equipUtilityRelic(
        boundRoom,
        boundPlayerId,
        payload.heroId,
        payload.relicId as never
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      io.to(res.room.roomCode).emit('room:state', publicRoom(res.room));
    }
  );

  socket.on(
    'hero:drinkPotion',
    (
      payload: { heroId: string; potionId?: string; targetHeroId?: string },
      cb?: (r: { ok: boolean; summary?: string; error?: string }) => void
    ) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.drinkPotion(
        boundRoom,
        boundPlayerId,
        payload.heroId,
        payload.potionId,
        payload.targetHeroId
      );
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true, summary: res.summary });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on('bleakmoor:revealSites', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.morwennaRevealWitchSites(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:state', publicRoom(res.room, true));
  });

  socket.on(
    'coop:voteYes',
    (payload: { optionId?: string }, cb?: (r: { ok: boolean; error?: string }) => void) => {
      if (!boundRoom || !boundPlayerId) return;
      const res = rooms.castActiveVote(boundRoom, boundPlayerId, payload?.optionId);
      if (!res.ok) return cb?.({ ok: false, error: res.reason });
      cb?.({ ok: true });
      broadcastAndScheduleAi(res.room.roomCode);
    }
  );

  socket.on('coop:cancelVote', (cb?: (r: { ok: boolean; error?: string }) => void) => {
    if (!boundRoom || !boundPlayerId) return;
    const res = rooms.cancelActiveVote(boundRoom, boundPlayerId);
    if (!res.ok) return cb?.({ ok: false, error: res.reason });
    cb?.({ ok: true });
    io.to(res.room.roomCode).emit('room:vote', { activeVote: null });
  });

  socket.on('room:leave', (cb?: (res: { ok: boolean }) => void) => {
    if (boundRoom && boundPlayerId) {
      const code = boundRoom;
      const pid = boundPlayerId;
      socket.leave(code);
      boundRoom = null;
      boundPlayerId = null;
      const room = rooms.setPlayerDisconnected(code, pid);
      if (room) broadcastAndScheduleAi(room.roomCode);
    }
    cb?.({ ok: true });
  });

  socket.on('error', (err) => {
    console.error(`[socket:${socket.id}] error:`, err?.message ?? err);
  });

  socket.on('disconnect', () => {
    if (boundRoom && boundPlayerId) {
      const room = rooms.setPlayerDisconnected(boundRoom, boundPlayerId);
      if (room) broadcastAndScheduleAi(room.roomCode);
    }
  });
});

process.on('SIGTERM', () => {
  flushPendingSavesSync();
  process.exit(0);
});

process.on('SIGINT', () => {
  flushPendingSavesSync();
  process.exit(0);
});

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled promise rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[server] Uncaught exception:', err);
});

const PORT = Number(process.env.PORT ?? 3001);
server.listen(PORT, () => {
  console.log(`Cinders of the Sun-Crown server listening on http://localhost:${PORT}`);
});
