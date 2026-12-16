import React, { useEffect, useRef, useState } from 'react';
import type { FateRollEntry, Hero, PendingFateRolls } from '@four-zones/shared';
import { getHeroPortrait } from '../assets/artMap.ts';
import { soundEngine } from '../audio/soundEngine.ts';
import { ArrowRight, Dices, Shield, Skull, Sparkles } from 'lucide-react';

interface Props {
  pending: PendingFateRolls;
  heroes: Hero[];
  playerId: string | null;
  isLeader: boolean;
  onRollFate: (
    heroId: string,
    onResult: (roll: number, outcome: 'PERMADEATH' | 'SURVIVED_HALF' | 'BOON_FULL') => void,
    onError: () => void
  ) => void;
  onFinish: () => void;
}

/**
 * Dramatic theatrical d12 Fate Roll stage:
 * - Pauses music and loops eerie binaural horror whispers (amb-death-whispers.mp3)
 * - Spotlights each fallen hero's portrait in crimson candlelight
 * - Spins a 12-sided Fate Die with accelerating sub-bass heartbeat and decelerating ticks
 *   (60ms -> 85ms -> 125ms -> 185ms -> 270ms -> 380ms -> 520ms -> SLAM!)
 * - Unleashes Sinister Omen (1-3 Permadeath), Warm Relief (4-11 Half HP), or Heavenly Choir (12 Boon + Full HP!)
 */
