import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  canHeroUseAbility,
  getEffectiveAC,
  getHeroAllAbilities,
  getHeroMilestoneTier,
  getPendingMilestoneLevel,
  getRegionForHex,
  getRollOutcomeLabel,
  getValidEnemyTargetsForHero,
  isRangedProtected,
  isSpellEquipped,
  pickSyncedBanter,
  WORLD_REGIONS,
  type Ability,
  type BarkTrigger,
  type BattleVictorySummary,
  type CombatEvent,
  type GameMode,
  type GameRoomState,
  type Hero,
  type HeroClassId,
  type HeroDraftInput,
  type PlayerZone,
  type TableReactionEvent,
} from '@four-zones/shared';
import { getSocket, subscribeNetStats, type NetStats } from './socket.ts';
import { LobbyScreen } from './components/LobbyScreen.tsx';
import {
  BattlefieldBoard,
  type FloatingPopup,
  type ProjectileVfx,
} from './components/BattlefieldBoard.tsx';
import { ActionBar } from './components/ActionBar.tsx';
import { DiceTrayAndLog } from './components/DiceTrayAndLog.tsx';
import { LootDraftModal } from './components/LootDraftModal.tsx';
import { Dice3DOverlay } from './components/Dice3DOverlay.tsx';
import { AtmosphereLayer } from './components/AtmosphereLayer.tsx';
import { DungeonFloorplan } from './components/DungeonFloorplan.tsx';
import { TurnOrderRibbon, type CombatSpeedMode } from './components/TurnOrderRibbon.tsx';
import { OverlandEventModal } from './components/OverlandEventModal.tsx';
import { BleakmoorNpcModal } from './components/BleakmoorNpcModal.tsx';
import { PartyPresenceBar } from './components/PartyPresenceBar.tsx';
import { PartyVoteBanner } from './components/PartyVoteBanner.tsx';
import { PathDiscoveryModal } from './components/PathDiscoveryModal.tsx';
import { TableChatDrawer } from './components/TableChatDrawer.tsx';
import { TradeOfferModal } from './components/TradeOfferModal.tsx';
import { TabletopPromptModal } from './components/TabletopPromptModal.tsx';
import { CookieConsentBanner } from './components/CookieConsentBanner.tsx';
import { SiteHeader } from './components/SiteHeader.tsx';
import { useGameAudioSync } from './hooks/useGameAudioSync.ts';
import { TableLoadingOverlay } from './components/TableLoadingOverlay.tsx';
import { CharacterBarkToast, type ActiveBark } from './components/CharacterBarkToast.tsx';
import {
  getCookieConsent,
  setCookieConsent,
  type CookieConsentValue,
} from './config/siteConfig.ts';
import {
  buildCompactCampaignSnapshot,
  loadMyCampaigns,
  upsertMyCampaign,
  upsertMyHero,
} from './utils/heroRoster.ts';
const TownHubModal = lazy(() =>
  import('./components/TownHubModal.tsx').then((m) => ({ default: m.TownHubModal }))
);
const CrookedRavenLounge = lazy(() =>
  import('./components/CrookedRavenLounge.tsx').then((m) => ({ default: m.CrookedRavenLounge }))
);
const RulesGuideModal = lazy(() =>
  import('./components/RulesGuideModal.tsx').then((m) => ({ default: m.RulesGuideModal }))
);
const CharacterSheetModal = lazy(() =>
  import('./components/CharacterSheetModal.tsx').then((m) => ({ default: m.CharacterSheetModal }))
);
const CodexModal = lazy(() =>
  import('./components/CodexModal.tsx').then((m) => ({ default: m.CodexModal }))
);
const OverlandMap = lazy(() =>
  import('./components/OverlandMap.tsx').then((m) => ({ default: m.OverlandMap }))
);
const DuelClashOverlay = lazy(() =>
  import('./components/DuelClashOverlay.tsx').then((m) => ({ default: m.DuelClashOverlay }))
);
const CombatVictoryModal = lazy(() =>
  import('./components/CombatVictoryModal.tsx').then((m) => ({ default: m.CombatVictoryModal }))
);
const BugReportModal = lazy(() =>
  import('./components/BugReportModal.tsx').then((m) => ({ default: m.BugReportModal }))
);
const LevelUpPerkModal = lazy(() =>
  import('./components/LevelUpPerkModal.tsx').then((m) => ({ default: m.LevelUpPerkModal }))
);
const CampfireModal = lazy(() =>
  import('./components/CampfireModal.tsx').then((m) => ({ default: m.CampfireModal }))
);
const SunCrownAltarModal = lazy(() =>
  import('./components/SunCrownAltarModal.tsx').then((m) => ({ default: m.SunCrownAltarModal }))
);
const CampaignChronicleModal = lazy(() =>
  import('./components/CampaignChronicleModal.tsx').then((m) => ({ default: m.CampaignChronicleModal }))
);
import { recordChampionVictory } from './utils/championsRoster.ts';

