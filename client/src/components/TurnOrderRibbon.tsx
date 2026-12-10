import React from 'react';
import type { Enemy, Hero, TurnActorRef } from '@four-zones/shared';
import { Shield, Skull, Swords } from 'lucide-react';

interface Props {
  turnOrder: TurnActorRef[];
  activeTurnIndex: number;
  heroes: Hero[];
  enemies: Enemy[];
}

export const TurnOrderRibbon: React.FC<Props> = React.memo(({
  turnOrder,
  activeTurnIndex,
  heroes,
  enemies,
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
        padding: '8px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        overflowX: 'auto',
      }}
    >
      <span
        className="font-display"
        style={{ fontSize: '0.72rem', color: 'var(--gold)', fontWeight: 700, whiteSpace: 'nowrap' }}
      >
        TURN ORDER:
      </span>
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
                  padding: '4px 9px',
                  borderRadius: 7,
                  border: isNow
                    ? '1.5px solid #facc15'
                    : isNext
                      ? '1px dashed var(--gold)'
                      : '1px solid var(--stone-border)',
                  background: isNow ? 'rgba(212,168,75,0.22)' : 'rgba(17,20,28,0.85)',
                  opacity: dying ? 0.5 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  whiteSpace: 'nowrap',
                  fontSize: '0.76rem',
                }}
              >
                {dying ? <Skull size={12} color="#f87171" /> : <Shield size={12} color="#34d399" />}
                <strong style={{ color: isNow ? '#fef08a' : '#f1f5f9' }}>{h.name}</strong>
                {isNow && (
                  <span className="badge" style={{ background: '#facc15', color: '#1a1207', fontSize: '0.6rem', padding: '1px 5px' }}>
                    NOW
                  </span>
                )}
                {!isNow && isNext && (
                  <span style={{ fontSize: '0.62rem', color: 'var(--gold)' }}>NEXT</span>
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
                padding: '4px 9px',
                borderRadius: 7,
                border: isNow
                  ? '1.5px solid #f87171'
                  : isNext
                    ? '1px dashed #ef4444'
                    : '1px solid rgba(127,29,29,0.7)',
                background: isNow ? 'rgba(220,38,38,0.28)' : 'rgba(28,14,18,0.85)',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                whiteSpace: 'nowrap',
                fontSize: '0.76rem',
              }}
            >
              <Swords size={12} color="#f87171" />
              <strong style={{ color: isNow ? '#fecaca' : '#fca5a5' }}>{e.name}</strong>
              {isNow && (
                <span className="badge" style={{ background: '#ef4444', color: '#fff', fontSize: '0.6rem', padding: '1px 5px' }}>
                  ACTING
                </span>
              )}
              {!isNow && isNext && (
                <span style={{ fontSize: '0.62rem', color: '#fca5a5' }}>NEXT</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
});
