import React, { useEffect } from 'react';
import { getPendingMilestoneLevel, type BattleVictorySummary, type Hero } from '@four-zones/shared';
import { getHeroPortrait } from '../assets/artMap.ts';
import { ArrowRight, Coins, Sparkles, Swords, Trophy } from 'lucide-react';

interface Props {
  summary: BattleVictorySummary;
  heroes?: Hero[];
  onChoosePerk?: (heroId: string) => void;
  onContinue: () => void;
}

export const CombatVictoryModal: React.FC<Props> = ({ summary, heroes, onChoosePerk, onContinue }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onContinue]);

  return (
    <div
      className="duel-clash-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Battle Victory and Spoils"
    >
      <div
        className="stone-panel duel-clash-stage"
        style={{
          maxWidth: 780,
          width: '94vw',
          border: '2px solid #facc15',
          background:
            'linear-gradient(155deg, rgba(24, 22, 16, 0.94) 0%, rgba(13, 16, 26, 0.96) 55%, rgba(22, 18, 34, 0.95) 100%)',
          boxShadow: '0 0 54px rgba(250, 204, 21, 0.28), 0 28px 72px rgba(0, 0, 0, 0.88)',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#facc15', marginBottom: 4 }}>
            <Trophy size={22} />
            <span className="font-display" style={{ fontSize: 'var(--text-xs)', letterSpacing: '0.16em', textTransform: 'uppercase', fontWeight: 700 }}>
              Battle Won
            </span>
            <Trophy size={22} />
          </div>
          <h2 className="font-display" style={{ margin: '0 0 6px', fontSize: '1.65rem', color: '#fef08a' }}>
            {summary.encounterTitle}
          </h2>
          <div style={{ fontSize: 'var(--text-sm)', color: '#e2e8f0', fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>
            <Swords size={14} style={{ verticalAlign: 'middle', marginRight: 6, color: '#facc15' }} />
            <strong>{summary.finalBlowHeroName}</strong> struck the Final Blow against{' '}
            <strong>{summary.finalBlowEnemyName}</strong>!
          </div>
        </div>

        {/* Gold, XP & Bounty Row */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: 18,
          }}
        >
          <span
            className="badge"
            style={{
              background: 'rgba(250, 204, 21, 0.18)',
              border: '1px solid rgba(250, 204, 21, 0.45)',
              color: '#fde047',
              padding: '6px 14px',
              fontSize: 'var(--text-sm)',
            }}
          >
            <Coins size={15} /> +{summary.goldGained} Gold
          </span>
          <span
            className="badge"
            style={{
              background: 'rgba(167, 139, 250, 0.18)',
              border: '1px solid rgba(167, 139, 250, 0.45)',
              color: '#ddd6fe',
              padding: '6px 14px',
              fontSize: 'var(--text-sm)',
            }}
          >
            <Sparkles size={15} />{' '}
            {summary.xpGained > 0
              ? `+${summary.xpGained} Heroic Feat${summary.xpGained === 1 ? '' : 's'} Each`
              : '0 Feats (Slay Bosses & Bounties for Milestones)'}
          </span>
        </div>

        {summary.bountyNotes.length > 0 && (
          <div
            style={{
              marginBottom: 16,
              padding: '10px 14px',
              borderRadius: 10,
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(52, 211, 153, 0.4)',
              fontSize: 'var(--text-sm)',
              color: '#a7f3d0',
            }}
          >
            {summary.bountyNotes.map((note, idx) => (
              <div key={idx}>✦ {note}</div>
            ))}
          </div>
        )}

        {/* Party Progression & Level-Ups */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 12,
            marginBottom: 20,
          }}
        >
          {summary.heroes.map((h) => {
            const leveledUp = h.newLevel > h.oldLevel;
            const xpPct = Math.max(0, Math.min(100, (h.xp / Math.max(1, h.xpToNext)) * 100));
            return (
              <div
                key={h.heroId}
                className="parchment-card"
                style={{
                  padding: 12,
                  border: leveledUp ? '1.5px solid #facc15' : '1px solid rgba(255,255,255,0.14)',
                  boxShadow: leveledUp ? '0 0 22px rgba(250, 204, 21, 0.25)' : undefined,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img
                    src={getHeroPortrait(h.classId, h.portraitId)}
                    alt={h.name}
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 10,
                      objectFit: 'cover',
                      border: leveledUp ? '2px solid #facc15' : '1.5px solid rgba(255,255,255,0.25)',
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong className="font-display" style={{ fontSize: 'var(--text-base)', color: '#f8fafc' }}>
                        {h.name}
                      </strong>
                      <span
                        className="badge"
                        style={{
                          background: leveledUp ? '#facc15' : 'rgba(255,255,255,0.1)',
                          color: leveledUp ? '#1a1207' : '#e2e8f0',
                        }}
                      >
                        {leveledUp
                          ? `MILESTONE! Tier ${Math.min(4, Math.floor(h.newLevel / 2))}`
                          : `Tier ${Math.min(4, Math.floor(h.newLevel / 2))}`}
                      </span>
                    </div>
                    <div style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1', marginTop: 3 }}>
                      {h.xpGained > 0
                        ? `Heroic Feats ${h.xp}/${h.xpToNext} (+${h.xpGained} Feat!)`
                        : `Heroic Feats ${h.xp}/${h.xpToNext} (Slay Bosses / Bounties for Milestones)`}
                    </div>
                    <div className="hp-bar-track" style={{ marginTop: 4 }} aria-hidden="true">
                      <div
                        className="hp-bar-fill"
                        style={{
                          width: `${xpPct}%`,
                          background: leveledUp
                            ? 'linear-gradient(90deg, #f59e0b, #fef08a)'
                            : 'linear-gradient(90deg, #8b5cf6, #c4b5fd)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {leveledUp && h.levelUpPerks.length > 0 && (
                  <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {h.levelUpPerks.map((perk, idx) => (
                      <span
                        key={idx}
                        className="badge"
                        style={{
                          background: 'rgba(250, 204, 21, 0.16)',
                          border: '1px solid rgba(250, 204, 21, 0.45)',
                          color: '#fef08a',
                          textTransform: 'none',
                        }}
                      >
                        ✦ {perk}
                      </span>
                    ))}
                  </div>
                )}
                {(() => {
                  const liveHero = heroes?.find((lh) => lh.id === h.heroId);
                  const pendingMilestone = liveHero ? getPendingMilestoneLevel(liveHero) : null;
                  if (!pendingMilestone || !onChoosePerk) return null;
                  return (
                    <button
                      type="button"
                      className="btn btn-gold"
                      style={{
                        marginTop: 10,
                        width: '100%',
                        padding: '7px 10px',
                        fontSize: '0.82rem',
                        fontWeight: 800,
                      }}
                      onClick={() => onChoosePerk(h.heroId)}
                    >
                      <Sparkles size={14} /> Choose Lv{pendingMilestone} Class Perk!
                    </button>
                  );
                })()}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className="btn btn-gold clash-continue-fade"
          style={{ width: '100%', padding: '12px 20px', fontSize: 'var(--text-base)' }}
          onClick={onContinue}
        >
          {summary.hasLootDraft ? 'Draft Battle Loot' : 'Continue Adventure'} <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};
