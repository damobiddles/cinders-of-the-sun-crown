import React, { useState } from 'react';
import type { CombatEvent } from '@four-zones/shared';
import { ChevronDown, ChevronUp, Dices, ScrollText } from 'lucide-react';

interface Props {
  log: CombatEvent[];
}

export const DiceTrayAndLog: React.FC<Props> = React.memo(({ log }) => {
  const [open, setOpen] = useState(false);
  const latest = log[log.length - 1];
  const reversed = [...log].reverse();

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
      {latest && (
        <div className="dice-banner">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Dices size={20} color="var(--gold-bright)" />
              <div>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--gold)', fontWeight: 700 }}>
                  Latest Roll • Round {latest.round}
                </div>
                <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>{latest.summary}</div>
              </div>
            </div>

            {latest.d20Roll !== undefined && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: '0.82rem' }}>
                <span className="badge" style={{ background: '#11141c', border: '1px solid var(--gold)', color: 'var(--gold-bright)' }}>
                  d20: {latest.d20Roll}
                  {latest.statBonus !== undefined ? ` + ${latest.statBonus}` : ''} vs TN {latest.targetNumber}
                </span>
                {latest.effortRoll !== undefined && (
                  <span className="badge" style={{ background: 'rgba(139,92,246,0.22)', color: '#ddd6fe' }}>
                    d{latest.effortDie}: {latest.effortRoll}
                    {latest.zoneDmgMod ? ` (${latest.zoneDmgMod > 0 ? '+' : ''}${latest.zoneDmgMod} Zone)` : ''}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="stone-panel" style={{ padding: '10px 14px' }}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          style={{
            width: '100%',
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: 'var(--gold-bright)',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ScrollText size={16} />
            <strong className="font-display" style={{ fontSize: '0.9rem' }}>
              Chronicle Log ({log.length})
            </strong>
          </span>
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {open && (
          <div style={{ maxHeight: 190, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.83rem', marginTop: 10 }}>
            {reversed.map((evt) => (
              <div
                key={evt.id}
                style={{
                  padding: '5px 8px',
                  borderRadius: 6,
                  background:
                    evt.actorSide === 'GM'
                      ? 'rgba(212,168,75,0.1)'
                      : evt.actorSide === 'ENEMY'
                        ? 'rgba(220,38,38,0.1)'
                        : 'rgba(255,255,255,0.04)',
                  borderLeft: `3px solid ${
                    evt.actorSide === 'GM'
                      ? 'var(--gold)'
                      : evt.actorSide === 'ENEMY'
                        ? '#ef4444'
                        : '#34d399'
                  }`,
                }}
              >
                <span style={{ color: '#94a3b8', marginRight: 6 }}>[R{evt.round}]</span>
                <span>{evt.summary}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
