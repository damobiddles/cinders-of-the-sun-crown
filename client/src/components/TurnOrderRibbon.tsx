import React from 'react';
import { getBattleEscalation, type Enemy, type Hero, type TurnActorRef } from '@four-zones/shared';
import { Flame, Skull, Zap } from 'lucide-react';
import { getEnemyPortrait, getHeroPortrait } from '../assets/artMap.ts';

export type CombatSpeedMode = 'NORMAL' | 'FAST' | 'BOARD';

interface Props {
  turnOrder: TurnActorRef[];
  activeTurnIndex: number;
  roundNumber?: number;
  heroes: Hero[];
  enemies: Enemy[];
  combatSpeed?: CombatSpeedMode;
  onChangeCombatSpeed?: (mode: CombatSpeedMode) => void;
}

const SPEED_OPTIONS: Array<{ id: CombatSpeedMode; label: string; title: string }> = [
  { id: 'NORMAL', label: 'Normal', title: 'Cinematic Duel Clash (~2.5s per clash)' },
  { id: 'FAST', label: 'Fast', title: 'Rapid Duel Clash (~1.2s per clash)' },
  { id: 'BOARD', label: 'Board', title: 'Resolve routine hits directly on the board (Crits, Bosses & Final Blows still clash!)' },
];

export const TurnOrderRibbon: React.FC<Props> = React.memo(({
  turnOrder,
  activeTurnIndex,
  roundNumber,
  heroes,
  enemies,
  combatSpeed = 'NORMAL',
  onChangeCombatSpeed,
}) => {
  if (turnOrder.length === 0) return null;

  // Find next living actor index after activeTurnIndex
  let nextLivingIndex = -1;
  for (let offset = 1; offset < turnOrder.length; offset += 1) {
    const idx = (activeTurnIndex + offset) % turnOrder.length;
    const ref = turnOrder[idx];
    const alive =
      ref.side === 'HERO'
        ? (heroes.find((h) => h.id === ref.id)?.hp ?? 0) > 0
        : (enemies.find((e) => e.id === ref.id)?.hp ?? 0) > 0;
    if (alive) {
      nextLivingIndex = idx;
      break;
    }
  }

  return (
    <div
      className="stone-panel"
      style={{
        padding: '7px 12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflowX: 'auto', flex: '1 1 auto', minWidth: 0 }}>
        {typeof roundNumber === 'number' && roundNumber > 0 && (
          <span
            className="badge font-display"
            style={{
              background: 'rgba(139, 92, 246, 0.22)',
              border: '1px solid rgba(196, 181, 253, 0.45)',
              color: '#e9d5ff',
              fontSize: '0.68rem',
              padding: '2px 8px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            ROUND {roundNumber}
          </span>
        )}
        {typeof roundNumber === 'number' && getBattleEscalation(roundNumber) > 0 && (
          <span
            className="badge"
            title={`Battle Escalation: +${getBattleEscalation(roundNumber)} Attack to all Heroes & Bosses this round!`}
            style={{
              background: 'rgba(234, 88, 12, 0.25)',
              border: '1px solid rgba(251, 146, 60, 0.65)',
              color: '#fed7aa',
              fontSize: '0.66rem',
              fontWeight: 800,
              padding: '2px 7px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            <Flame size={11} color="#fb923c" /> +{getBattleEscalation(roundNumber)} Atk
          </span>
        )}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {turnOrder.map((ref, idx) => {
            const isNow = idx === activeTurnIndex;
            const isNext = idx === nextLivingIndex;
            if (ref.side === 'HERO') {
              const h = heroes.find((x) => x.id === ref.id);
              if (!h) return null;
              const dying = h.hp <= 0;
              return (
                <div
                  key={`t_${h.id}`}
                  style={{
                    padding: '3px 9px 3px 4px',
                    borderRadius: 999,
                    border: isNow
                      ? '1.5px solid #c4b5fd'
                      : isNext
                        ? '1px dashed rgba(196, 181, 253, 0.55)'
                        : '1px solid var(--stone-border)',
                    background: isNow ? 'rgba(82, 57, 126, 0.45)' : 'rgba(17, 20, 28, 0.85)',
                    boxShadow: isNow ? '0 0 14px rgba(159, 132, 212, 0.42)' : undefined,
                    opacity: dying ? 0.5 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    whiteSpace: 'nowrap',
                    fontSize: '0.75rem',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {dying ? (
                    <span
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: 'rgba(127, 29, 29, 0.85)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Skull size={12} color="#fca5a5" />
                    </span>
                  ) : (
                    <img
                      src={getHeroPortrait(h.classId, h.portraitId)}
                      alt=""
                      width={22}
                      height={22}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: isNow ? '1.5px solid #fde047' : '1px solid rgba(52, 211, 153, 0.5)',
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <strong style={{ color: isNow ? '#fef08a' : dying ? '#fca5a5' : '#f1f5f9' }}>
                    {h.name}
                    {h.isDead
                      ? ' (DEAD)'
                      : dying && h.dyingTimer !== null
                        ? h.isStabilized
                          ? ` (🩹 ${h.dyingTimer}r)`
                          : ` (💀 ${h.dyingTimer}r)`
                        : ''}
                  </strong>
                  {isNow && (
                    <span className="badge" style={{ background: '#52397e', border: '1px solid #c4b5fd', color: '#f5f3ff', fontSize: '0.58rem', padding: '1px 5px' }}>
                      NOW
                    </span>
                  )}
                  {!isNow && isNext && (
                    <span style={{ fontSize: '0.6rem', color: '#c4b5fd', fontWeight: 700 }}>NEXT</span>
                  )}
                </div>
              );
            }

            const e = enemies.find((x) => x.id === ref.id);
            if (!e || e.hp <= 0) return null;
            return (
              <div
                key={`t_${e.id}`}
                style={{
                  padding: '3px 9px 3px 4px',
                  borderRadius: 999,
                  border: isNow
                    ? '1.5px solid #f87171'
                    : isNext
                      ? '1px dashed rgba(239, 68, 68, 0.65)'
                      : '1px solid rgba(127, 29, 29, 0.7)',
                  background: isNow ? 'rgba(220, 38, 38, 0.32)' : 'rgba(28, 14, 18, 0.85)',
                  boxShadow: isNow ? '0 0 14px rgba(239, 68, 68, 0.42)' : undefined,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                  fontSize: '0.75rem',
                  transition: 'all 0.2s ease',
                }}
              >
                <img
                  src={getEnemyPortrait(e)}
                  alt=""
                  width={22}
                  height={22}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: e.isBoss ? '1.5px solid #fbbf24' : '1px solid rgba(248, 113, 113, 0.6)',
                    flexShrink: 0,
                  }}
                />
                <strong style={{ color: isNow ? '#fecaca' : '#fca5a5' }}>{e.name}</strong>
                {isNow && (
                  <span className="badge" style={{ background: '#ef4444', color: '#fff', fontSize: '0.58rem', padding: '1px 5px' }}>
                    ACTING
                  </span>
                )}
                {!isNow && isNext && (
                  <span style={{ fontSize: '0.6rem', color: '#fca5a5', fontWeight: 700 }}>NEXT</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {onChangeCombatSpeed && (
        <div
          role="group"
          aria-label="Combat speed"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            padding: 2,
            borderRadius: 8,
            background: 'rgba(10, 13, 22, 0.82)',
            border: '1px solid rgba(159, 132, 212, 0.32)',
            flexShrink: 0,
          }}
        >
          <Zap size={12} color="#c4b5fd" style={{ marginLeft: 5, marginRight: 3 }} />
          {SPEED_OPTIONS.map((opt) => {
            const active = combatSpeed === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                title={opt.title}
                onClick={() => onChangeCombatSpeed(opt.id)}
                className="combat-speed-pill"
                data-active={active ? 'true' : 'false'}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});
