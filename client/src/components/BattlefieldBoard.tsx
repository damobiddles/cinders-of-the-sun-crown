import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BATTLEFIELD_TERRAIN_RULES,
  ENEMY_TRAIT_META,
  PATH_CATALOG,
  PLAYER_ZONE_ORDER,
  ZONE_META,
  canMoveHeroToZone,
  getActivePartyDuoPerks,
  getActiveZoneSynergy,
  getBattleEscalation,
  getBestiaryMastery,
  getEffectiveAC,
  getHeroStat,
  getHeroSanityState,
  getValidEnemyTargetsForHero,
  isLastStandActive,
  isRangedProtected,
  type Ability,
  type CombatEvent,
  type Enemy,
  type EnemyZone,
  type Hero,
  type PlayerZone,
  type RoomObjectiveState,
  type RoomTimerState,
  type TerrainType,
} from '@four-zones/shared';
import { Heart, Shield, Skull, Swords, Crosshair, AlertTriangle } from 'lucide-react';
import { UnitEmblem } from './UnitEmblem.tsx';
import { HeartMeter } from './HeartMeter.tsx';
import { getEnemyPortrait, getHeroPortrait, getRoomBackdrop } from '../assets/artMap.ts';

export interface FloatingPopup {
  id: string;
  text: string;
  color: string;
}

export interface ProjectileVfx {
  id: string;
  fromId?: string;
  toId?: string;
  targetIds?: string[];
  vfxKind?: CombatEvent['vfxKind'];
  color: string;
  durationMs?: number;
}

interface Props {
  heroes: Hero[];
  enemies: Enemy[];
  roomIndex: number;
  roomTarget?: number;
  roundNumber?: number;
  terrain?: TerrainType;
  inTheDark?: boolean;
  roomTimer?: RoomTimerState;
  roomObjective?: RoomObjectiveState;
  gmWonInitiative?: boolean;
  bestiaryKills?: Record<string, number>;
  activeHero: Hero | null;
  activeEnemyId: string | null;
  underAttackUnitId?: string | null;
  canControlActive: boolean;
  selectedAbility: Ability | null;
  primaryAttackAbility?: Ability | null;
  popups: Record<string, FloatingPopup>;
  hitUnitIds: Set<string>;
  activeVfx: ProjectileVfx | null;
  onMoveToZone: (zone: PlayerZone) => void;
  onTargetEnemy: (enemyId: string, chunkId?: string) => void;
  onTargetAlly: (heroId: string) => void;
  onUseRoomTreat?: () => void;
  onWorkObjective?: () => void;
}

const ZONE_CLASS: Record<PlayerZone, string> = {
  RANGED: 'zone-ranged',
  DEFENSIVE: 'zone-defensive',
  FORWARD: 'zone-forward',
};

