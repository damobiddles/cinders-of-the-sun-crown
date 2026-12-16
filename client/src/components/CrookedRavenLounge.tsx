import React, { useEffect, useRef, useState } from 'react';
import {
  BLUE_FEATHER_GHOSTS,
  type FallenHeroMemorial,
  type GhostDiceResult,
  type GhostQuestState,
  type Hero,
} from '@four-zones/shared';
import {
  Beer,
  Dices,
  DoorOpen,
  Flame,
  MessageCircle,
  MessageCircleOff,
  Music,
  ScrollText,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { getHeroPortrait } from '../assets/artMap.ts';
import { soundEngine } from '../audio/soundEngine.ts';
import {
  SEASON_OVERRIDE_OPTIONS,
  loadSeasonOverride,
  resolveActiveSeason,
  saveSeasonOverride,
  type WickSeasonOverride,
} from '../utils/wickSeasons.ts';

interface Props {
  heroes: Hero[];
  partyGold: number;
  quests: GhostQuestState[];
  memorialHall?: FallenHeroMemorial[];
  recentLog: string[];
  onPlayGhostDice: (
    ghostId: string,
    heroId: string,
    wager: number,
    onResult?: (res: GhostDiceResult) => void
  ) => void;
  onAcceptQuest: (questId: string) => void;
  onTurnInQuest: (questId: string, heroId: string) => void;
  onBuyGhostRound: () => void;
  onLeave: () => void;
}

interface SmokePuff {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface GlowMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  color: string;
}

export const CrookedRavenLounge: React.FC<Props> = ({
  heroes,
  partyGold,
  quests,
  memorialHall = [],
  recentLog,
  onPlayGhostDice,
  onAcceptQuest,
  onTurnInQuest,
  onBuyGhostRound,
  onLeave,
}) => {
  const [seasonOverride, setSeasonOverride] = useState<WickSeasonOverride>(() => loadSeasonOverride());
  const activeSeason = resolveActiveSeason(seasonOverride);
  const [bgSrc, setBgSrc] = useState(activeSeason.ravenImageSrc);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setBgSrc(activeSeason.ravenImageSrc);
    setVideoFailed(false);
  }, [activeSeason.ravenImageSrc, activeSeason.ravenVideoSrc]);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [drawer, setDrawer] = useState<'NONE' | 'DICE' | 'QUESTS' | 'MEMORIAL'>('NONE');
  const [toastNote, setToastNote] = useState<string | null>(null);
  const [selectedHeroId, setSelectedHeroId] = useState<string>(heroes[0]?.id ?? '');
  const [selectedGhostId, setSelectedGhostId] = useState<string>(BLUE_FEATHER_GHOSTS[0]?.id ?? 'liblo');
  const [wager, setWager] = useState<number>(15);
  const [diceRolling, setDiceRolling] = useState<boolean>(false);
  const [tumbleFaces, setTumbleFaces] = useState<[number, number, number, number]>([4, 2, 5, 1]);
  const [lastDiceResult, setLastDiceResult] = useState<GhostDiceResult | null>(null);
  const [winStreak, setWinStreak] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.55);
  const [chatterMuted, setChatterMuted] = useState<boolean>(false);
  const [trackTitle, setTrackTitle] = useState<string>(() => soundEngine.getTavernTrackTitle());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevDiceLineRef = useRef<string | undefined>(undefined);
  const selectedHero = heroes.find((h) => h.id === selectedHeroId) ?? heroes[0];
  const latestDiceLine = [...recentLog]
    .reverse()
    .find((line) => line.includes('Dice') || line.includes('2d6') || line.includes('wager') || line.includes('Liblo'));

  const showToast = (msg: string) => {
    setToastNote(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastNote(null);
      toastTimerRef.current = null;
    }, 4800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Celebrate new 2d6 Dice results with audio + toast feedback
  useEffect(() => {
    if (!latestDiceLine) return;
    if (prevDiceLineRef.current !== undefined && prevDiceLineRef.current !== latestDiceLine) {
      if (latestDiceLine.includes('wins') || latestDiceLine.includes('WIN')) {
        soundEngine.playLoot();
      }
      showToast(latestDiceLine);
    }
    prevDiceLineRef.current = latestDiceLine;
  }, [latestDiceLine]);

  // Start ambient tavern music + random unattributed natural voice chatter on mount
  useEffect(() => {
    soundEngine.startTavernLounge(volume);
    const unsub = soundEngine.onTavernTrackChange(setTrackTitle);
    return () => {
      unsub();
      soundEngine.stopTavernLounge();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live animated wafting smoke & glowing magical motes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const smokePuffs: SmokePuff[] = Array.from({ length: 18 }, () => ({
      x: Math.random() * w,
      y: h * (0.35 + Math.random() * 0.65),
      r: 55 + Math.random() * 110,
      vx: -0.18 + Math.random() * 0.42,
      vy: -0.22 - Math.random() * 0.35,
      alpha: 0.03 + Math.random() * 0.045,
      life: Math.random() * 600,
      maxLife: 450 + Math.random() * 350,
    }));

    const motes: GlowMote[] = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.5 + Math.random() * 2.8,
      vx: -0.2 + Math.random() * 0.4,
      vy: -0.18 - Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      color: i % 3 === 0 ? '147, 197, 253' : i % 3 === 1 ? '253, 224, 71' : '196, 181, 253',
    }));

    const tick = (t: number) => {
      if (document.hidden) {
        animId = requestAnimationFrame(tick);
        return;
      }
      ctx.clearRect(0, 0, w, h);

      // Soft wafting smoke wisps
      for (const s of smokePuffs) {
        s.x += s.vx + Math.sin(t * 0.0005 + s.y * 0.01) * 0.16;
        s.y += s.vy;
        s.life += 1;
        if (s.y < -s.r || s.life > s.maxLife) {
          s.x = Math.random() * w;
          s.y = h + s.r * 0.5;
          s.life = 0;
        }
        const fade = Math.sin((s.life / s.maxLife) * Math.PI);
        const grad = ctx.createRadialGradient(s.x, s.y, s.r * 0.1, s.x, s.y, s.r);
        grad.addColorStop(0, `rgba(216, 224, 240, ${s.alpha * fade})`);
        grad.addColorStop(1, 'rgba(216, 224, 240, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Magical glowing motes & embers
      for (const m of motes) {
        m.x += m.vx + Math.sin(t * 0.001 + m.phase) * 0.25;
        m.y += m.vy;
        if (m.y < -12) {
          m.y = h + 12;
          m.x = Math.random() * w;
        }
        if (m.x < -12) m.x = w + 12;
        if (m.x > w + 12) m.x = -12;

        const twinkle = 0.45 + 0.55 * Math.sin(t * 0.0028 + m.phase);
        const glow = ctx.createRadialGradient(m.x, m.y, 0.2, m.x, m.y, m.r * 4.2);
        glow.addColorStop(0, `rgba(${m.color}, ${0.85 * twinkle})`);
        glow.addColorStop(0.45, `rgba(${m.color}, ${0.32 * twinkle})`);
        glow.addColorStop(1, `rgba(${m.color}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    if (drawer === 'NONE') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer('NONE');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  const readyOrActiveQuests = quests.filter((q) => q.status !== 'COMPLETED');

  return (
    <div
      role="dialog"
      aria-label="The Crooked Raven Tavern Lounge"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 65,
        background: '#080a10',
        overflow: 'hidden',
      }}
    >
      {/* Living Ambient Tavern Video Loop (Seasonal auto-upgrade + instant .webp fallback) */}
      {!prefersReducedMotion && !videoFailed ? (
        <video
          key={activeSeason.ravenVideoSrc}
          className="crooked-raven-video"
          src={activeSeason.ravenVideoSrc}
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          onError={() => setVideoFailed(true)}
        />
      ) : (
        <img
          className="crooked-raven-video"
          src={bgSrc}
          alt={`The Crooked Raven Tavern (${activeSeason.label})`}
          onError={() => {
            if (bgSrc !== '/assets/art/crooked-raven.webp') {
              setBgSrc('/assets/art/crooked-raven.webp');
            }
          }}
        />
      )}

      {/* Warm Hearth & Edge Vignette */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(251, 191, 36, 0.06) 0%, rgba(8, 10, 18, 0.42) 68%, rgba(6, 8, 14, 0.82) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Animated Wafting Smoke & Magical Glowing Motes */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      />

      {/* Zero-Overlap Responsive Flex Chrome (Top Header + Flexible Drawer Stage + Bottom Dock) */}
      <div
        style={{
          position: 'relative',
          zIndex: 3,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 10,
          padding: '14px 14px calc(14px + env(safe-area-inset-bottom, 0px))',
          boxSizing: 'border-box',
          pointerEvents: 'none',
        }}
      >
      {/* Responsive Top Header Bar (Tavern Plaque + Now Playing) */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 10,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            pointerEvents: 'auto',
            padding: '10px 16px',
            borderRadius: 12,
            background: 'rgba(11, 14, 24, 0.74)',
            border: '1px solid rgba(191, 167, 238, 0.32)',
            backdropFilter: 'blur(8px)',
            maxWidth: 'min(420px, 100%)',
          }}
        >
          <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#c4b5fd', fontWeight: 700 }}>
            Hidden Forest-Lake Sanctuary
          </div>
          <h1 className="font-display" style={{ margin: '2px 0 2px', fontSize: '1.3rem', color: '#fde68a' }}>
            The Crooked Raven
          </h1>
          <div style={{ fontSize: '0.76rem', color: '#cbd5e1', fontStyle: 'italic' }}>
            Pull up a stool, listen to old friends chatter by the hearth, and roll the bones.
          </div>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 8 }}>
            {SEASON_OVERRIDE_OPTIONS.map((opt) => {
              const active = seasonOverride === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn ${active ? 'btn-gold' : ''}`}
                  style={{ padding: '2px 7px', fontSize: '0.65rem', minHeight: 22 }}
                  onClick={() => {
                    setSeasonOverride(opt.id);
                    saveSeasonOverride(opt.id);
                  }}
                  title={`Preview ${opt.label} season`}
                >
                  {opt.icon} {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '7px 12px',
            borderRadius: 999,
            background: 'rgba(11, 14, 24, 0.74)',
            border: '1px solid rgba(191, 167, 238, 0.28)',
            backdropFilter: 'blur(8px)',
            fontSize: '0.76rem',
            color: '#e2e8f0',
          }}
        >
          <Music size={13} color="#c4b5fd" />
          <span>{trackTitle}</span>
          <button
            type="button"
            className="btn"
            style={{ padding: '2px 7px', fontSize: '0.7rem', minHeight: 24 }}
            title="Next tavern track"
            onClick={() => setTrackTitle(soundEngine.nextTavernTrack())}
          >
            <SkipForward size={12} />
          </button>
        </div>
      </div>

      {/* Middle Flexible Stage: Toast + Open Drawer (guaranteed never to overlap bottom dock!) */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          alignItems: drawer === 'MEMORIAL' ? 'flex-end' : 'flex-start',
          gap: 10,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
      {/* Floating Celebratory Tavern Feedback Toast (Buy a Round, Dice Wins, Quests, Memorial Toasts) */}
      {toastNote && (
        <div
          role="status"
          aria-live="polite"
          style={{
            alignSelf: 'center',
            marginBottom: 'auto',
            maxWidth: 'min(560px, 100%)',
            padding: '10px 18px',
            borderRadius: 12,
            background: 'linear-gradient(135deg, rgba(16, 20, 32, 0.95), rgba(38, 28, 16, 0.94))',
            border: '1px solid rgba(250, 204, 21, 0.65)',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.7), 0 0 18px rgba(250, 204, 21, 0.2)',
            color: '#fef08a',
            fontSize: '0.86rem',
            fontWeight: 700,
            textAlign: 'center',
            pointerEvents: 'none',
            animation: 'barkSlideUp 0.25s ease-out both',
          }}
        >
          {toastNote}
        </div>
      )}

      {/* Compact Floating Corner Drawer: 2d6 Tavern Dice */}
      {drawer === 'DICE' && (
        <div
          className="stone-panel"
          style={{
            pointerEvents: 'auto',
            width: 'min(420px, 100%)',
            maxHeight: '100%',
            overflowY: 'auto',
            padding: 16,
            background: 'rgba(12, 16, 28, 0.9)',
            backdropFilter: 'blur(10px)',
            borderColor: 'rgba(159, 132, 212, 0.45)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong className="font-display" style={{ color: '#fde68a', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Dices size={16} color="#c4b5fd" /> Tavern Dice (2d6)
            </strong>
            <button type="button" className="btn" style={{ padding: '4px 8px' }} onClick={() => setDrawer('NONE')}>
              <X size={14} />
            </button>
          </div>

          <div style={{ fontSize: '0.76rem', color: '#cbd5e1', marginBottom: 10 }}>
            Pick a seat and wager gold on 2d6 against the old regulars (ties reroll at Liblo’s table!).
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {heroes.map((h) => (
              <button
                key={h.id}
                type="button"
                className={`btn ${selectedHero?.id === h.id ? 'btn-gold' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                onClick={() => setSelectedHeroId(h.id)}
              >
                {h.name} ({h.gold ?? 0}g)
              </button>
            ))}
          </div>

          <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginBottom: 6 }}>Opponent at the Table:</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {BLUE_FEATHER_GHOSTS.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`btn ${selectedGhostId === g.id ? 'btn-gold' : ''}`}
                style={{
                  padding: '4px 9px',
                  fontSize: '0.73rem',
                  borderColor: g.isMemorial ? 'rgba(250, 204, 21, 0.7)' : undefined,
                }}
                onClick={() => {
                  setSelectedGhostId(g.id);
                  const clip = g.voiceClips[Math.floor(Math.random() * g.voiceClips.length)];
                  if (clip) soundEngine.playGhostVoice(clip);
                }}
              >
                {g.isMemorial ? `✦ ${g.name}` : g.name}
              </button>
            ))}
          </div>
          {(() => {
            const cur = BLUE_FEATHER_GHOSTS.find((g) => g.id === selectedGhostId);
            if (!cur) return null;
            return (
              <div
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  marginBottom: 12,
                  background: cur.isMemorial ? 'rgba(250, 204, 21, 0.1)' : 'rgba(15, 20, 32, 0.65)',
                  border: cur.isMemorial
                    ? '1px solid rgba(250, 204, 21, 0.5)'
                    : '1px solid rgba(148, 163, 184, 0.25)',
                  fontSize: '0.78rem',
                  color: '#e2e8f0',
                }}
              >
                <div style={{ fontWeight: 700, color: cur.isMemorial ? '#fde68a' : '#f8fafc', marginBottom: 2 }}>
                  {cur.isMemorial ? `✦ ${cur.name} — ${cur.title} (In Loving Memory)` : `${cur.name} — ${cur.title}`}
                </div>
                <div style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', color: '#cbd5e1' }}>
                  {cur.bio}
                </div>
              </div>
            );
          })()}

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>Stakes:</span>
            {[5, 15, 30].map((amt) => (
              <button
                key={amt}
                type="button"
                className={`btn ${wager === amt ? 'btn-gold' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                onClick={() => setWager(amt)}
              >
                {amt}g
              </button>
            ))}
            {winStreak > 0 && (
              <span
                className="badge"
                style={{
                  background: 'rgba(184, 147, 72, 0.2)',
                  border: '1px solid #b89348',
                  color: '#fde68a',
                  fontSize: '0.7rem',
                }}
              >
                🔥 {winStreak} Win Streak
              </span>
            )}
            <button
              type="button"
              className="btn btn-gold"
              style={{ marginLeft: 'auto', padding: '6px 14px' }}
              disabled={diceRolling || !selectedHero || (selectedHero.gold ?? 0) < wager}
              onClick={() => {
                if (!selectedHero || diceRolling) return;
                soundEngine.playDiceRoll();
                setDiceRolling(true);
                const iv = setInterval(() => {
                  setTumbleFaces([
                    1 + Math.floor(Math.random() * 6),
                    1 + Math.floor(Math.random() * 6),
                    1 + Math.floor(Math.random() * 6),
                    1 + Math.floor(Math.random() * 6),
                  ]);
                }, 70);
                onPlayGhostDice(selectedGhostId, selectedHero.id, wager, (res) => {
                  setTimeout(() => {
                    clearInterval(iv);
                    setDiceRolling(false);
                    setLastDiceResult(res);
                    if (res.won) {
                      setWinStreak((s) => s + 1);
                      soundEngine.playLoot();
                    } else if (!res.tied) {
                      setWinStreak(0);
                    }
                  }, 420);
                });
                setTimeout(() => {
                  clearInterval(iv);
                  setDiceRolling(false);
                }, 1500);
              }}
            >
              <Dices size={14} /> {diceRolling ? 'Rolling…' : `Roll 2d6 (${wager}g)`}
            </button>
          </div>

          <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginBottom: 10 }}>
            Roll <strong>Boxcars (12)</strong> &amp; win to claim a <strong>Rare Tavern Trinket</strong> (+1 CHA, +1 Effort) &amp; +1 Hero Coin!
          </div>

          {(diceRolling || lastDiceResult) && (() => {
            const pips = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
            const pDice: [number, number] = diceRolling
              ? [tumbleFaces[0], tumbleFaces[1]]
              : lastDiceResult!.playerDice;
            const gDice: [number, number] = diceRolling
              ? [tumbleFaces[2], tumbleFaces[3]]
              : lastDiceResult!.ghostDice;
            const pSum = pDice[0] + pDice[1];
            const gSum = gDice[0] + gDice[1];
            const borderColor = diceRolling
              ? '#9268c7'
              : lastDiceResult?.won
                ? '#b89348'
                : lastDiceResult?.tied
                  ? '#64748b'
                  : '#991b1b';
            return (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 4,
                  background: '#110f19',
                  border: `1.5px solid ${borderColor}`,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 10, textAlign: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {selectedHero?.name ?? 'You'}
                    </div>
                    <div style={{ fontSize: '1.75rem', lineHeight: 1.15, color: '#fde68a', letterSpacing: '0.08em' }}>
                      {pips[pDice[0]]} {pips[pDice[1]]}
                    </div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#f8fafc' }}>{pSum}</div>
                  </div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#94a3b8' }}>VS</div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {lastDiceResult?.ghostName ?? BLUE_FEATHER_GHOSTS.find((g) => g.id === selectedGhostId)?.name ?? 'Patron'}
                    </div>
                    <div style={{ fontSize: '1.75rem', lineHeight: 1.15, color: '#c4b5fd', letterSpacing: '0.08em' }}>
                      {pips[gDice[0]]} {pips[gDice[1]]}
                    </div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#f8fafc' }}>{gSum}</div>
                  </div>
                </div>
                {!diceRolling && lastDiceResult && (
                  <>
                    <div
                      style={{
                        marginTop: 8,
                        paddingTop: 7,
                        borderTop: '1px solid rgba(255,255,255,0.1)',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: lastDiceResult.won ? '#fde047' : lastDiceResult.tied ? '#cbd5e1' : '#fca5a5',
                      }}
                    >
                      {lastDiceResult.summary}
                    </div>
                    <div style={{ marginTop: 4, fontSize: '0.74rem', fontFamily: 'var(--font-serif)', fontStyle: 'italic', color: '#cbd5e1' }}>
                      {lastDiceResult.banter}
                    </div>
                    {lastDiceResult.boxcarsPrize && (
                      <div style={{ marginTop: 6, fontSize: '0.78rem', fontWeight: 800, color: '#fde047' }}>
                        ★ BOXCARS JACKPOT: {lastDiceResult.boxcarsPrize}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })()}

          {!lastDiceResult && latestDiceLine && (
            <div
              style={{
                padding: '8px 10px',
                borderRadius: 4,
                background: 'rgba(70, 39, 104, 0.25)',
                border: '1px solid rgba(146, 104, 199, 0.45)',
                color: '#f5f3ff',
                fontSize: '0.78rem',
              }}
            >
              {latestDiceLine}
            </div>
          )}
        </div>
      )}

      {/* Compact Floating Corner Drawer: Tavern Quests */}
      {drawer === 'QUESTS' && (
        <div
          className="stone-panel"
          style={{
            pointerEvents: 'auto',
            width: 'min(440px, 100%)',
            maxHeight: '100%',
            overflowY: 'auto',
            padding: 16,
            background: 'rgba(12, 16, 28, 0.9)',
            backdropFilter: 'blur(10px)',
            borderColor: 'rgba(159, 132, 212, 0.45)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong className="font-display" style={{ color: '#fde68a', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <ScrollText size={16} color="#c4b5fd" /> Tavern Quests
            </strong>
            <button type="button" className="btn" style={{ padding: '4px 8px' }} onClick={() => setDrawer('NONE')}>
              <X size={14} />
            </button>
          </div>

          {quests.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>No tavern quests posted right now.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {quests.map((q) => (
                <div
                  key={q.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 9,
                    background: 'rgba(15, 20, 34, 0.78)',
                    border: '1px solid rgba(191, 167, 238, 0.25)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '0.84rem', color: '#f8fafc' }}>{q.title}</strong>
                    <span className="badge" style={{ fontSize: '0.68rem', background: 'rgba(139, 92, 246, 0.2)', color: '#ddd6fe' }}>
                      {q.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#cbd5e1', margin: '4px 0 8px' }}>{q.description}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem' }}>
                    <span style={{ color: '#fde68a' }}>
                      Reward: {q.rewardGold}g • {q.rewardXp} XP ({q.progress}/{q.goal})
                    </span>
                    {q.status === 'AVAILABLE' && (
                      <button type="button" className="btn btn-gold" style={{ padding: '4px 10px', fontSize: '0.74rem' }} onClick={() => onAcceptQuest(q.id)}>
                        Accept
                      </button>
                    )}
                    {q.status === 'READY' && selectedHero && (
                      <button
                        type="button"
                        className="btn btn-gold"
                        style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                        onClick={() => onTurnInQuest(q.id, selectedHero.id)}
                      >
                        Claim ({selectedHero.name})
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {drawer === 'MEMORIAL' && (
        <div
          style={{
            pointerEvents: 'auto',
            width: 'min(420px, 100%)',
            maxHeight: '100%',
            overflowY: 'auto',
            padding: 16,
            borderRadius: 14,
            background: 'rgba(12, 14, 24, 0.92)',
            border: '1px solid rgba(250, 204, 21, 0.35)',
            backdropFilter: 'blur(12px)',
            boxShadow: '0 18px 44px rgba(0, 0, 0, 0.78)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong className="font-display" style={{ color: '#fef08a', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Flame size={16} /> Memorial Hall of the Fallen
            </strong>
            <button type="button" className="btn" style={{ padding: '4px 8px', minHeight: 28 }} onClick={() => setDrawer('NONE')}>
              <X size={14} />
            </button>
          </div>
          {toastNote && (
            <div style={{ marginBottom: 10, padding: '6px 10px', borderRadius: 8, background: 'rgba(250, 204, 21, 0.14)', color: '#fef08a', fontSize: '0.78rem' }}>
              🍺 {toastNote}
            </div>
          )}
          {memorialHall.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.5 }}>
              The hearth-wall is quiet for now. Any companion who crosses through the veil of death in a Blaze of Glory or Risk It All will have their name and final deed carved here forever.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {memorialHall.map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    background: 'rgba(20, 24, 38, 0.86)',
                    border: '1px solid rgba(196, 181, 253, 0.28)',
                    display: 'flex',
                    gap: 10,
                    alignItems: 'flex-start',
                  }}
                >
                  <img
                    src={getHeroPortrait(m.classId, m.portraitId)}
                    alt={m.heroName}
                    style={{ width: 46, height: 46, borderRadius: 8, objectFit: 'cover', filter: 'grayscale(55%)', border: '1px solid rgba(250, 204, 21, 0.4)' }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: '#fef08a', fontSize: '0.88rem' }}>
                      {m.heroName} <span style={{ color: '#cbd5e1', fontWeight: 500, fontSize: '0.74rem' }}>• Lv{m.level} {m.classId}</span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#e2e8f0', marginTop: 2 }}>{m.finalDeed}</div>
                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: 2 }}>{m.cause}</div>
                  </div>
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '4px 8px', fontSize: '0.7rem', minHeight: 28, whiteSpace: 'nowrap' }}
                    onClick={() => {
                      soundEngine.playChoir();
                      showToast(`🍺 The tavern raises a glass to ${m.heroName}. May their cinder never fade.`);
                    }}
                  >
                    🍺 Toast
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      </div>

      {/* Sleek Translucent Bottom Sanctuary Dock */}
      <div
        style={{
          flexShrink: 0,
          alignSelf: 'center',
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          justifyContent: 'center',
          padding: '10px 14px',
          borderRadius: 14,
          background: 'rgba(11, 14, 24, 0.86)',
          border: '1px solid rgba(191, 167, 238, 0.34)',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.65)',
          maxWidth: '100%',
        }}
      >
        <button
          type="button"
          className={`btn ${drawer === 'DICE' ? 'btn-gold' : ''}`}
          onClick={() => setDrawer((d) => (d === 'DICE' ? 'NONE' : 'DICE'))}
        >
          <Dices size={15} /> Roll Dice
        </button>

        <button
          type="button"
          className={`btn ${drawer === 'QUESTS' ? 'btn-gold' : ''}`}
          onClick={() => setDrawer((d) => (d === 'QUESTS' ? 'NONE' : 'QUESTS'))}
        >
          <ScrollText size={15} /> Quests ({readyOrActiveQuests.length})
        </button>

        <button
          type="button"
          className={`btn ${drawer === 'MEMORIAL' ? 'btn-gold' : ''}`}
          onClick={() => setDrawer((d) => (d === 'MEMORIAL' ? 'NONE' : 'MEMORIAL'))}
          title="Fallen heroes immortalized in The Crooked Raven Memorial Hall"
        >
          <Flame size={15} /> Memorial ({memorialHall.length})
        </button>

        <button
          type="button"
          className="btn"
          disabled={partyGold < 15}
          title="Buy a round for the tavern (15g) — Full HP, cleanses Wild Ailments & +1 Hero Coin for everyone!"
          onClick={() => {
            soundEngine.playHeroCoin();
            soundEngine.playChoir();
            showToast('🍺 Round bought (-15g)! Full HP restored, ailments cleansed & +1 Hero Coin for every character!');
            onBuyGhostRound();
          }}
        >
          <Beer size={15} /> Buy a Round (15g)
          {heroes.filter((h) => !h.isDead).every((h) => (h.heroCoins ?? 0) >= 1) ? ' • Coins Full 1/1' : ''}
        </button>

        <span
          className="badge"
          style={{
            background: 'rgba(250, 204, 21, 0.16)',
            border: '1px solid rgba(250, 204, 21, 0.38)',
            color: '#fde68a',
            padding: '5px 10px',
            fontSize: '0.78rem',
            fontWeight: 700,
          }}
        >
          Party: {partyGold}g
        </span>

        {/* Discord-friendly Tavern Volume & Chatter Controls */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 9,
            background: 'rgba(20, 25, 40, 0.78)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
          }}
        >
          <Volume2 size={14} color="#c4b5fd" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            aria-label="Tavern Ambience Volume"
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              soundEngine.setTavernVolume(v);
            }}
            style={{ width: 76, accentColor: '#9f84d4', cursor: 'pointer' }}
          />
          <button
            type="button"
            className="btn"
            style={{ padding: '3px 8px', fontSize: '0.72rem', minHeight: 26 }}
            title={chatterMuted ? 'Unmute background tavern chatter' : 'Mute background tavern chatter'}
            onClick={() => {
              const next = !chatterMuted;
              setChatterMuted(next);
              soundEngine.setTavernChatterMuted(next);
            }}
          >
            {chatterMuted ? <MessageCircleOff size={13} /> : <MessageCircle size={13} />}
            {chatterMuted ? 'Chatter Off' : 'Chatter On'}
          </button>
        </div>

        <button type="button" className="btn btn-gold" onClick={onLeave}>
          <DoorOpen size={15} /> Leave Tavern
        </button>
      </div>
      </div>
    </div>
  );
};
