import React from 'react';
import { REALM_CODEX, type CodexCategory } from '@four-zones/shared';
import { BookMarked, Lock, X } from 'lucide-react';

interface Props {
  unlockedIds: string[];
  onClose: () => void;
}

const CATEGORIES: Array<{ id: CodexCategory; label: string }> = [
  { id: 'HISTORY', label: 'Realm History' },
  { id: 'WARDEN', label: 'The Four Wardens' },
  { id: 'SETTLEMENT', label: 'Settlements' },
  { id: 'GHOST', label: 'The Crooked Raven Ghosts' },
];

export const CodexModal: React.FC<Props> = ({ unlockedIds, onClose }) => {
  const unlockedSet = new Set(unlockedIds);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 8, 12, 0.86)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 75,
        padding: 16,
      }}
    >
      <div className="stone-panel" style={{ maxWidth: 820, width: '100%', padding: 24, maxHeight: '88vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookMarked size={20} color="var(--gold-bright)" />
            <h2 style={{ margin: 0, color: 'var(--gold-bright)' }}>
              Realm Codex ({unlockedIds.length}/{REALM_CODEX.length})
            </h2>
          </div>
          <button className="btn" onClick={onClose}>
            <X size={15} /> Close
          </button>
        </div>

        <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: '#cbd5e1' }}>
          Explore settlements, dungeons, and speak with the ghosts of The Crooked Raven to uncover the history of the Sundering.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {CATEGORIES.map((cat) => {
            const entries = REALM_CODEX.filter((e) => e.category === cat.id);
            return (
              <div key={cat.id}>
                <div className="font-display" style={{ fontSize: '0.88rem', color: 'var(--gold)', fontWeight: 700, marginBottom: 8 }}>
                  {cat.label}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
                  {entries.map((entry) => {
                    const isUnlocked = unlockedSet.has(entry.id);
                    return isUnlocked ? (
                      <div key={entry.id} className="parchment-card" style={{ padding: 12 }}>
                        <strong style={{ fontSize: '0.92rem', color: '#fde68a' }}>{entry.title}</strong>
                        <p style={{ margin: '4px 0 0', fontFamily: 'var(--font-serif)', fontSize: '0.94rem', color: '#f8fafc', lineHeight: 1.4 }}>
                          {entry.text}
                        </p>
                      </div>
                    ) : (
                      <div
                        key={entry.id}
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          background: '#11141c',
                          border: '1px dashed var(--stone-border)',
                          color: '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: '0.82rem',
                        }}
                      >
                        <Lock size={14} /> Undiscovered Lore
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
