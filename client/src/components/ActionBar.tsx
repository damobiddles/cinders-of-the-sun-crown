import React from 'react';
import {
  RARITY_META,
  canHeroUseAbility,
  getEffectiveAC,
  getHeroAllAbilities,
  getHeroCritThreshold,
  getHeroLifesteal,
  type Ability,
  type Hero,
} from '@four-zones/shared';
import { Coins, FlaskConical, Footprints, HeartPulse, RotateCcw, Shield, SkipForward, Sparkles, Swords } from 'lucide-react';

interface Props {
  activeHero: Hero | null;
  canControl: boolean;
  isBossFight?: boolean;
  selectedAbility: Ability | null;
  onSelectAbility: (ability: Ability | null) => void;
  onDrinkPotion?: (heroId: string, potionId?: string) => void;
  onRecovery: () => void;
  onFlee: () => void;
  onSpendHeroCoin: (mode: 'REROLL' | 'ULTIMATE') => void;
  onEndTurn: () => void;
}

export const ActionBar: React.FC<Props> = React.memo(({
  activeHero,
  canControl,
  isBossFight,
  selectedAbility,
  onSelectAbility,
  onDrinkPotion,
  onRecovery,
  onFlee,
  onSpendHeroCoin,
  onEndTurn,
}) => {
  if (!activeHero) {
    return (
      <div
        className="stone-panel combat-action-bar-sticky"
        style={{ padding: 14, textAlign: 'center', color: '#cbd5e1' }}
      >
        AI Game Master is resolving enemy actions...
      </div>
    );
  }

  const last = activeHero.lastAttempt;
  const canReroll = Boolean(canControl && activeHero.heroCoins > 0 && last && !last.isHit && !last.rerolled);
  const canUltimate = Boolean(
    canControl && activeHero.heroCoins > 0 && last && last.isHit && !last.ultimateAdded
  );

  return (
    <div className="stone-panel combat-action-bar-sticky" style={{ padding: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div>
          <span className="font-display" style={{ fontSize: 'var(--text-lg)', color: 'var(--gold-bright)', fontWeight: 700 }}>
            {activeHero.name}'s Turn
          </span>
          <span style={{ marginLeft: 10, fontSize: 'var(--text-sm)', color: '#cbd5e1' }}>
            {activeHero.zone} • AC {getEffectiveAC(activeHero)} • Move {activeHero.moveRemaining} • Action {activeHero.actionRemaining}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {canReroll && (
            <button className="btn btn-gold" onClick={() => onSpendHeroCoin('REROLL')}>
              <RotateCcw size={14} /> Hero Coin: Reroll Miss
            </button>
          )}
          {canUltimate && (
            <button className="btn btn-gold" onClick={() => onSpendHeroCoin('ULTIMATE')}>
              <Sparkles size={14} /> Hero Coin: +1d12 Ultimate
            </button>
          )}
          {activeHero.potions && activeHero.potions.length > 0 && onDrinkPotion && (
            <button
              className="btn"
              disabled={!canControl || Boolean(activeHero.potionUsedThisTurn)}
              onClick={() => onDrinkPotion(activeHero.id, activeHero.potions![0].id)}
              style={{
                borderColor: 'rgba(52, 211, 153, 0.65)',
                background: 'linear-gradient(180deg, rgba(16, 185, 129, 0.34), rgba(6, 78, 59, 0.65))',
                color: '#d1fae5',
              }}
              title={`Free Action (1/turn): Drink ${activeHero.potions[0].name} (+${activeHero.potions[0].healAmount} HP & cleanse ailments)`}
            >
              <FlaskConical size={14} /> Drink {activeHero.potions[0].name} ({activeHero.potions.length})
            </button>
          )}
          <button
            className="btn"
            disabled={!canControl || activeHero.actionRemaining <= 0}
            onClick={onRecovery}
            title="CON check vs Room Target to heal 1d6+CON"
          >
            <HeartPulse size={14} /> Recovery (CON)
          </button>
          <button
            className="btn"
            disabled={!canControl || activeHero.actionRemaining <= 0 || Boolean(isBossFight)}
            onClick={onFlee}
            title={
              isBossFight
                ? 'Cannot flee from a Dungeon Boss fight!'
                : activeHero.zone === 'RANGED'
                  ? 'EASY (-3 TN) DEX check from Ranged to flee combat!'
                  : 'DEX check vs Room Target to flee combat (EASY -3 TN from Ranged)'
            }
          >
            <Footprints size={14} /> Flee (DEX{activeHero.zone === 'RANGED' ? ' -3 TN' : ''})
          </button>
          <button className="btn btn-danger" disabled={!canControl} onClick={onEndTurn}>
            <SkipForward size={14} /> End Turn
          </button>
        </div>
      </div>

      {!canControl && (
        <div style={{ fontSize: '0.84rem', color: '#94a3b8' }}>
          Waiting for {activeHero.isAiCompanion ? 'AI Companion' : 'remote player'} to act...
        </div>
      )}

      {canControl && (
        <>
          {activeHero.loot.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                flexWrap: 'wrap',
                marginBottom: 10,
                padding: '6px 10px',
                borderRadius: 8,
                background: 'rgba(15, 20, 32, 0.72)',
                border: '1px solid rgba(250, 204, 21, 0.22)',
                fontSize: '0.74rem',
              }}
            >
              <span style={{ color: '#fde68a', fontWeight: 700 }}>Active Gear:</span>
              {activeHero.loot.map((item, idx) => {
                const meta = RARITY_META[item.rarity ?? 'WHITE'];
                return (
                  <span
                    key={`${item.id}_${idx}`}
                    className="badge"
                    title={`${item.name} (${item.slot}): ${item.description}`}
                    style={{
                      background: 'rgba(20, 24, 38, 0.92)',
                      border: `1px solid ${meta.border}`,
                      color: meta.color,
                      fontSize: '0.68rem',
                      padding: '2px 8px',
                    }}
                  >
                    {item.slot === 'WEAPON' ? '⚔ ' : item.slot === 'ARMOR' ? '🛡 ' : '✦ '}
                    {item.name}
                  </span>
                );
              })}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {(() => {
              const equippedWeapon = activeHero.loot.find((i) => i.slot === 'WEAPON');
              const lifesteal = getHeroLifesteal(activeHero);
              const critThreshold = getHeroCritThreshold(activeHero);
              const allAb = getHeroAllAbilities(activeHero);
              return allAb.map((ab) => {
                const check = canHeroUseAbility(activeHero, ab);
                const isSelected = selectedAbility?.id === ab.id;
                const isWeaponAttack = Boolean(
                  equippedWeapon &&
                    (ab.name === equippedWeapon.name ||
                      ab.id === `equipped_weapon_${equippedWeapon.id}` ||
                      ab.id === equippedWeapon.grantedAbility?.id)
                );
                const displayName = isWeaponAttack ? `${ab.name} (Equipped)` : ab.name;
                return (
                  <button
                    key={ab.id}
                    disabled={!check.ok}
                    onClick={() => onSelectAbility(isSelected ? null : ab)}
                    className={`btn ${isSelected ? 'btn-gold' : ''}`}
                    style={{
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      textAlign: 'left',
                      borderColor: isWeaponAttack && !isSelected ? 'rgba(250, 204, 21, 0.6)' : undefined,
                      padding: '11px 14px',
                      height: '100%',
                      borderRadius: 11,
                      boxShadow: isSelected
                        ? '0 0 22px rgba(250, 204, 21, 0.35)'
                        : '0 4px 12px rgba(0, 0, 0, 0.3)',
                    }}
                    title={check.ok ? ab.description : check.reason}
                  >
                    <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="font-display" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 'var(--text-base)' }}>
                        <Swords size={14} /> {displayName}
                      </span>
                      <span
                        className="badge"
                        style={{
                          background: isSelected ? 'rgba(15, 23, 42, 0.25)' : 'rgba(167, 139, 250, 0.18)',
                          border: '1px solid rgba(255,255,255,0.18)',
                          fontSize: 'var(--text-xs)',
                        }}
                      >
                        {ab.stat} • d{ab.effortDie}
                      </span>
                    </div>
                    <div style={{ fontSize: 'var(--text-sm)', fontWeight: 400, opacity: 0.88, marginTop: 4 }}>
                      {check.ok ? ab.description : check.reason}
                    </div>
                    {isWeaponAttack && (lifesteal > 0 || critThreshold < 20) && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                        {lifesteal > 0 && (
                          <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.22)', border: '1px solid rgba(248, 113, 113, 0.5)', color: '#fecaca', fontSize: '0.66rem' }}>
                            Lifesteal +{lifesteal} HP
                          </span>
                        )}
                        {critThreshold < 20 && (
                          <span className="badge" style={{ background: 'rgba(250, 204, 21, 0.22)', border: '1px solid rgba(253, 224, 71, 0.5)', color: '#fef08a', fontSize: '0.66rem' }}>
                            Crit {critThreshold}+
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              });
            })()}
          </div>
        </>
      )}

      {selectedAbility && (
        <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, background: 'rgba(212,168,75,0.16)', border: '1px solid var(--gold)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--gold-bright)' }}>
            <Coins size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            <strong>{selectedAbility.name}</strong> armed — click a highlighted{' '}
            {selectedAbility.targetScope === 'ALLY' ? 'ally' : 'enemy'} on the board!
          </span>
          <button className="btn" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => onSelectAbility(null)}>
            <Shield size={12} /> Cancel
          </button>
        </div>
      )}
    </div>
  );
});
