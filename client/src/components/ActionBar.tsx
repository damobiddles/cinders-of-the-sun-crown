import React, { useEffect, useMemo, useState } from 'react';
import {
  RARITY_META,
  canHeroUseAbility,
  getEffectiveAC,
  getHeroAllAbilities,
  getHeroCritThreshold,
  getHeroLifesteal,
  type Ability,
  type Enemy,
  type Hero,
} from '@four-zones/shared';
import {
  ChevronDown,
  ChevronUp,
  Coins,
  FlaskConical,
  Footprints,
  HeartPulse,
  RotateCcw,
  Shield,
  SkipForward,
  Sparkles,
  Swords,
} from 'lucide-react';

interface Props {
  activeHero: Hero | null;
  enemies?: Enemy[];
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
  enemies = [],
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
  const [collapsed, setCollapsed] = useState(false);

  // Auto-expand whenever the active hero changes so your turn always opens cleanly
  useEffect(() => {
    setCollapsed(false);
  }, [activeHero?.id, canControl]);

  const allAbilities = useMemo(
    () => (activeHero ? getHeroAllAbilities(activeHero) : []),
    [activeHero]
  );
  const equippedWeapon = useMemo(
    () => activeHero?.loot.find((i) => i.slot === 'WEAPON'),
    [activeHero]
  );
  const lifesteal = useMemo(
    () => (activeHero ? getHeroLifesteal(activeHero) : 0),
    [activeHero]
  );
  const critThreshold = useMemo(
    () => (activeHero ? getHeroCritThreshold(activeHero) : 20),
    [activeHero]
  );

  // Auto-compact single-line strip during Enemy GM turns
  if (!activeHero) {
    return (
      <div
        className="stone-panel combat-action-bar-sticky"
        style={{
          padding: '8px 14px',
          textAlign: 'center',
          color: '#cbd5e1',
          fontSize: 'var(--text-sm)',
        }}
      >
        AI Game Master is resolving enemy actions...
      </div>
    );
  }

