import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  canHeroUseAbility,
  getAbilitySpellTier,
  getEffectiveAC,
  getHeroAllAbilities,
  getHeroCritThreshold,
  getHeroLifesteal,
  isRollToCastAbility,
  isSpellEquipped,
  UTILITY_RELIC_CATALOG,
  type Ability,
  type Enemy,
  type Hero,
} from '@four-zones/shared';
import {
  Backpack,
  Coins,
  Crosshair,
  FlaskConical,
  Footprints,
  HeartPulse,
  LayoutGrid,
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
  hardPush?: boolean;
  onToggleHardPush?: () => void;
  onGiveHeroCoin?: (fromHeroId: string, toHeroId: string) => void;
  onStabilizeAlly?: (targetHeroId: string) => void;
}

type TrayTab = 'STRIKES' | 'MAGIC' | 'ITEMS' | 'ALL';
type SpellTierFilter = 'ALL' | 1 | 2 | 3 | 4;

const kbdStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: 17,
  height: 17,
  padding: '0 4px',
  borderRadius: 2,
  fontSize: '0.62rem',
  fontWeight: 700,
  background: 'rgba(8, 7, 12, 0.72)',
  border: '1px solid #4a3d2b',
  color: '#e3cea3',
  flexShrink: 0,
};

function defaultTabForHero(hero: Hero, hasMagic: boolean): TrayTab {
  if ((hero.classId === 'MAGE' || hero.classId === 'CLERIC') && hasMagic) return 'MAGIC';
  return 'STRIKES';
}