export const BattlefieldBoard: React.FC<Props> = React.memo(({
  heroes,
  enemies,
  roomIndex,
  roomTarget = 12,
  roundNumber = 1,
  terrain,
  inTheDark = false,
  roomTimer,
  roomObjective,
  gmWonInitiative,
  bestiaryKills,
  activeHero,
  activeEnemyId,
  underAttackUnitId,
  canControlActive,
  selectedAbility,
  primaryAttackAbility,
  popups,
  hitUnitIds,
  activeVfx,
  onMoveToZone,
  onTargetEnemy,
  onTargetAlly,
  onUseRoomTreat,
  onWorkObjective,
}) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [hoveredEnemyId, setHoveredEnemyId] = useState<string | null>(null);
  const [vfxLines, setVfxLines] = useState<
    Array<{ x1: number; y1: number; x2: number; y2: number; color: string; kind?: CombatEvent['vfxKind'] }>
  >([]);

  useLayoutEffect(() => {
    if (!activeVfx || !boardRef.current) {
      setVfxLines([]);
      return;
    }
    const boardRect = boardRef.current.getBoundingClientRect();
    const fromEl = activeVfx.fromId
      ? boardRef.current.querySelector<HTMLElement>(`[data-unit-id="${CSS.escape(activeVfx.fromId)}"]`)
      : null;
    const targetList = activeVfx.targetIds?.length
      ? activeVfx.targetIds
      : activeVfx.toId
        ? [activeVfx.toId]
        : [];
    const lines: Array<{ x1: number; y1: number; x2: number; y2: number; color: string; kind?: CombatEvent['vfxKind'] }> = [];
    const fromRect = fromEl?.getBoundingClientRect();
    const x1 = fromRect ? fromRect.left + fromRect.width / 2 - boardRect.left : boardRect.width / 2;
    const y1 = fromRect ? fromRect.top + fromRect.height / 2 - boardRect.top : boardRect.height / 2;
    for (const tid of targetList) {
      const toEl = boardRef.current.querySelector<HTMLElement>(`[data-unit-id="${CSS.escape(tid)}"]`);
      if (!toEl) continue;
      const toRect = toEl.getBoundingClientRect();
      lines.push({
        x1,
        y1,
        x2: toRect.left + toRect.width / 2 - boardRect.left,
        y2: toRect.top + toRect.height / 2 - boardRect.top,
        color: activeVfx.color,
        kind: activeVfx.vfxKind,
      });
    }
    setVfxLines(lines);
  }, [activeVfx]);

  const rangedGuarded = isRangedProtected(heroes);

  // Smart Quick-Attack: when no ability is armed on your turn, valid targets for your primary weapon light up!
  const effectiveEnemyAbility =
    selectedAbility ??
    (canControlActive && activeHero && activeHero.actionRemaining > 0 ? primaryAttackAbility ?? null : null);

  const validEnemyIds = useMemo(
    () =>
      new Set<string>(
        activeHero &&
          effectiveEnemyAbility &&
          (effectiveEnemyAbility.targetScope === 'ENEMY' || effectiveEnemyAbility.targetScope === 'ENEMY_LANE')
          ? getValidEnemyTargetsForHero(activeHero, effectiveEnemyAbility, enemies).map((e) => e.id)
          : []
      ),
    [activeHero, effectiveEnemyAbility, enemies]
  );

  const activeDuos = useMemo(() => getActivePartyDuoPerks(heroes), [heroes]);

  const enemiesByLane = useMemo(() => {
    const map: Record<EnemyZone, { living: Enemy[]; slain: Enemy[] }> = {
      ENEMY_FRONTLINE: { living: [], slain: [] },
      ENEMY_BACKLINE: { living: [], slain: [] },
    };
    for (const e of enemies) {
      const bucket = map[e.zone];
      if (!bucket) continue;
      if (e.hp > 0) bucket.living.push(e);
      else bucket.slain.push(e);
    }
    return map;
  }, [enemies]);

  const heroesByZone = useMemo(() => {
    const map: Record<PlayerZone, Hero[]> = {
      RANGED: [],
      DEFENSIVE: [],
      FORWARD: [],
    };
    for (const h of heroes) {
      map[h.zone]?.push(h);
    }
    return map;
  }, [heroes]);

  const isAllyTargetMode = Boolean(
    canControlActive && activeHero && selectedAbility && selectedAbility.targetScope === 'ALLY'
  );

  // Precompute hover preview helper for effectiveEnemyAbility (includes Escalation, Momentum & Exposed!)
  const getAttackPreviewFor = (enemy: Enemy) => {
    if (!activeHero || !effectiveEnemyAbility) return null;
    const escalation = getBattleEscalation(roundNumber);
    const momentum = activeHero.momentumActive ? 1 : 0;
    const mastery = enemy.bestiaryId
      ? getBestiaryMastery(bestiaryKills?.[enemy.bestiaryId] ?? 0)
      : null;
    const statVal =
      getHeroStat(activeHero, effectiveEnemyAbility.stat) +
      escalation +
      momentum +
      (mastery?.atkBonus ?? 0) +
      (inTheDark ? -2 : 0) +
      (activeHero.classId === 'CLERIC' && enemy.family === 'UNDEAD' ? 2 : 0) +
      ((enemy.huntedRounds ?? 0) > 0 && activeHero.classId !== 'RANGER' ? 2 : 0) +
      (activeHero.classId === 'MAGE' &&
      activeHero.zone === 'RANGED' &&
      effectiveEnemyAbility.kind === 'RANGED_SPELL'
        ? 1
        : 0);
    const isExposed = (enemy.exposedRounds ?? 0) > 0;
    const baseTn = roomTarget + (effectiveEnemyAbility.difficultyOffset ?? 0);
    const effectiveTn = isExposed ? Math.max(5, baseTn - 3) : baseTn;
    const needed = Math.max(2, Math.min(20, effectiveTn - statVal));
    const hitPct = Math.round(((21 - needed) / 20) * 100);
    const zoneDmgMod =
      activeHero.zone === 'FORWARD'
        ? 2
        : activeHero.zone === 'DEFENSIVE'
          ? -2
          : activeHero.classId === 'RANGER' && activeHero.zone === 'RANGED'
            ? 1
            : 0;
    const payoffMod =
      effectiveEnemyAbility.exposedBonusDamage &&
      (isExposed || enemy.hp <= Math.floor(enemy.maxHp * 0.5))
        ? effectiveEnemyAbility.exposedBonusDamage
        : 0;
    const totalMod =
      zoneDmgMod +
      (effectiveEnemyAbility.bonusDamage ?? 0) +
      payoffMod +
      (mastery?.dmgBonus ?? 0);
    const dmgModStr = totalMod > 0 ? `+${totalMod}` : totalMod < 0 ? `${totalMod}` : '';
    return {
      hitPct,
      tn: effectiveTn,
      dmgLabel: `d${effectiveEnemyAbility.effortDie}${dmgModStr}`,
      isQuick: !selectedAbility,
      isExposed,
      payoffMod,
    };
  };

  const renderHeroToken = (h: Hero) => {
    const isActive = activeHero?.id === h.id;
    const isUnderAttack = underAttackUnitId === h.id;
    const ac = getEffectiveAC(h, heroes, terrain);
    const lastStand = isLastStandActive(h, heroes);
    const isAllyTarget = isAllyTargetMode;
    const popup = popups[h.id];
    const isShaking = hitUnitIds.has(h.id);

    return (
      <div
        key={h.id}
        data-unit-id={h.id}
        onClick={() => {
          if (isAllyTarget) onTargetAlly(h.id);
        }}
        className={`parchment-card token-card ${isActive ? 'active-turn' : ''} ${
          isAllyTarget ? 'valid-ally-target' : ''
        } ${isShaking ? 'unit-hit-shake' : ''}`}
        style={{
          position: 'relative',
          opacity: h.hp <= 0 ? 0.65 : 1,
          boxShadow: isUnderAttack
            ? '0 0 0 3px #ef4444, 0 0 22px rgba(239, 68, 68, 0.75)'
            : undefined,
        }}
      >
        {popup && (
          <div key={popup.id} className="floating-popup" style={{ color: popup.color }}>
            {popup.text}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 7, gap: 10, minWidth: 0 }}>
          <img
            src={getHeroPortrait(h.classId, h.portraitId)}
            alt={`${h.name} portrait`}
            width={48}
            height={48}
            loading="lazy"
            decoding="async"
            style={{
              width: 48,
              height: 48,
              borderRadius: 10,
              objectFit: 'cover',
              border: isActive ? '2px solid #c4b5fd' : '1.5px solid rgba(250, 204, 21, 0.38)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.55)',
              flexShrink: 0,
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25, minWidth: 0, flex: 1 }}>
            <strong
              className="font-display"
              title={h.name}
              style={{
                fontSize: 'var(--text-base)',
                color: '#f8fafc',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {h.name}
            </strong>
            <span
              style={{
                fontSize: 'var(--text-xs)',
                fontWeight: 600,
                color: '#cbd5e1',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              Tier {h.milestonesEarned ?? Math.max(0, Math.min(4, Math.floor(((h.level ?? 1) - 1) / 2)))} {h.classId.charAt(0) + h.classId.slice(1).toLowerCase()}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 6px', fontSize: 'var(--text-sm)', marginBottom: 4 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: h.hp <= 0 ? '#f87171' : '#86efac', fontWeight: 700 }}>
            {h.hp <= 0 ? <Skull size={13} /> : <Heart size={13} />}
            {h.isDead
              ? 'FALLEN'
              : h.isUnconscious
                ? 'DOWNED (Heal!)'
                : h.hp <= 0
                  ? 'DOWNED (Heal!)'
                  : `${h.hp}/${h.maxHp}`}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span
              className="badge"
              title={`Armour Class ${ac}`}
              style={{
                background: 'rgba(15, 23, 42, 0.78)',
                border: '1px solid rgba(255,255,255,0.16)',
                color: '#f8fafc',
                fontSize: '0.68rem',
                padding: '1px 6px',
                whiteSpace: 'nowrap',
              }}
            >
              <Shield size={10} /> {ac}
            </span>
            <span style={{ fontSize: 'var(--text-xs)', color: '#fde68a' }} title="Hero Coins">
              {'●'.repeat(Math.min(1, h.heroCoins))}{'○'.repeat(Math.max(0, 1 - h.heroCoins))}
            </span>
          </span>
        </div>

        <div style={{ marginBottom: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
          <HeartMeter hp={h.hp} maxHp={h.maxHp} variant="HERO" size={12} showNumbers={false} />
          {(terrain === 'WITCHMOOR' || (h.sanity ?? 10) < 10) && (() => {
            const san = getHeroSanityState(h);
            return (
              <span
                className="badge"
                style={{
                  marginLeft: 4,
                  background: san.stage === 'STEADY' ? '#1f1730' : '#4f1218',
                  border: `1px solid ${san.stage === 'STEADY' ? '#9268c7' : '#f87171'}`,
                  color: san.stage === 'STEADY' ? '#e9d5ff' : '#fecaca',
                  fontSize: '0.58rem',
                  padding: '0 4px',
                }}
                title={`ICRPG Sanity Heart: ${san.sanity}/${san.maxSanity} (${san.label})`}
              >
                🧠 {san.sanity}/{san.maxSanity}
              </span>
            );
          })()}
          {h.crackedArmor && (
            <span
              className="badge"
              style={{ background: '#731a22', border: '1px solid #f87171', color: '#fecaca', fontSize: '0.6rem', padding: '1px 5px' }}
              title="Armor Cracked (-3 AC from surviving a lethal blow — repair at Town or Camp)"
            >
              🛡 Cracked -3 AC
            </span>
          )}
          {h.isDead && (
            <span
              className="badge"
              style={{ background: '#26090c', border: '1px solid #ef4444', color: '#fca5a5', fontSize: '0.64rem', fontWeight: 800, padding: '1px 6px' }}
            >
              ☠ FALLEN
            </span>
          )}
          {!h.isDead && h.hp <= 0 && h.dyingTimer !== null && (
            <span
              className={`badge ${h.isStabilized ? '' : 'doom-pulse'}`}
              style={{
                background: h.isStabilized ? '#12382b' : '#731a22',
                border: `1px solid ${h.isStabilized ? '#34d399' : '#f87171'}`,
                color: h.isStabilized ? '#a7f3d0' : '#fecaca',
                fontSize: '0.66rem',
                fontWeight: 800,
                padding: '1px 7px',
              }}
              title={
                h.isStabilized
                  ? 'Stabilized by an ally — Dying timer is frozen!'
                  : `ICRPG d4 Dying Timer: ${h.dyingTimer} round${h.dyingTimer === 1 ? '' : 's'} left before Permadeath! Heal, Pour Potion, Stabilize (INT/WIS), or roll a Nat 20 Miracle!`
              }
            >
              {h.isStabilized ? `🩹 STABILIZED (${h.dyingTimer}r)` : `💀 DYING: ${h.dyingTimer}r LEFT!`}
            </span>
          )}
        </div>
        <div className="hp-bar-track" aria-hidden="true">
          <div
            className="hp-bar-fill hero"
            style={{ width: `${Math.max(0, Math.min(100, (h.hp / Math.max(1, h.maxHp)) * 100))}%` }}
          />
        </div>

        {((h.ailments?.length ?? 0) > 0 || h.darkCurse) && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
            {h.darkCurse && (
              <span
                className="badge"
                title={
                  h.darkCurse.stage === 'BITTEN'
                    ? `Bitten! Reach a Town Temple within ${h.darkCurse.hexesLeft} hexes or transform!`
                    : h.darkCurse.kind === 'WEREWOLF'
                      ? 'Werewolf: +2 STR, +2 Melee DMG, -1 AC, Savage Claws'
                      : 'Vampire: +2 DEX, +2 Lifesteal on hit'
                }
                style={{
                  background: h.darkCurse.kind === 'WEREWOLF' ? 'rgba(120, 53, 15, 0.88)' : 'rgba(88, 28, 135, 0.88)',
                  border: '1px solid rgba(251, 191, 36, 0.45)',
                  color: '#fef3c7',
                  fontSize: '0.6rem',
                  padding: '1px 6px',
                }}
              >
                {h.darkCurse.kind === 'WEREWOLF' ? '🐺' : '🦇'}{' '}
                {h.darkCurse.stage === 'BITTEN'
                  ? `Bitten (${h.darkCurse.hexesLeft})`
                  : h.darkCurse.kind === 'WEREWOLF'
                    ? 'Werewolf'
                    : 'Vampire'}
              </span>
            )}
            {h.ailments.map((a) => (
              <span
                key={a}
                className="badge"
                style={{ background: '#7f1d1d', color: '#fecaca', fontSize: '0.58rem', padding: '1px 5px' }}
              >
                {a.replace('_', ' ')}
              </span>
            ))}
          </div>
        )}

        {(isUnderAttack || isActive || h.isAiCompanion) && (
          <div style={{ marginTop: 4, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', fontSize: '0.7rem', color: '#cbd5e1' }}>
            {isUnderAttack ? (
              <span className="badge" style={{ background: '#dc2626', color: '#fff', fontSize: '0.6rem', padding: '1px 6px' }}>
                UNDER ATTACK
              </span>
            ) : isActive ? (
              <span className="badge" style={{ background: '#52397e', border: '1px solid #9f84d4', color: '#f5f3ff', fontSize: '0.62rem', padding: '2px 7px' }}>
                ACTING NOW
              </span>
            ) : h.isAiCompanion ? (
              <span className="badge" style={{ background: 'rgba(255,255,255,0.08)', color: '#cbd5e1', fontSize: '0.58rem', padding: '1px 6px' }}>
                AI
              </span>
            ) : null}
          </div>
        )}
        {getActiveZoneSynergy(h) && (
          <div style={{ marginTop: 4, fontSize: 'var(--text-xs)', fontWeight: 600, color: '#6ee7b7' }}>
            ✦ {getActiveZoneSynergy(h)}
          </div>
        )}
        {h.momentumActive && h.hp > 0 && (
          <div style={{ marginTop: 3 }}>
            <span
              className="badge"
              title="Moved into Open this turn: +1 Attack on your next strike!"
              style={{
                background: 'rgba(139, 92, 246, 0.28)',
                border: '1px solid rgba(196, 181, 253, 0.65)',
                color: '#ede9fe',
                fontSize: '0.62rem',
                padding: '1px 6px',
              }}
            >
              ⚡ Momentum (+1 Atk)
            </span>
          </div>
        )}
        {h.activePathId && (
          <div
            style={{
              marginTop: 2,
              fontSize: 'var(--text-xs)',
              fontWeight: 700,
              color: PATH_CATALOG[h.activePathId].accentColor,
            }}
          >
            {h.pathTitle
              ? `★ ${h.pathTitle}`
              : `❖ ${PATH_CATALOG[h.activePathId].name} (${h.pathItems?.length ?? 0}/6)`}
          </div>
        )}
        {lastStand && (
          <div style={{ marginTop: 2, fontSize: 'var(--text-xs)', fontWeight: 700, color: '#fca5a5' }}>
            🔥 LAST STAND
          </div>
        )}
        {((h.bleedRounds ?? 0) > 0 || (h.poisonRounds ?? 0) > 0 || (h.webbedRounds ?? 0) > 0) && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
            {(h.bleedRounds ?? 0) > 0 && (
              <span className="badge" style={{ background: 'rgba(239,68,68,0.22)', color: '#fca5a5', fontSize: '0.64rem', padding: '1px 6px' }} title="Bleeding: 2 dmg at start of turn (heal to cleanse)">
                🩸 Bleed ({h.bleedRounds})
              </span>
            )}
            {(h.poisonRounds ?? 0) > 0 && (
              <span className="badge" style={{ background: 'rgba(34,197,94,0.2)', color: '#86efac', fontSize: '0.64rem', padding: '1px 6px' }} title="Poisoned: 2 dmg at start of turn (heal to cleanse)">
                ☠ Poison ({h.poisonRounds})
              </span>
            )}
            {(h.webbedRounds ?? 0) > 0 && (
              <span className="badge" style={{ background: 'rgba(226,232,240,0.18)', color: '#e2e8f0', fontSize: '0.64rem', padding: '1px 6px' }} title="Webbed: 0 Move on next turn">
                🕸 Webbed
              </span>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderEnemyLane = (lane: EnemyZone, title: string, subtitle: string) => {
    const { living: livingEnemies, slain: slainEnemies } = enemiesByLane[lane];
    return (
      <div className="zone-lane zone-enemy" title={subtitle}>
        <div style={{ borderBottom: '1px solid rgba(220,38,38,0.35)', paddingBottom: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <div className="font-display" style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: '#fca5a5' }}>
            {title}
          </div>
          {livingEnemies.length === 0 && slainEnemies.length > 0 && (
            <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.16)', color: '#6ee7b7', fontSize: '0.62rem', padding: '1px 6px' }}>
              Cleared
            </span>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {livingEnemies.map((e) => {
            const isValidTarget = canControlActive && validEnemyIds.has(e.id);
            const isActive = activeEnemyId === e.id;
            const isHovered = hoveredEnemyId === e.id;
            const popup = popups[e.id];
            const isShaking = hitUnitIds.has(e.id);
            const hasZoneAoE = Boolean(
              e.traits?.some((t) => t === 'SPLASH_BOMB' || t === 'ZONE_SWEEP')
            );

            return (
              <div
                key={e.id}
                data-unit-id={e.id}
                onMouseEnter={() => setHoveredEnemyId(e.id)}
                onMouseLeave={() => setHoveredEnemyId((cur) => (cur === e.id ? null : cur))}
                onClick={() => {
                  if (isValidTarget) onTargetEnemy(e.id);
                }}
                className={`token-card ${isActive ? 'active-turn' : ''} ${
                  isValidTarget ? 'valid-target' : ''
                } ${isShaking ? 'unit-hit-shake' : ''}`}
                style={{
                  position: 'relative',
                  background: 'linear-gradient(160deg, #2a1419 0%, #1c0f13 100%)',
                  border: e.isBoss ? '1px solid #f59e0b' : '1px solid #7f1d1d',
                }}
              >
                {popup && (
                  <div key={popup.id} className="floating-popup" style={{ color: popup.color }}>
                    {popup.text}
                  </div>
                )}
                {isValidTarget && isHovered && (() => {
                  const preview = getAttackPreviewFor(e);
                  if (!preview) return null;
                  return (
                    <div className="target-hit-preview">
                      <span>
                        <strong>{preview.hitPct}%</strong> Hit (TN {preview.tn})
                      </span>
                      <span style={{ opacity: 0.7 }}>•</span>
                      <span style={{ color: '#fde68a' }}>{preview.dmgLabel}</span>
                      {preview.isExposed && (
                        <span style={{ color: '#86efac', fontSize: '0.62rem' }}>EASY</span>
                      )}
                      {preview.isQuick && !preview.isExposed && (
                        <span style={{ color: '#c4b5fd', fontSize: '0.62rem' }}>Quick</span>
                      )}
                    </div>
                  );
                })()}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8, minWidth: 0 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
                    <img
                      src={getEnemyPortrait(e)}
                      alt={`${e.name} portrait`}
                      width={52}
                      height={52}
                      loading="lazy"
                      decoding="async"
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 10,
                        objectFit: 'cover',
                        border: e.isBoss ? '2px solid #fbbf24' : '1.5px solid rgba(248, 113, 113, 0.55)',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.55)',
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25, minWidth: 0, flex: 1 }}>
                      <strong
                        className="font-display"
                        style={{
                          fontSize: 'var(--text-base)',
                          color: e.isBoss ? '#fcd34d' : '#fecaca',
                          wordBreak: 'normal',
                          overflowWrap: 'break-word',
                        }}
                      >
                        {e.name}
                      </strong>
                      <span style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        +{e.attackBonus} {e.attackKind === 'MELEE' ? 'Melee' : e.attackKind === 'BALLISTIC' ? 'Ranged Shot' : 'Ranged Spell'}
                      </span>
                    </span>
                  </span>
                  <span style={{ flexShrink: 0, display: 'inline-flex' }}>
                    {isValidTarget ? (
                      <Crosshair size={16} color="#f87171" />
                    ) : (
                      <UnitEmblem
                        kind={e.isBoss ? 'BOSS' : e.attackKind === 'MELEE' ? 'ENEMY_MELEE' : 'ENEMY_RANGED'}
                        size={16}
                      />
                    )}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '2px 8px', fontSize: 'var(--text-sm)', color: '#fca5a5', fontWeight: 700 }}>
                  <span style={{ flexShrink: 0 }}>{e.hp}/{e.maxHp}</span>
                  <span style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1', fontWeight: 500, overflowWrap: 'anywhere', textAlign: 'right' }}>{e.intent}</span>
                </div>
                {((e.traits && e.traits.length > 0) ||
                  hasZoneAoE ||
                  e.telegraphedStrike ||
                  (e.exposedRounds ?? 0) > 0 ||
                  (e.sunderedRounds ?? 0) > 0 ||
                  (e.hexedRounds ?? 0) > 0 ||
                  (e.huntedRounds ?? 0) > 0) && (
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 5 }}>
                    {(e.sunderedRounds ?? 0) > 0 && (
                      <span
                        className="badge"
                        title="CO-OP COMBO PRIMER (Warrior): Next Ranger or Mage hit triggers SHATTER (+4 DMG + 2 lane splash)!"
                        style={{ background: '#3b2416', border: '1px solid #d97706', color: '#fde68a', fontSize: '0.66rem' }}
                      >
                        ⚔ SUNDERED
                      </span>
                    )}
                    {(e.hexedRounds ?? 0) > 0 && (
                      <span
                        className="badge"
                        title="CO-OP COMBO PRIMER (Mage): Next Cleric hit triggers CONSECRATE (+4 Radiant DMG + 2 HP ally ripple)!"
                        style={{ background: '#2d1845', border: '1px solid #a855f7', color: '#e9d5ff', fontSize: '0.66rem' }}
                      >
                        🔮 HEXED
                      </span>
                    )}
                    {(e.huntedRounds ?? 0) > 0 && (
                      <span
                        className="badge"
                        title="CO-OP COMBO PRIMER (Ranger): Next ally of another class gets +2 Atk and refunds +1 Move!"
                        style={{ background: '#143326', border: '1px solid #34d399', color: '#a7f3d0', fontSize: '0.66rem' }}
                      >
                        🏹 HUNTED
                      </span>
                    )}
                    {e.telegraphedStrike && (
                      <span
                        className="badge"
                        title={`Winding up ${e.telegraphedStrike.name} on ${ZONE_META[e.telegraphedStrike.targetZone].label} next turn! Move out or Stagger (Vanguard Bash / Arcane Pulse / Sanctified Mace) to interrupt!`}
                        style={{
                          background: 'rgba(234, 88, 12, 0.34)',
                          border: '1px solid #fb923c',
                          color: '#ffedd5',
                          fontSize: '0.62rem',
                          fontWeight: 800,
                          padding: '1px 6px',
                        }}
                      >
                        ⚡ CHARGING → {ZONE_META[e.telegraphedStrike.targetZone].label}
                      </span>
                    )}
                    {(e.exposedRounds ?? 0) > 0 && (
                      <span
                        className="badge"
                        title="Exposed: next hero attack gets EASY (-3 TN) and triggers payoff damage!"
                        style={{
                          background: 'rgba(139, 92, 246, 0.32)',
                          border: '1px solid #c4b5fd',
                          color: '#f5f3ff',
                          fontSize: '0.62rem',
                          fontWeight: 800,
                          padding: '1px 6px',
                        }}
                      >
                        🎯 EXPOSED (-3 TN)
                      </span>
                    )}
                    {hasZoneAoE && (
                      <span
                        className="badge"
                        title="Danger: This foe can hit every character standing in the same zone!"
                        style={{
                          background: 'rgba(220, 38, 38, 0.28)',
                          border: '1px solid rgba(248, 113, 113, 0.7)',
                          color: '#fef08a',
                          fontSize: '0.62rem',
                          fontWeight: 800,
                          padding: '1px 6px',
                        }}
                      >
                        ⚠ ZONE AoE
                      </span>
                    )}
                    {(() => {
                      const mastery = e.bestiaryId
                        ? getBestiaryMastery(bestiaryKills?.[e.bestiaryId] ?? 0)
                        : null;
                      const showTraits = !mastery || mastery.traitsRevealed;
                      return (
                        <>
                          {mastery && mastery.tier >= 2 && (
                            <span
                              className="badge"
                              title={`Bestiary Mastery (${mastery.kills} slain): ${mastery.label}`}
                              style={{
                                background: 'rgba(15, 20, 32, 0.85)',
                                border: `1px solid ${mastery.color}99`,
                                color: mastery.color,
                                fontSize: '0.62rem',
                                fontWeight: 800,
                                padding: '1px 6px',
                              }}
                            >
                              📖 {mastery.shortBadge}
                            </span>
                          )}
                          {!showTraits && (e.traits?.length ?? 0) > 0 ? (
                            <span
                              className="badge"
                              title="Unstudied creature: defeat 1 of this type to unlock its monster traits and tactical intel."
                              style={{
                                background: 'rgba(15, 20, 32, 0.72)',
                                border: '1px solid rgba(148, 163, 184, 0.45)',
                                color: '#94a3b8',
                                fontSize: '0.64rem',
                                padding: '1px 6px',
                              }}
                            >
                              ??? Unstudied
                            </span>
                          ) : (
                            e.traits?.map((t) => {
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
                                  {meta.icon} {meta.short}
                                </span>
                              );
                            })
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}
                <div style={{ marginBottom: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                  <HeartMeter hp={e.hp} maxHp={e.maxHp} variant="ENEMY" size={12} showNumbers={false} />
                  {(e.stunnedRounds ?? 0) > 0 && (
                    <span
                      className="badge"
                      style={{ background: '#3a2b12', border: '1px solid #b89348', color: '#fef08a', fontSize: '0.6rem', padding: '1px 5px' }}
                      title="Stunned by a Crit / Ultimate blow — loses next turn!"
                    >
                      💫 STUNNED
                    </span>
                  )}
                </div>
                <div className="hp-bar-track" aria-hidden="true">
                  <div
                    className="hp-bar-fill enemy"
                    style={{ width: `${Math.max(0, Math.min(100, (e.hp / Math.max(1, e.maxHp)) * 100))}%` }}
                  />
                </div>
                {e.chunks && e.chunks.length > 0 && (
                  <div
                    style={{
                      marginTop: 6,
                      padding: '5px 6px',
                      borderRadius: 4,
                      background: 'rgba(20, 10, 18, 0.72)',
                      border: '1px solid rgba(227, 104, 114, 0.35)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ fontSize: '0.6rem', color: '#fde68a', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      🎯 Breakable Parts — Click a part to attack &amp; shatter it:
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {e.chunks.map((chunk) => (
                        <button
                          key={chunk.id}
                          type="button"
                          disabled={chunk.destroyed || !isValidTarget}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            if (!chunk.destroyed && isValidTarget) {
                              onTargetEnemy(e.id, chunk.id);
                            }
                          }}
                          title={
                            chunk.destroyed
                              ? `${chunk.name} SHATTERED (${chunk.effectSummary})`
                              : `Click to strike ${chunk.name} (${chunk.hp}/${chunk.maxHp} HP) directly — breaking it: ${chunk.effectSummary}`
                          }
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 6,
                            width: '100%',
                            textAlign: 'left',
                            padding: '3px 7px',
                            fontSize: '0.63rem',
                            borderRadius: 3,
                            cursor: !chunk.destroyed && isValidTarget ? 'pointer' : 'default',
                            background: chunk.destroyed ? 'rgba(30, 24, 38, 0.5)' : 'rgba(79, 18, 24, 0.85)',
                            border: `1px solid ${chunk.destroyed ? '#3a3047' : '#e36872'}`,
                            color: chunk.destroyed ? '#64748b' : '#fecaca',
                            textDecoration: chunk.destroyed ? 'line-through' : 'none',
                          }}
                        >
                          <span>
                            <strong>{chunk.icon} {chunk.name}</strong>{' '}
                            <span style={{ color: chunk.destroyed ? '#64748b' : '#e3cea3' }}>
                              — {chunk.effectSummary}
                            </span>
                          </span>
                          <span style={{ fontWeight: 800, whiteSpace: 'nowrap', color: chunk.destroyed ? '#34d399' : '#fef08a' }}>
                            {chunk.destroyed ? 'BROKEN ✓' : `${chunk.hp}/${chunk.maxHp} HP`}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {e.affix && (
                  <div style={{ marginTop: 3 }}>
                    <span className="badge" style={{ background: 'rgba(251,146,60,0.2)', color: '#fdba74', fontSize: '0.6rem', padding: '1px 6px' }}>
                      ELITE: {e.affix}
                    </span>
                  </div>
                )}
                {isActive && (
                  <div style={{ marginTop: 4 }}>
                    <span className="badge" style={{ background: '#ef4444', color: '#fff', fontSize: '0.6rem', padding: '1px 6px' }}>
                      ACTING NOW
                    </span>
                  </div>
                )}
                {canControlActive &&
                  effectiveEnemyAbility?.kind === 'MELEE' &&
                  e.hp > 0 &&
                  !isValidTarget &&
                  e.zone === 'ENEMY_BACKLINE' && (
                    <div style={{ marginTop: 4, fontSize: '0.66rem', color: '#fca5a5', fontWeight: 600 }}>
                      Blocked by Frontline
                    </div>
                  )}
              </div>
            );
          })}
          {slainEnemies.length > 0 && (
            <div
              style={{
                padding: '5px 8px',
                borderRadius: 7,
                background: 'rgba(15, 10, 14, 0.65)',
                border: '1px dashed rgba(148, 163, 184, 0.25)',
                fontSize: '0.68rem',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                flexWrap: 'wrap',
              }}
            >
              <Skull size={11} color="#94a3b8" />
              <span>Slain: {slainEnemies.map((s) => s.name).join(', ')}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      ref={boardRef}
      style={{
        position: 'relative',
        borderRadius: 14,
        padding: 10,
        overflow: 'hidden',
        border: '1px solid rgba(212, 168, 75, 0.25)',
      }}
    >
      {activeVfx && vfxLines.length > 0 && (
        <svg
          key={activeVfx.id}
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 20,
            overflow: 'visible',
          }}
        >
          {vfxLines.map((line, i) => (
            <g key={i}>
              {line.kind !== 'MELEE' ? (
                <line
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke={line.color}
                  strokeWidth={line.kind === 'BALLISTIC' ? 3 : 4.5}
                  strokeLinecap="round"
                  className="board-vfx-beam"
                  style={{ filter: `drop-shadow(0 0 8px ${line.color})` }}
                />
              ) : (
                <path
                  d={`M ${line.x2 - 26} ${line.y2 - 22} Q ${line.x2 + 4} ${line.y2 - 4} ${line.x2 + 26} ${line.y2 + 22}`}
                  fill="none"
                  stroke={line.color}
                  strokeWidth={4}
                  strokeLinecap="round"
                  className="board-vfx-slash"
                  style={{ filter: `drop-shadow(0 0 10px ${line.color})` }}
                />
              )}
              <circle
                cx={line.x2}
                cy={line.y2}
                r={18}
                fill="none"
                stroke={line.color}
                strokeWidth={3}
                className="board-vfx-burst"
              />
            </g>
          ))}
        </svg>
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `linear-gradient(180deg, rgba(16, 18, 24, 0.72) 0%, rgba(16, 18, 24, 0.84) 100%), url("${getRoomBackdrop(roomIndex)}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {(() => {
        const terrainRule = terrain ? BATTLEFIELD_TERRAIN_RULES[terrain] : undefined;
        if (!terrainRule && !inTheDark) return null;
        return (
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              padding: '6px 12px',
              marginBottom: 8,
              borderRadius: 9,
              background: 'rgba(13, 17, 26, 0.86)',
              border: `1px solid ${terrainRule ? `${terrainRule.color}66` : 'rgba(239, 68, 68, 0.55)'}`,
              fontSize: 'var(--text-xs)',
            }}
          >
            {terrainRule && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span
                  className="badge"
                  style={{
                    background: `${terrainRule.color}26`,
                    border: `1px solid ${terrainRule.color}88`,
                    color: terrainRule.color,
                    fontWeight: 800,
                    fontSize: '0.68rem',
                  }}
                >
                  {terrainRule.badge} • {terrainRule.title}
                </span>
                <span style={{ color: '#e2e8f0', fontWeight: 600 }}>{terrainRule.summary}</span>
              </div>
            )}
            {inTheDark && (
              <span
                className="badge"
                title="Party Supplies reached 0! Buy a Torch & Ration Pack (20g) in Town to lift the -1 Attack penalty."
                style={{
                  background: 'rgba(220, 38, 38, 0.28)',
                  border: '1px solid rgba(248, 113, 113, 0.75)',
                  color: '#fecaca',
                  fontWeight: 800,
                  fontSize: '0.68rem',
                }}
              >
                🕯 In the Dark (-1 Atk — Out of Supplies!)
              </span>
            )}
          </div>
        );
      })()}

      {roomTimer && (
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            padding: '6px 10px',
            marginBottom: 8,
            borderRadius: 4,
            backgroundColor: roomTimer.roundsLeft <= 1 ? '#291015' : 'rgba(17, 15, 25, 0.94)',
            border: `1px solid ${roomTimer.roundsLeft <= 1 ? '#e36872' : '#4a3d2b'}`,
            fontSize: '0.73rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              className="badge"
              style={{
                backgroundColor: roomTimer.roundsLeft <= 1 ? '#731a22' : '#2a1d3d',
                border: `1px solid ${roomTimer.roundsLeft <= 1 ? '#f87171' : '#b89348'}`,
                color: roomTimer.roundsLeft <= 1 ? '#fecaca' : '#fef08a',
                fontWeight: 800,
                fontSize: '0.7rem',
                padding: '2px 8px',
                borderRadius: 2,
              }}
              title={`ICRPG d4 Room Timer: ticks down every round. At 0, triggers ${roomTimer.threatName}!`}
            >
              ⏱ d4 Timer: {roomTimer.roundsLeft}/{roomTimer.maxRounds}
            </span>
            <span style={{ color: '#e3cea3', fontWeight: 700 }}>
              {roomTimer.threatIcon} {roomTimer.threatName}
            </span>
            <span style={{ color: '#cbd5e1' }}>
              ({roomTimer.threatSaveStat === 'DEFENSE'
                ? `DEFENSE Roll vs TN ${roomTarget}`
                : `${roomTimer.threatSaveStat} Save vs TN ${roomTarget} — ignores AC`})
            </span>
            {gmWonInitiative && roundNumber <= 1 && (
              <span
                className="badge"
                style={{ background: '#4f1218', border: '1px solid #f87171', color: '#fecaca', fontSize: '0.64rem', padding: '1px 6px' }}
                title="ICRPG Master Edition: The GM won Round 1 Initiative — Foes act first!"
              >
                🎲 GM Initiative: Foes First!
              </span>
            )}
          </div>

          {onUseRoomTreat && (
            <button
              type="button"
              className={`btn ${roomTimer.treat.used ? '' : 'btn-gold'}`}
              disabled={
                roomTimer.treat.used ||
                !canControlActive ||
                !activeHero ||
                activeHero.actionRemaining <= 0 ||
                activeHero.hp <= 0
              }
              onClick={onUseRoomTreat}
              style={{
                padding: '4px 10px',
                minHeight: 28,
                fontSize: '0.72rem',
                opacity: roomTimer.treat.used ? 0.55 : 1,
              }}
              title={roomTimer.treat.description}
            >
              {roomTimer.treat.icon}{' '}
              {roomTimer.treat.used
                ? `${roomTimer.treat.name} (Used)`
                : `${roomTimer.treat.name} [${roomTimer.treat.stat}]`}
            </button>
          )}
        </div>
      )}

      {roomObjective && (
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            padding: '6px 10px',
            marginBottom: 8,
            borderRadius: 4,
            backgroundColor: roomObjective.completed
              ? 'rgba(18, 56, 43, 0.85)'
              : roomObjective.failed
                ? 'rgba(79, 18, 24, 0.78)'
                : 'rgba(26, 19, 42, 0.94)',
            border: `1px solid ${roomObjective.completed ? '#34d399' : roomObjective.failed ? '#f87171' : '#9268c7'}`,
            fontSize: '0.73rem',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: '1 1 280px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ color: '#e9d5ff', fontWeight: 800 }}>
                {roomObjective.icon} Room Objective: {roomObjective.name}
              </span>
              <HeartMeter
                hp={roomObjective.effortCurrent}
                maxHp={roomObjective.effortMax}
                variant="HERO"
                size={12}
                showNumbers={false}
              />
              <span style={{ color: '#cbd5e1' }}>
                {roomObjective.effortCurrent}/{roomObjective.effortMax} Effort
                {!roomObjective.completed && !roomObjective.failed ? ` • ${roomObjective.roundsLeft}r left` : ''}
              </span>
              {roomObjective.completed && (
                <span className="badge" style={{ background: '#12382b', border: '1px solid #34d399', color: '#a7f3d0', fontSize: '0.64rem' }}>
                  ✓ COMPLETED (-1 TN Rung & Foes Exposed)
                </span>
              )}
              {roomObjective.failed && (
                <span className="badge" style={{ background: '#731a22', border: '1px solid #f87171', color: '#fecaca', fontSize: '0.64rem' }}>
                  ⚠ EXPIRED (Room TN Escalated!)
                </span>
              )}
            </div>
            {!roomObjective.completed && !roomObjective.failed && (
              <div style={{ fontSize: '0.67rem', color: '#cbd5e1' }}>
                <strong style={{ color: '#a7f3d0' }}>Finish:</strong> {roomObjective.rewardSummary}{' '}
                • <strong style={{ color: '#fca5a5' }}>Expire:</strong> {roomObjective.penaltySummary}
              </div>
            )}
          </div>
          {onWorkObjective && !roomObjective.completed && !roomObjective.failed && (
            <button
              type="button"
              className="btn btn-gold"
              disabled={!canControlActive || !activeHero || activeHero.actionRemaining <= 0 || activeHero.hp <= 0}
              onClick={onWorkObjective}
              style={{ padding: '4px 10px', minHeight: 28, fontSize: '0.72rem' }}
              title={`Spend Action: Roll ${roomObjective.stat} vs TN ${roomTarget} to add ${roomObjective.stat === 'INT' || roomObjective.stat === 'WIS' ? 'd10 Magic' : 'd6 Tool'} Effort toward ${roomObjective.name}!`}
            >
              {roomObjective.icon} Work Objective ({roomObjective.stat} • {roomObjective.stat === 'INT' || roomObjective.stat === 'WIS' ? 'd10' : 'd6'})
            </button>
          )}
        </div>
      )}

      {activeDuos.length > 0 && (
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 6,
              padding: '5px 10px',
              marginBottom: 8,
              borderRadius: 4,
              backgroundColor: 'rgba(17, 15, 25, 0.92)',
              border: '1px solid #4a3d2b',
              fontSize: '0.7rem',
            }}
          >
            <span
              className="font-display"
              style={{
                color: '#e3cea3',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                marginRight: 2,
              }}
            >
              ✦ Duo Boons:
            </span>
            {activeDuos.map((duo) => (
              <span
                key={duo.id}
                className="badge"
                title={`${duo.name} (${duo.classes[0]} + ${duo.classes[1]}): ${duo.summary}`}
                style={{
                  backgroundColor: '#1f1730',
                  border: '1px solid #9268c7',
                  color: '#e9d5ff',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 2,
                  cursor: 'help',
                }}
              >
                {duo.icon} {duo.name}
              </span>
            ))}
          </div>
      )}

      <div className="battlefield-grid">
        {PLAYER_ZONE_ORDER.map((zoneId) => {
          const meta = ZONE_META[zoneId];
          const zoneHeroes = heroesByZone[zoneId];
          const moveCheck =
            canControlActive && activeHero ? canMoveHeroToZone(activeHero, zoneId) : { ok: false as const };

          const incomingTelegraphs = enemies.filter(
            (e) => e.hp > 0 && e.telegraphedStrike?.targetZone === zoneId
          );

          return (
            <div
              key={zoneId}
              className={`zone-lane ${ZONE_CLASS[zoneId]} ${moveCheck.ok ? 'move-target' : ''} ${incomingTelegraphs.length > 0 ? 'zone-telegraphed-danger' : ''}`}
              onClick={() => {
                if (moveCheck.ok) {
                  onMoveToZone(zoneId);
                }
              }}
              title={
                moveCheck.ok
                  ? moveCheck.isSprint
                    ? `Sprint to ${meta.label} (uses Move + Action)`
                    : zoneId === 'FORWARD'
                      ? `Charge into Forward (Free Move + Momentum: +1 Atk this turn!)`
                      : `Move to ${meta.label} (Free Move)`
                  : meta.description
              }
            >
              {incomingTelegraphs.length > 0 && (
                <div
                  style={{
                    marginBottom: 6,
                    padding: '4px 7px',
                    borderRadius: 6,
                    background: 'rgba(220, 38, 38, 0.28)',
                    border: '1px solid rgba(248, 113, 113, 0.8)',
                    color: '#fef08a',
                    fontSize: '0.66rem',
                    fontWeight: 800,
                    lineHeight: 1.25,
                  }}
                >
                  ⚠ INCOMING: {incomingTelegraphs[0].telegraphedStrike!.name} — Move out or Stagger!
                </div>
              )}
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', paddingBottom: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                  <span className="font-display" style={{ fontSize: 'var(--text-sm)', fontWeight: 700 }}>
                    {meta.label}
                  </span>
                  {moveCheck.ok ? (
                    <span className="badge" style={{ background: 'rgba(250,204,21,0.2)', color: '#fde68a', fontSize: 'var(--text-xs)' }}>
                      {moveCheck.isSprint ? 'Sprint' : zoneId === 'FORWARD' ? 'Charge (+1 Atk)' : 'Move'}
                    </span>
                  ) : zoneId === 'DEFENSIVE' ? (
                    <span className="badge" style={{ background: 'rgba(16,185,129,0.22)', color: '#6ee7b7', fontSize: 'var(--text-xs)' }}>
                      +2 AC / -2 DMG
                    </span>
                  ) : zoneId === 'FORWARD' ? (
                    <span className="badge" style={{ background: 'rgba(239,68,68,0.22)', color: '#fca5a5', fontSize: 'var(--text-xs)' }}>
                      -2 AC / +2 DMG
                    </span>
                  ) : zoneId === 'RANGED' ? (
                    <span
                      className="badge"
                      style={{
                        background: rangedGuarded ? 'rgba(16,185,129,0.22)' : 'rgba(239,68,68,0.25)',
                        color: rangedGuarded ? '#6ee7b7' : '#fca5a5',
                        fontSize: 'var(--text-xs)',
                      }}
                    >
                      {rangedGuarded ? <Shield size={11} /> : <AlertTriangle size={11} />}
                      {rangedGuarded ? 'Guarded' : 'Exposed'}
                    </span>
                  ) : null}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {zoneHeroes.map(renderHeroToken)}
              </div>
            </div>
          );
        })}

        {/* Clash Divider */}
        <div className="battlefield-divider" aria-hidden="true">
          <div className="battlefield-divider-line" />
          <Swords size={16} color="var(--gold)" className="battlefield-divider-icon" />
          <div className="battlefield-divider-line" />
        </div>

        {/* Enemy Frontline & Backline (stacked on wide desktop, side-by-side below heroes on iPad portrait) */}
        <div className="battlefield-enemies">
          {renderEnemyLane('ENEMY_FRONTLINE', 'Enemy Frontline', 'Blocks Melee from reaching Backline')}
          {renderEnemyLane('ENEMY_BACKLINE', 'Enemy Backline', 'Ranged & Spellcasters')}
        </div>
      </div>
    </div>
  );
});