  // Auto-compact single-line strip during AI Companion or remote player turns
  if (!canControl) {
    return (
      <div
        className="stone-panel combat-action-bar-sticky"
        style={{
          padding: '8px 14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="font-display" style={{ fontSize: 'var(--text-base)', color: 'var(--gold-bright)', fontWeight: 700 }}>
            {activeHero.name}'s Turn
          </span>
          <span style={{ fontSize: 'var(--text-xs)', color: '#94a3b8' }}>
            {activeHero.zone} • AC {getEffectiveAC(activeHero)}
          </span>
        </div>
        <span style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1' }}>
          Waiting for {activeHero.isAiCompanion ? 'AI Companion' : 'remote player'} to act…
        </span>
      </div>
    );
  }

  const last = activeHero.lastAttempt;
  const lastAbility = last ? allAbilities.find((a) => a.id === last.abilityId) : undefined;
  const canReroll = Boolean(
    activeHero.heroCoins > 0 && last && lastAbility && !last.isHit && !last.rerolled
  );
  const hasLivingUltTarget = Boolean(
    last &&
      lastAbility &&
      lastAbility.kind !== 'HEAL_PRAYER' &&
      (enemies.some((e) => e.id === last.targetId && e.hp > 0) ||
        (lastAbility.targetScope === 'ENEMY_LANE' && enemies.some((e) => e.hp > 0)))
  );
  const canUltimate = Boolean(
    activeHero.heroCoins > 0 && last && last.isHit && !last.ultimateAdded && hasLivingUltTarget
  );
  const outOfMoveAndAction = activeHero.moveRemaining <= 0 && activeHero.actionRemaining <= 0;
  const compactBtnStyle: React.CSSProperties = {
    padding: '5px 10px',
    fontSize: '0.76rem',
    minHeight: 32,
  };

  return (
    <div className="stone-panel combat-action-bar-sticky" style={{ padding: '10px 12px' }}>
      {outOfMoveAndAction && (
        <div
          style={{
            marginBottom: 7,
            padding: '5px 10px',
            borderRadius: 7,
            background: 'rgba(250, 204, 21, 0.14)',
            border: '1px solid rgba(250, 204, 21, 0.4)',
            color: '#fef08a',
            fontSize: '0.75rem',
            fontWeight: 600,
          }}
        >
          Out of Move &amp; Action — spend your Hero Coin, drink a Potion, or click <strong>End Turn</strong>.
        </div>
      )}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          marginBottom: collapsed ? 0 : 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <span className="font-display" style={{ fontSize: 'var(--text-base)', color: 'var(--gold-bright)', fontWeight: 700 }}>
            {activeHero.name}'s Turn
          </span>
          <span style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1' }}>
            {activeHero.zone} • AC {getEffectiveAC(activeHero)} • Move {activeHero.moveRemaining} • Action {activeHero.actionRemaining}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {canReroll && (
            <button className="btn btn-gold" style={compactBtnStyle} onClick={() => onSpendHeroCoin('REROLL')}>
              <RotateCcw size={13} /> Reroll Miss
            </button>
          )}
          {canUltimate && (
            <button className="btn btn-gold" style={compactBtnStyle} onClick={() => onSpendHeroCoin('ULTIMATE')}>
              <Sparkles size={13} /> +1d12 Ultimate
            </button>
          )}
          {activeHero.potions && activeHero.potions.length > 0 && onDrinkPotion && (
            <button
              className="btn"
              disabled={Boolean(activeHero.potionUsedThisTurn)}
              onClick={() => onDrinkPotion(activeHero.id, activeHero.potions![0].id)}
              style={{
                ...compactBtnStyle,
                borderColor: 'rgba(52, 211, 153, 0.65)',
                background: 'linear-gradient(180deg, rgba(16, 185, 129, 0.34), rgba(6, 78, 59, 0.65))',
                color: '#d1fae5',
              }}
              title={`Free Action (1/turn): Drink ${activeHero.potions[0].name} (+${activeHero.potions[0].healAmount} HP & cleanse ailments)`}
            >
              <FlaskConical size={13} /> {activeHero.potions[0].name} ({activeHero.potions.length})
            </button>
          )}
          <button
            className="btn"
            style={compactBtnStyle}
            disabled={activeHero.actionRemaining <= 0}
            onClick={onRecovery}
            title="CON check vs Room Target to heal 1d6+CON"
          >
            <HeartPulse size={13} /> Recovery
          </button>
          <button
            className="btn"
            style={compactBtnStyle}
            disabled={activeHero.actionRemaining <= 0 || Boolean(isBossFight)}
            onClick={onFlee}
            title={
              isBossFight
                ? 'Cannot flee from a Dungeon Boss fight!'
                : activeHero.zone === 'RANGED'
                  ? 'EASY (-3 TN) DEX check from Ranged to flee combat!'
                  : 'DEX check vs Room Target to flee combat (EASY -3 TN from Ranged)'
            }
          >
            <Footprints size={13} /> Flee{activeHero.zone === 'RANGED' ? ' (-3 TN)' : ''}
          </button>
          <button className="btn btn-danger" style={compactBtnStyle} onClick={onEndTurn}>
            <SkipForward size={13} /> End Turn
          </button>
          <button
            type="button"
            className="btn"
            style={{ padding: '5px 8px', minHeight: 32, minWidth: 32 }}
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expand combat actions' : 'Minimize combat dock'}
            aria-label={collapsed ? 'Expand combat actions' : 'Minimize combat dock'}
          >
            {collapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {activeHero.loot.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                flexWrap: 'wrap',
                marginBottom: 7,
                padding: '3px 8px',
                borderRadius: 7,
                background: 'rgba(15, 20, 32, 0.72)',
                border: '1px solid rgba(250, 204, 21, 0.2)',
                fontSize: '0.7rem',
              }}
            >
              <span style={{ color: '#fde68a', fontWeight: 700 }}>Gear:</span>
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
                      fontSize: '0.66rem',
                      padding: '1px 7px',
                    }}
                  >
                    {item.slot === 'WEAPON' ? '⚔ ' : item.slot === 'ARMOR' ? '🛡 ' : '✦ '}
                    {item.name}
                  </span>
                );
              })}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 7 }}>
            {allAbilities.map((ab) => {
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
                      padding: '7px 10px',
                      height: '100%',
                      borderRadius: 9,
                      boxShadow: isSelected
                        ? '0 0 18px rgba(250, 204, 21, 0.35)'
                        : '0 3px 10px rgba(0, 0, 0, 0.28)',
                    }}
                    title={check.ok ? ab.description : check.reason}
                  >
                    <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="font-display" style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: '0.84rem' }}>
                        <Swords size={13} /> {displayName}
                      </span>
                      <span
                        className="badge"
                        style={{
                          background: isSelected ? 'rgba(15, 23, 42, 0.25)' : 'rgba(167, 139, 250, 0.18)',
                          border: '1px solid rgba(255,255,255,0.18)',
                          fontSize: '0.66rem',
                          padding: '1px 6px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {ab.stat} • d{ab.effortDie}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 400,
                        opacity: 0.86,
                        marginTop: 2,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {check.ok ? ab.description : check.reason}
                    </div>
                    {isWeaponAttack && (lifesteal > 0 || critThreshold < 20) && (
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 4 }}>
                        {lifesteal > 0 && (
                          <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.22)', border: '1px solid rgba(248, 113, 113, 0.5)', color: '#fecaca', fontSize: '0.62rem', padding: '1px 6px' }}>
                            Lifesteal +{lifesteal} HP
                          </span>
                        )}
                        {critThreshold < 20 && (
                          <span className="badge" style={{ background: 'rgba(250, 204, 21, 0.22)', border: '1px solid rgba(253, 224, 71, 0.5)', color: '#fef08a', fontSize: '0.62rem', padding: '1px 6px' }}>
                            Crit {critThreshold}+
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
          </div>
        </>
      )}

      {selectedAbility && (
        <div style={{ marginTop: 7, padding: '6px 10px', borderRadius: 8, background: 'rgba(212,168,75,0.16)', border: '1px solid var(--gold)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--gold-bright)' }}>
            <Coins size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            <strong>{selectedAbility.name}</strong> armed — click a highlighted{' '}
            {selectedAbility.targetScope === 'ALLY' ? 'ally' : 'enemy'} on the board!
          </span>
          <button className="btn" style={{ padding: '3px 9px', fontSize: '0.72rem', minHeight: 28 }} onClick={() => onSelectAbility(null)}>
            <Shield size={12} /> Cancel
          </button>
        </div>
      )}
    </div>
  );
});
