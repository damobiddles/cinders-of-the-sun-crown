import React, { useState } from 'react';
import {
  BESTIARY,
  ENEMY_FAMILY_LABELS,
  ENEMY_TRAIT_META,
  REALM_CODEX,
  type CodexCategory,
  type EnemyFamily,
} from '@four-zones/shared';
import { getPortraitByKey } from '../assets/artMap.ts';
import { BookMarked, Lock, Skull, X } from 'lucide-react';

interface Props {
  unlockedIds: string[];
  bestiaryKills?: Record<string, number>;
  onClose: () => void;
}

const CATEGORIES: Array<{ id: CodexCategory; label: string }> = [
  { id: 'HISTORY', label: 'Realm History' },
  { id: 'WARDEN', label: 'The Four Wardens' },
  { id: 'SETTLEMENT', label: 'Settlements' },
  { id: 'GHOST', label: 'The Crooked Raven Ghosts' },
];

const FAMILIES: EnemyFamily[] = [
  'UNDEAD',
  'BEAST',
  'GREENSKIN',
  'CRAWLER',
  'CONSTRUCT_CULT',
  'FELL_KIN',
  'WITCHCRAFT',
];

export const CodexModal: React.FC<Props> = ({ unlockedIds, bestiaryKills = {}, onClose }) => {
  const [tab, setTab] = useState<'LORE' | 'BESTIARY'>('LORE');
  const unlockedSet = new Set(unlockedIds);
  const discoveredCount = BESTIARY.filter((b) => (bestiaryKills[b.id] ?? 0) > 0).length;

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
      <div className="stone-panel" style={{ maxWidth: 880, width: '100%', padding: 24, maxHeight: '88vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookMarked size={20} color="var(--gold-bright)" />
            <h2 style={{ margin: 0, color: 'var(--gold-bright)' }}>
              Realm Codex &amp; Bestiary
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className={`btn ${tab === 'LORE' ? 'btn-gold' : ''}`}
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => setTab('LORE')}
            >
              <BookMarked size={14} /> Lore ({unlockedIds.length}/{REALM_CODEX.length})
            </button>
            <button
              type="button"
              className={`btn ${tab === 'BESTIARY' ? 'btn-gold' : ''}`}
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => setTab('BESTIARY')}
            >
              <Skull size={14} /> Bestiary ({discoveredCount}/{BESTIARY.length})
            </button>
            <button className="btn" onClick={onClose}>
              <X size={15} /> Close
            </button>
          </div>
        </div>

        {tab === 'LORE' ? (
          <>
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
          </>
        ) : (
          <>
            <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: '#cbd5e1' }}>
              Defeat adversaries across the Wilds, Night ambushes, and the Four Dungeons to record their portraits, habitats, and lethal traits here.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {FAMILIES.map((fam) => {
                const foes = BESTIARY.filter((b) => b.family === fam);
                return (
                  <div key={fam}>
                    <div className="font-display" style={{ fontSize: '0.9rem', color: 'var(--gold)', fontWeight: 700, marginBottom: 8 }}>
                      {ENEMY_FAMILY_LABELS[fam]}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
                      {foes.map((foe) => {
                        const kills = bestiaryKills[foe.id] ?? 0;
                        const known = kills > 0;
                        if (!known) {
                          return (
                            <div
                              key={foe.id}
                              style={{
                                padding: 12,
                                borderRadius: 10,
                                background: '#11141c',
                                border: '1px dashed var(--stone-border)',
                                color: '#64748b',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                                fontSize: '0.8rem',
                              }}
                            >
                              <div
                                style={{
                                  width: 44,
                                  height: 44,
                                  borderRadius: 8,
                                  background: 'rgba(255,255,255,0.04)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                <Lock size={16} />
                              </div>
                              <div>
                                <div style={{ fontWeight: 700, color: '#94a3b8' }}>Undiscovered Foe</div>
                                <div style={{ fontSize: '0.72rem' }}>Habitat: {foe.habitats.join(', ')}</div>
                              </div>
                            </div>
                          );
                        }
                        return (
                          <div
                            key={foe.id}
                            className="parchment-card"
                            style={{ padding: 12, display: 'flex', gap: 10, alignItems: 'flex-start' }}
                          >
                            <img
                              src={getPortraitByKey(foe.portraitKey)}
                              alt={foe.name}
                              width={56}
                              height={56}
                              loading="lazy"
                              style={{
                                width: 56,
                                height: 56,
                                borderRadius: 8,
                                objectFit: 'cover',
                                border: '1px solid rgba(248, 113, 113, 0.5)',
                                flexShrink: 0,
                              }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                                <strong style={{ fontSize: '0.92rem', color: '#fde68a' }}>{foe.name}</strong>
                                <span
                                  className="badge"
                                  style={{ background: 'rgba(220, 38, 38, 0.2)', color: '#fca5a5', fontSize: '0.66rem', padding: '1px 6px' }}
                                >
                                  Slain: {kills}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: 2 }}>
                                {foe.habitats.join(' • ')}
                              </div>
                              {foe.traits.length > 0 && (
                                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 5 }}>
                                  {foe.traits.map((t) => {
                                    const meta = ENEMY_TRAIT_META[t];
                                    return (
                                      <span
                                        key={t}
                                        className="badge"
                                        title={meta.description}
                                        style={{
                                          background: 'rgba(15, 20, 32, 0.72)',
                                          border: `1px solid ${meta.color}66`,
                                          color: meta.color,
                                          fontSize: '0.64rem',
                                          padding: '1px 6px',
                                        }}
                                      >
                                        {meta.icon} {meta.label}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                              <p style={{ margin: '6px 0 0', fontFamily: 'var(--font-serif)', fontSize: '0.84rem', color: '#e2e8f0', lineHeight: 1.38 }}>
                                {foe.lore}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