export const FateRollModal: React.FC<Props> = React.memo(({
  pending,
  heroes,
  playerId,
  isLeader,
  onRollFate,
  onFinish,
}) => {
  // Track which hero is currently in the middle of the dramatic decelerating roll animation
  const [rollingHeroId, setRollingHeroId] = useState<string | null>(null);
  const [lastRolledHeroId, setLastRolledHeroId] = useState<string | null>(null);
  const [displayFace, setDisplayFace] = useState<number>(12);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Start eerie horror whispers on mount; restore normal music/ambience on unmount
  useEffect(() => {
    soundEngine.startDeathAtmosphere();
    // Subtle ambient heartbeat every 1.7s while waiting to roll
    const idleBeat = setInterval(() => {
      soundEngine.playHeartbeat(0.75);
    }, 1700);
    return () => {
      clearInterval(idleBeat);
      for (const id of timersRef.current) clearTimeout(id);
      timersRef.current = [];
      soundEngine.stopDeathAtmosphere();
    };
  }, []);

  // Automatically reveal entries rolled by remote co-op players
  useEffect(() => {
    for (const e of pending.entries) {
      if (e.roll !== undefined && rollingHeroId !== e.heroId && !revealedIds.has(e.heroId)) {
        setRevealedIds((prev) => new Set(prev).add(e.heroId));
      }
    }
  }, [pending.entries, rollingHeroId, revealedIds]);

  const handleTossDie = (entry: FateRollEntry) => {
    if (rollingHeroId || entry.roll !== undefined) return;
    setRollingHeroId(entry.heroId);
    setLastRolledHeroId(entry.heroId);
    soundEngine.playDiceRoll();

    onRollFate(
      entry.heroId,
      (finalRoll, outcome) => {
        // Dramatic deceleration curve: fast spin -> agonizingly slow final ticks -> SLAM!
        const stepDelays = [55, 65, 75, 90, 110, 135, 175, 230, 310, 420, 560];
        let elapsed = 0;

        stepDelays.forEach((delay, idx) => {
          elapsed += delay;
          const t = setTimeout(() => {
            // Pick a suspenseful random face (never repeating back-to-back)
            setDisplayFace((prev) => {
              let next = 1 + Math.floor(Math.random() * 12);
              if (next === prev) next = (next % 12) + 1;
              return next;
            });
            // Pound the heartbeat harder as the die slows down!
            if (idx === 2 || idx === 5 || idx === 8 || idx === 10) {
              soundEngine.playHeartbeat(1 + idx * 0.08);
            }
          }, elapsed);
          timersRef.current.push(t);
        });

        // Final reveal slam!
        const finalTimer = setTimeout(() => {
          setDisplayFace(finalRoll);
          setRollingHeroId(null);
          setRevealedIds((prev) => new Set(prev).add(entry.heroId));
          if (outcome === 'PERMADEATH') {
            soundEngine.playSinisterOmen();
          } else if (outcome === 'BOON_FULL') {
            soundEngine.playChoir();
          } else {
            soundEngine.playHeartbeat(0.7);
          }
        }, elapsed + 480);
        timersRef.current.push(finalTimer);
      },
      () => {
        setRollingHeroId(null);
      }
    );
  };

  const allResolved =
    pending.entries.every((e) => e.roll !== undefined && revealedIds.has(e.heroId)) &&
    rollingHeroId === null;

  const activeSpotlight =
    pending.entries.find((e) => e.heroId === rollingHeroId) ??
    (lastRolledHeroId ? pending.entries.find((e) => e.heroId === lastRolledHeroId) : undefined) ??
    pending.entries.find((e) => e.roll === undefined) ??
    pending.entries[pending.entries.length - 1];

  const isSpotlightRolling = Boolean(activeSpotlight && rollingHeroId === activeSpotlight.heroId);
  const isSpotlightRevealed = Boolean(
    activeSpotlight && activeSpotlight.roll !== undefined && revealedIds.has(activeSpotlight.heroId)
  );
  const shownDieValue = isSpotlightRolling
    ? displayFace
    : isSpotlightRevealed && activeSpotlight?.roll !== undefined
      ? activeSpotlight.roll
      : 12;

  const dieTone = !isSpotlightRevealed
    ? 'neutral'
    : activeSpotlight?.outcome === 'PERMADEATH'
      ? 'death'
      : activeSpotlight?.outcome === 'BOON_FULL'
        ? 'boon'
        : 'survive';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="The Veil Calls — d12 Fate Roll"
      className="fate-roll-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background:
          dieTone === 'boon'
            ? 'radial-gradient(circle at 50% 38%, rgba(120, 82, 16, 0.92), rgba(7, 9, 15, 0.97))'
            : dieTone === 'death'
              ? 'radial-gradient(circle at 50% 38%, rgba(88, 10, 14, 0.94), rgba(4, 5, 10, 0.98))'
              : 'radial-gradient(circle at 50% 38%, rgba(44, 12, 24, 0.92), rgba(5, 6, 12, 0.97))',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        transition: 'background 0.6s ease',
      }}
    >
      <div
        className={`stone-panel ${dieTone === 'boon' ? 'nat20-celebration' : ''}`}
        style={{
          maxWidth: 780,
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: 24,
          border:
            dieTone === 'boon'
              ? '2px solid #facc15'
              : dieTone === 'death'
                ? '2px solid #ef4444'
                : '2px solid rgba(196, 181, 253, 0.5)',
          boxShadow:
            dieTone === 'boon'
              ? '0 0 70px rgba(250, 204, 21, 0.45), 0 28px 72px rgba(0,0,0,0.9)'
              : '0 0 60px rgba(185, 28, 28, 0.35), 0 28px 72px rgba(0,0,0,0.92)',
        }}
      >
        {/* Dramatic Header */}
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.76rem',
              textTransform: 'uppercase',
              letterSpacing: '0.18em',
              color: '#fca5a5',
              fontWeight: 800,
              marginBottom: 4,
            }}
          >
            <Skull size={15} /> {pending.context === 'DEFEAT' ? 'The Party Has Fallen' : 'At The Veil of Death'} <Skull size={15} />
          </div>
          <h2 className="font-display" style={{ margin: '0 0 6px', fontSize: '1.65rem', color: '#fef2f2' }}>
            Cast the d12 Fate Die
          </h2>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', fontSize: '0.76rem' }}>
            <span className="badge" style={{ background: 'rgba(185, 28, 28, 0.3)', border: '1px solid rgba(248, 113, 113, 0.5)', color: '#fecaca' }}>
              1–3 ☠ Permadeath
            </span>
            <span className="badge" style={{ background: 'rgba(217, 119, 6, 0.25)', border: '1px solid rgba(251, 191, 36, 0.45)', color: '#fde68a' }}>
              4–11 🛡 Survive (Half HP)
            </span>
            <span className="badge" style={{ background: 'rgba(250, 204, 21, 0.22)', border: '1px solid rgba(253, 224, 71, 0.65)', color: '#fef08a' }}>
              12 ✦ Full HP + Sun-Crown Boon!
            </span>
          </div>
        </div>

        {/* Spotlight Stage: Large Portrait + Decelerating d12 */}
        {activeSpotlight && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 28,
              flexWrap: 'wrap',
              padding: '18px 16px',
              marginBottom: 18,
              borderRadius: 14,
              background: 'rgba(10, 12, 20, 0.78)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <img
                src={getHeroPortrait(activeSpotlight.classId, activeSpotlight.portraitId)}
                alt={activeSpotlight.heroName}
                className={isSpotlightRolling ? 'fate-portrait-pulse' : ''}
                style={{
                  width: 148,
                  height: 148,
                  borderRadius: 16,
                  objectFit: 'cover',
                  border:
                    dieTone === 'boon'
                      ? '3px solid #facc15'
                      : dieTone === 'death'
                        ? '3px solid #ef4444'
                        : '3px solid rgba(248, 113, 113, 0.65)',
                  filter:
                    dieTone === 'boon'
                      ? 'none'
                      : dieTone === 'death'
                        ? 'grayscale(100%) brightness(0.65)'
                        : 'grayscale(45%) contrast(1.1)',
                  boxShadow:
                    dieTone === 'boon'
                      ? '0 0 38px rgba(250, 204, 21, 0.65)'
                      : '0 12px 32px rgba(0,0,0,0.8)',
                  transition: 'filter 0.6s ease, border-color 0.4s ease, box-shadow 0.4s ease',
                }}
              />
              <div className="font-display" style={{ marginTop: 8, fontSize: '1.1rem', fontWeight: 700, color: '#f8fafc' }}>
                {activeSpotlight.heroName}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>
                Lv{activeSpotlight.level} {activeSpotlight.classId}
              </div>
            </div>

            {/* Dramatic 12-Sided Fate Die */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <div
                className={`fate-d12-orb ${isSpotlightRolling ? 'spinning' : ''} tone-${dieTone}`}
                aria-live="polite"
              >
                <span className="font-display" style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1 }}>
                  {shownDieValue}
                </span>
                <span style={{ fontSize: '0.62rem', letterSpacing: '0.16em', textTransform: 'uppercase', opacity: 0.8 }}>
                  d12 FATE
                </span>
              </div>
              <div style={{ fontSize: '0.84rem', color: '#e2e8f0', textAlign: 'center', maxWidth: 280, minHeight: 40 }}>
                {isSpotlightRolling
                  ? 'The whispers gather around the spinning die…'
                  : isSpotlightRevealed && activeSpotlight.summary
                    ? activeSpotlight.summary
                    : `Toss the Fate Die to learn ${activeSpotlight.heroName}’s destiny…`}
              </div>
            </div>
          </div>
        )}

        {/* Fallen Heroes Roster & Roll Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
          {pending.entries.map((entry) => {
            const heroObj = heroes.find((h) => h.id === entry.heroId);
            const canRoll =
              !rollingHeroId &&
              entry.roll === undefined &&
              ((heroObj && heroObj.ownerPlayerId === playerId && !heroObj.isAiCompanion) || isLeader);
            const isRevealed = entry.roll !== undefined && revealedIds.has(entry.heroId);
            const isThisRolling = rollingHeroId === entry.heroId;

            return (
              <div
                key={entry.heroId}
                style={{
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: 'rgba(15, 19, 30, 0.85)',
                  border:
                    isRevealed && entry.outcome === 'BOON_FULL'
                      ? '1.5px solid #facc15'
                      : isRevealed && entry.outcome === 'PERMADEATH'
                        ? '1.5px solid rgba(239, 68, 68, 0.65)'
                        : '1px solid rgba(255, 255, 255, 0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 240px' }}>
                  <img
                    src={getHeroPortrait(entry.classId, entry.portraitId)}
                    alt={entry.heroName}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 8,
                      objectFit: 'cover',
                      filter: isRevealed && entry.outcome === 'PERMADEATH' ? 'grayscale(100%)' : 'none',
                    }}
                  />
                  <div>
                    <strong style={{ color: '#f8fafc', fontSize: '0.92rem' }}>
                      {entry.heroName}{' '}
                      <span style={{ color: '#cbd5e1', fontWeight: 500, fontSize: '0.76rem' }}>
                        (Lv{entry.level} {entry.classId}{entry.isAiCompanion ? ' • AI' : ''})
                      </span>
                    </strong>
                    <div style={{ fontSize: '0.76rem', color: '#cbd5e1', marginTop: 2 }}>
                      {isThisRolling
                        ? 'Rolling d12 Fate Die…'
                        : isRevealed
                          ? entry.outcome === 'PERMADEATH'
                            ? `☠ Rolled ${entry.roll} — Crossed the Veil (Memorialized in The Crooked Raven)`
                            : entry.outcome === 'BOON_FULL'
                              ? `✦ Rolled 12! Full HP + Permanent Boon: ${entry.boon?.name}`
                              : `🛡 Rolled ${entry.roll} — Survived battered at Half HP`
                          : 'Awaiting d12 Fate Roll'}
                    </div>
                  </div>
                </div>

                {!isRevealed && (
                  <button
                    type="button"
                    className="btn btn-gold"
                    disabled={!canRoll}
                    onClick={() => handleTossDie(entry)}
                    style={{ whiteSpace: 'nowrap', minWidth: 205, flexShrink: 0 }}
                  >
                    <Dices size={15} /> {isThisRolling ? 'Rolling…' : `Toss d12 for ${entry.heroName}`}
                  </button>
                )}
                {isRevealed && (
                  <span
                    className="badge"
                    style={{
                      padding: '5px 10px',
                      fontSize: '0.78rem',
                      background:
                        entry.outcome === 'BOON_FULL'
                          ? 'rgba(250, 204, 21, 0.25)'
                          : entry.outcome === 'PERMADEATH'
                            ? 'rgba(185, 28, 28, 0.35)'
                            : 'rgba(16, 185, 129, 0.22)',
                      color:
                        entry.outcome === 'BOON_FULL'
                          ? '#fef08a'
                          : entry.outcome === 'PERMADEATH'
                            ? '#fecaca'
                            : '#a7f3d0',
                    }}
                  >
                    {entry.outcome === 'BOON_FULL' ? (
                      <>
                        <Sparkles size={13} /> d12 = 12 • Boon!
                      </>
                    ) : entry.outcome === 'PERMADEATH' ? (
                      <>
                        <Skull size={13} /> d12 = {entry.roll} • Fallen
                      </>
                    ) : (
                      <>
                        <Shield size={13} /> d12 = {entry.roll} • Half HP
                      </>
                    )}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Continue / Regroup Button once every fallen hero has rolled */}
        {allResolved && (
          <button
            type="button"
            className="btn btn-gold"
            style={{ width: '100%', padding: '12px 20px', fontSize: 'var(--text-base)' }}
            onClick={onFinish}
          >
            {pending.context === 'DEFEAT'
              ? 'Regroup Survivors at Wick (-25% Gold Toll)'
              : 'Continue Adventure'}{' '}
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
});