function renderAbilityIcon(kind: Ability['kind']): React.ReactNode {
  if (kind === 'BALLISTIC') return <Crosshair size={13} style={{ flexShrink: 0, color: '#e3cea3' }} />;
  if (kind === 'RANGED_SPELL') return <Sparkles size={13} style={{ flexShrink: 0, color: '#d8b4fe' }} />;
  if (kind === 'PRAYER' || kind === 'HEAL_PRAYER') return <HeartPulse size={13} style={{ flexShrink: 0, color: '#fde68a' }} />;
  return <Swords size={13} style={{ flexShrink: 0, color: '#e3cea3' }} />;
}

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
  hardPush = false,
  onToggleHardPush,
  onGiveHeroCoin,
  onStabilizeAlly,
}) => {
  const savedTabByHeroRef = useRef<Record<string, TrayTab>>({});
  const [activeTab, setActiveTab] = useState<TrayTab>('STRIKES');
  const [tierFilter, setTierFilter] = useState<SpellTierFilter>('ALL');
  const [showSpentAbilities, setShowSpentAbilities] = useState(false);

  useEffect(() => {
    setShowSpentAbilities(false);
  }, [activeHero?.id, activeHero?.actionRemaining]);

  const allAbilities = useMemo(
    () =>
      activeHero
        ? getHeroAllAbilities(activeHero).filter((ab) => isSpellEquipped(activeHero, ab))
        : [],
    [activeHero]
  );
  const hotkeyByAbilityId = useMemo(() => {
    const map = new Map<string, number>();
    allAbilities.slice(0, 5).forEach((ab, i) => map.set(ab.id, i + 1));
    return map;
  }, [allAbilities]);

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

  const isWeaponAbility = (ab: Ability): boolean =>
    Boolean(
      equippedWeapon &&
        (ab.name === equippedWeapon.name ||
          ab.id === `equipped_weapon_${equippedWeapon.id}` ||
          ab.id === equippedWeapon.grantedAbility?.id)
    );

  const { strikeAbilities, magicAbilities, spellStats, availableTiers } = useMemo(() => {
    const lostSet = new Set(activeHero?.lostSpells ?? []);
    const strikes: Ability[] = [];
    const magic: Ability[] = [];

    for (const ab of allAbilities) {
      if (isRollToCastAbility(ab)) {
        magic.push(ab);
      } else {
        strikes.push(ab);
      }
    }

    // Sort Strikes: equipped weapon first, then melee/ballistic
    strikes.sort((a, b) => {
      const aw = isWeaponAbility(a) ? 0 : 1;
      const bw = isWeaponAbility(b) ? 0 : 1;
      return aw - bw;
    });

    // Sort Magic: Ready before Fizzled (LOST), then Tier 1 -> 4
    magic.sort((a, b) => {
      const aLost = lostSet.has(a.id) ? 1 : 0;
      const bLost = lostSet.has(b.id) ? 1 : 0;
      if (aLost !== bLost) return aLost - bLost;
      return (getAbilitySpellTier(a) ?? 1) - (getAbilitySpellTier(b) ?? 1);
    });

    const tiers = new Set<1 | 2 | 3 | 4>();
    for (const m of magic) {
      const t = getAbilitySpellTier(m);
      if (t === 1 || t === 2 || t === 3 || t === 4) tiers.add(t);
    }

    const ready = magic.filter((a) => !lostSet.has(a.id)).length;
    return {
      strikeAbilities: strikes,
      magicAbilities: magic,
      spellStats: magic.length > 0 ? { ready, total: magic.length } : null,
      availableTiers: Array.from(tiers).sort((a, b) => a - b),
    };
  }, [allAbilities, activeHero?.lostSpells, equippedWeapon]);

  // Restore saved tab or smart class default when activeHero changes
  useEffect(() => {
    if (!activeHero) return;
    const saved = savedTabByHeroRef.current[activeHero.id];
    const nextTab = saved ?? defaultTabForHero(activeHero, magicAbilities.length > 0);
    setActiveTab(nextTab);
    setTierFilter('ALL');
  }, [activeHero?.id, magicAbilities.length]);

  const handleTabChange = (tab: TrayTab) => {
    setActiveTab(tab);
    if (activeHero) savedTabByHeroRef.current[activeHero.id] = tab;
    if (tab !== 'MAGIC') setTierFilter('ALL');
  };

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

  // Same-lane allies eligible for Potion Pour / Revive
  const sameLaneHealAllies =
    activeHero.potions && activeHero.potions.length > 0 && onDrinkPotion
      ? heroes.filter(
          (ally) =>
            ally.id !== activeHero.id &&
            !ally.isDead &&
            ally.zone === activeHero.zone &&
            (ally.hp < ally.maxHp || ally.isUnconscious || ally.dyingTimer !== null)
        )
      : [];
  const hasDownedLaneAlly = sameLaneHealAllies.some(
    (a) => a.hp <= 0 || Boolean(a.isUnconscious) || a.dyingTimer !== null
  );
  const hasRelic = Boolean(activeHero.utilityRelic && onUseUtilityRelic);
  const hasPotions = Boolean(activeHero.potions && activeHero.potions.length > 0 && onDrinkPotion);
  const itemActionCount =
    (hasRelic ? 1 : 0) + (hasPotions ? 1 + sameLaneHealAllies.length : 0);
  const isLowHp = activeHero.hp > 0 && activeHero.hp <= Math.ceil(activeHero.maxHp * 0.5);

  const magicTabLabel = activeHero.classId === 'CLERIC' ? 'Prayers' : 'Spells';

  const compactBtnStyle: React.CSSProperties = {
    padding: '6px 11px',
    fontSize: '0.77rem',
    minHeight: 38,
  };

  const filteredMagic =
    tierFilter === 'ALL'
      ? magicAbilities
      : magicAbilities.filter((a) => getAbilitySpellTier(a) === tierFilter);

  const visibleAbilities: Ability[] =
    activeTab === 'STRIKES'
      ? strikeAbilities
      : activeTab === 'MAGIC'
        ? filteredMagic
        : activeTab === 'ALL'
          ? [...strikeAbilities, ...magicAbilities]
          : [];

  const renderAbilityCard = (ab: Ability) => {
    const check = canHeroUseAbility(activeHero, ab);
    const isSelected = selectedAbility?.id === ab.id;
    const isPrimaryDefault = !selectedAbility && primaryAttackAbility?.id === ab.id && check.ok;
    const isWeaponAttack = isWeaponAbility(ab);
    const spellTier = getAbilitySpellTier(ab);
    const isLostToday = Boolean((activeHero.lostSpells ?? []).includes(ab.id));
    const hotkey = hotkeyByAbilityId.get(ab.id);

    return (
      <button
        key={ab.id}
        type="button"
        disabled={!check.ok}
        onClick={() => onSelectAbility(isSelected ? null : ab)}
        className={`btn action-ability-card ${isSelected ? 'btn-gold' : ''}`}
        style={{
          borderColor: isLostToday
            ? '#731a22'
            : isWeaponAttack && !isSelected
              ? '#b89348'
              : isPrimaryDefault
                ? '#9268c7'
                : undefined,
          opacity: isLostToday ? 0.58 : undefined,
        }}
        title={
          spellTier
            ? `Prepared Tier ${spellTier} Magic${spellTier > 1 ? ` (+${spellTier - 1} TN)` : ''} (1 Equipped Slot): Roll ${ab.stat} vs Room TN — missing primes EASY Retry (-3 TN) next turn! ${ab.description}`
            : check.ok
              ? ab.description
              : check.reason
        }
      >
        {/* Row 1: Hotkey + Icon + Name (never competes horizontally with badges) */}
        <div className="action-ability-title font-display">
          {hotkey !== undefined && <kbd style={kbdStyle}>{hotkey}</kbd>}
          {renderAbilityIcon(ab.kind)}
          <span className="action-ability-name">{ab.name}</span>
        </div>

        {/* Row 2: Dedicated Wrapping Meta Pill Row (zero overflow ever) */}
        <div className="action-ability-meta">
          {isLostToday ? (
            <span
              className="badge"
              style={{
                background: '#731a22',
                border: '1px solid #f87171',
                color: '#fecaca',
                fontSize: '0.62rem',
                padding: '1px 6px',
              }}
            >
              🔒 LOST
            </span>
          ) : spellTier ? (
            <span
              className="badge"
              style={{
                background: '#2a1d3d',
                border: '1px solid #9268c7',
                color: '#e9d5ff',
                fontSize: '0.62rem',
                padding: '1px 6px',
              }}
            >
              T{spellTier}{spellTier > 1 ? ` +${spellTier - 1} TN` : ''}
            </span>
          ) : null}

          <span
            className="badge"
            style={{
              background: isSelected ? 'rgba(8, 7, 12, 0.35)' : '#1c1829',
              border: '1px solid #4a3d2b',
              color: '#e3cea3',
              fontSize: '0.64rem',
              padding: '1px 6px',
            }}
          >
            {ab.stat} • d{ab.effortDie}
          </span>

          {isWeaponAttack && (
            <span
              className="badge"
              style={{
                background: '#261f12',
                border: '1px solid #b89348',
                color: '#fef08a',
                fontSize: '0.62rem',
                padding: '1px 6px',
              }}
            >
              Equipped
            </span>
          )}

          {isWeaponAttack && lifesteal > 0 && (
            <span
              className="badge"
              style={{
                background: '#3b1015',
                border: '1px solid #e36872',
                color: '#fecaca',
                fontSize: '0.62rem',
                padding: '1px 6px',
              }}
            >
              Lifesteal +{lifesteal}
            </span>
          )}

          {isWeaponAttack && critThreshold < 20 && (
            <span
              className="badge"
              style={{
                background: '#2c2210',
                border: '1px solid #b89348',
                color: '#fde68a',
                fontSize: '0.62rem',
                padding: '1px 6px',
              }}
            >
              Crit {critThreshold}+
            </span>
          )}

          {activeHero.lastMissedAbilityId === ab.id && (
            <span
              className="badge"
              style={{
                background: '#12382b',
                border: '1px solid #34d399',
                color: '#a7f3d0',
                fontSize: '0.62rem',
                padding: '1px 6px',
                fontWeight: 700,
              }}
              title="ICRPG Master Edition: Retrying a missed action is automatically EASY (-3 TN)!"
            >
              EASY -3 TN
            </span>
          )}
        </div>

        {/* Row 3: Clamped Description / Availability Status */}
        <div className="action-ability-desc">
          {check.ok ? ab.description : check.reason}
        </div>
      </button>
    );
  };

  const renderItemCards = () => {
    const cards: React.ReactNode[] = [];

    if (activeHero.utilityRelic && onUseUtilityRelic) {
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

      cards.push(
        <button
          key={`relic-${activeHero.utilityRelic.id}`}
          type="button"
          className="btn action-ability-card"
          disabled={disabled}
          onClick={() => onUseUtilityRelic(smartTarget)}
          style={{
            borderColor: noCharges ? '#3a3047' : '#b89348',
            backgroundColor: noCharges ? '#110f19' : '#1f162e',
          }}
        >
          <div className="action-ability-title font-display">
            <span>{relicDef.icon}</span>
            <span className="action-ability-name">{relicDef.name}</span>
          </div>
          <div className="action-ability-meta">
            <span
              className="badge"
              style={{
                background: '#261f12',
                border: '1px solid #b89348',
                color: '#e3cea3',
                fontSize: '0.64rem',
                padding: '1px 6px',
              }}
            >
              Free Action • {activeHero.utilityRelic.charges}/{activeHero.utilityRelic.maxCharges} Charges
            </span>
          </div>
          <div className="action-ability-desc">
            {activeHero.relicUsedThisTurn
              ? 'Already used a Tactical Relic this turn.'
              : noCharges
                ? 'Out of charges — recharges at Camp or Town.'
                : relicDef.description}
          </div>
        </button>
      );
    }

    if (activeHero.potions && activeHero.potions.length > 0 && onDrinkPotion) {
      const firstPotion = activeHero.potions[0];
      cards.push(
        <button
          key="potion-self"
          type="button"
          className="btn action-ability-card"
          disabled={Boolean(activeHero.potionUsedThisTurn)}
          onClick={() => onDrinkPotion(activeHero.id, firstPotion.id)}
          style={{
            borderColor: '#2d9970',
            backgroundColor: '#102820',
          }}
        >
          <div className="action-ability-title font-display">
            <kbd style={kbdStyle}>P</kbd>
            <FlaskConical size={13} style={{ flexShrink: 0, color: '#6ee7b7' }} />
            <span className="action-ability-name">{firstPotion.name}</span>
          </div>
          <div className="action-ability-meta">
            <span
              className="badge"
              style={{
                background: '#0d3326',
                border: '1px solid #2d9970',
                color: '#a7f3d0',
                fontSize: '0.64rem',
                padding: '1px 6px',
              }}
            >
              Free Action • {activeHero.potions.length} in Pack
            </span>
            <span
              className="badge"
              style={{
                background: '#171422',
                border: '1px solid #3a3047',
                color: '#e3cea3',
                fontSize: '0.64rem',
                padding: '1px 6px',
              }}
            >
              +{firstPotion.healAmount} HP &amp; Cleanse
            </span>
          </div>
          <div className="action-ability-desc">
            {activeHero.potionUsedThisTurn
              ? 'Already used a potion this turn.'
              : `Drink for +${firstPotion.healAmount} HP and cleanse Wild Ailments.`}
          </div>
        </button>
      );

      for (const ally of sameLaneHealAllies) {
        const isDowned = ally.hp <= 0 || Boolean(ally.isUnconscious) || ally.dyingTimer !== null;
        cards.push(
          <button
            key={`pour-${ally.id}`}
            type="button"
            className={`btn action-ability-card ${isDowned ? 'btn-gold' : ''}`}
            disabled={Boolean(activeHero.potionUsedThisTurn)}
            onClick={() => onDrinkPotion(activeHero.id, firstPotion.id, ally.id)}
            style={
              isDowned
                ? undefined
                : {
                    borderColor: '#2d9970',
                    backgroundColor: '#0e221b',
                  }
            }
          >
            <div className="action-ability-title font-display">
              <FlaskConical size={13} style={{ flexShrink: 0, color: isDowned ? '#fef08a' : '#6ee7b7' }} />
              <span className="action-ability-name">
                {isDowned ? `Revive ${ally.name}!` : `Pour → ${ally.name}`}
              </span>
            </div>
            <div className="action-ability-meta">
              <span
                className="badge"
                style={{
                  background: isDowned ? '#3a2b12' : '#0d3326',
                  border: `1px solid ${isDowned ? '#b89348' : '#2d9970'}`,
                  color: isDowned ? '#fef08a' : '#a7f3d0',
                  fontSize: '0.64rem',
                  padding: '1px 6px',
                }}
              >
                Same Lane ({activeHero.zone}) • {ally.hp}/{ally.maxHp} HP
              </span>
            </div>
            <div className="action-ability-desc">
              {isDowned
                ? `Pour ${firstPotion.name} to revive ${ally.name} back into the fight!`
                : `Share ${firstPotion.name} (+${firstPotion.healAmount} HP) with ${ally.name}.`}
            </div>
          </button>
        );
      }
    }

    return cards;
  };

  const shouldCollapseAbilities =
    activeHero.actionRemaining <= 0 && !showSpentAbilities && activeTab !== 'ITEMS';

  return (
    <div className="stone-panel combat-action-bar" style={{ padding: '10px 12px' }}>
      {/* Top Armed-Target Banner — sits directly beneath the battlefield so players know to click a target */}
      {selectedAbility && (
        <div
          style={{
            marginBottom: 8,
            padding: '7px 12px',
            borderRadius: 3,
            background: '#221736',
            border: '1.5px solid #c29ee8',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.82rem', color: '#f3e8ff', fontWeight: 600 }}>
            <Coins size={14} style={{ verticalAlign: 'middle', marginRight: 6, color: '#fde68a' }} />
            ARMED: <strong style={{ color: '#fef08a' }}>{selectedAbility.name}</strong> — click a highlighted{' '}
            {selectedAbility.targetScope === 'ALLY' ? 'ally' : 'enemy or Boss Limb'} on the board above!
          </span>
          <button
            type="button"
            className="btn"
            style={{ padding: '4px 10px', fontSize: '0.74rem', minHeight: 32 }}
            onClick={() => onSelectAbility(null)}
          >
            <Shield size={12} /> Cancel <kbd style={kbdStyle}>Esc</kbd>
          </button>
        </div>
      )}

      {/* Row 1: Clean Turn Header + Pinned End Turn */}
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
          <span style={{ fontSize: 'var(--text-xs)', color: '#d4c9ba' }}>
            {activeHero.zone} • AC {getEffectiveAC(activeHero)} • Move {activeHero.moveRemaining} • Action {activeHero.actionRemaining}
            {spellStats ? ` • Prepared: ${spellStats.total}` : ''}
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

        <button
          type="button"
          className="btn btn-danger"
          style={{ ...compactBtnStyle, minHeight: 40, padding: '6px 14px', fontWeight: 700 }}
          onClick={onEndTurn}
          title="End your turn [E]"
        >
          <SkipForward size={14} /> End Turn
          <kbd style={kbdStyle}>E</kbd>
        </button>
      </div>

      {/* Row 1b: Dedicated Free & Tactical Strip */}
      <div
        style={{
          display: 'flex',
          gap: 6,
          flexWrap: 'wrap',
          alignItems: 'center',
          padding: '6px 8px',
          marginBottom: 8,
          borderRadius: 3,
          background: 'rgba(10, 9, 16, 0.72)',
          border: '1px solid #30283d',
        }}
      >
        <span
          style={{
            fontSize: '0.66rem',
            fontWeight: 700,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
            color: '#c7bdd4',
            marginRight: 2,
          }}
        >
          Free &amp; Tactical:
        </span>
        {canReroll && (
          <button
            type="button"
            className="btn btn-gold"
            style={compactBtnStyle}
            onClick={() => onSpendHeroCoin('REROLL')}
            title="Spend 1 Hero Coin to reroll your missed d20 check"
          >
            <RotateCcw size={13} /> Reroll Miss (1 Coin)
          </button>
        )}
        {canUltimate && (
          <button type="button" className="btn btn-gold" style={compactBtnStyle} onClick={() => onSpendHeroCoin('ULTIMATE')}>
            <Sparkles size={13} /> +1d12 Ultimate
          </button>
        )}
        {onToggleHardPush && (
          <button
            type="button"
            className="btn"
            onClick={onToggleHardPush}
            style={{
              ...compactBtnStyle,
              borderColor: hardPush ? '#f87171' : '#4a3d2b',
              backgroundColor: hardPush ? '#4f1218' : '#181424',
              color: hardPush ? '#fecaca' : '#e2d9cb',
            }}
            title="ICRPG HARD Push: +3 TN on your next attack in exchange for +1d6 bonus Effort on hit!"
          >
            🔥 HARD Push {hardPush ? 'ON (+1d6)' : '(+3 TN)'}
          </button>
        )}
        {onGiveHeroCoin &&
          (activeHero.heroCoins ?? 0) > 0 &&
          (() => {
            const recipient = heroes.find(
              (h) => h.id !== activeHero.id && !h.isDead && (h.heroCoins ?? 0) < 1
            );
            if (!recipient) return null;
            return (
              <button
                type="button"
                className="btn"
                style={{
                  ...compactBtnStyle,
                  borderColor: '#b89348',
                  backgroundColor: '#261f12',
                  color: '#fef08a',
                }}
                onClick={() => onGiveHeroCoin(activeHero.id, recipient.id)}
                title={`ICRPG Master Edition: Gift your Hero Coin to ${recipient.name} (Free Action)`}
              >
                🪙 Give Coin → {recipient.name.split(' ')[0]}
              </button>
            );
          })()}
        {onStabilizeAlly &&
          (() => {
            const dyingAlly = heroes.find(
              (h) => h.id !== activeHero.id && !h.isDead && h.hp <= 0 && h.dyingTimer !== null && !h.isStabilized
            );
            if (!dyingAlly) return null;
            return (
              <button
                type="button"
                className="btn"
                disabled={activeHero.actionRemaining <= 0}
                style={{
                  ...compactBtnStyle,
                  borderColor: '#34d399',
                  backgroundColor: '#12382b',
                  color: '#d1fae5',
                }}
                onClick={() => onStabilizeAlly(dyingAlly.id)}
                title={`ICRPG Stabilize (INT/WIS vs Room TN): Freeze ${dyingAlly.name}'s Dying countdown!`}
              >
                🩹 Stabilize {dyingAlly.name.split(' ')[0]}
              </button>
            );
          })()}
        {isLowHp && hasPotions && activeHero.potions && onDrinkPotion && (
          <button
            type="button"
            className="btn"
            disabled={Boolean(activeHero.potionUsedThisTurn)}
            onClick={() => onDrinkPotion(activeHero.id, activeHero.potions![0].id)}
            style={{
              ...compactBtnStyle,
              borderColor: '#2d9970',
              backgroundColor: '#12382b',
              color: '#d1fae5',
            }}
            title={`Quick-Drink ${activeHero.potions[0].name} (+${activeHero.potions[0].healAmount} HP) [P]`}
          >
            <FlaskConical size={13} /> Quick Potion ({activeHero.potions.length})
            <kbd style={kbdStyle}>P</kbd>
          </button>
        )}
        <button
          type="button"
          className="btn"
          style={compactBtnStyle}
          disabled={activeHero.actionRemaining <= 0}
          onClick={onRecovery}
          title="ICRPG Recovery: CON check vs Room Target to heal CON + 1 (min 2) [R]"
        >
          <HeartPulse size={13} /> Recovery
          <kbd style={kbdStyle}>R</kbd>
        </button>
        {activeHero.dyingTimer === null && !activeHero.isUnconscious && activeHero.hp > 0 && (
          <button
            type="button"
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
      </div>

      {/* Row 2: BG3-Style Category Tabs + Inline Spell Tier Filters */}
      <div className="action-tray-tabs-row">
        <div className="action-tray-tabs" role="tablist" aria-label="Combat action categories">
          {strikeAbilities.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'STRIKES'}
              className={`action-tray-tab ${activeTab === 'STRIKES' ? 'active' : ''}`}
              onClick={() => handleTabChange('STRIKES')}
            >
              <Swords size={13} /> Strikes
              <span className="action-tray-tab-count">{strikeAbilities.length}</span>
            </button>
          )}

          {magicAbilities.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'MAGIC'}
              className={`action-tray-tab ${activeTab === 'MAGIC' ? 'active' : ''}`}
              onClick={() => handleTabChange('MAGIC')}
            >
              <Sparkles size={13} /> {magicTabLabel}
              <span className="action-tray-tab-count">
                {spellStats ? spellStats.total : magicAbilities.length}
              </span>
            </button>
          )}

          {itemActionCount > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ITEMS'}
              className={`action-tray-tab ${activeTab === 'ITEMS' ? 'active' : ''}`}
              style={
                hasDownedLaneAlly && activeTab !== 'ITEMS'
                  ? { borderColor: '#b89348', color: '#fef08a' }
                  : undefined
              }
              onClick={() => handleTabChange('ITEMS')}
            >
              <Backpack size={13} /> Items &amp; Relics
              <span className="action-tray-tab-count">
                {hasDownedLaneAlly ? 'Revive!' : itemActionCount}
              </span>
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ALL'}
            className={`action-tray-tab ${activeTab === 'ALL' ? 'active' : ''}`}
            onClick={() => handleTabChange('ALL')}
          >
            <LayoutGrid size={13} /> All
            <span className="action-tray-tab-count">{allAbilities.length + itemActionCount}</span>
          </button>
        </div>

        {/* Inline Spell Tier Filter Pills when a caster has 5+ spells */}
        {activeTab === 'MAGIC' && magicAbilities.length >= 5 && availableTiers.length > 1 && !shouldCollapseAbilities && (
          <div className="action-tier-filters" role="group" aria-label="Filter spells by tier">
            <button
              type="button"
              className={`action-tier-pill ${tierFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setTierFilter('ALL')}
            >
              All Tiers
            </button>
            {availableTiers.map((t) => (
              <button
                key={t}
                type="button"
                className={`action-tier-pill ${tierFilter === t ? 'active' : ''}`}
                onClick={() => setTierFilter(t)}
              >
                T{t}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Row 3: Collapse Dimmed Ability Grid when Action === 0 for Clean End-of-Turn Focus */}
      {shouldCollapseAbilities ? (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 3,
            background: '#1c1710',
            border: '1px solid #b89348',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.8rem', color: '#f5e7c6', fontWeight: 600 }}>
            {outOfMoveAndAction
              ? 'Move & Action spent — use a Free Item / Hero Coin above, or press End Turn [E].'
              : 'Action spent — you can still Move 1 Lane, use a Free Item / Hero Coin, or press End Turn [E].'}
          </span>
          <button
            type="button"
            className="btn"
            style={{ padding: '4px 10px', fontSize: '0.74rem', minHeight: 32 }}
            onClick={() => setShowSpentAbilities(true)}
          >
            Show Abilities
          </button>
        </div>
      ) : (
        <div className="action-tray-scroll">
          <div className="action-tray-grid">
            {activeTab === 'ITEMS'
              ? renderItemCards()
              : activeTab === 'ALL'
                ? [...visibleAbilities.map(renderAbilityCard), ...renderItemCards()]
                : visibleAbilities.map(renderAbilityCard)}
          </div>
        </div>
      )}

      {!selectedAbility && primaryAttackAbility && activeHero.actionRemaining > 0 && (
        <div style={{ marginTop: 6, fontSize: '0.74rem', color: '#cbd5e1', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
          <span>
            Quick-Attack ready: click any highlighted foe to use <strong style={{ color: '#fef08a' }}>{primaryAttackAbility.name}</strong>, or press <kbd style={kbdStyle}>1</kbd>–<kbd style={kbdStyle}>5</kbd>.
          </span>
        </div>
      )}
    </div>
  );
});