import {
  OutcomeSplashOverlay,
  type OutcomeSplashData,
} from './components/DmStoryStage.tsx';
import { REALM_CODEX } from '@four-zones/shared';
import { soundEngine } from './audio/soundEngine.ts';
import { getHeroPortrait, preloadCombatPortraits } from './assets/artMap.ts';
import {
  BookMarked,
  Bug,
  HelpCircle,
  Home,
  Flame,
  Music,
  Shield,
  Skull,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';

export default function App() {
  const [room, setRoom] = useState<GameRoomState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(() =>
    sessionStorage.getItem('fz_playerId')
  );
  const [error, setError] = useState<string | null>(null);
  const [selectedAbility, setSelectedAbility] = useState<Ability | null>(null);
  const [hardPush, setHardPush] = useState(false);

  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [ambienceOn, setAmbienceOn] = useState(true);
  const [showRules, setShowRules] = useState(false);
  const [showCodex, setShowCodex] = useState(false);
  const [showBugReport, setShowBugReport] = useState(false);
  const [showSunCrownAltar, setShowSunCrownAltar] = useState(false);
  const [showChronicle, setShowChronicle] = useState(false);
  const [showCampfireModal, setShowCampfireModal] = useState(false);
  const [boardShake, setBoardShake] = useState(false);
  const [perkModalHeroId, setPerkModalHeroId] = useState<string | null>(null);
  const [tableLoadingLabel, setTableLoadingLabel] = useState<string | null>(null);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [lastReadChatId, setLastReadChatId] = useState<string | null>(null);
  const [tableReactions, setTableReactions] = useState<TableReactionEvent[]>([]);
  const [cookieConsent, setCookieConsentState] = useState<CookieConsentValue>(() => getCookieConsent());
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);
  const [netStats, setNetStats] = useState<NetStats>({ status: 'offline', rttMs: null, clockOffsetMs: 0 });
  const [combatSpeed, setCombatSpeed] = useState<CombatSpeedMode>(() => {
    try {
      const saved = localStorage.getItem('fz_combatSpeed');
      if (saved === 'NORMAL' || saved === 'FAST' || saved === 'BOARD') return saved;
    } catch {
      // ignore storage errors
    }
    return 'NORMAL';
  });
  const combatSpeedRef = useRef<CombatSpeedMode>(combatSpeed);
  const handleChangeCombatSpeed = useCallback((mode: CombatSpeedMode) => {
    combatSpeedRef.current = mode;
    setCombatSpeed(mode);
    try {
      localStorage.setItem('fz_combatSpeed', mode);
    } catch {
      // ignore storage errors
    }
  }, []);
  const prevTurnAudioKeyRef = useRef<string | null>(null);
  const [sheetHeroId, setSheetHeroId] = useState<string | null>(null);
  const [diceEvent, setDiceEvent] = useState<CombatEvent | null>(null);
  const [duelQueue, setDuelQueue] = useState<CombatEvent[]>([]);
  const [pendingVictory, setPendingVictory] = useState<BattleVictorySummary | null>(null);
  const [fanfareActive, setFanfareActive] = useState(false);
  const seenVictoryIdRef = useRef<string | null>(null);
  const playedVictoryFanfareIdsRef = useRef<Set<string>>(new Set());
  const seenFinalBlowIdRef = useRef<string | null>(null);
  const [underAttackUnitId, setUnderAttackUnitId] = useState<string | null>(null);
  const [popups, setPopups] = useState<Record<string, FloatingPopup>>({});
  const [hitUnitIds, setHitUnitIds] = useState<Set<string>>(new Set());
  const [activeVfx, setActiveVfx] = useState<ProjectileVfx | null>(null);
  const [outcomeSplash, setOutcomeSplash] = useState<OutcomeSplashData | null>(null);
  const [banner, setBanner] = useState<{
    id: string;
    title: string;
    subtitle?: string;
    tone: 'GOLD' | 'CRIMSON' | 'ARCANE';
  } | null>(null);
  const [activeBark, setActiveBark] = useState<ActiveBark | null>(null);
  const lastBarkAtRef = useRef<number>(0);
  const lastSyncedBarkIdRef = useRef<string | null>(null);
  const prevRegionIdRef = useRef<string | null>(null);
  const prevSuppliesWarnRef = useRef<boolean>(false);
  const prevTombstoneHexRef = useRef<string | null>(null);
  const prevBossCombatIdRef = useRef<string | null>(null);

  const hydratedRoomCodeRef = useRef<string | null>(null);
  const lastSeenEventIdRef = useRef<string | null>(null);
  const lastRoundRef = useRef<number>(0);
  const prevRangedExposedRef = useRef<boolean>(false);
  const prevPhaseRef = useRef<string>('LOBBY');
  const prevAwaitingClashAckRef = useRef<boolean>(false);
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const scheduleTimer = (key: string, fn: () => void, ms: number) => {
    const existing = timersRef.current[key];
    if (existing) clearTimeout(existing);
    timersRef.current[key] = setTimeout(() => {
      delete timersRef.current[key];
      fn();
    }, ms);
  };

  const triggerBanner = (
    title: string,
    subtitle: string | undefined,
    tone: 'GOLD' | 'CRIMSON' | 'ARCANE'
  ) => {
    const id = `${Date.now()}_${Math.random()}`;
    setBanner({ id, title, subtitle, tone });
    scheduleTimer(
      'banner',
      () => setBanner((cur) => (cur?.id === id ? null : cur)),
      2150
    );
  };

  const triggerBark = useCallback(
    (
      trigger: BarkTrigger,
      heroesList: Hero[],
      contextKey?: string,
      preferredHeroId?: string,
      bypassCooldown = false
    ) => {
      const now = Date.now();
      if (!bypassCooldown && now - lastBarkAtRef.current < 15000) return;
      const banter = pickSyncedBanter(trigger, heroesList, contextKey, preferredHeroId);
      if (!banter) return;
      lastBarkAtRef.current = now;
      const id = `bark_${now}_${Math.random()}`;
      const durationMs = banter.reply ? 8500 : 6500;
      setActiveBark({
        id,
        heroName: banter.heroName,
        classId: banter.classId,
        portraitId: banter.portraitId,
        text: banter.line,
        durationMs,
        reply: banter.reply
          ? {
              heroName: banter.reply.heroName,
              classId: banter.reply.classId,
              portraitId: banter.reply.portraitId,
              text: banter.reply.line,
            }
          : undefined,
      });
      scheduleTimer(
        'characterBark',
        () => setActiveBark((cur) => (cur?.id === id ? null : cur)),
        durationMs
      );
    },
    []
  );

  // Server-synchronized Barks & 2-Line Party Banter (Multiplayer + Solo with AI Companions)
  useEffect(() => {
    const synced = room?.latestBark;
    if (!synced || synced.id === lastSyncedBarkIdRef.current) return;
    lastSyncedBarkIdRef.current = synced.id;
    lastBarkAtRef.current = Date.now();
    const durationMs = synced.reply ? 8500 : 6500;
    setActiveBark({
      id: synced.id,
      heroName: synced.heroName,
      classId: synced.classId,
      portraitId: synced.portraitId,
      text: synced.line,
      durationMs,
      reply: synced.reply
        ? {
            heroName: synced.reply.heroName,
            classId: synced.reply.classId,
            portraitId: synced.reply.portraitId,
            text: synced.reply.line,
          }
        : undefined,
    });
    scheduleTimer(
      'characterBark',
      () => setActiveBark((cur) => (cur?.id === synced.id ? null : cur)),
      durationMs
    );
  }, [room?.latestBark]);

  // Context-sensitive reactive Character Barks (Region Entry, Low Supplies, Tombstone Hex, Boss Sight)
  useEffect(() => {
    if (!room) return;
    if (room.phase === 'OVERLAND' && room.overland) {
      const curHex = room.overland.hexes[room.overland.currentHexId];
      if (curHex) {
        const regId = getRegionForHex(curHex.col, curHex.row);
        if (prevRegionIdRef.current && prevRegionIdRef.current !== regId) {
          triggerBark('REGION_ENTER', room.heroes, regId);
        }
        prevRegionIdRef.current = regId;

        const hasTombstoneHere = (room.overland.hexTraces ?? []).some(
          (t) => t.hexId === curHex.id && t.kind === 'TOMBSTONE'
        );
        if (hasTombstoneHere && prevTombstoneHexRef.current !== curHex.id) {
          triggerBark('TOMBSTONE', room.heroes);
        }
        prevTombstoneHexRef.current = hasTombstoneHere ? curHex.id : null;
      }

      const lowSup = (room.overland.supplies ?? 6) <= 1;
      if (lowSup && !prevSuppliesWarnRef.current) {
        triggerBark('LOW_SUPPLIES', room.heroes);
      }
      prevSuppliesWarnRef.current = lowSup;
    } else if (room.phase === 'COMBAT') {
      const boss = room.enemies.find((e) => e.hp > 0 && e.isBoss);
      if (boss && prevBossCombatIdRef.current !== boss.id) {
        prevBossCombatIdRef.current = boss.id;
        triggerBark('BOSS_SIGHT', room.heroes);
      }
      const latest = room.combatLog[room.combatLog.length - 1];
      if (latest?.isCrit && latest.actorSide === 'HERO' && latest.actorId) {
        triggerBark('NAT_20', room.heroes, undefined, latest.actorId);
      } else {
        const bloodied = room.heroes.find(
          (h) => !h.isDead && h.hp > 0 && h.hp <= Math.max(2, Math.floor(h.maxHp * 0.3))
        );
        if (bloodied) {
          triggerBark('LOW_HP', room.heroes, undefined, bloodied.id);
        }
      }
    }
  }, [room, triggerBark]);

  useEffect(() => {
    const unlock = () => soundEngine.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    const unsubNet = subscribeNetStats(setNetStats);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      unsubNet();
      for (const id of Object.values(timersRef.current)) clearTimeout(id);
      timersRef.current = {};
    };
  }, []);

  // Debounced auto-save of human characters & private host/guest table summary so clicks never stall on localStorage I/O
  useEffect(() => {
    if (!room || !playerId) return;
    const timer = setTimeout(() => {
      if (room.phase !== 'LOBBY') {
        for (const h of room.heroes) {
          if (h.ownerPlayerId === playerId && !h.isAiCompanion) {
            upsertMyHero(h, room.roomCode);
          }
        }
      }
      const isRoomHost = room.players.some((p) => p.playerId === playerId && p.isHost);
      const existing = loadMyCampaigns().find((c) => c.roomCode === room.roomCode);
      if (existing) {
        const avgLevel =
          room.heroes.length > 0
            ? Math.round(room.heroes.reduce((sum, h) => sum + (h.level ?? 1), 0) / room.heroes.length)
            : existing.avgLevel;
        const totalGold =
          room.heroes.length > 0
            ? room.heroes.reduce((sum, h) => sum + (h.gold ?? 0), 0)
            : existing.gold;
        const allDungeons = Object.values(room.overland?.dungeons ?? {});
        const megaIds = new Set(['mor_kael', 'vael_rime']);
        const standardDungeons = allDungeons.filter((d) => !megaIds.has(d.id));
        const megaDungeons = allDungeons.filter((d) => megaIds.has(d.id));
        const clearedDungeons = standardDungeons.filter((d) => d.cleared).length;
        const clearedMegaDungeons = megaDungeons.filter((d) => d.cleared).length;
        upsertMyCampaign({
          ...existing,
          tableName: existing.tableName || room.tableName,
          role: isRoomHost ? 'HOST' : existing.role ?? 'GUEST',
          partySummary:
            room.heroes.length > 0
              ? room.heroes.map((h) => `${h.name} (Tier ${getHeroMilestoneTier(h)})`).join(', ')
              : room.phase === 'LOBBY'
                ? 'Waiting in Pre-Game Lobby'
                : existing.partySummary,
          avgLevel:
            room.heroes.length > 0
              ? Math.round(room.heroes.reduce((sum, h) => sum + getHeroMilestoneTier(h), 0) / room.heroes.length)
              : existing.avgLevel,
          gold: totalGold,
          clearedDungeons,
          clearedMegaDungeons,
          totalDungeons: standardDungeons.length || 6,
          totalMegaDungeons: megaDungeons.length || 2,
          savedAt: new Date().toISOString(),
          snapshot: isRoomHost ? buildCompactCampaignSnapshot(room) : existing.snapshot,
        });
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [room, playerId]);

  // Reactive Music & Victory Fanfare choreography:
  // 1) Battle/Boss music plays during combat until the Final Blow lands visually
  // 2) On Final Blow visual impact (onFinalBlowImpact), battle music stops & the full 4.05s Victory Horn plays immediately
  // 3) All background music stays silent while the horn plays or Victory Summary is open
  // 4) Only after BOTH the horn finishes AND Victory Summary closes does Explore music resume!
  const hasLivingBoss = Boolean(room?.enemies.some((e) => e.isBoss && e.hp > 0));
  const currentTerrain = room?.overland
    ? room.overland.hexes[room.overland.currentHexId]?.terrain
    : undefined;
  const overlandWeather = room?.overland?.weather;
  const overlandTime = room?.overland?.timeOfDay;
  const lastOverlandEventIdRef = useRef<string | null>(null);
  const lastPathDiscoveryIdRef = useRef<string | null>(null);
  const lastTransformedCountRef = useRef<number>(0);

  const triggerVictoryHornOnce = useCallback((...victoryKeys: Array<string | undefined | null>) => {
    const validKeys = victoryKeys.filter((k): k is string => Boolean(k));
    if (validKeys.length === 0) return;
    if (validKeys.some((k) => playedVictoryFanfareIdsRef.current.has(k))) return;
    for (const k of validKeys) playedVictoryFanfareIdsRef.current.add(k);
    setFanfareActive(true);
    soundEngine.setMusicState('NONE');
    soundEngine.setAmbienceState('NONE');
    soundEngine.playVictory(() => {
      setFanfareActive(false);
    });
  }, []);

  useGameAudioSync({
    room,
    hasLivingBoss,
    duelQueueLength: duelQueue.length,
    pendingVictory,
    fanfareActive,
    triggerVictoryHornOnce,
    currentTerrain,
    overlandWeather,
    overlandTime,
  });

  // Automatically immortalize victorious companies in the Hall of Champions
  useEffect(() => {
    if (!room) return;
    if (room.phase === 'VICTORY') {
      recordChampionVictory({
        id: `suncrown_${room.roomCode}`,
        tableName: room.tableName || `Table #${room.roomCode}`,
        achievement: 'SUN_CROWN_REFORGED',
        turnCount: room.overland?.turnCount ?? 1,
        completedAt: new Date().toISOString(),
        heroes: room.heroes.map((h) => ({
          name: h.name,
          classId: h.classId,
          level: h.level ?? 1,
          portraitId: h.portraitId,
        })),
      });
    } else if (room.overland?.vaelRimeCleared) {
      recordChampionVictory({
        id: `vaelrime_${room.roomCode}`,
        tableName: room.tableName || `Table #${room.roomCode}`,
        achievement: 'VAEL_RIME_VANQUISHED',
        turnCount: room.overland.turnCount ?? 1,
        completedAt: new Date().toISOString(),
        heroes: room.heroes.map((h) => ({
          name: h.name,
          classId: h.classId,
          level: h.level ?? 1,
          portraitId: h.portraitId,
        })),
      });
    } else if (room.overland?.morKaelCleared) {
      recordChampionVictory({
        id: `morkael_${room.roomCode}`,
        tableName: room.tableName || `Table #${room.roomCode}`,
        achievement: 'MOR_KAEL_VANQUISHED',
        turnCount: room.overland.turnCount ?? 1,
        completedAt: new Date().toISOString(),
        heroes: room.heroes.map((h) => ({
          name: h.name,
          classId: h.classId,
          level: h.level ?? 1,
          portraitId: h.portraitId,
        })),
      });
    }
  }, [room?.phase, room?.overland?.morKaelCleared, room?.overland?.vaelRimeCleared, room?.roomCode]);

  // Contextual stingers for special Overland Events, Path Mastery, and Curse Transformations
  useEffect(() => {
    const evt = room?.overland?.pendingEvent;
    if (!evt) {
      lastOverlandEventIdRef.current = null;
      return;
    }
    if (lastOverlandEventIdRef.current === evt.id) return;
    lastOverlandEventIdRef.current = evt.id;

    const hay = `${evt.id} ${evt.title}`.toLowerCase();
    if (hay.includes('carriage')) {
      soundEngine.playCarriage();
    } else if (hay.includes('werewolf') || hay.includes('moonlit') || hay.includes('stalker')) {
      soundEngine.playWerewolf();
    } else if (hay.includes('vampire') || hay.includes('aristocrat') || hay.includes('crimson')) {
      soundEngine.playDemonLaugh();
    } else if (
      evt.kind === 'JACKPOT' ||
      hay.includes('sun-crown') ||
      hay.includes('vault') ||
      hay.includes('shrine') ||
      hay.includes('blessing')
    ) {
      soundEngine.playChoir();
    } else if (
      evt.kind === 'OMEN' ||
      hay.includes('curse') ||
      hay.includes('omen') ||
      hay.includes('witch')
    ) {
      soundEngine.playSinisterOmen();
    }
  }, [room?.overland?.pendingEvent]);

  useEffect(() => {
    const disc = room?.pendingPathDiscovery;
    if (!disc) {
      lastPathDiscoveryIdRef.current = null;
      return;
    }
    if (lastPathDiscoveryIdRef.current === disc.id) return;
    lastPathDiscoveryIdRef.current = disc.id;
    soundEngine.playChoir();
  }, [room?.pendingPathDiscovery]);

  useEffect(() => {
    const transformedCount =
      room?.heroes.filter((h) => h.darkCurse?.stage === 'TRANSFORMED').length ?? 0;
    if (transformedCount > lastTransformedCountRef.current) {
      soundEngine.playTransform();
    }
    lastTransformedCountRef.current = transformedCount;
  }, [room?.heroes]);

  useEffect(() => {
    const socket = getSocket();

    const tryReconnect = () => {
      const savedRoom = sessionStorage.getItem('fz_roomCode');
      const savedPlayer = sessionStorage.getItem('fz_playerId');
      if (savedRoom && savedPlayer) {
        setTableLoadingLabel(`Reconnecting to table #${savedRoom}…`);
        socket.emit('room:reconnect', { roomCode: savedRoom, playerId: savedPlayer }, (res: { ok: boolean }) => {
          if (!res.ok) {
            setTableLoadingLabel(null);
            sessionStorage.removeItem('fz_roomCode');
            sessionStorage.removeItem('fz_playerId');
            setPlayerId(null);
          }
        });
      }
    };
    tryReconnect();
    socket.on('connect', tryReconnect);

    const onState = (incoming: GameRoomState & { _preserveOverland?: boolean }) => {
      setTableLoadingLabel(null);
      const { _preserveOverland, ...nextRoom } = incoming;
      setRoom((prev) =>
        _preserveOverland ? { ...nextRoom, overland: prev?.overland ?? null } : nextRoom
      );

      // Initial hydration on join/resume/reconnect: seed all "already-seen" refs silently
      // so historical combat clashes, old Final Blows, old Victory modals, 3D dice & banners NEVER replay!
      if (hydratedRoomCodeRef.current !== nextRoom.roomCode) {
        hydratedRoomCodeRef.current = nextRoom.roomCode;
        const latestHistorical = nextRoom.combatLog[nextRoom.combatLog.length - 1];
        lastSeenEventIdRef.current = latestHistorical?.id ?? null;
        seenFinalBlowIdRef.current =
          nextRoom.combatLog.slice(-5).find((e) => e.isFinalBlow)?.id ?? null;
        seenVictoryIdRef.current = nextRoom.lastVictorySummary?.id ?? null;
        lastRoundRef.current = nextRoom.room.round;
        prevPhaseRef.current = nextRoom.phase;
        prevAwaitingClashAckRef.current = Boolean(nextRoom.awaitingClashAck);
        prevRangedExposedRef.current =
          nextRoom.phase === 'COMBAT' &&
          nextRoom.heroes.some((h) => h.zone === 'RANGED' && h.hp > 0) &&
          !isRangedProtected(nextRoom.heroes);
        setSelectedAbility(null);
        setDuelQueue([]);
        setPendingVictory(null);
        if (nextRoom.phase === 'COMBAT') {
          preloadCombatPortraits(nextRoom.heroes, nextRoom.enemies);
          if (nextRoom.awaitingClashAck) {
            socket.emit('combat:continueClash', () => {});
          }
        }
        return;
      }

      // Preserve Final Blow clash even after phase transitions out of COMBAT (scan last 16 events so victory/loot logs never push it out!)
      const recentFinalBlow = nextRoom.combatLog
        .slice(-16)
        .find((e) => e.isFinalBlow && e.id !== seenFinalBlowIdRef.current);
      if (recentFinalBlow) {
        seenFinalBlowIdRef.current = recentFinalBlow.id;
        setDuelQueue((prev) =>
          prev.some((e) => e.id === recentFinalBlow.id) ? prev : [...prev, recentFinalBlow]
        );
      } else if (nextRoom.phase !== 'COMBAT') {
        setDuelQueue((prev) => prev.filter((e) => Boolean(e.isFinalBlow)));
      }
      if (
        nextRoom.lastVictorySummary &&
        nextRoom.lastVictorySummary.id !== seenVictoryIdRef.current
      ) {
        seenVictoryIdRef.current = nextRoom.lastVictorySummary.id;
        setPendingVictory(nextRoom.lastVictorySummary);
      }
      setSelectedAbility(null);

      // Combat portrait preloading & phase entry stingers (music transitions are handled reactively below
      // so Combat music stays playing through the Final Blow and the Victory Fanfare finishes cleanly)
      if (nextRoom.phase === 'COMBAT') {
        preloadCombatPortraits(nextRoom.heroes, nextRoom.enemies);
        if (prevPhaseRef.current !== 'COMBAT') {
          soundEngine.playWarHorn();
        }
      } else if (nextRoom.phase === 'LOOT_DRAFT' && prevPhaseRef.current !== 'LOOT_DRAFT' && !recentFinalBlow) {
        soundEngine.playLoot();
      }
      prevPhaseRef.current = nextRoom.phase;

      // Detect round transition
      if (nextRoom.phase === 'COMBAT' && nextRoom.room.round !== lastRoundRef.current) {
        lastRoundRef.current = nextRoom.room.round;
        if (nextRoom.room.round > 1) {
          triggerBanner(
            `ROUND ${nextRoom.room.round}`,
            nextRoom.room.hazard &&
              nextRoom.room.hazard.nextTriggerRound === nextRoom.room.round + 1
              ? `${nextRoom.room.hazard.name} strikes next round!`
              : undefined,
            'GOLD'
          );
        }
      }

      // Detect Defensive broken -> Ranged Exposed tension moment!
      const hasRangedHero = nextRoom.heroes.some((h) => h.zone === 'RANGED' && h.hp > 0);
      const rangedExposedNow =
        nextRoom.phase === 'COMBAT' && hasRangedHero && !isRangedProtected(nextRoom.heroes);
      if (rangedExposedNow && !prevRangedExposedRef.current) {
        soundEngine.playTensionGong();
        triggerBanner(
          'DEFENSIVE LINE BROKEN!',
          'Heroes in Ranged are now exposed to enemy melee!',
          'CRIMSON'
        );
      }
      prevRangedExposedRef.current = rangedExposedNow;

      // Process ALL new CombatEvents FIRST so a fast AI follow-up turn in the same packet
      // is NEVER wiped when awaitingClashAck flips true -> false!
      const latest = nextRoom.combatLog[nextRoom.combatLog.length - 1];
      let hasNewCombatEvents = false;
      let incomingClashEvents: CombatEvent[] = [];
      if (latest && latest.id !== lastSeenEventIdRef.current) {
        hasNewCombatEvents = true;
        const prevIdx = lastSeenEventIdRef.current
          ? nextRoom.combatLog.findIndex((e) => e.id === lastSeenEventIdRef.current)
          : -1;
        const newEvents =
          prevIdx >= 0 ? nextRoom.combatLog.slice(prevIdx + 1) : [latest];
        lastSeenEventIdRef.current = latest.id;

        incomingClashEvents = newEvents.filter(
          (ev) =>
            (ev.actorSide === 'HERO' || ev.actorSide === 'ENEMY') &&
            Boolean(ev.targetId || ev.targetIds?.[0]) &&
            ev.vfxKind !== 'HEAL_PRAYER' &&
            ev.vfxKind !== 'MOVE' &&
            ev.vfxKind !== 'RECOVERY' &&
            ev.vfxKind !== 'HAZARD'
        );
      }

      // Only clear stale spectator clashes when awaitingClashAck flips false AND no fresh clash arrived
      if (
        prevAwaitingClashAckRef.current &&
        !nextRoom.awaitingClashAck &&
        incomingClashEvents.length === 0
      ) {
        setDuelQueue((prev) => prev.filter((e) => Boolean(e.isFinalBlow)));
      }
      prevAwaitingClashAckRef.current = Boolean(nextRoom.awaitingClashAck);

      if (latest && hasNewCombatEvents) {
        const clashEvents = incomingClashEvents;
        const isBoardMode = combatSpeedRef.current === 'BOARD';
        const bossEnemyIds = new Set(nextRoom.enemies.filter((e) => e.isBoss).map((e) => e.id));
        const modalClashEvents = isBoardMode
          ? clashEvents.filter(
              (ev) =>
                Boolean(ev.isCrit || ev.isFinalBlow) ||
                (ev.actorSide === 'ENEMY' && Boolean(ev.actorId && bossEnemyIds.has(ev.actorId)))
            )
          : clashEvents;
        const skippedBoardClashes = isBoardMode
          ? clashEvents.filter((ev) => !modalClashEvents.includes(ev))
          : [];

        if (modalClashEvents.length > 0) {
          setDuelQueue((prev) => {
            const seenIds = new Set(prev.map((e) => e.id));
            const additions = modalClashEvents.filter((e) => !seenIds.has(e.id));
            return additions.length > 0 ? [...prev, ...additions] : prev;
          });
        } else if (skippedBoardClashes.length > 0 && nextRoom.awaitingClashAck) {
          // Board-Only mode: resolve routine swings directly on the board, then auto-advance server turn!
          const lastBoardEvt = skippedBoardClashes[skippedBoardClashes.length - 1];
          const targetPortrait =
            lastBoardEvt.actorSide === 'ENEMY'
              ? nextRoom.heroes.find((h) => h.id === lastBoardEvt.targetId)?.portraitId
              : undefined;
          soundEngine.playCombatEvent(lastBoardEvt, {
            skipDuelCheck: true,
            targetHeroPortraitId: targetPortrait,
          });
          scheduleTimer(
            'boardAutoContinue',
            () => {
              getSocket().emit('combat:continueClash', () => {});
            },
            440
          );
        }

        const primaryEvt = modalClashEvents[modalClashEvents.length - 1] ?? latest;
        if (skippedBoardClashes.length === 0) {
          soundEngine.playCombatEvent(primaryEvt);
        }
        // Tactile Combat Juice: Combo Detonation SFX, Radiant Bell, and 140ms micro-shake on Crits/Combos
        if (primaryEvt.summary.includes('COMBO')) {
          soundEngine.playComboDetonate();
          setBoardShake(true);
          scheduleTimer('boardShake', () => setBoardShake(false), 180);
        } else if (primaryEvt.summary.includes('TURN UNDEAD') || primaryEvt.summary.includes('Radiant +3')) {
          soundEngine.playRadiantBell();
        } else if (primaryEvt.isCrit) {
          setBoardShake(true);
          scheduleTimer('boardShake', () => setBoardShake(false), 180);
        }

        if (primaryEvt.d20Roll !== undefined || primaryEvt.effortRoll !== undefined) {
          setDiceEvent(primaryEvt);
          scheduleTimer(
            'diceEvent',
            () => setDiceEvent((cur) => (cur?.id === primaryEvt.id ? null : cur)),
            3400
          );
        }

        // Delay NAT 20 / Crit banners until the 3D dice finish spinning so alerts never spoil the roll!
        // Duel Clash crits fire via DuelClashOverlay.onImpact right after the dice settle.
        if (primaryEvt.isCrit && clashEvents.length === 0) {
          const delayMs = primaryEvt.d20Roll !== undefined ? 1450 : 0;
          scheduleTimer(
            'critBanner',
            () => triggerBanner('NAT 20 ULTIMATE!', primaryEvt.summary, 'GOLD'),
            delayMs
          );
        } else if (primaryEvt.spellRescued) {
          soundEngine.playChoir();
          triggerBanner(
            'SPELL SAVED!',
            `${primaryEvt.abilityName ?? 'Your spell'} was rescued by a Hero Coin!`,
            'GOLD'
          );
        } else if (primaryEvt.spellLost && clashEvents.length === 0) {
          const isPrayer = primaryEvt.vfxKind === 'PRAYER' || primaryEvt.vfxKind === 'HEAL_PRAYER';
          soundEngine.playSpellFizzle(isPrayer ? 'PRAYER' : 'SPELL');
          triggerBanner(
            isPrayer ? 'PRAYER LOST UNTIL REST!' : 'SPELL LOST UNTIL REST!',
            primaryEvt.summary,
            'CRIMSON'
          );
        } else if (latest.summary.includes('Spells & Prayers Restored') || latest.summary.includes('lost spell/prayer(s) restored')) {
          soundEngine.playChoir();
          triggerBanner('SPELLS & PRAYERS RESTORED!', latest.summary, 'GOLD');
        } else if (latest.vfxKind === 'HAZARD') {
          triggerBanner('ROOM HAZARD!', latest.summary, 'CRIMSON');
        }

        // Target hero highlight when an enemy strikes
        const enemyStrike = clashEvents.find((e) => e.actorSide === 'ENEMY');
        const enemyTargetId = enemyStrike?.targetId ?? enemyStrike?.targetIds?.[0];
        if (enemyTargetId) {
          setUnderAttackUnitId(enemyTargetId);
          scheduleTimer(
            'underAttack',
            () => setUnderAttackUnitId((cur) => (cur === enemyTargetId ? null : cur)),
            2200
          );
        }

        let nextSplash: OutcomeSplashData | null = null;
        if (latest.summary.includes('DISCOVERED: THE CROOKED RAVEN')) {
          nextSplash = {
            id: latest.id,
            headline: 'DISCOVERED: THE CROOKED RAVEN!',
            subline: 'A hidden ghost tavern glows beside the forest lake.',
            tone: 'DISCOVERY',
          };
        } else if (latest.summary.includes('contracted ')) {
          nextSplash = {
            id: latest.id,
            headline: 'WILD AILMENT!',
            subline: latest.summary,
            tone: 'AILMENT',
          };
        }
        if (nextSplash) {
          setOutcomeSplash(nextSplash);
          scheduleTimer(
            'outcomeSplash',
            () => setOutcomeSplash((cur) => (cur?.id === latest.id ? null : cur)),
            1700
          );
        }

        // Projectile / slash / AoE streak on the board
        const vfxTargets = latest.targetIds?.length
          ? latest.targetIds
          : latest.targetId
            ? [latest.targetId]
            : [];
        if (latest.actorId && vfxTargets.length > 0 && latest.actorId !== vfxTargets[0]) {
          const color =
            latest.actorSide === 'ENEMY'
              ? '#ef4444'
              : latest.vfxKind === 'RANGED_SPELL'
                ? '#a78bfa'
                : latest.vfxKind === 'PRAYER' || latest.vfxKind === 'HEAL_PRAYER'
                  ? '#fde047'
                  : latest.vfxKind === 'BALLISTIC'
                    ? '#34d399'
                    : '#f87171';
          const dur = latest.actorSide === 'ENEMY' ? 750 : 620;
          setActiveVfx({
            id: latest.id,
            fromId: latest.actorId,
            toId: vfxTargets[0],
            targetIds: vfxTargets,
            vfxKind: latest.vfxKind,
            color,
            durationMs: dur,
          });
          scheduleTimer(
            'activeVfx',
            () => setActiveVfx((cur) => (cur?.id === latest.id ? null : cur)),
            dur
          );
        }

        // Target popups & hit-shake
        const targets = latest.targetIds?.length
          ? latest.targetIds
          : latest.targetId
            ? [latest.targetId]
            : [];

        if (targets.length > 0 && (latest.finalValue !== undefined || latest.isHit === false)) {
          const isHeal = latest.vfxKind === 'HEAL_PRAYER' || latest.vfxKind === 'RECOVERY';
          const text =
            latest.isHit === false
              ? (getRollOutcomeLabel(latest) ?? 'MISS!')
              : isHeal
                ? `+${latest.finalValue} HP`
                : latest.isCrit
                  ? `CRIT -${latest.finalValue}!`
                  : `-${latest.finalValue}`;
          const color =
            latest.isHit === false
              ? '#cbd5e1'
              : isHeal
                ? '#4ade80'
                : latest.isCrit
                  ? '#facc15'
                  : '#f87171';

          const nextPopups: Record<string, FloatingPopup> = {};
          const shakeSet = new Set<string>();
          for (const tid of targets) {
            nextPopups[tid] = { id: `${latest.id}_${tid}`, text, color };
            if (latest.isHit !== false && !isHeal) {
              shakeSet.add(tid);
            }
          }
          setPopups(nextPopups);
          setHitUnitIds(shakeSet);

          scheduleTimer('hitShake', () => setHitUnitIds(new Set()), 480);
          scheduleTimer('popups', () => setPopups({}), 1400);
        }
      }
    };

    const onChatDelta = (payload: { message: NonNullable<GameRoomState['chatMessages']>[number] }) => {
      if (!payload?.message) return;
      setRoom((cur) => {
        if (!cur) return cur;
        const prev = cur.chatMessages ?? [];
        if (prev.some((m) => m.id === payload.message.id)) return cur;
        return { ...cur, chatMessages: [...prev, payload.message].slice(-50) };
      });
    };

    const onVoteDelta = (payload: { activeVote: GameRoomState['activeVote'] }) => {
      setRoom((cur) => (cur ? { ...cur, activeVote: payload.activeVote ?? null } : cur));
    };

    const onClashAckDelta = (payload: { awaitingClashAck: boolean }) => {
      if (!payload.awaitingClashAck) {
        setDuelQueue((prev) => prev.filter((e) => Boolean(e.isFinalBlow)));
      }
      prevAwaitingClashAckRef.current = Boolean(payload.awaitingClashAck);
      setRoom((cur) => (cur ? { ...cur, awaitingClashAck: payload.awaitingClashAck } : cur));
    };

    const onOverlandStepDelta = (delta: {
      currentHexId: string;
      newlyVisitedHexIds: string[];
      timeOfDay: NonNullable<GameRoomState['overland']>['timeOfDay'];
      weather: NonNullable<GameRoomState['overland']>['weather'];
      turnCount: number;
      scoutedHexId: string | null;
      mapPing: NonNullable<GameRoomState['overland']>['mapPing'];
      latestLogEntry: string | null;
      heroes: GameRoomState['heroes'];
      partyGold: number;
      unlockedCodexIds: string[];
      roamingBosses: NonNullable<GameRoomState['overland']>['roamingBosses'];
      treasureHexIds: string[];
    }) => {
      setRoom((cur) => {
        if (!cur || !cur.overland) return cur;
        const nextHexes =
          delta.newlyVisitedHexIds.length > 0 ? { ...cur.overland.hexes } : cur.overland.hexes;
        for (const id of delta.newlyVisitedHexIds) {
          if (nextHexes[id]) {
            nextHexes[id] = { ...nextHexes[id], visited: true };
          }
        }
        const prevLog = cur.overland.overlandLog ?? [];
        const nextLog =
          delta.latestLogEntry && prevLog[prevLog.length - 1] !== delta.latestLogEntry
            ? [...prevLog, delta.latestLogEntry].slice(-60)
            : prevLog;
        return {
          ...cur,
          heroes: delta.heroes,
          partyGold: delta.partyGold,
          activeVote: null,
          overland: {
            ...cur.overland,
            currentHexId: delta.currentHexId,
            hexes: nextHexes,
            timeOfDay: delta.timeOfDay,
            weather: delta.weather,
            turnCount: delta.turnCount,
            scoutedHexId: delta.scoutedHexId,
            mapPing: delta.mapPing,
            overlandLog: nextLog,
            unlockedCodexIds: delta.unlockedCodexIds,
            roamingBosses: delta.roamingBosses,
            treasureHexIds: delta.treasureHexIds,
          },
        };
      });
    };

    const onTableReaction = (rx: TableReactionEvent) => {
      if (!rx?.id) return;
      setTableReactions((prev) => [...prev.slice(-4), rx]);
      window.setTimeout(() => {
        setTableReactions((prev) => prev.filter((item) => item.id !== rx.id));
      }, 3200);
    };

    socket.on('room:state', onState);
    socket.on('room:chat', onChatDelta);
    socket.on('room:vote', onVoteDelta);
    socket.on('room:clashAck', onClashAckDelta);
    socket.on('room:overlandStep', onOverlandStepDelta);
    socket.on('room:tableReaction', onTableReaction);
    return () => {
      socket.off('connect', tryReconnect);
      socket.off('room:state', onState);
      socket.off('room:chat', onChatDelta);
      socket.off('room:vote', onVoteDelta);
      socket.off('room:clashAck', onClashAckDelta);
      socket.off('room:overlandStep', onOverlandStepDelta);
      socket.off('room:tableReaction', onTableReaction);
    };
  }, []);

  const showError = (msg?: string) => {
    if (!msg) return;
    setError(msg);
    scheduleTimer('error', () => setError(null), 4000);
  };

  const handleCreateRoom = (playerName: string, mode: GameMode, hero?: Hero, tableName?: string) => {
    setTableLoadingLabel(tableName ? `Creating "${tableName}"…` : 'Creating your table…');
    getSocket().emit(
      'room:create',
      { playerName, mode, hero, tableName },
      (res: { ok: boolean; roomCode?: string; tableName?: string; playerId?: string; hostToken?: string; error?: string }) => {
        if (!res.ok) {
          setTableLoadingLabel(null);
          return showError(res.error);
        }
        if (res.roomCode && res.playerId) {
          sessionStorage.setItem('fz_roomCode', res.roomCode);
          sessionStorage.setItem('fz_playerId', res.playerId);
          setPlayerId(res.playerId);
          if (res.hostToken) {
            upsertMyCampaign({
              roomCode: res.roomCode,
              tableName: res.tableName || tableName?.trim() || `${playerName}'s Table`,
              role: 'HOST',
              hostToken: res.hostToken,
              partySummary: hero ? `${hero.name} (Tier ${hero.level ?? 1})` : 'Waiting in Pre-Game Lobby',
              avgLevel: hero?.level ?? 1,
              gold: hero?.gold ?? 20,
              clearedDungeons: 0,
              savedAt: new Date().toISOString(),
            });
          }
        }
      }
    );
  };

  const handleQuickStart = (playerName: string, classId: HeroClassId, hero?: Hero, tableName?: string) => {
    setTableLoadingLabel(tableName ? `Launching "${tableName}"…` : 'Summoning your party…');
    getSocket().emit(
      'room:quickStart',
      { playerName, classId, hero, tableName },
      (res: { ok: boolean; roomCode?: string; tableName?: string; playerId?: string; hostToken?: string; error?: string }) => {
        if (!res.ok) {
          setTableLoadingLabel(null);
          return showError(res.error);
        }
        if (res.roomCode && res.playerId) {
          sessionStorage.setItem('fz_roomCode', res.roomCode);
          sessionStorage.setItem('fz_playerId', res.playerId);
          setPlayerId(res.playerId);
          if (res.hostToken) {
            upsertMyCampaign({
              roomCode: res.roomCode,
              tableName: res.tableName || tableName?.trim() || `${playerName}'s Solo Realm`,
              role: 'HOST',
              hostToken: res.hostToken,
              partySummary: hero ? `${hero.name} (Tier ${hero.level ?? 1}) & Companions` : `${playerName} & Companions`,
              avgLevel: hero?.level ?? 1,
              gold: hero?.gold ?? 20,
              clearedDungeons: 0,
              savedAt: new Date().toISOString(),
            });
          }
        }
      }
    );
  };

  const handleJoinRoom = (roomCode: string, playerName: string, hero?: Hero) => {
    setTableLoadingLabel(`Joining table #${roomCode}…`);
    getSocket().emit(
      'room:join',
      { roomCode, playerName, hero },
      (res: { ok: boolean; roomCode?: string; tableName?: string; playerId?: string; error?: string }) => {
        if (!res.ok) {
          setTableLoadingLabel(null);
          return showError(res.error);
        }
        if (res.roomCode && res.playerId) {
          sessionStorage.setItem('fz_roomCode', res.roomCode);
          sessionStorage.setItem('fz_playerId', res.playerId);
          setPlayerId(res.playerId);
          const existing = loadMyCampaigns().find((c) => c.roomCode === res.roomCode);
          upsertMyCampaign({
            roomCode: res.roomCode,
            tableName: existing?.tableName || res.tableName || `Table #${res.roomCode}`,
            role: existing?.hostToken ? 'HOST' : 'GUEST',
            hostToken: existing?.hostToken,
            partySummary: existing?.partySummary || (hero ? `${hero.name} (Tier ${hero.level ?? 1})` : `${playerName} joined`),
            avgLevel: existing?.avgLevel ?? hero?.level ?? 1,
            gold: existing?.gold ?? hero?.gold ?? 20,
            clearedDungeons: existing?.clearedDungeons ?? 0,
            savedAt: new Date().toISOString(),
            snapshot: existing?.snapshot,
          });
        }
      }
    );
  };

  const handleLoadCampaign = (roomCode: string, playerName: string, hostToken: string) => {
    const saved = loadMyCampaigns().find((c) => c.roomCode === roomCode);
    setTableLoadingLabel(
      saved?.tableName ? `Loading "${saved.tableName}" (#${roomCode})…` : `Loading table #${roomCode}…`
    );
    getSocket().emit(
      'campaign:load',
      { roomCode, playerName, hostToken, snapshot: saved?.snapshot },
      (res: { ok: boolean; roomCode?: string; playerId?: string; error?: string }) => {
        if (!res.ok) {
          setTableLoadingLabel(null);
          return showError(res.error);
        }
        if (res.roomCode && res.playerId) {
          sessionStorage.setItem('fz_roomCode', res.roomCode);
          sessionStorage.setItem('fz_playerId', res.playerId);
          setPlayerId(res.playerId);
        }
      }
    );
  };

  const handleLeaveRoom = () => {
    // Flush latest hero & campaign snapshot immediately so leaving within 800ms never drops localStorage progress
    if (room && playerId) {
      const myHeroes = room.heroes.filter(
        (h) => !h.isAiCompanion && (h.ownerPlayerId === playerId || h.originalOwnerPlayerId === playerId)
      );
      for (const h of myHeroes) upsertMyHero(h);
      const existing = loadMyCampaigns().find((c) => c.roomCode === room.roomCode);
      if (existing) {
        const isRoomHost = Boolean(room.players.find((p) => p.playerId === playerId)?.isHost);
        const totalGold =
          room.heroes.length > 0
            ? room.heroes.reduce((sum, h) => sum + (h.gold ?? 0), 0)
            : existing.gold;
        const allDungeons = Object.values(room.overland?.dungeons ?? {});
        const megaIds = new Set(['mor_kael', 'vael_rime']);
        const standardDungeons = allDungeons.filter((d) => !megaIds.has(d.id));
        const megaDungeons = allDungeons.filter((d) => megaIds.has(d.id));
        upsertMyCampaign({
          ...existing,
          tableName: existing.tableName || room.tableName,
          role: isRoomHost ? 'HOST' : existing.role ?? 'GUEST',
          partySummary:
            room.heroes.length > 0
              ? room.heroes.map((h) => `${h.name} (Tier ${getHeroMilestoneTier(h)})`).join(', ')
              : existing.partySummary,
          avgLevel:
            room.heroes.length > 0
              ? Math.round(room.heroes.reduce((sum, h) => sum + getHeroMilestoneTier(h), 0) / room.heroes.length)
              : existing.avgLevel,
          gold: totalGold,
          clearedDungeons: standardDungeons.filter((d) => d.cleared).length,
          clearedMegaDungeons: megaDungeons.filter((d) => d.cleared).length,
          totalDungeons: standardDungeons.length || 6,
          totalMegaDungeons: megaDungeons.length || 2,
          savedAt: new Date().toISOString(),
          snapshot: isRoomHost ? buildCompactCampaignSnapshot(room) : existing.snapshot,
        });
      }
    }
    getSocket().emit('room:leave', () => {});
    sessionStorage.removeItem('fz_roomCode');
    sessionStorage.removeItem('fz_playerId');
    soundEngine.setMusicState('NONE');
    soundEngine.setAmbienceState('NONE');
    setShowLeaveConfirm(false);
    setChatOpen(false);
    setSheetHeroId(null);
    setSelectedAbility(null);
    setDuelQueue([]);
    setPendingVictory(null);
    hydratedRoomCodeRef.current = null;
    lastSeenEventIdRef.current = null;
    seenFinalBlowIdRef.current = null;
    seenVictoryIdRef.current = null;
    lastRoundRef.current = 0;
    setRoom(null);
    setPlayerId(null);
  };

  const handleAcceptCookies = () => {
    setCookieConsent('accepted');
    setCookieConsentState('accepted');
    setCookieSettingsOpen(false);
  };

  const handleRejectCookies = () => {
    setCookieConsent('rejected');
    setCookieConsentState('rejected');
    setCookieSettingsOpen(false);
  };

  const showCookieBanner = cookieConsent === null || cookieSettingsOpen;

  // Warm two-note chime when control transitions to your character's turn in combat
  useEffect(() => {
    if (!room || room.phase !== 'COMBAT') {
      prevTurnAudioKeyRef.current = null;
      return;
    }
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return;
    const hero = room.heroes.find((h) => h.id === actor.id);
    if (!hero) return;
    const roomHost = room.players.some((p) => p.playerId === playerId && p.isHost);
    const roomLeader = room.leaderPlayerId === playerId || (!room.leaderPlayerId && roomHost);
    const mine =
      (hero.ownerPlayerId === playerId && !hero.isAiCompanion) ||
      ((roomLeader || roomHost) && hero.isAiCompanion);
    const key = `${room.room.round}_${room.activeTurnIndex}_${hero.id}`;
    if (mine && prevTurnAudioKeyRef.current && prevTurnAudioKeyRef.current !== key) {
      soundEngine.playTurnStart();
    }
    prevTurnAudioKeyRef.current = key;
  }, [room, playerId]);

  // Combat keyboard shortcuts: 1-5 arm ability, P potion, R recovery, E end turn, Esc disarm
  useEffect(() => {
    if (!room || room.phase !== 'COMBAT') return;
    if (duelQueue.length > 0 || pendingVictory || sheetHeroId || showRules || showCodex || showBugReport) {
      return;
    }
    const actor = room.turnOrder[room.activeTurnIndex];
    if (!actor || actor.side !== 'HERO') return;
    const hero = room.heroes.find((h) => h.id === actor.id);
    if (!hero) return;
    const roomHost = room.players.some((p) => p.playerId === playerId && p.isHost);
    const roomLeader = room.leaderPlayerId === playerId || (!room.leaderPlayerId && roomHost);
    const mine =
      (hero.ownerPlayerId === playerId && !hero.isAiCompanion) ||
      ((roomLeader || roomHost) && hero.isAiCompanion);
    if (!mine) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toLowerCase();
      if (k === 'escape') {
        setSelectedAbility(null);
        return;
      }
      if (k >= '1' && k <= '5') {
        const idx = Number(k) - 1;
        const abilities = getHeroAllAbilities(hero).filter((ab) => isSpellEquipped(hero, ab));
        const ab = abilities[idx];
        if (!ab) return;
        const check = canHeroUseAbility(hero, ab);
        if (!check.ok) return;
        e.preventDefault();
        setSelectedAbility((cur) => {
          if (cur?.id === ab.id) return null;
          soundEngine.playAbilityArm();
          return ab;
        });
        return;
      }
      if (k === 'p' && hero.potions && hero.potions.length > 0 && !hero.potionUsedThisTurn) {
        e.preventDefault();
        getSocket().emit(
          'hero:drinkPotion',
          { heroId: hero.id, potionId: hero.potions[0].id },
          (r: { ok: boolean; error?: string }) => {
            if (r?.ok) soundEngine.playPotion();
            showError(r?.error);
          }
        );
        return;
      }
      if (k === 'r' && hero.actionRemaining > 0) {
        e.preventDefault();
        getSocket().emit('combat:recovery', (r: { ok: boolean; error?: string }) => showError(r?.error));
        return;
      }
      if (k === 'e') {
        e.preventDefault();
        getSocket().emit('combat:endTurn', (r: { ok: boolean; error?: string }) => showError(r?.error));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [room, playerId, duelQueue.length, pendingVictory, sheetHeroId, showRules, showCodex, showBugReport]);

  if (!room || room.phase === 'LOBBY') {
    return (
      <>
        <a href="#main-content" className="skip-link">Skip to main content</a>
        <AtmosphereLayer isDanger={false} banner={null} />
        <SiteHeader />
        <div style={{ position: 'relative', zIndex: 5 }}>
          <LobbyScreen
            room={room}
            playerId={playerId}
            error={error}
            onCreateRoom={handleCreateRoom}
            onQuickStart={handleQuickStart}
            onJoinRoom={handleJoinRoom}
            onLoadCampaign={handleLoadCampaign}
            onSetMode={(mode) =>
              getSocket().emit('lobby:setMode', { mode }, (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onAddHero={(draft: HeroDraftInput) =>
              getSocket().emit('lobby:addHero', draft, (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onImportHero={(hero) =>
              getSocket().emit('lobby:importHero', { hero }, (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onRemoveHero={(heroId: string) =>
              getSocket().emit('lobby:removeHero', { heroId }, (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onRenameHero={(heroId: string, name: string) =>
              getSocket().emit(
                'hero:updateProfile',
                { heroId, name },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onStartGame={() =>
              getSocket().emit('lobby:start', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onLeaveRoom={handleLeaveRoom}
            onOpenCookieSettings={() => setCookieSettingsOpen(true)}
            onOpenBugReport={() => setShowBugReport(true)}
          />
        </div>
        {tableLoadingLabel && (
          <TableLoadingOverlay
            label={tableLoadingLabel}
            onCancel={() => setTableLoadingLabel(null)}
          />
        )}
        {showBugReport && (
          <Suspense fallback={null}>
            <BugReportModal
              roomCode={room?.roomCode}
              phase={room?.phase ?? 'LOBBY'}
              onClose={() => setShowBugReport(false)}
            />
          </Suspense>
        )}
        <CookieConsentBanner
          visible={showCookieBanner}
          currentConsent={cookieConsent}
          onAccept={handleAcceptCookies}
          onReject={handleRejectCookies}
        />
      </>
    );
  }

  const activeActor = room.turnOrder[room.activeTurnIndex];
  const activeHero =
    activeActor?.side === 'HERO'
      ? room.heroes.find((h) => h.id === activeActor.id) ?? null
      : null;
  const activeEnemyId = activeActor?.side === 'ENEMY' ? activeActor.id : null;
  const isHost = room.players.some((p) => p.playerId === playerId && p.isHost);
  const isLeader = room.leaderPlayerId === playerId || (!room.leaderPlayerId && isHost);
  const connectedHumans = room.players.filter((p) => p.connected);
  const canControlActive = Boolean(
    activeHero &&
      ((activeHero.ownerPlayerId === playerId && !activeHero.isAiCompanion) ||
        ((isLeader || isHost) && activeHero.isAiCompanion))
  );

  // Determine who drives the Combat Clash Continue button in 2-4 player co-op
  const clashEvent = duelQueue[0];
  const clashHero =
    clashEvent?.actorSide === 'HERO' && clashEvent.actorId
      ? room.heroes.find((h) => h.id === clashEvent.actorId) ?? null
      : null;
  const clashOwnerPlayer = clashHero?.ownerPlayerId
    ? room.players.find((p) => p.playerId === clashHero.ownerPlayerId) ?? null
    : null;
  const leaderPlayer = room.players.find((p) => p.playerId === room.leaderPlayerId) ?? null;
  const canContinueClash =
    connectedHumans.length <= 1 ||
    isLeader ||
    Boolean(clashHero && clashHero.ownerPlayerId === playerId && !clashHero.isAiCompanion);
  const continueOwnerLabel =
    clashHero && !clashHero.isAiCompanion && clashOwnerPlayer
      ? clashOwnerPlayer.name
      : leaderPlayer?.name ?? 'Party Leader';

  const anyDying = room.heroes.some((h) => h.hp <= 0);
  const rangedExposed =
    room.heroes.some((h) => h.zone === 'RANGED' && h.hp > 0) && !isRangedProtected(room.heroes);
  const isDanger = room.phase === 'COMBAT' && (anyDying || rangedExposed);
  const hazardImminent = Boolean(
    room.room.hazard && room.room.hazard.nextTriggerRound <= room.room.round + 1
  );

  const primaryAttackAbility: Ability | null = (() => {
    if (!activeHero || !canControlActive || activeHero.actionRemaining <= 0) return null;
    const allAbs = getHeroAllAbilities(activeHero);
    const equippedWeapon = activeHero.loot.find((i) => i.slot === 'WEAPON');
    // Prefer equipped weapon attack if usable from current zone
    if (equippedWeapon) {
      const wepAb = allAbs.find(
        (ab) =>
          (ab.id === `equipped_weapon_${equippedWeapon.id}` || ab.name === equippedWeapon.name) &&
          (ab.targetScope === 'ENEMY' || ab.targetScope === 'ENEMY_LANE') &&
          canHeroUseAbility(activeHero, ab).ok
      );
      if (wepAb) return wepAb;
    }
    return (
      allAbs.find(
        (ab) =>
          (ab.targetScope === 'ENEMY' || ab.targetScope === 'ENEMY_LANE') &&
          canHeroUseAbility(activeHero, ab).ok
      ) ?? null
    );
  })();

  const handleSelectAbility = (ability: Ability | null) => {
    if (!ability) {
      setSelectedAbility(null);
      return;
    }
    soundEngine.playAbilityArm();
    if (ability.targetScope === 'SELF' || ability.targetScope === 'ALL_ALLIES') {
      getSocket().emit(
        'combat:useAbility',
        { abilityId: ability.id },
        (r: { ok: boolean; error?: string }) => showError(r?.error)
      );
      return;
    }
    if (activeHero && (ability.targetScope === 'ENEMY' || ability.targetScope === 'ENEMY_LANE')) {
      const validTargets = getValidEnemyTargetsForHero(activeHero, ability, room.enemies);
      if (validTargets.length === 1 && !(validTargets[0].chunks?.some((c) => !c.destroyed))) {
        const push = hardPush;
        setHardPush(false);
        getSocket().emit(
          'combat:useAbility',
          { abilityId: ability.id, targetId: validTargets[0].id, hardPush: push },
          (r: { ok: boolean; error?: string }) => showError(r?.error)
        );
        return;
      }
    }
    if (ability.targetScope === 'ALLY') {
      const wounded = room.heroes.filter((h) => !h.isDead && (h.hp < h.maxHp || h.dyingTimer !== null));
      if (wounded.length === 1) {
        getSocket().emit(
          'combat:useAbility',
          { abilityId: ability.id, targetId: wounded[0].id },
          (r: { ok: boolean; error?: string }) => showError(r?.error)
        );
        return;
      }
      if (room.heroes.length === 1) {
        getSocket().emit(
          'combat:useAbility',
          { abilityId: ability.id, targetId: room.heroes[0].id },
          (r: { ok: boolean; error?: string }) => showError(r?.error)
        );
        return;
      }
    }
    setSelectedAbility(ability);
  };

  return (
    <>
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <AtmosphereLayer
        isDanger={isDanger}
        weather={room.overland?.weather ?? 'CLEAR'}
        timeOfDay={room.overland?.timeOfDay ?? 'DAY'}
        banner={banner}
      />
      {tableReactions.length > 0 && (
        <div
          style={{
            position: 'fixed',
            top: 72,
            right: 18,
            zIndex: 995,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            pointerEvents: 'none',
          }}
        >
          {tableReactions.map((rx) => (
            <div
              key={rx.id}
              style={{
                background: 'rgba(15, 12, 24, 0.94)',
                border: '1px solid rgba(251, 191, 36, 0.65)',
                borderRadius: 999,
                padding: '6px 12px',
                fontSize: '0.8rem',
                color: '#fef3c7',
                boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
              }}
            >
              <strong>{rx.heroName ?? rx.playerName}:</strong> {rx.emoji} {rx.label}
            </div>
          ))}
        </div>
      )}
      {room.phase === 'COMBAT' && room.pendingTablePrompt && duelQueue.length === 0 && (() => {
        const prompt = room.pendingTablePrompt!;
        const targetHero = room.heroes.find((h) => h.id === prompt.heroId);
        const coinDonor =
          targetHero && (targetHero.heroCoins ?? 0) < 1
            ? room.heroes.find(
                (h) =>
                  h.id !== targetHero.id &&
                  !h.isDead &&
                  h.hp > 0 &&
                  (h.heroCoins ?? 0) > 0 &&
                  (h.ownerPlayerId === playerId || (isLeader && h.isAiCompanion))
              )
            : null;
        return (
          <TabletopPromptModal
            prompt={prompt}
            canRespond={
              prompt.ownerPlayerId === playerId ||
              (isLeader && Boolean(targetHero?.isAiCompanion))
            }
            onResolve={(promptId, choice) => {
              soundEngine.playDiceRoll();
              getSocket().emit(
                'combat:resolveTablePrompt',
                { promptId, choice },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              );
            }}
            onReact={(emoji, label) => {
              getSocket().emit('table:react', { emoji, label });
            }}
            coinDonorName={coinDonor?.name ?? null}
            onGiveHeroCoin={
              coinDonor && targetHero
                ? () => {
                    getSocket().emit(
                      'combat:giveHeroCoin',
                      { fromHeroId: coinDonor.id, toHeroId: targetHero.id },
                      (r: { ok: boolean; error?: string }) => showError(r?.error)
                    );
                  }
                : undefined
            }
          />
        );
      })()}
      {duelQueue[0] && (() => {
        const failedHeroId =
          duelQueue[0].actorSide === 'HERO' && duelQueue[0].isHit === false ? duelQueue[0].actorId : null;
        const failedHero = failedHeroId ? room.heroes.find((h) => h.id === failedHeroId) : null;
        const eligibleDonor =
          failedHero && failedHero.lastAttempt && !failedHero.lastAttempt.isHit && !failedHero.lastAttempt.rerolled
            ? room.heroes.find(
                (h) =>
                  h.id !== failedHero.id &&
                  !h.isDead &&
                  h.hp > 0 &&
                  (h.heroCoins ?? 0) > 0 &&
                  (h.ownerPlayerId === playerId || (isLeader && h.isAiCompanion))
              )
            : null;
        if (!eligibleDonor || !failedHero) return null;
        return (
          <div
            style={{
              position: 'fixed',
              bottom: 24,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 996,
            }}
          >
            <button
              type="button"
              className="btn btn-gold"
              style={{
                padding: '10px 18px',
                fontSize: '0.88rem',
                fontWeight: 800,
                boxShadow: '0 10px 30px rgba(245, 158, 11, 0.45)',
              }}
              onClick={() => {
                setDuelQueue((prev) => prev.slice(1));
                getSocket().emit(
                  'combat:tossHeroCoin',
                  { donorHeroId: eligibleDonor.id, targetHeroId: failedHero.id },
                  (r: { ok: boolean; error?: string }) => showError(r?.error)
                );
              }}
            >
              🪙 Toss {eligibleDonor.name}&apos;s Hero Coin to Re-Roll {failedHero.name}!
            </button>
          </div>
        );
      })()}
      {duelQueue[0] && (
        <Suspense fallback={null}>
          <DuelClashOverlay
            key={duelQueue[0].id}
            event={duelQueue[0]}
            queueRemaining={Math.max(0, duelQueue.length - 1)}
            enemies={room.enemies}
            heroes={room.heroes}
            speedMode={combatSpeed === 'FAST' || combatSpeed === 'BOARD' ? 'FAST' : 'NORMAL'}
            canContinue={canContinueClash}
            continueOwnerLabel={continueOwnerLabel}
            onImpact={(evt) => {
              if (evt.isCrit) {
                triggerBanner('NAT 20 ULTIMATE!', evt.summary, 'GOLD');
              } else if (evt.mishapText) {
                triggerBanner('MERCURIAL MISHAP!', evt.mishapText, 'ARCANE');
              }
            }}
            onFinalBlowImpact={() => {
              triggerVictoryHornOnce(
                pendingVictory?.id,
                room.lastVictorySummary?.id,
                duelQueue[0]?.id
              );
            }}
            onSpendHeroCoinReroll={() => {
              setDuelQueue((prev) => prev.slice(1));
              getSocket().emit('combat:heroCoin', { mode: 'REROLL' }, (r: { ok: boolean; error?: string }) => {
                showError(r?.error);
              });
            }}
            onContinue={() => {
              const isLastInQueue = duelQueue.length <= 1;
              setDuelQueue((prev) => prev.slice(1));
              if (isLastInQueue) {
                getSocket().emit('combat:continueClash', (r: { ok: boolean; error?: string }) =>
                  showError(r?.error)
                );
              }
            }}
          />
        </Suspense>
      )}
      {duelQueue.length === 0 && pendingVictory && (
        <Suspense fallback={null}>
          <CombatVictoryModal
            summary={pendingVictory}
            heroes={room.heroes}
            onChoosePerk={(heroId) => {
              setPendingVictory(null);
              setPerkModalHeroId(heroId);
            }}
            onContinue={() => setPendingVictory(null)}
          />
        </Suspense>
      )}
      {duelQueue.length === 0 &&
        !pendingVictory &&
        room.phase === 'OVERLAND' &&
        room.overland?.pendingEvent && (
          <OverlandEventModal
            event={room.overland.pendingEvent}
            heroes={room.heroes}
            defaultHeroId={room.heroes.find((h) => h.ownerPlayerId === playerId)?.id ?? room.heroes[0]?.id}
            partyGold={room.partyGold ?? 0}
            players={room.players}
            activeVote={room.activeVote}
            isLeader={isLeader}
            onChoose={(choiceId) =>
              getSocket().emit(
                'overland:resolveEvent',
                { choiceId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onLeaderForceVote={(optionId) =>
              getSocket().emit(
                'coop:leaderForceVote',
                { optionId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onBuyOffer={(offerId, heroId, onSuccess) =>
              getSocket().emit(
                'overland:buyMerchantItem',
                { offerId, heroId },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) {
                    const offer = room.overland?.pendingEvent?.merchantOffers?.find(
                      (o) => o.id === offerId
                    );
                    if (offer?.kind === 'POTION') {
                      soundEngine.playPotion();
                    } else {
                      soundEngine.playEquip();
                    }
                    onSuccess?.();
                  }
                  showError(r?.error);
                }
              )
            }
            onDismiss={() =>
              getSocket().emit('overland:dismissEvent', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
          />
        )}
      {duelQueue.length === 0 && !pendingVictory && !room.overland?.inCrookedRaven && <Dice3DOverlay event={diceEvent} />}

      <div
        style={{
          position: 'relative',
          zIndex: 5,
          maxWidth: 1340,
          margin: '0 auto',
          padding: '16px 18px 36px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {/* Room Header */}
        <header
          className="stone-panel"
          style={{
            padding: '12px 18px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {(() => {
            if (room.phase === 'OVERLAND' && room.overland) {
              const curHex = room.overland.hexes[room.overland.currentHexId];
              const settlement = curHex?.settlementId
                ? room.overland.settlements[curHex.settlementId]
                : undefined;
              const regionId = curHex ? getRegionForHex(curHex.col, curHex.row) : undefined;
              const regionName = regionId ? WORLD_REGIONS.find((r) => r.id === regionId)?.name : undefined;
              const title = settlement
                ? settlement.name
                : regionName ?? 'The Sun-Crown Wilds';
              return (
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--gold)', textTransform: 'uppercase', fontWeight: 700 }}>
                    Table {room.roomCode} • Overland Hexcrawl{regionName ? ` • ${regionName}` : ''} • Hex {room.overland.currentHexId}
                  </div>
                  <h1 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--gold-bright)' }}>
                    {title}
                  </h1>
                </div>
              );
            }
            if (room.phase === 'EXPLORE' && room.dungeon) {
              return (
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--gold)', textTransform: 'uppercase', fontWeight: 700 }}>
                    Table {room.roomCode} • Dungeon Delve{room.dungeon.megaFloor ? ` • Floor ${room.dungeon.megaFloor}` : ''}
                  </div>
                  <h1 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--gold-bright)' }}>
                    {room.dungeon.title}
                  </h1>
                </div>
              );
            }
            return (
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--gold)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Room {room.roomCode} • Encounter {room.room.roomIndex + 1}/{room.room.totalRooms} • Round {room.room.round}
                </div>
                <h1 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--gold-bright)' }}>
                  {room.room.name}
                </h1>
              </div>
            );
          })()}

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div
              className="badge"
              title="Live WebSocket connection & clock-sync latency"
              style={{
                background:
                  netStats.status === 'connected'
                    ? 'rgba(16, 185, 129, 0.16)'
                    : netStats.status === 'reconnecting'
                      ? 'rgba(250, 204, 21, 0.2)'
                      : 'rgba(239, 68, 68, 0.2)',
                border: `1px solid ${
                  netStats.status === 'connected'
                    ? 'rgba(52, 211, 153, 0.4)'
                    : netStats.status === 'reconnecting'
                      ? 'rgba(250, 204, 21, 0.5)'
                      : 'rgba(239, 68, 68, 0.5)'
                }`,
                color:
                  netStats.status === 'connected'
                    ? '#6ee7b7'
                    : netStats.status === 'reconnecting'
                      ? '#fde047'
                      : '#fca5a5',
                padding: '5px 10px',
                fontSize: '0.74rem',
              }}
            >
              {netStats.status === 'connected'
                ? `● Synced${netStats.rttMs !== null ? ` • ${netStats.rttMs}ms` : ''}`
                : netStats.status === 'reconnecting'
                  ? '● Reconnecting…'
                  : '● Offline'}
            </div>
            {room.phase === 'COMBAT' && (
              <div
                className="badge"
                style={{
                  background: (room.momentum ?? 0) >= 3 ? '#facc15' : 'rgba(139,92,246,0.22)',
                  color: (room.momentum ?? 0) >= 3 ? '#1a1207' : '#ddd6fe',
                  padding: '6px 12px',
                  fontSize: '0.78rem',
                }}
              >
                {(room.momentum ?? 0) >= 3
                  ? '⚡ DAWN SURGE READY (+2 EFFORT)!'
                  : `⚡ Momentum: ${room.momentum ?? 0}/3`}
              </div>
            )}
            {room.phase === 'COMBAT' && (
              <div className="badge" style={{ background: 'rgba(212,168,75,0.2)', color: 'var(--gold-bright)', padding: '6px 12px', fontSize: '0.84rem' }}>
                <Target size={14} /> Room Target: {room.room.targetNumber}
              </div>
            )}
            {room.phase === 'COMBAT' && room.room.hazard && (
              <div
                className={`badge ${hazardImminent ? 'doom-pulse' : ''}`}
                style={{
                  background: hazardImminent ? 'rgba(239,68,68,0.34)' : 'rgba(239,68,68,0.18)',
                  color: '#fca5a5',
                  padding: '6px 12px',
                  fontSize: '0.78rem',
                }}
                title={room.room.hazard.description}
              >
                <Flame size={14} /> {room.room.hazard.name} (R{room.room.hazard.nextTriggerRound})
              </div>
            )}
            {room.heroes.length > 0 && (
              <button
                className="btn"
                style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                onClick={() => setSheetHeroId(activeHero?.id ?? room.heroes[0]?.id ?? null)}
                title="Open Party Gear, Gifting & 2-Way Trade Hub"
              >
                <Users size={14} /> Gear &amp; Trade
              </button>
            )}
            {room.overland && (
              <button
                className="btn"
                style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                onClick={() => setShowCodex(true)}
                title="Realm Lore & History Codex"
              >
                <BookMarked size={14} /> Codex ({room.overland.unlockedCodexIds?.length ?? 0}/{REALM_CODEX.length})
              </button>
            )}
            {(() => {
              const perkHero = room.heroes.find((h) => Boolean(getPendingMilestoneLevel(h)));
              if (!perkHero) return null;
              const mLvl = getPendingMilestoneLevel(perkHero);
              return (
                <button
                  type="button"
                  className="btn btn-gold"
                  style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                  onClick={() => setPerkModalHeroId(perkHero.id)}
                  title={`${perkHero.name} reached Level ${mLvl}! Choose 1 of 3 Class Perks.`}
                >
                  ✨ {perkHero.name}: Lv{mLvl} Perk!
                </button>
              );
            })()}
            <button
              className="btn"
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
              onClick={() => setShowRules(true)}
              title="Cinders of the Sun-Crown — Rules & Combat Guide"
            >
              <HelpCircle size={14} /> Rules
            </button>
            <button
              className="btn"
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
              onClick={() => setShowBugReport(true)}
              title="Found a bug? Let me know"
            >
              <Bug size={14} /> Bug?
            </button>
            <button
              className={`btn ${musicOn ? 'btn-gold' : ''}`}
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
              onClick={() => {
                const next = soundEngine.toggleMusic();
                setMusicOn(next);
                setMuted(soundEngine.isMuted());
              }}
              title="Toggle Adaptive Music"
            >
              <Music size={14} /> {musicOn ? 'Music On' : 'Music Off'}
            </button>
            <button
              className={`btn ${ambienceOn ? 'btn-gold' : ''}`}
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
              onClick={() => {
                const next = soundEngine.toggleAmbience();
                setAmbienceOn(next);
                setMuted(soundEngine.isMuted());
              }}
              title="Toggle Dungeon Ambience"
            >
              <Wind size={14} /> {ambienceOn ? 'Ambience' : 'Amb Off'}
            </button>
            <button
              className="btn"
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
              onClick={() => {
                const next = !muted;
                soundEngine.setMuted(next);
                setMuted(next);
                setMusicOn(soundEngine.isMusicOn());
                setAmbienceOn(soundEngine.isAmbienceOn());
              }}
              title={muted ? 'Unmute All Audio' : 'Mute All Audio'}
              aria-label={muted ? 'Unmute All Audio' : 'Mute All Audio'}
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <button
              className="btn"
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
              onClick={() => setShowLeaveConfirm(true)}
              title="Leave Table & Return to Home Screen"
            >
              <Home size={14} /> Home
            </button>
          </div>
        </header>

        <main id="main-content" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

        {error && (
          <div
            role="alert"
            style={{
              position: 'fixed',
              top: 16,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 120,
              maxWidth: 'min(520px, 92vw)',
              background: 'rgba(127, 29, 29, 0.96)',
              border: '1.5px solid #f87171',
              color: '#fef2f2',
              padding: '10px 16px',
              borderRadius: 10,
              fontWeight: 700,
              fontSize: '0.88rem',
              boxShadow: '0 10px 28px rgba(0, 0, 0, 0.65)',
              textAlign: 'center',
            }}
          >
            {error}
          </div>
        )}

        {/* 2–4 Player Party Presence Bar & Drop-In Seat Claim */}
        <PartyPresenceBar
          room={room}
          playerId={playerId ?? ''}
          activeHeroId={activeHero?.id ?? null}
          chatOpen={chatOpen}
          unreadChatCount={(() => {
            const msgs = room.chatMessages ?? [];
            if (msgs.length === 0) return 0;
            if (!lastReadChatId) return msgs.length;
            const idx = msgs.findIndex((m) => m.id === lastReadChatId);
            return idx === -1 ? msgs.length : Math.max(0, msgs.length - 1 - idx);
          })()}
          onToggleChat={() => {
            const next = !chatOpen;
            setChatOpen(next);
            if (next) {
              const msgs = room.chatMessages ?? [];
              if (msgs.length > 0) setLastReadChatId(msgs[msgs.length - 1].id);
            }
          }}
          onClaimHero={(heroId) =>
            getSocket().emit('coop:claimHero', { heroId }, (r: { ok: boolean; error?: string }) =>
              showError(r?.error)
            )
          }
          onDropInHero={(hero) =>
            getSocket().emit('coop:dropInHero', { hero }, (r: { ok: boolean; error?: string }) =>
              showError(r?.error)
            )
          }
          onRecruitHero={(draft) =>
            getSocket().emit('town:recruitHero', { draft }, (r: { ok: boolean; error?: string }) =>
              showError(r?.error)
            )
          }
          onPassLeadership={(targetPlayerId) =>
            getSocket().emit(
              'coop:passLeadership',
              { targetPlayerId },
              (r: { ok: boolean; error?: string }) => showError(r?.error)
            )
          }
        />

        <OutcomeSplashOverlay splash={outcomeSplash} />

        {/* Victory / Defeat Banner */}
        {(room.phase === 'VICTORY' || room.phase === 'DEFEAT') && (
          <div
            className="stone-panel"
            style={{
              padding: 24,
              textAlign: 'center',
              borderColor: room.phase === 'VICTORY' ? 'var(--gold-bright)' : '#ef4444',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
              {room.phase === 'VICTORY' ? (
                <Trophy size={36} color="var(--gold-bright)" />
              ) : (
                <Skull size={36} color="#ef4444" />
              )}
            </div>
            <h2 style={{ margin: '0 0 8px', color: room.phase === 'VICTORY' ? 'var(--gold-bright)' : '#fca5a5' }}>
              {room.phase === 'VICTORY' ? 'DUNGEON CONQUERED!' : 'THE PARTY HAS FALLEN'}
            </h2>
            {room.phase === 'DEFEAT' && (
              <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: '#cbd5e1' }}>
                Unconscious companions can be dragged back to Wick Temple (50% HP, -25% rescue gold toll). Any fallen character is remembered in the Memorial Hall.
              </p>
            )}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              {room.phase === 'DEFEAT' && (
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={() =>
                    getSocket().emit('combat:recoverFromDefeat', (r: { ok: boolean; error?: string }) => {
                      if (r?.ok) soundEngine.playWickDefeatVoice();
                      showError(r?.error);
                    })
                  }
                >
                  Regroup at Wick (-25% Gold Toll)
                </button>
              )}
              <button
                type="button"
                className={room.phase === 'VICTORY' ? 'btn btn-gold' : 'btn'}
                onClick={() => {
                  sessionStorage.removeItem('fz_roomCode');
                  sessionStorage.removeItem('fz_playerId');
                  window.location.reload();
                }}
              >
                Return to Title
              </button>
            </div>
          </div>
        )}

        {/* Turn-Order Ribbon during Combat */}
        {room.phase === 'COMBAT' && (
          <TurnOrderRibbon
            turnOrder={room.turnOrder}
            activeTurnIndex={room.activeTurnIndex}
            roundNumber={room.room.round}
            heroes={room.heroes}
            enemies={room.enemies}
            combatSpeed={combatSpeed}
            onChangeCombatSpeed={handleChangeCombatSpeed}
          />
        )}

        {/* Overland Realm Map OR Dungeon Floorplan Exploration OR Four-Zone Combat Board */}
        {(room.phase === 'OVERLAND' || room.phase === 'TOWN') && room.overland ? (
          <Suspense fallback={<div className="stone-panel" style={{ padding: 28, textAlign: 'center', color: '#cbd5e1' }}>Unrolling realm map…</div>}>
          <OverlandMap
            overland={room.overland}
            heroes={room.heroes}
            partyGold={room.partyGold ?? 0}
            players={room.players}
            activeVote={room.activeVote}
            isLeader={isLeader}
            onMoveHex={(targetHexId) =>
              getSocket().emit(
                'overland:moveHex',
                { targetHexId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onEnterTown={() =>
              getSocket().emit('overland:enterTown', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onEnterDungeon={(startFloor) =>
              getSocket().emit(
                'overland:enterDungeon',
                startFloor ? { startFloor } : {},
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onEnterPathLair={() =>
              getSocket().emit('overland:enterPathLair', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onScout={() =>
              getSocket().emit('overland:scout', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onCamp={() => setShowCampfireModal(true)}
            onUseWaystone={() =>
              getSocket().emit(
                'overland:useWaystone',
                (r: { ok: boolean; error?: string; settlementName?: string }) => {
                  if (r?.ok) {
                    soundEngine.playChoir();
                    triggerBanner(
                      'WAYSTONE OF RETURN!',
                      `Warped safely back to ${r.settlementName ?? 'the nearest settlement'}!`,
                      'ARCANE'
                    );
                  }
                  showError(r?.error);
                }
              )
            }
            onPayRespects={(traceId) =>
              getSocket().emit(
                'overland:payRespects',
                { traceId },
                (r: { ok: boolean; error?: string; heroId?: string; title?: string }) => {
                  if (r?.ok) {
                    soundEngine.playChoir();
                    triggerBark('PAY_RESPECTS', room.heroes, undefined, r.heroId, true);
                  }
                  showError(r?.error);
                }
              )
            }
            onOpenSunCrownAltar={() => setShowSunCrownAltar(true)}
            onOpenChronicle={() => setShowChronicle(true)}
            onOpenPerkHero={(heroId) => setPerkModalHeroId(heroId)}
            onLeaderForceVote={(optionId) =>
              getSocket().emit(
                'coop:leaderForceVote',
                { optionId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
          />
          </Suspense>
        ) : room.phase === 'EXPLORE' && room.dungeon ? (
          <DungeonFloorplan
            dungeon={room.dungeon}
            heroes={room.heroes}
            playerId={playerId}
            isHost={isHost}
            isLeader={isLeader}
            players={room.players}
            activeVote={room.activeVote}
            canLeaveToOverland={room.mode === 'CAMPAIGN'}
            supplies={room.overland?.supplies}
            maxSupplies={8 + (room.overland?.dungeons?.ashenfell?.cleared ? 2 : 0)}
            onDrinkPotion={(heroId, potionId) =>
              getSocket().emit(
                'hero:drinkPotion',
                { heroId, potionId },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playPotion();
                  showError(r?.error);
                }
              )
            }
            onLeaderForceVote={(optionId) =>
              getSocket().emit(
                'coop:leaderForceVote',
                { optionId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onMoveToRoom={(targetRoomId) =>
              getSocket().emit(
                'dungeon:moveToRoom',
                { targetRoomId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onChooseOption={(choiceId, heroId) =>
              getSocket().emit(
                'dungeon:chooseOption',
                { choiceId, heroId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onLeaveToOverland={() =>
              getSocket().emit(
                'dungeon:leaveToOverland',
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onDescendMegaFloor={() =>
              getSocket().emit(
                'dungeon:descendFloor',
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playChoir();
                  showError(r?.error);
                }
              )
            }
          />
        ) : (
          <div className={boardShake ? 'battlefield-shake' : ''}>
          <BattlefieldBoard
            heroes={room.heroes}
            enemies={room.enemies}
            roomIndex={room.room.roomIndex}
            roomTarget={room.room.targetNumber}
            roundNumber={room.room.round}
            terrain={room.room.terrain}
            inTheDark={room.room.inTheDark}
            roomTimer={room.room.roomTimer}
            roomObjective={room.room.roomObjective}
            gmWonInitiative={room.room.gmWonInitiative}
            bestiaryKills={room.overland?.bestiaryKills}
            activeHero={activeHero}
            activeEnemyId={activeEnemyId}
            underAttackUnitId={underAttackUnitId}
            canControlActive={canControlActive}
            selectedAbility={selectedAbility}
            primaryAttackAbility={primaryAttackAbility}
            popups={popups}
            hitUnitIds={hitUnitIds}
            activeVfx={activeVfx}
            onMoveToZone={(zone: PlayerZone) => {
              setSelectedAbility(null);
              getSocket().emit('combat:move', { zone }, (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              );
            }}
            onTargetEnemy={(enemyId: string, chunkId?: string) => {
              const ab = selectedAbility ?? primaryAttackAbility;
              if (!ab) return;
              const abId = ab.id;
              const push = hardPush;
              setSelectedAbility(null);
              setHardPush(false);
              getSocket().emit(
                'combat:useAbility',
                { abilityId: abId, targetId: enemyId, hardPush: push, targetChunkId: chunkId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              );
            }}
            onTargetAlly={(heroId: string) => {
              if (!selectedAbility) return;
              const abId = selectedAbility.id;
              setSelectedAbility(null);
              getSocket().emit(
                'combat:useAbility',
                { abilityId: abId, targetId: heroId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              );
            }}
            onUseRoomTreat={() => {
              getSocket().emit('combat:useRoomTreat', (r: { ok: boolean; error?: string }) => {
                if (r?.ok) soundEngine.playChoir();
                showError(r?.error);
              });
            }}
            onWorkObjective={() => {
              getSocket().emit('combat:workObjective', (r: { ok: boolean; error?: string }) => {
                if (r?.ok) soundEngine.playAbilityArm();
                showError(r?.error);
              });
            }}
          />
          </div>
        )}

        {/* Active Turn Action Bar */}
        {room.phase === 'COMBAT' && (
          <ActionBar
            activeHero={activeHero}
            heroes={room.heroes}
            enemies={room.enemies}
            canControl={canControlActive}
            isBossFight={room.enemies.some((e) => e.isBoss && e.hp > 0)}
            selectedAbility={selectedAbility}
            primaryAttackAbility={primaryAttackAbility}
            hardPush={hardPush}
            onToggleHardPush={() => setHardPush((p) => !p)}
            onGiveHeroCoin={(fromHeroId, toHeroId) =>
              getSocket().emit(
                'combat:giveHeroCoin',
                { fromHeroId, toHeroId },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playHeroCoin();
                  showError(r?.error);
                }
              )
            }
            onStabilizeAlly={(targetHeroId) =>
              getSocket().emit(
                'combat:stabilizeAlly',
                { targetHeroId },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playChoir();
                  showError(r?.error);
                }
              )
            }
            onSelectAbility={handleSelectAbility}
            onUseUtilityRelic={(targetId) =>
              getSocket().emit(
                'combat:useRelic',
                { targetId },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playHeroCoin();
                  showError(r?.error);
                }
              )
            }
            onDrinkPotion={(heroId, potionId, targetHeroId) =>
              getSocket().emit(
                'hero:drinkPotion',
                { heroId, potionId, targetHeroId },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playPotion();
                  showError(r?.error);
                }
              )
            }
            onRecovery={() =>
              getSocket().emit('combat:recovery', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onFlee={() =>
              getSocket().emit('combat:flee', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onSpendHeroCoin={(mode) =>
              getSocket().emit('combat:heroCoin', { mode }, (r: { ok: boolean; error?: string }) => {
                if (r?.ok) soundEngine.playHeroCoin();
                showError(r?.error);
              })
            }
            onEndTurn={() =>
              getSocket().emit('combat:endTurn', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
          />
        )}

        {/* Party Index Cards Summary (hidden during COMBAT to keep 1-screen focus) */}
        {room.phase !== 'COMBAT' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10 }}>
            {room.heroes.map((h) => (
              <div
                key={h.id}
                onClick={() => setSheetHeroId(h.id)}
                className="parchment-card"
                style={{ padding: 12, display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer' }}
                title="Click to open Character Sheet, Loadout & Backpack"
              >
                <img
                  src={getHeroPortrait(h.classId, h.portraitId)}
                  alt={`${h.name} portrait`}
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 8,
                    objectFit: 'cover',
                    border: '2px solid rgba(250, 204, 21, 0.35)',
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong>{h.name} <span style={{ fontSize: '0.72rem', color: '#fde68a' }}>Lv{h.level ?? 1}</span></strong>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#cbd5e1' }}>
                      <Shield size={12} style={{ verticalAlign: 'middle' }} /> AC {getEffectiveAC(h)} • HP {h.hp}/{h.maxHp}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#cbd5e1', marginBottom: 3 }}>
                    Milestone: Tier {getHeroMilestoneTier(h)}/4 • Pack: {h.backpack?.length ?? 0}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#e2e8f0', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span>STR +{h.stats.STR}</span>
                    <span>DEX +{h.stats.DEX}</span>
                    <span>CON +{h.stats.CON}</span>
                    <span>INT +{h.stats.INT}</span>
                    <span>WIS +{h.stats.WIS}</span>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#fde68a', marginTop: 4 }}>
                    Equipped: {h.loot.map((l) => l.name).join(', ') || 'None'} <span style={{ textDecoration: 'underline', marginLeft: 4 }}>Sheet →</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Dice Tray & Combat Log */}
        <DiceTrayAndLog log={room.combatLog} />
        </main>

        {/* Loot Draft Modal (waits until Final Blow, Battle Victory & Fate Rolls finish) */}
        {duelQueue.length === 0 && !pendingVictory && (
          <LootDraftModal
            room={room}
            playerId={playerId}
            isLeader={isLeader}
            onPickLoot={(heroId, lootId) =>
              getSocket().emit('loot:pick', { heroId, lootId }, (r: { ok: boolean; error?: string }) => {
                if (r?.ok) soundEngine.playEquip();
                showError(r?.error);
              })
            }
            onSalvageLoot={(heroId, lootId) =>
              getSocket().emit(
                'loot:salvagePick',
                { heroId, lootId },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playForgeHammer();
                  showError(r?.error);
                }
              )
            }
            onFinishDraft={() =>
              getSocket().emit('loot:finish', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
          />
        )}

        {/* Town / Crooked Raven & Lazy-Loaded Modals */}
        <Suspense fallback={null}>
        {/* The Crooked Raven — Full-Bleed Atmospheric Tavern Lounge */}
        {room.phase === 'TOWN' && room.overland?.inCrookedRaven && (
          <CrookedRavenLounge
            heroes={room.heroes}
            partyGold={room.partyGold ?? 0}
            quests={room.overland.quests ?? []}
            memorialHall={room.memorialHall ?? []}
            recentLog={room.overland.overlandLog ?? []}
            onPlayGhostDice={(ghostId, heroId, wager, onResult) => {
              getSocket().emit(
                'inn:playDice',
                { ghostId, heroId, wager },
                (r: { ok: boolean; diceResult?: unknown; error?: string }) => {
                  if (r?.ok && r.diceResult && onResult) {
                    onResult(r.diceResult as never);
                  }
                  showError(r?.error);
                }
              );
            }}
            onAcceptQuest={(questId) =>
              getSocket().emit(
                'inn:acceptQuest',
                { questId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onTurnInQuest={(questId, heroId) =>
              getSocket().emit(
                'inn:turnInQuest',
                { questId, heroId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onBuyGhostRound={() =>
              getSocket().emit('inn:buyGhostRound', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onLeave={() =>
              getSocket().emit('overland:leaveTown', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
          />
        )}

        {/* Regular Town Settlements */}
        {room.phase === 'TOWN' && room.overland && !room.overland.inCrookedRaven && room.overland.activeSettlementId && (
          <TownHubModal
            settlement={
              room.overland.activeSettlementId
                ? room.overland.settlements[room.overland.activeSettlementId]
                : null
            }
            inCrookedRaven={room.overland.inCrookedRaven}
            heroes={room.heroes}
            defaultHeroId={room.heroes.find((h) => h.ownerPlayerId === playerId)?.id ?? room.heroes[0]?.id}
            partyGold={room.partyGold ?? 0}
            quests={room.overland.quests ?? []}
            bounties={room.overland.bounties ?? []}
            onAction={(action, heroId, itemId) =>
              getSocket().emit(
                'town:action',
                { action, heroId, itemId },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) {
                    if (
                      action === 'TEMPLE_LIFT_CURSE' ||
                      action === 'TEMPLE_HEAL' ||
                      action === 'SHRINE_CLEANSE'
                    ) {
                      soundEngine.playChoir();
                    } else if (action === 'BUY_ITEM' && itemId?.toLowerCase().includes('potion')) {
                      soundEngine.playPotion();
                    } else if (action === 'BUY_ITEM') {
                      soundEngine.playEquip();
                    }
                  }
                  showError(r?.error);
                }
              )
            }
            onPlayGhostDice={(ghostId, heroId, wager, onResult) => {
              getSocket().emit(
                'inn:playDice',
                { ghostId, heroId, wager },
                (r: { ok: boolean; diceResult?: unknown; error?: string }) => {
                  if (r?.ok && r.diceResult && onResult) {
                    onResult(r.diceResult as never);
                  }
                  showError(r?.error);
                }
              );
            }}
            onAcceptQuest={(questId) =>
              getSocket().emit(
                'inn:acceptQuest',
                { questId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onTurnInQuest={(questId, heroId) =>
              getSocket().emit(
                'inn:turnInQuest',
                { questId, heroId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onAcceptBounty={(bountyId) =>
              getSocket().emit(
                'bounty:accept',
                { bountyId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onTurnInBounty={(bountyId) =>
              getSocket().emit(
                'bounty:turnIn',
                { bountyId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onBuyGhostRound={() =>
              getSocket().emit('inn:buyGhostRound', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onSellItem={(heroId, backpackIndex) =>
              getSocket().emit(
                'town:sellItem',
                { heroId, backpackIndex },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onSalvageItem={(heroId, backpackIndex) =>
              getSocket().emit(
                'hero:salvageItem',
                { heroId, backpackIndex },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playForgeHammer();
                  showError(r?.error);
                }
              )
            }
            onTemperItem={(heroId, equippedIndex) =>
              getSocket().emit(
                'forge:temper',
                { heroId, equippedIndex },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playForgeHammer();
                  showError(r?.error);
                }
              )
            }
            onReforgeSuffix={(heroId, equippedIndex) =>
              getSocket().emit(
                'forge:reforge',
                { heroId, equippedIndex },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playForgeHammer();
                  showError(r?.error);
                }
              )
            }
            onMasterworkInfuse={(heroId, equippedIndex, rider) =>
              getSocket().emit(
                'forge:masterwork',
                { heroId, equippedIndex, rider },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playChoir();
                  showError(r?.error);
                }
              )
            }
            onCleanseScar={(heroId) =>
              getSocket().emit(
                'temple:cleanseScar',
                { heroId },
                (r: { ok: boolean; error?: string }) => {
                  if (r?.ok) soundEngine.playChoir();
                  showError(r?.error);
                }
              )
            }
            onLeave={() =>
              getSocket().emit('overland:leaveTown', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onRecruitHero={(draft) =>
              getSocket().emit('town:recruitHero', { draft }, (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onDismissHero={(heroId) =>
              getSocket().emit('town:dismissHero', { heroId }, (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
          />
        )}
        {room.activeVote && (
          <PartyVoteBanner
            vote={room.activeVote}
            players={room.players}
            playerId={playerId}
            isLeader={isLeader}
            onVoteYes={(optionId) =>
              getSocket().emit(
                'coop:voteYes',
                { optionId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onForceVote={(optionId) =>
              getSocket().emit(
                'coop:leaderForceVote',
                { optionId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onCancelVote={() =>
              getSocket().emit('coop:cancelVote', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
          />
        )}
        {room.overland?.bleakmoor?.activeNpcId && (
          <BleakmoorNpcModal
            npcId={room.overland.bleakmoor.activeNpcId}
            bleakmoor={room.overland.bleakmoor}
            heroes={room.heroes}
            playerId={playerId}
            isHost={isHost}
            onBuyOffer={(heroId, offerId, onDone) =>
              getSocket().emit(
                'bleakmoor:buyOffer',
                { heroId, offerId },
                (r: { ok: boolean; error?: string; message?: string }) => {
                  if (r?.ok) {
                    soundEngine.playLoot();
                    onDone(true, r.message);
                  } else {
                    showError(r?.error);
                    onDone(false);
                  }
                }
              )
            }
            onRevealSites={() =>
              getSocket().emit('bleakmoor:revealSites', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onClose={() =>
              getSocket().emit('bleakmoor:closeNpc', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
          />
        )}
        {showRules && <RulesGuideModal onClose={() => setShowRules(false)} />}
        {showCodex && room.overland && (
          <CodexModal
            unlockedIds={room.overland.unlockedCodexIds ?? []}
            bestiaryKills={room.overland.bestiaryKills ?? {}}
            onClose={() => setShowCodex(false)}
          />
        )}

        {sheetHeroId && (() => {
          const sheetHero = room.heroes.find((h) => h.id === sheetHeroId);
          if (!sheetHero) return null;
          const canManage =
            sheetHero.ownerPlayerId === playerId || ((isHost || isLeader) && sheetHero.isAiCompanion);
          return (
            <CharacterSheetModal
              hero={sheetHero}
              allHeroes={room.heroes}
              canManage={canManage}
              inCombat={room.phase === 'COMBAT'}
              onEquipRelic={(heroId, relicId) =>
                getSocket().emit(
                  'hero:equipRelic',
                  { heroId, relicId },
                  (r: { ok: boolean; error?: string }) => {
                    if (r?.ok) soundEngine.playEquip();
                    showError(r?.error);
                  }
                )
              }
              onToggleEquipSpell={(heroId, abilityId) =>
                getSocket().emit(
                  'hero:toggleEquipSpell',
                  { heroId, abilityId },
                  (r: { ok: boolean; error?: string }) => {
                    if (r?.ok) soundEngine.playEquip();
                    showError(r?.error);
                  }
                )
              }
              onChoosePerk={(heroId) => {
                setSheetHeroId(null);
                setPerkModalHeroId(heroId);
              }}
              onEquip={(heroId, backpackIndex) =>
                getSocket().emit(
                  'hero:equipItem',
                  { heroId, backpackIndex },
                  (r: { ok: boolean; error?: string }) => {
                    if (r?.ok) soundEngine.playEquip();
                    showError(r?.error);
                  }
                )
              }
              onSalvage={(heroId, backpackIndex) =>
                getSocket().emit(
                  'hero:salvageItem',
                  { heroId, backpackIndex },
                  (r: { ok: boolean; error?: string }) => {
                    if (r?.ok) soundEngine.playForgeHammer();
                    showError(r?.error);
                  }
                )
              }
              onDrinkPotion={(heroId, potionId) =>
                getSocket().emit(
                  'hero:drinkPotion',
                  { heroId, potionId },
                  (r: { ok: boolean; error?: string }) => {
                    if (r?.ok) soundEngine.playPotion();
                    showError(r?.error);
                  }
                )
              }
              onGivePotion={(fromHeroId, toHeroId, potionId) =>
                getSocket().emit(
                  'hero:givePotion',
                  { fromHeroId, toHeroId, potionId },
                  (r: { ok: boolean; error?: string }) => {
                    if (r?.ok) soundEngine.playEquip();
                    showError(r?.error);
                  }
                )
              }
              onUnequip={(heroId, equippedIndex) =>
                getSocket().emit(
                  'hero:unequipItem',
                  { heroId, equippedIndex },
                  (r: { ok: boolean; error?: string }) => {
                    if (r?.ok) soundEngine.playEquip();
                    showError(r?.error);
                  }
                )
              }
              onGiveItem={(fromHeroId, toHeroId, source, index) =>
                getSocket().emit(
                  'hero:giveItem',
                  { fromHeroId, toHeroId, source, index },
                  (r: { ok: boolean; error?: string }) => {
                    if (r?.ok) soundEngine.playEquip();
                    showError(r?.error);
                  }
                )
              }
              onGiftGold={(fromHeroId, toHeroId, amount) =>
                getSocket().emit(
                  'coop:giftGold',
                  { fromHeroId, toHeroId, amount },
                  (r: { ok: boolean; error?: string }) => showError(r?.error)
                )
              }
              onProposeTrade={(fromHeroId, toHeroId) =>
                getSocket().emit(
                  'trade:propose',
                  { fromHeroId, toHeroId },
                  (r: { ok: boolean; error?: string }) => showError(r?.error)
                )
              }
              onOptimize={(heroId) =>
                getSocket().emit(
                  'hero:optimizeLoadout',
                  { heroId },
                  (r: { ok: boolean; error?: string }) => showError(r?.error)
                )
              }
              onUpdateProfile={(heroId, updates) =>
                getSocket().emit(
                  'hero:updateProfile',
                  { heroId, ...updates },
                  (r: { ok: boolean; error?: string }) => showError(r?.error)
                )
              }
              onSelectHero={(heroId) => setSheetHeroId(heroId)}
              onClose={() => setSheetHeroId(null)}
            />
          );
        })()}
        </Suspense>

        {duelQueue.length === 0 && !pendingVictory && room.pendingPathDiscovery && (
          <PathDiscoveryModal
            discovery={room.pendingPathDiscovery}
            heroes={room.heroes}
            onResolve={(action, targetHeroId) =>
              getSocket().emit(
                'path:resolveDiscovery',
                { action, targetHeroId },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
          />
        )}

        {chatOpen && (
          <TableChatDrawer
            messages={room.chatMessages ?? []}
            playerId={playerId ?? ''}
            onSend={(text, isCallout) =>
              getSocket().emit('chat:send', { text, isCallout }, (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onClose={() => {
              setChatOpen(false);
              const msgs = room.chatMessages ?? [];
              if (msgs.length > 0) setLastReadChatId(msgs[msgs.length - 1].id);
            }}
          />
        )}

        {room.pendingTrade && (
          <TradeOfferModal
            trade={room.pendingTrade}
            heroes={room.heroes}
            playerId={playerId ?? ''}
            onUpdateOffer={(gold, backpackIndices, equippedIndices) =>
              getSocket().emit(
                'trade:update',
                { gold, backpackIndices, equippedIndices },
                (r: { ok: boolean; error?: string }) => showError(r?.error)
              )
            }
            onToggleAccept={() =>
              getSocket().emit('trade:toggleAccept', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
            onCancel={() =>
              getSocket().emit('trade:cancel', (r: { ok: boolean; error?: string }) =>
                showError(r?.error)
              )
            }
          />
        )}
        {showLeaveConfirm && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-confirm-title"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 90,
              background: 'rgba(8, 10, 15, 0.78)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
            onClick={() => setShowLeaveConfirm(false)}
          >
            <div
              className="stone-panel"
              style={{
                maxWidth: 440,
                width: '100%',
                padding: 24,
                borderColor: 'rgba(250, 204, 21, 0.45)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2
                id="leave-confirm-title"
                className="font-display"
                style={{ margin: '0 0 8px', color: 'var(--gold-bright)', fontSize: '1.25rem' }}
              >
                Return to Home Screen?
              </h2>
              <p style={{ margin: '0 0 18px', color: '#cbd5e1', fontSize: '0.9rem', lineHeight: 1.5 }}>
                Your character&apos;s XP, gold, loot &amp; Path Relics are already saved to{' '}
                <strong>Your Characters</strong>.{' '}
                {isHost
                  ? 'As host, this campaign remains saved privately on this device so you can resume anytime.'
                  : 'Your character will hand over to AI so your party can keep playing without stalling.'}
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowLeaveConfirm(false)}
                >
                  Stay in Game
                </button>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={handleLeaveRoom}
                >
                  <Home size={15} /> Return to Home
                </button>
              </div>
            </div>
          </div>
        )}
        {showBugReport && (
          <Suspense fallback={null}>
            <BugReportModal
              roomCode={room.roomCode}
              phase={room.phase}
              onClose={() => setShowBugReport(false)}
            />
          </Suspense>
        )}
        {showSunCrownAltar && room.overland && (
          <Suspense fallback={null}>
            <SunCrownAltarModal
              overland={room.overland}
              onClose={() => setShowSunCrownAltar(false)}
            />
          </Suspense>
        )}
        {showChronicle && room.overland && (
          <Suspense fallback={null}>
            <CampaignChronicleModal
              overland={room.overland}
              tableName={room.tableName}
              onClose={() => setShowChronicle(false)}
            />
          </Suspense>
        )}
        {showCampfireModal && room.overland && room.phase === 'OVERLAND' && (
          <Suspense fallback={null}>
            <CampfireModal
              heroes={room.heroes}
              overland={room.overland}
              onConfirmCamp={(campRoles) => {
                setShowCampfireModal(false);
                getSocket().emit('overland:camp', { campRoles }, (r: { ok: boolean; error?: string }) =>
                  showError(r?.error)
                );
              }}
              onClose={() => setShowCampfireModal(false)}
            />
          </Suspense>
        )}
        {perkModalHeroId && (() => {
          const perkHero = room.heroes.find((h) => h.id === perkModalHeroId);
          if (!perkHero) return null;
          return (
            <Suspense fallback={null}>
              <LevelUpPerkModal
                hero={perkHero}
                partyHeroes={room.heroes}
                onChoosePerk={(heroId, perkId) => {
                  getSocket().emit(
                    'hero:choosePerk',
                    { heroId, perkId },
                    (r: { ok: boolean; error?: string; perkName?: string }) => {
                      if (r?.ok) {
                        soundEngine.playChoir();
                        triggerBanner(
                          'MILESTONE PERK UNLOCKED!',
                          `${perkHero.name} claimed ${r.perkName ?? 'a new perk'}!`,
                          'GOLD'
                        );
                        if (!getPendingMilestoneLevel({ ...perkHero, chosenPerks: [...(perkHero.chosenPerks ?? []), perkId] })) {
                          setPerkModalHeroId(null);
                        }
                      }
                      showError(r?.error);
                    }
                  );
                }}
                onClose={() => setPerkModalHeroId(null)}
              />
            </Suspense>
          );
        })()}
        {!(room.phase === 'TOWN' && room.overland?.inCrookedRaven) && (
          <CharacterBarkToast bark={activeBark} onDismiss={() => setActiveBark(null)} />
        )}
        <CookieConsentBanner
          visible={showCookieBanner}
          currentConsent={cookieConsent}
          onAccept={handleAcceptCookies}
          onReject={handleRejectCookies}
        />
      </div>
    </>
  );
}
