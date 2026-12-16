import React, { useMemo } from 'react';
import {
  canHeroUseAbility,
  getAbilitySpellTier,
  getEffectiveAC,
  getHeroAllAbilities,
  getHeroCritThreshold,
  getHeroLifesteal,
  isRollToCastAbility,
  UTILITY_RELIC_CATALOG,
  type Ability,
  type Enemy,
  type Hero,
} from '@four-zones/shared';
import {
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
  heroes?: Hero[];
  enemies?: Enemy[];
  canControl: boolean;
  isBossFight?: boolean;
  selectedAbility: Ability | null;
  primaryAttackAbility?: Ability | null;
  onSelectAbility: (ability: Ability | null) => void;
  onUseUtilityRelic?: (targetId?: string) => void;
  onDrinkPotion?: (heroId: string, potionId?: string, targetHeroId?: string) => void;
  onRecovery: () => void;
  onFlee: () => void;
  onSpendHeroCoin: (mode: 'REROLL' | 'ULTIMATE') => void;
  onEndTurn: () => void;
}

const kbdStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: 17,
  height: 17,
  padding: '0 4px',
  borderRadius: 4,
  fontSize: '0.62rem',
  fontWeight: 700,
  background: 'rgba(10, 13, 22, 0.65)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  color: '#cbd5e1',
  marginLeft: 2,
};

