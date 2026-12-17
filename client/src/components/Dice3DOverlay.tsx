import React, { useEffect, useRef, useState } from 'react';
import { getRollOutcomeLabel, type CombatEvent, type EffortDie } from '@four-zones/shared';
import { soundEngine } from '../audio/soundEngine.ts';

interface Props {
  event: CombatEvent | null;
  embedded?: boolean;
  spinMs?: number;
  onSettled?: () => void;
}

type DieSides = 4 | 6 | 8 | 10 | 12 | 20;

interface SingleDieProps {
  sides: DieSides;
  finalValue: number;
  seedKey: string;
  label: string;
  accent: string;
  spinning: boolean;
  delayMs?: number;
}

function seededDieFace(seedKey: string, tick: number, sides: number): number {
  let h = 2166136261 ^ tick;
  for (let i = 0; i < seedKey.length; i += 1) {
    h ^= seedKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (Math.abs(h) % sides) + 1;
}

const PolyhedralSvg: React.FC<{ sides: DieSides; accent: string; isMax: boolean; isOne: boolean }> = ({
  sides,
  accent,
  isMax,
  isOne,
}) => {
  const fill = isMax ? '#261c08' : '#0b0d14';
  const stroke = isMax ? '#facc15' : isOne ? '#f87171' : accent;

  if (sides === 20) {
    return (
      <svg viewBox="0 0 120 120" className="die2d-svg" aria-hidden="true">
        <polygon points="60,6 108,33 108,87 60,114 12,87 12,33" fill={fill} stroke={stroke} strokeWidth="2.4" />
        <polygon points="60,24 94,82 26,82" fill="rgba(255,255,255,0.03)" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.65" />
        <line x1="60" y1="6" x2="60" y2="24" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.55" />
        <line x1="108" y1="33" x2="94" y2="82" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.55" />
        <line x1="12" y1="33" x2="26" y2="82" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.55" />
        <line x1="108" y1="33" x2="60" y2="24" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.45" />
        <line x1="12" y1="33" x2="60" y2="24" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.45" />
        <line x1="60" y1="114" x2="94" y2="82" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.45" />
        <line x1="60" y1="114" x2="26" y2="82" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.45" />
      </svg>
    );
  }

  if (sides === 12) {
    return (
      <svg viewBox="0 0 120 120" className="die2d-svg" aria-hidden="true">
        <polygon
          points="60,6 92,16 112,43 112,77 92,104 60,114 28,104 8,77 8,43 28,16"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.4"
        />
        <polygon
          points="60,26 92,49 80,87 40,87 28,49"
          fill="rgba(255,255,255,0.03)"
          stroke={stroke}
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        <line x1="60" y1="6" x2="60" y2="26" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.5" />
        <line x1="112" y1="43" x2="92" y2="49" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.5" />
        <line x1="92" y1="104" x2="80" y2="87" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.5" />
        <line x1="28" y1="104" x2="40" y2="87" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.5" />
        <line x1="8" y1="43" x2="28" y2="49" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.5" />
      </svg>
    );
  }

  if (sides === 10) {
    return (
      <svg viewBox="0 0 120 120" className="die2d-svg" aria-hidden="true">
        <polygon points="60,6 108,52 60,114 12,52" fill={fill} stroke={stroke} strokeWidth="2.4" />
        <polygon points="60,18 90,54 60,92 30,54" fill="rgba(255,255,255,0.03)" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.6" />
        <line x1="12" y1="52" x2="30" y2="54" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.5" />
        <line x1="108" y1="52" x2="90" y2="54" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.5" />
      </svg>
    );
  }

  if (sides === 8) {
    return (
      <svg viewBox="0 0 120 120" className="die2d-svg" aria-hidden="true">
        <polygon points="60,6 106,60 60,114 14,60" fill={fill} stroke={stroke} strokeWidth="2.4" />
        <polygon points="60,22 92,74 28,74" fill="rgba(255,255,255,0.03)" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.65" />
        <line x1="60" y1="6" x2="60" y2="22" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.5" />
      </svg>
    );
  }

  if (sides === 6) {
    return (
      <svg viewBox="0 0 120 120" className="die2d-svg" aria-hidden="true">
        <rect x="14" y="14" width="92" height="92" rx="12" fill={fill} stroke={stroke} strokeWidth="2.4" />
        <rect x="24" y="24" width="72" height="72" rx="7" fill="rgba(255,255,255,0.025)" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.55" />
      </svg>
    );
  }

  // d4
  return (
    <svg viewBox="0 0 120 120" className="die2d-svg" aria-hidden="true">
      <polygon points="60,10 110,102 10,102" fill={fill} stroke={stroke} strokeWidth="2.4" />
      <polygon points="60,28 94,92 26,92" fill="rgba(255,255,255,0.03)" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.55" />
    </svg>
  );
};

const SpinningDie2D: React.FC<SingleDieProps> = ({
  sides,
  finalValue,
  seedKey,
  label,
  accent,
  spinning,
  delayMs = 0,
}) => {
  const [displayNum, setDisplayNum] = useState<number>(() => seededDieFace(seedKey, 0, sides));

  useEffect(() => {
    if (!spinning) {
      setDisplayNum(finalValue);
      return;
    }
    let rafId = 0;
    let lastTick = -1;
    const startPerf = performance.now();
    const step = (now: number) => {
      const tick = Math.floor((now - startPerf) / 60);
      if (tick !== lastTick) {
        lastTick = tick;
        setDisplayNum(seededDieFace(seedKey, tick, sides));
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [spinning, sides, finalValue, seedKey]);

  const isMax = !spinning && finalValue === sides;
  const isOne = !spinning && finalValue === 1;
  const numColor = isMax ? '#fde047' : isOne ? '#f87171' : '#f8fafc';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <div
        className={`die2d-wrap ${spinning ? 'die2d-spinning' : 'die2d-landed'}`}
        style={{
          animationDelay: spinning ? `${delayMs}ms` : '0ms',
          willChange: 'transform, opacity',
          contain: 'layout style',
        }}
      >
        <PolyhedralSvg sides={sides} accent={accent} isMax={isMax} isOne={isOne} />
        <span
          className="font-display die2d-number"
          style={{
            color: numColor,
            fontSize: sides === 4 ? '1.65rem' : '1.9rem',
            marginTop: sides === 4 ? 14 : 0,
            textShadow: isMax
              ? '0 0 16px rgba(250, 204, 21, 0.85)'
              : '0 2px 8px rgba(0, 0, 0, 0.9)',
          }}
        >
          {displayNum}
        </span>
      </div>
      <span style={{ fontSize: 'var(--text-xs)', color: '#94a3b8', fontWeight: 600, letterSpacing: '0.06em' }}>
        {label}
      </span>
    </div>
  );
};

export const Dice3DOverlay: React.FC<Props> = ({ event, embedded = false, spinMs = 950, onSettled }) => {
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;
  const hasDice = Boolean(event && (event.d20Roll !== undefined || event.effortRoll !== undefined));
  const [spinning, setSpinning] = useState(true);

  useEffect(() => {
    if (!event || !hasDice) return;
    setSpinning(true);
    soundEngine.playDiceRoll();
    const t = setTimeout(() => {
      setSpinning(false);
      onSettledRef.current?.();
    }, spinMs);
    return () => clearTimeout(t);
  }, [event?.id, hasDice, spinMs]);

  if (!event || !hasDice) return null;

  const diceTray = (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 22,
        padding: '10px 8px 6px',
      }}
    >
      {event.d20Roll !== undefined && (
        <SpinningDie2D
          sides={20}
          finalValue={event.d20Roll}
          seedKey={`${event.id}_d20`}
          label="d20"
          accent="#d4a84b"
          spinning={spinning}
        />
      )}
      {event.effortRoll !== undefined && event.effortDie && (
        <SpinningDie2D
          sides={event.effortDie as EffortDie}
          finalValue={event.effortRoll}
          seedKey={`${event.id}_eff`}
          label={`d${event.effortDie} Effort`}
          accent="#a78bfa"
          spinning={spinning}
          delayMs={80}
        />
      )}
    </div>
  );

  if (embedded) {
    return (
      <div
        style={{
          width: '100%',
          borderRadius: 12,
          background: 'rgba(10, 13, 22, 0.72)',
          border: '1px solid rgba(255,255,255,0.14)',
          padding: '6px 8px',
        }}
      >
        {diceTray}
      </div>
    );
  }

  const d20Total =
    event.d20Roll !== undefined && event.statBonus !== undefined
      ? event.d20Roll + event.statBonus
      : event.d20Roll;

  return (
    <div
      className="stone-panel"
      style={{
        position: 'fixed',
        right: 18,
        bottom: 18,
        width: 320,
        padding: '10px 14px 14px',
        zIndex: 'var(--z-dice, 50)' as unknown as number,
        borderColor: event.isCrit ? '#facc15' : 'var(--gold)',
        boxShadow: event.isCrit
          ? '0 0 32px rgba(250, 204, 21, 0.45)'
          : '0 12px 32px rgba(0,0,0,0.78)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span className="font-display" style={{ fontSize: 'var(--text-xs)', color: 'var(--gold-bright)', fontWeight: 700 }}>
          DICE TRAY • {event.actorName}
        </span>
        {!spinning && event.isCrit ? (
          <span className="badge" style={{ background: '#facc15', color: '#1a1207' }}>
            NAT 20!
          </span>
        ) : !spinning && event.isHit !== undefined ? (
          <span
            className="badge"
            style={{
              background: event.isHit ? 'rgba(16,185,129,0.22)' : 'rgba(239,68,68,0.25)',
              color: event.isHit ? '#6ee7b7' : '#fca5a5',
            }}
          >
            {getRollOutcomeLabel(event)}
          </span>
        ) : null}
      </div>

      {diceTray}

      {!spinning && (
        <div
          style={{
            marginTop: 6,
            padding: '6px 10px',
            borderRadius: 8,
            background: 'rgba(16, 18, 24, 0.8)',
            border: '1px solid var(--stone-border)',
            fontSize: 'var(--text-xs)',
            color: '#e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}
        >
          {event.d20Roll !== undefined && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>
                <strong>d20 ({event.d20Roll})</strong>
                {event.statBonus !== undefined ? ` + ${event.statBonus}` : ''} ={' '}
                <strong style={{ color: 'var(--gold-bright)' }}>{d20Total}</strong>
              </span>
              <span style={{ color: '#94a3b8' }}>vs TN {event.targetNumber}</span>
            </div>
          )}
          {event.effortRoll !== undefined && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>
                <strong>Effort d{event.effortDie} ({event.effortRoll})</strong>
                {event.zoneDmgMod
                  ? ` ${event.zoneDmgMod > 0 ? `+ ${event.zoneDmgMod}` : `- ${Math.abs(event.zoneDmgMod)}`} Zone`
                  : ''}
              </span>
              {event.finalValue !== undefined && (
                <strong style={{ color: '#fca5a5' }}>Final: {event.finalValue}</strong>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
