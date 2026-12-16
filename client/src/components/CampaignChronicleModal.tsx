import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import type { ChronicleEntry, OverlandState } from '@four-zones/shared';
import { getHeroPortrait } from '../assets/artMap.ts';
import { loadHallOfChampions } from '../utils/championsRoster.ts';
import { BookOpen, Copy, Crown, Flame, Skull, Sparkles, Trophy, X } from 'lucide-react';

interface Props {
  overland: OverlandState;
  tableName?: string;
  onClose: () => void;
}

const KIND_META: Record<ChronicleEntry['kind'], { label: string; color: string; bg: string }> = {
  START: { label: 'Departure', color: '#e3cea3', bg: '#261f16' },
  SHARD: { label: 'Sun-Crown Shard', color: '#facc15', bg: '#302512' },
  BOSS: { label: 'Boss Slain', color: '#fca5a5', bg: '#331418' },
  MORKAEL: { label: 'Black Spire', color: '#c29ee8', bg: '#29173d' },
  DEATH: { label: 'Fallen', color: '#f87171', bg: '#3b1015' },
  BOON: { label: 'Miracle (d12=12)', color: '#fef08a', bg: '#382a10' },
  VICTORY: { label: 'Triumph', color: '#e3cea3', bg: '#462768' },
};

export const CampaignChronicleModal: React.FC<Props> = ({ overland, tableName, onClose }) => {
  const [tab, setTab] = useState<'CHRONICLE' | 'CHAMPIONS'>('CHRONICLE');
  const [copied, setCopied] = useState(false);
  const entries = overland.chronicle ?? [];
  const champions = loadHallOfChampions();

  const handleCopy = () => {
    const header = `📜 Campaign Chronicle — ${tableName || 'Cinders of the Sun-Crown'} (Turn ${overland.turnCount ?? 1})\n`;
    const body =
      entries.length > 0
        ? entries
            .map((e) => `• Turn ${e.turn} [${KIND_META[e.kind].label}] ${e.title}: ${e.detail}`)
            .join('\n')
        : '• The company set forth from Wick into the shattered wilds.';
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(`${header}\n${body}`).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Campaign Chronicle & Hall of Champions"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 105,
        background: 'rgba(6, 5, 10, 0.86)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="parchment-card"
        style={{
          width: '100%',
          maxWidth: 740,
          maxHeight: '90dvh',
          overflowY: 'auto',
          padding: 22,
          borderColor: '#4a3d2b',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BookOpen size={20} color="#e3cea3" />
            <div>
              <h2 className="font-display" style={{ margin: 0, fontSize: '1.25rem', color: '#e3cea3' }}>
                Campaign Chronicle &amp; Hall of Champions
              </h2>
              <div style={{ fontSize: '0.78rem', color: '#a398b0' }}>
                {tableName || 'Ashenfell Expedition'} • Turn {overland.turnCount ?? 1}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" style={{ padding: '6px 11px', fontSize: '0.78rem' }} onClick={handleCopy}>
              <Copy size={13} /> {copied ? 'Copied for Discord!' : 'Copy Chronicle'}
            </button>
            <button type="button" className="btn" onClick={onClose}>
              <X size={15} /> Close
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button
            type="button"
            className={`btn ${tab === 'CHRONICLE' ? 'btn-gold' : ''}`}
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
            onClick={() => setTab('CHRONICLE')}
          >
            <BookOpen size={14} /> This Campaign ({entries.length})
          </button>
          <button
            type="button"
            className={`btn ${tab === 'CHAMPIONS' ? 'btn-gold' : ''}`}
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
            onClick={() => setTab('CHAMPIONS')}
          >
            <Trophy size={14} /> Hall of Champions ({champions.length})
          </button>
        </div>

        {tab === 'CHRONICLE' ? (
          entries.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#a398b0', background: '#0c0a12', border: '1px solid #3a3047', borderRadius: 3 }}>
              Your company’s legend has only just begun at Wick. Slay bosses, relight Sun-Crown Shards, and descend The Black Spire of Mor-Kael to fill these pages.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[...entries].reverse().map((e) => {
                const m = KIND_META[e.kind] ?? KIND_META.START;
                return (
                  <div
                    key={e.id}
                    style={{
                      padding: '11px 14px',
                      borderRadius: 3,
                      background: '#0c0a12',
                      border: '1px solid #3a3047',
                      borderLeft: `3px solid ${m.color}`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                      <strong style={{ color: '#f0e7d8', fontSize: '0.92rem' }}>{e.title}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="badge" style={{ background: m.bg, color: m.color, border: `1px solid ${m.color}55` }}>
                          {e.kind === 'DEATH' ? <Skull size={10} /> : e.kind === 'VICTORY' ? <Crown size={10} /> : e.kind === 'SHARD' ? <Flame size={10} /> : <Sparkles size={10} />} {m.label}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#a398b0' }}>Turn {e.turn}</span>
                      </div>
                    </div>
                    <div style={{ fontSize: '0.84rem', color: '#d4c9ba', lineHeight: 1.45 }}>{e.detail}</div>
                  </div>
                );
              })}
            </div>
          )
        ) : champions.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: '#a398b0', background: '#0c0a12', border: '1px solid #3a3047', borderRadius: 3 }}>
            No company has yet been immortalized here. Reforge all 6 Sun-Crown Shards or vanquish <strong>Mor-Kael, The Hollow Sovereign</strong> on Floor 5 of The Black Spire to enter the Hall of Champions!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {champions.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: 14,
                  borderRadius: 3,
                  background: '#0c0a12',
                  border: '1px solid #b89348',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  <div>
                    <strong className="font-display" style={{ color: '#e3cea3', fontSize: '1rem' }}>
                      👑 {c.tableName}
                    </strong>
                    <div style={{ fontSize: '0.76rem', color: '#c4a35a' }}>
                      {c.achievement === 'MOR_KAEL_VANQUISHED'
                        ? 'Vanquished Mor-Kael, The Hollow Sovereign (Floor 5)'
                        : 'Reforged the Shattered Sun-Crown (All 6 Shards)'} • Turn {c.turnCount}
                    </div>
                  </div>
                  <span style={{ fontSize: '0.72rem', color: '#a398b0' }}>
                    {new Date(c.completedAt).toLocaleDateString()}
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {c.heroes.map((h, i) => (
                    <div
                      key={`${c.id}_${i}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '5px 10px',
                        background: '#171422',
                        border: '1px solid #3a3047',
                        borderRadius: 2,
                        fontSize: '0.78rem',
                      }}
                    >
                      <img
                        src={getHeroPortrait(h.classId, h.portraitId)}
                        alt={h.name}
                        width={24}
                        height={24}
                        style={{ width: 24, height: 24, borderRadius: 2, objectFit: 'cover' }}
                      />
                      <strong style={{ color: '#f0e7d8' }}>{h.name}</strong>
                      <span style={{ color: '#a398b0' }}>Lv{h.level} {h.classId}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};