export const ActionBar: React.FC<Props> = React.memo(({
  activeHero,
  heroes = [],
  enemies = [],
  canControl,
  isBossFight,
  selectedAbility,
  primaryAttackAbility,
  onSelectAbility,
  onUseUtilityRelic,
  onDrinkPotion,
  onRecovery,
  onFlee,
  onSpendHeroCoin,
  onEndTurn,
}) => {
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
  const spellStats = useMemo(() => {
    const rtc = allAbilities.filter((a) => isRollToCastAbility(a));
    if (rtc.length === 0) return null;
    const lost = new Set(activeHero?.lostSpells ?? []);
    const ready = rtc.filter((a) => !lost.has(a.id)).length;
    return { ready, total: rtc.length };
  }, [allAbilities, activeHero?.lostSpells]);

  // Auto-compact single-line strip during Enemy GM turns
  if (!activeHero) {
    return (
      <div
        className="stone-panel combat-action-bar"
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
        className="stone-panel combat-action-bar"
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
  const canRescueLostSpell = Boolean(
    canReroll && lastAbility && (activeHero.lostSpells ?? []).includes(lastAbility.id)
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
    <div className="stone-panel combat-action-bar" style={{ padding: '10px 12px' }}>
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
          Out of Move &amp; Action — spend your Hero Coin, drink a Potion, or press <strong>E</strong> to End Turn.
        </div>
      )}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          marginBottom: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <span className="font-display" style={{ fontSize: 'var(--text-base)', color: 'var(--gold-bright)', fontWeight: 700 }}>
            {activeHero.name}'s Turn
          </span>
          <span style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1' }}>
            {activeHero.zone} • AC {getEffectiveAC(activeHero)} • Move {activeHero.moveRemaining} • Action {activeHero.actionRemaining}
            {spellStats ? ` • Spellbook ${spellStats.ready}/${spellStats.total} Ready` : ''}
          </span>
          {(activeHero.armorBreakRounds ?? 0) > 0 && (
            <span
              className="badge"
              style={{ background: '#731a22', border: '1px solid #f87171', color: '#fecaca', fontSize: '0.68rem' }}
              title="Cracked armor from a heavy enemy blow: -2 AC"
            >
              🛡 Guard Broken -2 AC ({activeHero.armorBreakRounds}r)
            </span>
          )}
          {(activeHero.hexedPenaltyRounds ?? 0) > 0 && (
            <span
              className="badge"
              style={{ background: '#462768', border: '1px solid #c084fc', color: '#f3e8ff', fontSize: '0.68rem' }}
              title="Hexed by an enemy caster: -2 on d20 rolls"
            >
              🔮 Hexed -2 Atk ({activeHero.hexedPenaltyRounds}r)
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {canReroll && (
            <button
              className="btn btn-gold"
              style={compactBtnStyle}
              onClick={() => onSpendHeroCoin('REROLL')}
              title={
                canRescueLostSpell && lastAbility
                  ? `Spend 1 Hero Coin to reroll ${lastAbility.name} — if it succeeds, the spell is SAVED!`
                  : 'Spend 1 Hero Coin to reroll your missed d20 check'
              }
            >
              <RotateCcw size={13} />{' '}
              {canRescueLostSpell && lastAbility ? `Rescue ${lastAbility.name}!` : 'Reroll Miss'}
            </button>
          )}
          {canUltimate && (
            <button className="btn btn-gold" style={compactBtnStyle} onClick={() => onSpendHeroCoin('ULTIMATE')}>
              <Sparkles size={13} /> +1d12 Ultimate
            </button>
          )}
          {activeHero.utilityRelic && onUseUtilityRelic && (() => {
            const relicDef = UTILITY_RELIC_CATALOG[activeHero.utilityRelic.id];
            const noCharges = activeHero.utilityRelic.charges <= 0;
            const disabled = Boolean(activeHero.relicUsedThisTurn) || noCharges;
            const smartTarget =
              relicDef.targetMode === 'SELF'
                ? undefined
                : activeHero.utilityRelic.id === 'chain_hook'
                  ? enemies.find((e) => e.hp > 0 && e.zone === 'ENEMY_BACKLINE')?.id ??
                    enemies.find((e) => e.hp > 0)?.id
                  : enemies.find((e) => e.hp > 0)?.id;
            return (
              <button
                className="btn"
                disabled={disabled}
                onClick={() => onUseUtilityRelic(smartTarget)}
                style={{
                  ...compactBtnStyle,
                  borderColor: noCharges ? '#475569' : '#b89348',
                  backgroundColor: noCharges ? '#110f19' : '#2a1d3d',
                  color: noCharges ? '#94a3b8' : '#e3cea3',
                }}
                title={`${relicDef.name} (${activeHero.utilityRelic.charges}/${activeHero.utilityRelic.maxCharges} charges): ${relicDef.description}`}
              >
                {relicDef.icon} {relicDef.name} ({activeHero.utilityRelic.charges}/{activeHero.utilityRelic.maxCharges})
              </button>
            );
          })()}
          {activeHero.potions && activeHero.potions.length > 0 && onDrinkPotion && (
            <>
              <button
                className="btn"
                disabled={Boolean(activeHero.potionUsedThisTurn)}
                onClick={() => onDrinkPotion(activeHero.id, activeHero.potions![0].id)}
                style={{
                  ...compactBtnStyle,
                  borderColor: '#2d9970',
                  backgroundColor: '#12382b',
                  color: '#d1fae5',
                }}
                title={`Free Action (1/turn): Drink ${activeHero.potions[0].name} (+${activeHero.potions[0].healAmount} HP & cleanse ailments) [P]`}
              >
                <FlaskConical size={13} /> {activeHero.potions[0].name} ({activeHero.potions.length})
                <kbd style={kbdStyle}>P</kbd>
              </button>
              {heroes
                .filter(
                  (ally) =>
                    ally.id !== activeHero.id &&
                    !ally.isDead &&
                    ally.zone === activeHero.zone &&
                    (ally.hp < ally.maxHp || ally.isUnconscious || ally.dyingTimer !== null)
                )
                .map((ally) => {
                  const isDowned = ally.hp <= 0 || Boolean(ally.isUnconscious) || ally.dyingTimer !== null;
                  return (
                    <button
                      key={`pour-${ally.id}`}
                      className={isDowned ? 'btn btn-gold' : 'btn'}
                      disabled={Boolean(activeHero.potionUsedThisTurn)}
                      onClick={() => onDrinkPotion(activeHero.id, activeHero.potions![0].id, ally.id)}
                      style={
                        isDowned
                          ? compactBtnStyle
                          : {
                              ...compactBtnStyle,
                              borderColor: '#2d9970',
                              backgroundColor: '#102c24',
                              color: '#a7f3d0',
                            }
                      }
                      title={
                        isDowned
                          ? `Free Action (1/turn): Pour ${activeHero.potions![0].name} to REVIVE ${ally.name} in ${activeHero.zone}!`
                          : `Free Action (1/turn): Pour ${activeHero.potions![0].name} (+${activeHero.potions![0].healAmount} HP) for ${ally.name} in ${activeHero.zone}`
                      }
                    >
                      <FlaskConical size={13} /> {isDowned ? `Revive ${ally.name}!` : `Pour → ${ally.name}`}
                    </button>
                  );
                })}
            </>
          )}
          <button
            className="btn"
            style={compactBtnStyle}
            disabled={activeHero.actionRemaining <= 0}
            onClick={onRecovery}
            title="CON check vs Room Target to heal 1d6+CON [R]"
          >
            <HeartPulse size={13} /> Recovery
            <kbd style={kbdStyle}>R</kbd>
          </button>
          {activeHero.dyingTimer === null && !activeHero.isUnconscious && activeHero.hp > 0 && (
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
          )}
          <button className="btn btn-danger" style={compactBtnStyle} onClick={onEndTurn} title="End your turn [E]">
            <SkipForward size={13} /> End Turn
            <kbd style={kbdStyle}>E</kbd>
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 7 }}>
        {allAbilities.map((ab, idx) => {
          const check = canHeroUseAbility(activeHero, ab);
          const isSelected = selectedAbility?.id === ab.id;
          const isPrimaryDefault = !selectedAbility && primaryAttackAbility?.id === ab.id && check.ok;
          const isWeaponAttack = Boolean(
            equippedWeapon &&
              (ab.name === equippedWeapon.name ||
                ab.id === `equipped_weapon_${equippedWeapon.id}` ||
                ab.id === equippedWeapon.grantedAbility?.id)
          );
          const displayName = isWeaponAttack ? `${ab.name} (Equipped)` : ab.name;
          const spellTier = getAbilitySpellTier(ab);
          const isLostToday = Boolean((activeHero.lostSpells ?? []).includes(ab.id));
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
                borderColor: isLostToday
                  ? '#731a22'
                  : isWeaponAttack && !isSelected
                    ? 'rgba(250, 204, 21, 0.6)'
                    : isPrimaryDefault
                      ? 'rgba(196, 181, 253, 0.55)'
                      : undefined,
                opacity: isLostToday ? 0.62 : undefined,
                padding: '7px 10px',
                height: '100%',
              }}
              title={
                isLostToday
                  ? `${ab.name} fizzled and is LOST until you Rest (Town, Camp, Shrine, or Checkpoint).`
                  : spellTier
                    ? `Roll-to-Cast Tier ${spellTier}${spellTier > 1 ? ` (+${spellTier - 1} TN)` : ''}: Succeed to keep, Fail to lose until Rest. ${ab.description}`
                    : check.ok
                      ? ab.description
                      : check.reason
              }
            >
              <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="font-display" style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: '0.84rem' }}>
                  {idx < 5 && <kbd style={{ ...kbdStyle, marginLeft: 0 }}>{idx + 1}</kbd>}
                  <Swords size={13} /> {displayName}
                </span>
                <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexShrink: 0 }}>
                  {isLostToday ? (
                    <span
                      className="badge"
                      style={{
                        background: '#731a22',
                        border: '1px solid #f87171',
                        color: '#fecaca',
                        fontSize: '0.62rem',
                        padding: '1px 6px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      🔒 LOST
                    </span>
                  ) : spellTier ? (
                    <span
                      className="badge"
                      style={{
                        background: 'rgba(70, 39, 104, 0.55)',
                        border: '1px solid #9268c7',
                        color: '#e9d5ff',
                        fontSize: '0.62rem',
                        padding: '1px 5px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      T{spellTier}{spellTier > 1 ? ` +${spellTier - 1} TN` : ''}
                    </span>
                  ) : null}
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

      {selectedAbility ? (
        <div style={{ marginTop: 7, padding: '6px 10px', borderRadius: 8, background: 'rgba(139, 92, 246, 0.16)', border: '1px solid rgba(196, 181, 253, 0.45)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.8rem', color: '#e9d5ff' }}>
            <Coins size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            <strong>{selectedAbility.name}</strong> armed — click a highlighted{' '}
            {selectedAbility.targetScope === 'ALLY' ? 'ally' : 'enemy'} on the board!
          </span>
          <button className="btn" style={{ padding: '3px 9px', fontSize: '0.72rem', minHeight: 28 }} onClick={() => onSelectAbility(null)}>
            <Shield size={12} /> Cancel <kbd style={kbdStyle}>Esc</kbd>
          </button>
        </div>
      ) : primaryAttackAbility && activeHero.actionRemaining > 0 ? (
        <div style={{ marginTop: 6, fontSize: '0.72rem', color: '#94a3b8', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
          <span>
            Quick-Attack ready: click any highlighted foe to use <strong style={{ color: '#e2e8f0' }}>{primaryAttackAbility.name}</strong>, or press <kbd style={kbdStyle}>1</kbd>–<kbd style={kbdStyle}>5</kbd>.
          </span>
        </div>
      ) : null}
    </div>
  );
});
