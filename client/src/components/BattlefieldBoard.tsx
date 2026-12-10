import React from 'react';
import {
  ENEMY_TRAIT_META,
  PATH_CATALOG,
  PLAYER_ZONE_ORDER,
  ZONE_META,
  canMoveHeroToZone,
  getActiveZoneSynergy,
  getEffectiveAC,
  getValidEnemyTargetsForHero,
  isLastStandActive,
  isRangedProtected,
  type Ability,
  type Enemy,
  type EnemyZone,
  type Hero,
  type PlayerZone,
} from '@four-zones/shared';
import { Heart, Shield, Skull, Swords, Crosshair, AlertTriangle } from 'lucide-react';
import { UnitEmblem } from './UnitEmblem.tsx';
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
  color: string;
  durationMs?: number;
}

interface Props {
  heroes: Hero[];
  enemies: Enemy[];
  roomIndex: number;
  activeHero: Hero | null;
  activeEnemyId: string | null;
  underAttackUnitId?: string | null;
  canControlActive: boolean;
  selectedAbility: Ability | null;
  popups: Record<string, FloatingPopup>;
  hitUnitIds: Set<string>;
  activeVfx: ProjectileVfx | null;
  onMoveToZone: (zone: PlayerZone) => void;
  onTargetEnemy: (enemyId: string) => void;
  onTargetAlly: (heroId: string) => void;
}

const ZONE_CLASS: Record<PlayerZone, string> = {
  RANGED: 'zone-ranged',
  DEFENSIVE: 'zone-defensive',
  OPEN: 'zone-open',
  FORWARD: 'zone-forward',
};

export const BattlefieldBoard: React.FC<Props> = React.memo(({
  heroes,
  enemies,
  roomIndex,
  activeHero,
  activeEnemyId,
  underAttackUnitId,
  canControlActive,
  selectedAbility,
  popups,
  hitUnitIds,
  onMoveToZone,
  onTargetEnemy,
  onTargetAlly,
}) => {
  const rangedGuarded = isRangedProtected(heroes);

  const validEnemyIds = new Set<string>(
    activeHero && selectedAbility && (selectedAbility.targetScope === 'ENEMY' || selectedAbility.targetScope === 'ENEMY_LANE')
      ? getValidEnemyTargetsForHero(activeHero, selectedAbility, enemies).map((e) => e.id)
      : []
  );

  const isAllyTargetMode = Boolean(
    canControlActive && activeHero && selectedAbility && selectedAbility.targetScope === 'ALLY'
  );

  const renderHeroToken = (h: Hero) => {
    const isActive = activeHero?.id === h.id;
    const isUnderAttack = underAttackUnitId === h.id;
    const ac = getEffectiveAC(h, heroes);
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
              Lv{h.level ?? 1} {h.classId.charAt(0) + h.classId.slice(1).toLowerCase()}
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
              {'●'.repeat(h.heroCoins)}{'○'.repeat(Math.max(0, 3 - h.heroCoins))}
            </span>
          </span>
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
    const laneEnemies = enemies.filter((e) => e.zone === lane);
    return (
      <div className="zone-lane zone-enemy" title={subtitle}>
        <div style={{ borderBottom: '1px solid rgba(220,38,38,0.35)', paddingBottom: 6 }}>
          <div className="font-display" style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: '#fca5a5' }}>
            {title}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {laneEnemies.map((e) => {
            const isValidTarget = canControlActive && validEnemyIds.has(e.id);
            const isActive = activeEnemyId === e.id;
            const popup = popups[e.id];
            const isShaking = hitUnitIds.has(e.id);

            return (
              <div
                key={e.id}
                data-unit-id={e.id}
                onClick={() => {
                  if (isValidTarget) onTargetEnemy(e.id);
                }}
                className={`token-card ${isActive ? 'active-turn' : ''} ${
                  isValidTarget ? 'valid-target' : ''
                } ${isShaking ? 'unit-hit-shake' : ''}`}
                style={{
                  position: 'relative',
                  background: e.hp <= 0 ? 'rgba(20, 14, 18, 0.5)' : 'linear-gradient(160deg, #2a1419 0%, #1c0f13 100%)',
                  border: e.isBoss ? '1px solid #f59e0b' : '1px solid #7f1d1d',
                  opacity: e.hp <= 0 ? 0.35 : 1,
                }}
              >
                {popup && (
                  <div key={popup.id} className="floating-popup" style={{ color: popup.color }}>
                    {popup.text}
                  </div>
                )}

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
                {e.traits && e.traits.length > 0 && (
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 5 }}>
                    {e.traits.map((t) => {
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
                    })}
                  </div>
                )}
                <div className="hp-bar-track" aria-hidden="true">
                  <div
                    className="hp-bar-fill enemy"
                    style={{ width: `${Math.max(0, Math.min(100, (e.hp / Math.max(1, e.maxHp)) * 100))}%` }}
                  />
                </div>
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
                  selectedAbility?.kind === 'MELEE' &&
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
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 14,
        padding: 10,
        overflow: 'hidden',
        border: '1px solid rgba(212, 168, 75, 0.25)',
      }}
    >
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

      <div style={{ position: 'relative', zIndex: 1, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(160px, 1fr)) 14px minmax(240px, 1.35fr)', gap: 10, alignItems: 'stretch' }}>
        {PLAYER_ZONE_ORDER.map((zoneId) => {
          const meta = ZONE_META[zoneId];
          const zoneHeroes = heroes.filter((h) => h.zone === zoneId);
          const moveCheck =
            canControlActive && activeHero ? canMoveHeroToZone(activeHero, zoneId) : { ok: false as const };

          return (
            <div
              key={zoneId}
              className={`zone-lane ${ZONE_CLASS[zoneId]} ${moveCheck.ok ? 'move-target' : ''}`}
              onClick={() => {
                if (moveCheck.ok && !selectedAbility) {
                  onMoveToZone(zoneId);
                }
              }}
              title={
                moveCheck.ok
                  ? moveCheck.isSprint
                    ? `Sprint to ${meta.label} (uses Move + Action)`
                    : `Move to ${meta.label} (Free Move)`
                  : meta.description
              }
            >
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', paddingBottom: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                  <span className="font-display" style={{ fontSize: 'var(--text-sm)', fontWeight: 700 }}>
                    {meta.label}
                  </span>
                  {moveCheck.ok && !selectedAbility ? (
                    <span className="badge" style={{ background: 'rgba(250,204,21,0.2)', color: '#fde68a', fontSize: 'var(--text-xs)' }}>
                      {moveCheck.isSprint ? 'Sprint' : 'Move'}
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
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: 0.6 }}>
          <div style={{ width: 2, flex: 1, background: 'linear-gradient(to bottom, transparent, var(--gold), transparent)' }} />
          <Swords size={16} color="var(--gold)" style={{ margin: '6px 0' }} />
          <div style={{ width: 2, flex: 1, background: 'linear-gradient(to bottom, transparent, var(--gold), transparent)' }} />
        </div>

        {/* Stacked Enemy Frontline & Backline inside one wider panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
          {renderEnemyLane('ENEMY_FRONTLINE', 'Enemy Frontline', 'Blocks Melee from reaching Backline')}
          {renderEnemyLane('ENEMY_BACKLINE', 'Enemy Backline', 'Ranged & Spellcasters')}
        </div>
      </div>
    </div>
  );
});
