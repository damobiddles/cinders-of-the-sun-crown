import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CombatEvent, Enemy, Hero } from '@four-zones/shared';
import { getEnemyPortrait, getHeroPortrait } from '../assets/artMap.ts';
import { Dice3DOverlay } from './Dice3DOverlay.tsx';
import { HeartMeter } from './HeartMeter.tsx';
import { soundEngine } from '../audio/soundEngine.ts';
import { getServerNow } from '../socket.ts';
import { ArrowRight, Dices, Shield, Skull, Sparkles, Swords } from 'lucide-react';

interface Props {
  event: CombatEvent;
  queueRemaining?: number;
  enemies: Enemy[];
  heroes: Hero[];
  speedMode?: 'NORMAL' | 'FAST';
  canContinue?: boolean;
  continueOwnerLabel?: string;
  onImpact?: (event: CombatEvent) => void;
  onFinalBlowImpact?: () => void;
  onSpendHeroCoinReroll?: () => void;
  allyCoinDonorName?: string | null;
  allyCoinTargetName?: string | null;
  onTossAllyHeroCoin?: () => void;
  onContinue: () => void;
}

/**
 * Tightened 5-Beat Choreography (Normal ~2.6s | Fast ~1.3s):
 * Stage 1 (0ms):    Foe portrait enters
 * Stage 2 (+200ms): Hero portrait enters (with pre-hit HP so nothing is spoiled)
 * Stage 3 (+400ms): 3D Obsidian Dice mount & tumble
 * Stage 4 (settled): Result reveals (Nat 20 / Nat 1 / Hit / Miss), impact shake & HP drain
 * Stage 5 (+280ms): Continue button fades in & Space/Enter unlocks
 * Click anywhere or press Space/Enter at any time to fast-forward!
 */
const SPEED_TIMINGS = {
  NORMAL: { stage2: 200, stage3: 400, noDiceContinue: 850, postSettle: 350, continueFade: 280, autoContinue: 2400 },
  FAST: { stage2: 80, stage3: 160, noDiceContinue: 450, postSettle: 140, continueFade: 140, autoContinue: 1100 },
} as const;

