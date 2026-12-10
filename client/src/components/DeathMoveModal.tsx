import React, { useEffect, useState } from 'react';
import {
  getHeroAllAbilities,
  type DeathMoveChoice,
  type Enemy,
  type Hero,
  type PendingDeathMove,
} from '@four-zones/shared';
import { getHeroPortrait } from '../assets/artMap.ts';
import { soundEngine } from '../audio/soundEngine.ts';
import { Dices, Flame, Shield, Skull } from 'lucide-react';

interface Props {
  pending: PendingDeathMove;
  hero: Hero;
  heroes: Hero[];
  enemies: Enemy[];
  canAct: boolean;
  onChoose: (choice: DeathMoveChoice, abilityId?: string, targetId?: string) => void;
}

export const DeathMoveModal: React.FC<Props> = ({
  pending,
  hero,
  heroes,
  enemies,
  canAct,
  onChoose,
}) => {
  const allAbilities = getHeroAllAbilities(hero);
  const livingEnemies = enemies.filter((e) => e.hp > 0);
  const livingAllies = heroes.filter((h) => h.id !== hero.id && !h.isDead);
  const [blazeAbilityId, setBlazeAbilityId] = useState<string>(
    allAbilities.find((a) => a.kind !== 'HEAL_PRAYER')?.id ?? allAbilities[0]?.id ?? ''
  );
  const selectedAb = allAbilities.find((a) => a.id === blazeAbilityId) ?? allAbilities[0];
  const isHeal = selectedAb?.kind === 'HEAL_PRAYER';
  const [blazeTargetId, setBlazeTargetId] = useState<string>(livingEnemies[0]?.id ?? '');
  const [showBlazePicker, setShowBlazePicker] = useState(false);

  useEffect(() => {
    soundEngine.playSinisterOmen();
  }, [pending.heroId]);

  useEffect(() => {
    if (isHeal) {
      setBlazeTargetId(livingAllies[0]?.id ?? hero.id);
    } else {
      setBlazeTargetId(livingEnemies[0]?.id ?? '');
    }
  }, [isHeal]);

  const scarChancePct = Math.min(100, Math.round(((hero.level ?? 1) / 12) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${hero.name} — Choose Your Death Move`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 115,
        background: 'radial-gradient(circle at 50% 35%, rgba(69, 10, 10, 0.88), rgba(5, 7, 12, 0.96))',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="stone-panel"
        style={{
          maxWidth: 740,
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: 24,
          border: '2px solid rgba(239, 68, 68, 0.65)',
          boxShadow: '0 0 60px rgba(220, 38, 38, 0.28), 0 28px 72px rgba(0, 0, 0, 0.9)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
          <img
            src={getHeroPortrait(hero.classId, hero.portraitId)}
            alt={hero.name}
            style={{
              width: 68,
              height: 68,
              borderRadius: 12,
              objectFit: 'cover',
              border: '2px solid #f87171',
              filter: 'grayscale(35%)',
            }}
          />
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.74rem',
                textTransform: 'uppercase',
                letterSpacing: '0.14em',
                color: '#fca5a5',
                fontWeight: 800,
              }}
            >
              <Skull size={14} /> At the Veil of Death
            </div>
            <h2 className="font-display" style={{ margin: '2px 0 4px', fontSize: '1.45rem', color: '#fef2f2' }}>
              {hero.name} Has Fallen to 0 HP
            </h2>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#cbd5e1' }}>
              Struck down by <strong>{pending.killerName}</strong>. Choose your final fate:
            </p>
          </div>
        </div>

        {!canAct ? (
          <div
            style={{
              padding: 16,
              borderRadius: 10,
              background: 'rgba(15, 20, 32, 0.82)',
              border: '1px solid rgba(248, 113, 113, 0.4)',
              color: '#fde68a',
              textAlign: 'center',
              fontSize: '0.92rem',
            }}
          >
            Waiting for <strong>{hero.name}</strong>’s player to choose their Death Move…
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            {/* 1. BLAZE OF GLORY */}
            <div
              className="parchment-card"
              style={{
                padding: 14,
                borderColor: 'rgba(251, 146, 60, 0.65)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#fdba74', fontWeight: 800, fontSize: '1rem', marginBottom: 6 }}>
                  <Flame size={17} /> Blaze of Glory
                </div>
                <p style={{ margin: '0 0 8px', fontSize: '0.8rem', color: '#e2e8f0', lineHeight: 1.45 }}>
                  Perform <strong>one final action that automatically critically succeeds</strong> (Nat 20 Ultimate!), then cross peacefully through the veil of death.
                </p>
                <div style={{ fontSize: '0.72rem', color: '#fca5a5', fontWeight: 700 }}>
                  ☠ Permadeath — immortalized in The Crooked Raven Memorial Hall.
                </div>
              </div>

              {showBlazePicker ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <select
                    value={blazeAbilityId}
                    onChange={(e) => setBlazeAbilityId(e.target.value)}
                    style={{
                      padding: '6px 8px',
                      borderRadius: 7,
                      background: '#11141c',
                      color: '#f8fafc',
                      border: '1px solid rgba(251, 146, 60, 0.5)',
                      fontSize: '0.78rem',
                    }}
                  >
                    {allAbilities.map((ab) => (
                      <option key={ab.id} value={ab.id}>
                        {ab.name} ({ab.kind})
                      </option>
                    ))}
                  </select>
                  {selectedAb?.targetScope !== 'ENEMY_LANE' && (
                    <select
                      value={blazeTargetId}
                      onChange={(e) => setBlazeTargetId(e.target.value)}
                      style={{
                        padding: '6px 8px',
                        borderRadius: 7,
                        background: '#11141c',
                        color: '#f8fafc',
                        border: '1px solid rgba(251, 146, 60, 0.5)',
                        fontSize: '0.78rem',
                      }}
                    >
                      {isHeal
                        ? livingAllies.map((a) => (
                            <option key={a.id} value={a.id}>
                              Heal {a.name} ({a.hp}/{a.maxHp} HP)
                            </option>
                          ))
                        : livingEnemies.map((e) => (
                            <option key={e.id} value={e.id}>
                              Strike {e.name} ({e.hp}/{e.maxHp} HP)
                            </option>
                          ))}
                    </select>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger"
                    style={{ width: '100%' }}
                    onClick={() => onChoose('BLAZE_OF_GLORY', blazeAbilityId, blazeTargetId)}
                  >
                    <Flame size={14} /> Confirm Final Blow &amp; Cross Veil
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ width: '100%' }}
                  onClick={() => setShowBlazePicker(true)}
                >
                  <Flame size={14} /> Choose Blaze of Glory
                </button>
              )}
            </div>

            {/* 2. AVOID DEATH */}
            <div
              className="parchment-card"
              style={{
                padding: 14,
                borderColor: 'rgba(159, 132, 212, 0.65)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#ddd6fe', fontWeight: 800, fontSize: '1rem', marginBottom: 6 }}>
                  <Shield size={17} /> Avoid Death
                </div>
                <p style={{ margin: '0 0 8px', fontSize: '0.8rem', color: '#e2e8f0', lineHeight: 1.45 }}>
                  Drop <strong>Unconscious</strong> (cannot move, act, or be targeted) while the battle worsens (<strong>Room TN +1</strong>). Roll a <strong>d12 Hope Die</strong>: on <strong>≤ Lv{hero.level ?? 1}</strong> ({scarChancePct}%), gain a permanent <strong>Battle Scar</strong> (-1 Max HP).
                </p>
                <div style={{ fontSize: '0.72rem', color: '#a7f3d0', fontWeight: 700 }}>
                  ✓ Safe from permadeath — wakes on any heal or after battle.
                </div>
              </div>
              <button
                type="button"
                className="btn btn-gold"
                style={{ width: '100%' }}
                onClick={() => onChoose('AVOID_DEATH')}
              >
                <Shield size={14} /> Avoid Death (Roll d12 Hope)
              </button>
            </div>

            {/* 3. RISK IT ALL */}
            <div
              className="parchment-card"
              style={{
                padding: 14,
                borderColor: 'rgba(250, 204, 21, 0.6)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#fef08a', fontWeight: 800, fontSize: '1rem', marginBottom: 6 }}>
                  <Dices size={17} /> Risk It All
                </div>
                <p style={{ margin: '0 0 8px', fontSize: '0.8rem', color: '#e2e8f0', lineHeight: 1.45 }}>
                  Roll <strong>Duality Dice</strong> (Gold <strong>d12 Hope</strong> vs. Crimson <strong>d12 Fear</strong>):
                </p>
                <ul style={{ margin: '0 0 8px', paddingLeft: 16, fontSize: '0.76rem', color: '#cbd5e1', lineHeight: 1.4 }}>
                  <li><strong style={{ color: '#fde047' }}>Hope &gt; Fear:</strong> Stay standing &amp; heal Hope Die HP!</li>
                  <li><strong style={{ color: '#6ee7b7' }}>Match (Crit!):</strong> Restore <strong>FULL HP</strong> + 1 Hero Coin!</li>
                  <li><strong style={{ color: '#fca5a5' }}>Fear &gt; Hope:</strong> Cross through the veil (Permadeath).</li>
                </ul>
              </div>
              <button
                type="button"
                className="btn"
                style={{
                  width: '100%',
                  borderColor: 'rgba(250, 204, 21, 0.65)',
                  color: '#fef08a',
                }}
                onClick={() => onChoose('RISK_IT_ALL')}
              >
                <Dices size={14} /> Roll Duality Dice
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
