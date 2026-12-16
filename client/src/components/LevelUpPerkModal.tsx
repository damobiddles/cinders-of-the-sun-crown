import React from 'react';
import {
  getActivePartyDuoPerks,
  getHeroPerks,
  getPendingMilestoneLevel,
  getPerksForMilestone,
  type Hero,
} from '@four-zones/shared';
import { Sparkles, X } from 'lucide-react';
import { getHeroPortrait } from '../assets/artMap.ts';

interface Props {
  hero: Hero;
  partyHeroes?: Hero[];
  onChoosePerk: (heroId: string, perkId: string) => void;
  onClose: () => void;
}

export const LevelUpPerkModal: React.FC<Props> = ({ hero, partyHeroes, onChoosePerk, onClose }) => {
  const pendingLevel = getPendingMilestoneLevel(hero);
  const options = pendingLevel ? getPerksForMilestone(hero.classId, pendingLevel) : [];
  const chosen = getHeroPerks(hero);
  const activeDuos = partyHeroes ? getActivePartyDuoPerks(partyHeroes) : [];

  return (
    <div
      role="dialog"
      aria-label={`Level-Up Milestone Perk for ${hero.name}`}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 8, 14, 0.86)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 82,
        padding: 14,
      }}
    >
      <div
        className="stone-panel"
        style={{
          maxWidth: 740,
          width: '100%',
          maxHeight: '90dvh',
          overflowY: 'auto',
          padding: 20,
          borderColor: 'rgba(250, 204, 21, 0.6)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.8), 0 0 36px rgba(250, 204, 21, 0.16)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img
              src={getHeroPortrait(hero.classId, hero.portraitId)}
              alt={hero.name}
              width={52}
              height={52}
              style={{
                width: 52,
                height: 52,
                borderRadius: 10,
                objectFit: 'cover',
                border: '2px solid rgba(250, 204, 21, 0.7)',
              }}
            />
            <div>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#fde68a', fontWeight: 800 }}>
                ICRPG Milestone Tier {pendingLevel ? Math.round(pendingLevel / 2) : Math.max(1, hero.milestonesEarned ?? 0)} Unlocked
              </div>
              <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: '1.25rem', color: '#f8fafc' }}>
                {hero.name} — Choose a Milestone Reward
              </h2>
            </div>
          </div>
          <button type="button" className="btn" onClick={onClose}>
            <X size={15} /> Later
          </button>
        </div>

        {pendingLevel && options.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            {options.map((perk) => (
              <div
                key={perk.id}
                className="parchment-card"
                style={{
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                  border: '1px solid rgba(250, 204, 21, 0.42)',
                }}
              >
                <div>
                  <div style={{ fontSize: '1.6rem', marginBottom: 6 }}>{perk.icon}</div>
                  <div className="font-display" style={{ fontSize: '1.02rem', fontWeight: 700, color: '#fef08a', marginBottom: 4 }}>
                    {perk.name}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#e2e8f0', lineHeight: 1.45 }}>
                    {perk.summary}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-gold"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => onChoosePerk(hero.id, perk.id)}
                >
                  <Sparkles size={14} /> Claim Perk
                </button>
              </div>
            ))}
            {hero.maxHp < 40 && (
              <div
                className="parchment-card"
                style={{
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                  border: '1px solid rgba(248, 113, 113, 0.55)',
                  background: 'rgba(65, 16, 26, 0.35)',
                }}
              >
                <div>
                  <div style={{ fontSize: '1.6rem', marginBottom: 6 }}>❤️</div>
                  <div className="font-display" style={{ fontSize: '1.02rem', fontWeight: 700, color: '#fecaca', marginBottom: 4 }}>
                    +1 Heart Container
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#e2e8f0', lineHeight: 1.45 }}>
                    ICRPG Master Edition: Permanently gain +1 full Heart (+10 Max HP, currently {Math.ceil(hero.maxHp / 10)}/4 Hearts).
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-gold"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => onChoosePerk(hero.id, `milestone_heart_${pendingLevel}`)}
                >
                  <Sparkles size={14} /> Claim +1 Heart
                </button>
              </div>
            )}
          </div>
        ) : (
          <div style={{ padding: 14, borderRadius: 10, background: 'rgba(15, 20, 32, 0.7)', color: '#cbd5e1', fontSize: '0.88rem' }}>
            All earned Milestone Rewards for {hero.name} have been claimed! Defeat Dungeon Bosses, Bounties, or conquer deeper Danger Rings to earn the next Milestone Tier (I–IV).
          </div>
        )}

        {chosen.length > 0 && (
          <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid rgba(148, 163, 184, 0.22)' }}>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
              Active Perks ({chosen.length}/5)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {chosen.map((p) => (
                <span
                  key={p.id}
                  className="badge"
                  title={p.summary}
                  style={{
                    background: 'rgba(250, 204, 21, 0.14)',
                    border: '1px solid rgba(250, 204, 21, 0.4)',
                    color: '#fef08a',
                    fontSize: '0.74rem',
                    padding: '4px 9px',
                  }}
                >
                  {p.icon} Lv{p.milestoneLevel} {p.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {activeDuos.length > 0 && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #3a3047' }}>
            <div style={{ fontSize: '0.74rem', color: '#e3cea3', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
              ✦ Active Party Duo Boons ({activeDuos.length})
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
              {activeDuos.map((duo) => (
                <div
                  key={duo.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 4,
                    backgroundColor: '#181324',
                    border: '1px solid #9268c7',
                    fontSize: '0.76rem',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#e9d5ff', marginBottom: 2 }}>
                    {duo.icon} {duo.name}{' '}
                    <span style={{ fontSize: '0.66rem', color: '#b89348', fontWeight: 600 }}>
                      ({duo.classes[0]} + {duo.classes[1]})
                    </span>
                  </div>
                  <div style={{ color: '#cbd5e1', lineHeight: 1.35 }}>{duo.summary}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