export const DuelClashOverlay: React.FC<Props> = ({
  event,
  queueRemaining = 0,
  enemies,
  heroes,
  speedMode = 'NORMAL',
  canContinue = true,
  continueOwnerLabel,
  onImpact,
  onFinalBlowImpact,
  onSpendHeroCoinReroll,
  allyCoinDonorName,
  allyCoinTargetName,
  onTossAllyHeroCoin,
  onContinue,
}) => {
  const timing = SPEED_TIMINGS[speedMode];
  const hasDice = event.d20Roll !== undefined || event.effortRoll !== undefined;
  const [stage, setStage] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [secondsLeft, setSecondsLeft] = useState<number>(Math.ceil(timing.autoContinue / 1000));
  const continuedRef = useRef(false);
  const impactFiredRef = useRef(false);
  const finalBlowFiredRef = useRef(false);

  const [diceSettled, setDiceSettled] = useState(false);
  const [hitStopPhase, setHitStopPhase] = useState<'IDLE' | 'FREEZE' | 'RECOIL'>('IDLE');

  const triggerContinue = useCallback(() => {
    if (continuedRef.current) return;
    continuedRef.current = true;
    onContinue();
  }, [onContinue]);

  useEffect(() => {
    // Align all connected clients to the server's synchronized clash start timestamp (capped to 300ms)
    const syncLeadMs = event.syncStartAt
      ? Math.max(0, Math.min(300, event.syncStartAt - getServerNow()))
      : 0;
    const t2 = setTimeout(() => setStage((s) => (s < 2 ? 2 : s)), syncLeadMs + timing.stage2);
    const t3 = setTimeout(() => setStage((s) => (s < 3 ? (hasDice ? 3 : 4) : s)), syncLeadMs + timing.stage3);
    let tNoDiceContinue: ReturnType<typeof setTimeout> | undefined;
    if (!hasDice) {
      tNoDiceContinue = setTimeout(() => setStage(5), syncLeadMs + timing.noDiceContinue);
    }
    return () => {
      clearTimeout(t2);
      clearTimeout(t3);
      if (tNoDiceContinue) clearTimeout(tNoDiceContinue);
    };
  }, [hasDice, event.syncStartAt, timing.stage2, timing.stage3, timing.noDiceContinue]);

  const isFinalBlow = Boolean(event.isFinalBlow);
  const primaryTargetIdForHeavy = event.targetId ?? event.targetIds?.[0];
  const isHeavyMoment = Boolean(
    event.isHit &&
      (event.d20Roll === 20 ||
        event.isCrit ||
        isFinalBlow ||
        /SHATTER|DETONAT|IGNIT|COMBO|CONSECRAT|SUNDER/i.test(event.summary) ||
        (event.actorSide === 'HERO' &&
          (enemies.find((e) => e.id === primaryTargetIdForHeavy)?.hp ?? event.targetSnapshot?.hp ?? 1) <= 0) ||
        (event.actorSide === 'ENEMY' &&
          ((event.finalValue ?? 0) >= 6 ||
            Boolean(enemies.find((e) => e.id === event.actorId)?.isBoss) ||
            (heroes.find((h) => h.id === primaryTargetIdForHeavy)?.hp ?? 1) <= 0)))
  );
  const targetHeroPortrait =
    event.actorSide === 'ENEMY'
      ? heroes.find((h) => h.id === event.targetId)?.portraitId
      : undefined;

  const settledTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => {
    return () => {
      for (const id of settledTimersRef.current) clearTimeout(id);
      settledTimersRef.current = [];
    };
  }, []);

  const fireImpactOnce = useCallback(() => {
    if (impactFiredRef.current) return;
    impactFiredRef.current = true;
    soundEngine.playClashImpact(event, targetHeroPortrait);
    if (isHeavyMoment) {
      soundEngine.playHeavyImpactThump(isFinalBlow || event.d20Roll === 20 ? 'MASSIVE' : 'HEAVY');
      setHitStopPhase('FREEZE');
      const freezeMs = speedMode === 'FAST' ? 50 : 85;
      const tRecoil = setTimeout(() => {
        setHitStopPhase('RECOIL');
        const tIdle = setTimeout(() => setHitStopPhase('IDLE'), 360);
        settledTimersRef.current.push(tIdle);
      }, freezeMs);
      settledTimersRef.current.push(tRecoil);
    }
    onImpact?.(event);
  }, [event, targetHeroPortrait, onImpact, isHeavyMoment, isFinalBlow, speedMode]);

  const handleDiceSettled = useCallback(() => {
    setDiceSettled(true);
    const tImpact = setTimeout(() => {
      fireImpactOnce();
      setStage((s) => (s < 4 ? 4 : s));
      const tContinue = setTimeout(() => {
        setStage((s) => (s < 5 ? 5 : s));
      }, timing.continueFade);
      settledTimersRef.current.push(tContinue);
    }, timing.postSettle);
    settledTimersRef.current.push(tImpact);
  }, [fireImpactOnce, timing.postSettle, timing.continueFade]);

  const handleFastForwardOrContinue = useCallback(() => {
    if (!canContinue) return;
    if (stage < 5) {
      for (const id of settledTimersRef.current) clearTimeout(id);
      settledTimersRef.current = [];
      setDiceSettled(true);
      fireImpactOnce();
      setStage(5);
      return;
    }
    triggerContinue();
  }, [canContinue, stage, fireImpactOnce, triggerContinue]);

  useEffect(() => {
    if (!canContinue) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleFastForwardOrContinue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canContinue, handleFastForwardOrContinue]);

  // Fire Victory Horn on the exact visual impact of a Final Blow (stage === 4)!
  useEffect(() => {
    if (stage >= 4 && isFinalBlow && !finalBlowFiredRef.current) {
      finalBlowFiredRef.current = true;
      onFinalBlowImpact?.();
    }
  }, [stage, isFinalBlow, onFinalBlowImpact]);

  const heroForReroll = event.actorSide === 'HERO' ? heroes.find((h) => h.id === event.actorId) : null;
  const canOfferHeroCoinReroll = Boolean(
    onSpendHeroCoinReroll &&
      canContinue &&
      event.actorSide === 'HERO' &&
      !event.isHit &&
      heroForReroll &&
      heroForReroll.heroCoins > 0 &&
      heroForReroll.lastAttempt &&
      !heroForReroll.lastAttempt.isHit &&
      !heroForReroll.lastAttempt.rerolled
  );

  const canOfferAllyCoinReroll = Boolean(allyCoinDonorName && onTossAllyHeroCoin && !event.isHit);

  useEffect(() => {
    // Never auto-close Final Blow OR when offering a Hero Coin Reroll (self or ally)!
    if (stage < 5 || !canContinue || isFinalBlow || canOfferHeroCoinReroll || canOfferAllyCoinReroll) return;
    const autoMs = timing.autoContinue;
    setSecondsLeft(Math.ceil(autoMs / 1000));
    const startedAt = Date.now();
    const tickId = setInterval(() => {
      const leftSec = Math.max(1, Math.ceil((autoMs - (Date.now() - startedAt)) / 1000));
      setSecondsLeft(leftSec);
    }, 200);
    const doneId = setTimeout(() => {
      triggerContinue();
    }, autoMs);
    return () => {
      clearInterval(tickId);
      clearTimeout(doneId);
    };
  }, [stage, canContinue, isFinalBlow, canOfferHeroCoinReroll, canOfferAllyCoinReroll, timing.autoContinue, triggerContinue]);

  const primaryTargetId = event.targetId ?? event.targetIds?.[0];
  const isHeroAttack = event.actorSide === 'HERO';
  const heroAttacker = isHeroAttack ? heroes.find((h) => h.id === event.actorId) : null;
  const enemyTarget = isHeroAttack
    ? (enemies.find((e) => e.id === primaryTargetId) ?? event.targetSnapshot ?? null)
    : null;
  const enemyAttacker = !isHeroAttack ? enemies.find((e) => e.id === event.actorId) : null;
  const heroTarget = !isHeroAttack ? heroes.find((h) => h.id === primaryTargetId) : null;

  const isRenderableClash =
    Boolean(primaryTargetId) &&
    (event.actorSide === 'HERO' || event.actorSide === 'ENEMY') &&
    event.vfxKind !== 'HEAL_PRAYER' &&
    event.vfxKind !== 'MOVE' &&
    event.vfxKind !== 'RECOVERY' &&
    event.vfxKind !== 'HAZARD' &&
    (isHeroAttack ? Boolean(heroAttacker && enemyTarget) : Boolean(enemyAttacker && heroTarget));

  useEffect(() => {
    if (!isRenderableClash) {
      triggerContinue();
    }
  }, [isRenderableClash, triggerContinue]);

  if (!isRenderableClash) {
    return null;
  }

  const leftName = isHeroAttack ? heroAttacker!.name : enemyAttacker!.name;
  const leftSrc = isHeroAttack
    ? getHeroPortrait(heroAttacker!.classId, heroAttacker!.portraitId, 'clash')
    : getEnemyPortrait(enemyAttacker!);
  const leftLabel = isHeroAttack ? 'Hero Strikes' : 'Foe Attacks';
  const leftHp = isHeroAttack ? heroAttacker!.hp : enemyAttacker!.hp;
  const leftMaxHp = isHeroAttack ? heroAttacker!.maxHp : enemyAttacker!.maxHp;

  const rightName = isHeroAttack ? enemyTarget!.name : heroTarget!.name;
  const rightSrc = isHeroAttack
    ? getEnemyPortrait(enemyTarget!)
    : getHeroPortrait(heroTarget!.classId, heroTarget!.portraitId, 'clash');
  const rightPostHp = isHeroAttack ? enemyTarget!.hp : heroTarget!.hp;
  const rightMaxHp = isHeroAttack ? enemyTarget!.maxHp : heroTarget!.maxHp;
  const formatZone = (z?: string) =>
    z === 'ENEMY_FRONTLINE'
      ? 'Enemy Frontline'
      : z === 'ENEMY_BACKLINE'
        ? 'Enemy Backline'
        : z
          ? z.charAt(0) + z.slice(1).toLowerCase() + ' Zone'
          : '';
  const leftZoneLabel = formatZone(
    isHeroAttack
      ? heroAttacker?.zone
      : enemyAttacker && 'zone' in enemyAttacker && typeof enemyAttacker.zone === 'string'
        ? enemyAttacker.zone
        : undefined
  );
  const rightZoneLabel = formatZone(
    isHeroAttack
      ? enemyTarget && 'zone' in enemyTarget && typeof enemyTarget.zone === 'string'
        ? enemyTarget.zone
        : undefined
      : heroTarget?.zone
  );

  const isHit = Boolean(event.isHit);
  const isCrit = Boolean(event.isCrit);
  const isNat20 = event.d20Roll === 20;
  const isNat1 = event.d20Roll === 1;
  const resultRevealed = stage >= 4;

  // Hide post-hit HP until Stage 4 so the HP bar doesn't spoil the roll before dice land!
  const rightPreHp = isHit
    ? Math.min(rightMaxHp, rightPostHp + (event.finalValue ?? 0))
    : rightPostHp;
  const rightDisplayHp = resultRevealed ? rightPostHp : rightPreHp;
  const targetDown = resultRevealed && rightPostHp <= 0;

  // Foe enters at Stage 1, Hero enters at Stage 2!
  const leftVisible = isHeroAttack ? stage >= 2 : stage >= 1;
  const rightVisible = isHeroAttack ? stage >= 1 : stage >= 2;

  const totalRoll =
    event.d20Roll !== undefined && event.statBonus !== undefined
      ? event.d20Roll + event.statBonus
      : event.d20Roll;
  const tn = event.targetNumber;
  const diff = totalRoll !== undefined && tn !== undefined ? totalRoll - tn : null;

  let closeness = '';
  if (isNat20 || isCrit) {
    closeness = 'CRITICAL STRIKE!';
  } else if (isNat1) {
    closeness = 'Fumble! Automatic Miss!';
  } else if (diff !== null) {
    if (isHit) {
      closeness = diff === 0 ? 'Exact hit!' : diff === 1 ? 'Barely hit! (+1)' : `Hit by +${diff}`;
    } else {
      closeness = diff === -1 ? 'Missed by 1!' : diff === -2 ? 'So close! (-2)' : `Short by ${Math.abs(diff)}`;
    }
  }

  const accentBorder = !resultRevealed
    ? 'rgba(167, 139, 250, 0.55)'
    : isFinalBlow || isNat20 || isCrit
      ? '#facc15'
      : isNat1
        ? '#f97316'
        : isHit
          ? isHeroAttack
            ? '#34d399'
            : '#ef4444'
          : '#94a3b8';

  const lifestealMatch = event.summary.match(/\(\+(\d+)\s*HP Lifesteal\)/i);
  const lifestealAmount = lifestealMatch ? Number(lifestealMatch[1]) : 0;
  const shownLeftHp =
    isHeroAttack && isHit && lifestealAmount > 0 && !resultRevealed
      ? Math.max(1, leftHp - lifestealAmount)
      : leftHp;

  return (
    <div
      className="duel-clash-backdrop"
      role="dialog"
      aria-label="Combat Duel Clash"
      onClick={() => {
        if (stage < 5 && canContinue) {
          handleFastForwardOrContinue();
        }
      }}
      style={{ cursor: stage < 5 && canContinue ? 'pointer' : undefined }}
    >
      <div
        className={`stone-panel duel-clash-stage ${resultRevealed && (isFinalBlow || isNat20) ? 'nat20-celebration' : ''} ${resultRevealed && isNat1 ? 'nat1-ohno' : ''} ${hitStopPhase === 'FREEZE' ? 'duel-hitstop-freeze' : hitStopPhase === 'RECOIL' ? 'duel-hitstop-recoil' : ''}`}
        style={{
          position: 'relative',
          overflow: 'hidden',
          border: `2px solid ${accentBorder}`,
          background: isHeroAttack
            ? 'linear-gradient(110deg, rgba(16, 36, 32, 0.92) 0%, rgba(14, 17, 28, 0.96) 50%, rgba(42, 15, 22, 0.92) 100%)'
            : 'linear-gradient(110deg, rgba(44, 14, 20, 0.92) 0%, rgba(14, 17, 28, 0.96) 50%, rgba(30, 26, 18, 0.92) 100%)',
          boxShadow:
            resultRevealed && isNat20
              ? '0 0 60px rgba(250, 204, 21, 0.55), 0 28px 72px rgba(0, 0, 0, 0.88)'
              : '0 28px 72px rgba(0, 0, 0, 0.88)',
        }}
      >
        {hitStopPhase === 'FREEZE' && (
          <div
            aria-hidden="true"
            className="duel-hitstop-flash"
            style={{
              backgroundColor: isHeroAttack ? '#fdf6e7' : '#ef4444',
            }}
          />
        )}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(200px, 1fr) minmax(260px, 1.15fr) minmax(200px, 1fr)',
            alignItems: 'center',
            gap: 20,
          }}
        >
          {/* Left: Attacker */}
          <div
            className={`${leftVisible ? 'duel-portrait-left' : ''} ${hitStopPhase === 'RECOIL' ? 'duel-heavy-lunge' : ''}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              opacity: leftVisible ? 1 : 0,
              pointerEvents: leftVisible ? 'auto' : 'none',
            }}
          >
            <div style={{ position: 'relative' }}>
              <img
                src={leftSrc}
                alt={leftName}
                style={{
                  width: 'min(210px, 24vw)',
                  height: 'min(210px, 24vw)',
                  borderRadius: 16,
                  objectFit: 'cover',
                  border: `3px solid ${isHeroAttack ? '#34d399' : '#ef4444'}`,
                  boxShadow: '0 14px 34px rgba(0,0,0,0.75)',
                  display: 'block',
                }}
              />
              <span
                className="badge"
                style={{
                  position: 'absolute',
                  top: 10,
                  left: 10,
                  background: isHeroAttack ? 'rgba(6, 78, 59, 0.92)' : 'rgba(127, 29, 29, 0.92)',
                  color: isHeroAttack ? '#a7f3d0' : '#fecaca',
                  border: '1px solid rgba(255,255,255,0.2)',
                }}
              >
                <Swords size={11} /> {leftLabel}
              </span>
              {resultRevealed && isHeroAttack && isHit && lifestealAmount > 0 && (
                <span
                  className="badge clash-continue-fade"
                  style={{
                    position: 'absolute',
                    bottom: 10,
                    right: 10,
                    background: 'rgba(6, 78, 59, 0.94)',
                    border: '1.5px solid #34d399',
                    color: '#a7f3d0',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    padding: '4px 10px',
                    boxShadow: '0 0 18px rgba(52, 211, 153, 0.55)',
                  }}
                >
                  +{lifestealAmount} HP Lifesteal
                </span>
              )}
            </div>
            <div style={{ width: '100%', maxWidth: 210, textAlign: 'center' }}>
              <div className="font-display" style={{ fontWeight: 700, fontSize: 'var(--text-base)', color: '#f8fafc' }}>
                {leftName}
              </div>
              {leftZoneLabel && (
                <div style={{ fontSize: '0.72rem', color: '#c4b5fd', fontWeight: 600, marginTop: 1 }}>
                  {leftZoneLabel}
                </div>
              )}
              <div style={{ marginTop: 4, marginBottom: 4, display: 'flex', justifyContent: 'center' }}>
                <HeartMeter hp={shownLeftHp} maxHp={leftMaxHp} variant={isHeroAttack ? 'HERO' : 'ENEMY'} size={13} />
              </div>
              <div className="hp-bar-track" aria-hidden="true">
                <div
                  className={`hp-bar-fill ${isHeroAttack ? 'hero' : 'enemy'}`}
                  style={{ width: `${Math.max(0, Math.min(100, (shownLeftHp / Math.max(1, leftMaxHp)) * 100))}%` }}
                />
              </div>
            </div>
          </div>

          {/* Center: Staggered 3D Dice -> Outcome -> Continue */}
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, minHeight: 280, justifyContent: 'center' }}>
            <div
              className="font-display"
              style={{
                fontSize: 'var(--text-xs)',
                letterSpacing: '0.14em',
                color: '#c4b5fd',
                fontWeight: 700,
                textTransform: 'uppercase',
              }}
            >
              ⚔ Clash Roll ⚔
            </div>

            {stage >= 3 && hasDice && (
              <Dice3DOverlay
                event={event}
                embedded
                spinMs={speedMode === 'FAST' ? 480 : 950}
                onSettled={handleDiceSettled}
              />
            )}

            {stage < 3 && (
              <div style={{ fontSize: 'var(--text-sm)', color: '#cbd5e1', fontStyle: 'italic' }}>
                {stage === 1 ? 'A challenger steps forward...' : 'Steeling for the blow...'}
              </div>
            )}

            {stage === 3 && (
              <div
                style={{
                  padding: '8px 16px',
                  borderRadius: 10,
                  background: 'rgba(10, 13, 22, 0.72)',
                  border: '1px solid rgba(167, 139, 250, 0.3)',
                  color: '#fde68a',
                  fontWeight: 600,
                  fontSize: 'var(--text-sm)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Dices size={16} /> {diceSettled ? 'The die is cast...' : 'Rolling the dice...'}
              </div>
            )}

            {stage >= 4 && (
              <div
                className={`clash-flourish ${
                  isFinalBlow || isNat20 || isCrit
                    ? 'flourish-crit'
                    : isNat1
                      ? 'flourish-fumble'
                      : isHit
                        ? isHeroAttack
                          ? 'flourish-hit-hero'
                          : 'flourish-hit-enemy'
                        : 'flourish-miss'
                }`}
              >
                <div className="clash-flourish-rule" />
                {isFinalBlow ? (
                  <div className="clash-flourish-kicker">
                    <Sparkles size={13} /> ★ Final Blow ★ <Sparkles size={13} />
                  </div>
                ) : isNat20 ? (
                  <div className="clash-flourish-kicker">
                    <Sparkles size={13} /> Natural 20 <Sparkles size={13} />
                  </div>
                ) : null}
                {isNat1 && <div className="clash-flourish-kicker">Oh No! Natural 1</div>}

                <div
                  style={{
                    fontSize: '0.7rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: '#c4b5fd',
                    fontWeight: 700,
                    marginBottom: 2,
                  }}
                >
                  {event.vfxKind === 'BALLISTIC'
                    ? '🏹 Ranged Shot'
                    : event.vfxKind === 'RANGED_SPELL'
                      ? '✨ Ranged Spell'
                      : event.vfxKind === 'PRAYER'
                        ? '🙏 Sacred Prayer'
                        : '⚔ Melee Strike'}
                </div>

                <div className="clash-flourish-title font-display">
                  {isFinalBlow
                    ? 'Vanquished!'
                    : isHit
                      ? targetDown
                        ? 'Defeated!'
                        : isCrit
                          ? 'Critical Hit!'
                          : event.vfxKind === 'BALLISTIC'
                            ? 'Shot Lands!'
                            : event.vfxKind === 'RANGED_SPELL'
                              ? 'Spell Lands!'
                              : event.vfxKind === 'PRAYER'
                                ? 'Smite Lands!'
                                : 'Strike Lands!'
                      : isNat1
                        ? 'Fumbled!'
                        : event.vfxKind === 'BALLISTIC'
                          ? 'Shot Missed!'
                          : event.vfxKind === 'RANGED_SPELL'
                            ? 'Spell Missed!'
                            : 'Missed!'}
                </div>

                {isHit && (
                  <div className="clash-flourish-damage font-display">
                    −{event.finalValue ?? 0} HP
                  </div>
                )}

                {/* BG3-Style Live Modifier Tally Chips */}
                <div className="clash-flourish-math">
                  {event.d20Roll !== undefined ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexWrap: 'wrap',
                        gap: 6,
                      }}
                    >
                      <span className="bg3-tally-chip" style={{ animationDelay: '0ms' }}>
                        d20 <strong>{event.d20Roll}</strong>
                      </span>
                      {event.statBonus !== undefined && (
                        <span
                          className="bg3-tally-chip bg3-tally-mod"
                          style={{ animationDelay: '100ms' }}
                        >
                          {event.statBonus >= 0 ? `+${event.statBonus}` : event.statBonus} Mod
                        </span>
                      )}
                      <span
                        className="bg3-tally-chip bg3-tally-total"
                        style={{ animationDelay: '200ms' }}
                      >
                        = <strong>{totalRoll ?? '—'}</strong> vs {isHeroAttack ? 'TN' : 'AC'}{' '}
                        <strong>{tn ?? '—'}</strong>
                      </span>
                      {closeness && (
                        <span
                          className="clash-flourish-closeness bg3-tally-chip"
                          style={{ animationDelay: '280ms', border: 'none', background: 'transparent', padding: '2px 4px' }}
                        >
                          • {closeness}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span>
                      Hero Coin Ultimate: <strong>d{event.effortDie ?? 12} ({event.effortRoll ?? event.finalValue})</strong>
                    </span>
                  )}
                </div>
                {event.spellLost && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: '5px 12px',
                      borderRadius: 4,
                      background: 'rgba(115, 26, 34, 0.85)',
                      border: '1px solid #f87171',
                      color: '#fecaca',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                    }}
                  >
                    🔒 {event.abilityName ? `${event.abilityName} ` : ''}FIZZLED — LOST UNTIL REST!
                  </div>
                )}
                {event.spellRescued && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: '5px 12px',
                      borderRadius: 4,
                      background: 'rgba(184, 147, 72, 0.25)',
                      border: '1px solid #b89348',
                      color: '#fde68a',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                    }}
                  >
                    ✨ {event.abilityName ? `${event.abilityName} ` : 'SPELL'} SAVED BY HERO COIN!
                  </div>
                )}
                <div className="clash-flourish-rule" />
              </div>
            )}

            {stage >= 5 && (
              canContinue ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', marginTop: 4 }}>
                  {canOfferHeroCoinReroll && heroForReroll && onSpendHeroCoinReroll && (
                    <button
                      type="button"
                      className="btn btn-gold clash-continue-fade"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (continuedRef.current) return;
                        continuedRef.current = true;
                        onSpendHeroCoinReroll();
                      }}
                      style={{
                        width: '100%',
                        justifyContent: 'center',
                        padding: '10px 16px',
                        fontSize: '0.88rem',
                        fontWeight: 800,
                        borderColor: '#b89348',
                        backgroundColor: '#3a2b12',
                        color: '#fef08a',
                      }}
                    >
                      🪙 Spend Hero Coin — Reroll! ({heroForReroll.heroCoins} left)
                    </button>
                  )}
                  {canOfferAllyCoinReroll && allyCoinDonorName && onTossAllyHeroCoin && (
                    <button
                      type="button"
                      className="btn btn-gold clash-continue-fade"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (continuedRef.current) return;
                        continuedRef.current = true;
                        onTossAllyHeroCoin();
                      }}
                      style={{
                        width: '100%',
                        justifyContent: 'center',
                        padding: '10px 16px',
                        fontSize: '0.88rem',
                        fontWeight: 800,
                        borderColor: '#b89348',
                        backgroundColor: '#3a2b12',
                        color: '#fef08a',
                      }}
                    >
                      🪙 Toss {allyCoinDonorName}&apos;s Hero Coin to Re-Roll{allyCoinTargetName ? ` ${allyCoinTargetName}` : ''}!
                    </button>
                  )}
                  <button
                    type="button"
                    className={`btn ${canOfferHeroCoinReroll || canOfferAllyCoinReroll ? '' : 'btn-gold'} clash-continue-fade`}
                    style={{
                      position: 'relative',
                      overflow: 'hidden',
                      width: '100%',
                      padding: '10px 18px 12px',
                      fontSize: 'var(--text-base)',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerContinue();
                    }}
                  >
                    <span>
                      {isFinalBlow
                        ? 'Claim Victory & Spoils'
                        : queueRemaining > 0
                          ? `Continue (${queueRemaining} more)`
                          : 'Continue'}{' '}
                      {!isFinalBlow && !canOfferHeroCoinReroll && !canOfferAllyCoinReroll && (
                        <span style={{ opacity: 0.82, fontWeight: 600 }}>
                          ({secondsLeft}s)
                        </span>
                      )}
                    </span>{' '}
                    <ArrowRight size={16} />
                    {!isFinalBlow && !canOfferHeroCoinReroll && !canOfferAllyCoinReroll && (
                      <span
                        aria-hidden="true"
                        className="clash-countdown-fill"
                        style={{ animationDuration: `${timing.autoContinue}ms` }}
                      />
                    )}
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', marginTop: 4 }}>
                  {canOfferAllyCoinReroll && allyCoinDonorName && onTossAllyHeroCoin && (
                    <button
                      type="button"
                      className="btn btn-gold clash-continue-fade"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (continuedRef.current) return;
                        continuedRef.current = true;
                        onTossAllyHeroCoin();
                      }}
                      style={{
                        width: '100%',
                        justifyContent: 'center',
                        padding: '10px 16px',
                        fontSize: '0.88rem',
                        fontWeight: 800,
                        borderColor: '#b89348',
                        backgroundColor: '#3a2b12',
                        color: '#fef08a',
                      }}
                    >
                      🪙 Toss {allyCoinDonorName}&apos;s Hero Coin to Re-Roll{allyCoinTargetName ? ` ${allyCoinTargetName}` : ''}!
                    </button>
                  )}
                  <div
                    className="clash-continue-fade"
                    style={{
                      width: '100%',
                      padding: '10px 18px',
                      borderRadius: 10,
                      background: 'rgba(15, 20, 32, 0.8)',
                      border: '1px solid rgba(250, 204, 21, 0.3)',
                      color: '#fde68a',
                      fontSize: 'var(--text-sm)',
                      textAlign: 'center',
                      marginTop: 4,
                    }}
                  >
                    Waiting for <strong>{continueOwnerLabel ?? 'Active Player'}</strong> to continue…
                  </div>
                </div>
              )
            )}
            {stage < 5 && canContinue && (
              <div style={{ fontSize: '0.68rem', color: '#94a3b8', letterSpacing: '0.04em', marginTop: 2 }}>
                Click anywhere or press{' '}
                <kbd
                  style={{
                    padding: '1px 5px',
                    borderRadius: 4,
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    color: '#cbd5e1',
                  }}
                >
                  Space
                </kbd>{' '}
                to skip
              </div>
            )}
          </div>

          {/* Right: Target */}
          <div
            className={`${rightVisible ? 'duel-portrait-right' : ''} ${
              hitStopPhase === 'FREEZE'
                ? 'duel-heavy-target-freeze'
                : hitStopPhase === 'RECOIL'
                  ? 'duel-heavy-target-recoil'
                  : resultRevealed && isHit
                    ? 'duel-impact-shake'
                    : ''
            }`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              opacity: rightVisible ? 1 : 0,
              pointerEvents: rightVisible ? 'auto' : 'none',
            }}
          >
            <div style={{ position: 'relative' }}>
              <img
                src={rightSrc}
                alt={rightName}
                style={{
                  width: 'min(210px, 24vw)',
                  height: 'min(210px, 24vw)',
                  borderRadius: 16,
                  objectFit: 'cover',
                  border: `3px solid ${targetDown ? '#ef4444' : '#fde047'}`,
                  filter: targetDown ? 'grayscale(0.85) brightness(0.7)' : 'none',
                  boxShadow: '0 14px 34px rgba(0,0,0,0.75)',
                  display: 'block',
                  transition: 'filter 0.35s ease',
                }}
              />
              <span
                className="badge"
                style={{
                  position: 'absolute',
                  top: 10,
                  right: 10,
                  background: targetDown ? 'rgba(127, 29, 29, 0.95)' : 'rgba(24, 28, 44, 0.92)',
                  color: targetDown ? '#fecaca' : '#fde68a',
                  border: '1px solid rgba(255,255,255,0.2)',
                }}
              >
                {targetDown ? <Skull size={11} /> : <Shield size={11} />}
                {targetDown ? 'Fallen' : 'Target'}
              </span>
            </div>
            <div style={{ width: '100%', maxWidth: 210, textAlign: 'center' }}>
              <div className="font-display" style={{ fontWeight: 700, fontSize: 'var(--text-base)', color: '#fde68a' }}>
                {rightName}
              </div>
              {rightZoneLabel && (
                <div style={{ fontSize: '0.72rem', color: '#c4b5fd', fontWeight: 600, marginTop: 1 }}>
                  {rightZoneLabel}
                </div>
              )}
              <div style={{ marginTop: 4, marginBottom: 4, display: 'flex', justifyContent: 'center' }}>
                <HeartMeter hp={rightDisplayHp} maxHp={rightMaxHp} variant={isHeroAttack ? 'ENEMY' : 'HERO'} size={13} />
              </div>
              <div className="hp-bar-track" aria-hidden="true">
                <div
                  className={`hp-bar-fill ${isHeroAttack ? 'enemy' : 'hero'}`}
                  style={{
                    width: `${Math.max(0, Math.min(100, (rightDisplayHp / Math.max(1, rightMaxHp)) * 100))}%`,
                    transition: 'width 0.45s ease-out',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
