import React, { useEffect, useState } from 'react';
import {
  CLASS_MASTERY_ABILITIES,
  MASTERY_THRESHOLDS,
  MAX_HERO_HP_CAP,
  MAX_STAT_CAP,
  PATH_CATALOG,
  RARITY_META,
  getAbilitySpellTier,
  getActiveZoneSynergy,
  getHeroACBreakdown,
  getHeroAllAbilities,
  getHeroMasteryInfo,
  getHeroMilestoneTier,
  getHeroSanityState,
  getHeroSlotUsage,
  getHeroStat,
  getPendingMilestoneLevel,
  getSalvageYield,
  getUpcomingClassSpells,
  isRollToCastAbility,
  isSpellEquipped,
  UTILITY_RELIC_CATALOG,
  type Hero,
  type StatKey,
  type UtilityRelicId,
} from '@four-zones/shared';
import { HERO_PORTRAIT_GALLERY, getHeroPortrait } from '../assets/artMap.ts';
import { HeartMeter } from './HeartMeter.tsx';
import { downloadHeroJson } from '../utils/heroRoster.ts';
import { ArrowRightLeft, Backpack, Download, Flame, FlaskConical, Pencil, Shield, Sparkles, Swords, Wand2, X } from 'lucide-react';

interface Props {
  hero: Hero;
  allHeroes: Hero[];
  canManage: boolean;
  inCombat: boolean;
  onEquip: (heroId: string, backpackIndex: number) => void;
  onSalvage?: (heroId: string, backpackIndex: number) => void;
  onUnequip: (heroId: string, equippedIndex: number) => void;
  onGiveItem: (
    fromHeroId: string,
    toHeroId: string,
    source: 'BACKPACK' | 'EQUIPPED',
    index: number
  ) => void;
  onGiftGold: (fromHeroId: string, toHeroId: string, amount: number) => void;
  onProposeTrade: (fromHeroId: string, toHeroId: string) => void;
  onOptimize: (heroId: string) => void;
  onDrinkPotion?: (heroId: string, potionId: string) => void;
  onGivePotion?: (fromHeroId: string, toHeroId: string, potionId: string) => void;
  onUpdateProfile: (heroId: string, updates: { name?: string; portraitId?: string }) => void;
  onEquipRelic?: (heroId: string, relicId: UtilityRelicId) => void;
  onToggleEquipSpell?: (heroId: string, abilityId: string) => void;
  onChoosePerk?: (heroId: string) => void;
  onSelectHero?: (heroId: string) => void;
  onClose: () => void;
}

const STATS: StatKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

export const CharacterSheetModal: React.FC<Props> = ({
  hero,
  allHeroes,
  canManage,
  inCombat,
  onEquip,
  onSalvage,
  onUnequip,
  onGiveItem,
  onGiftGold,
  onProposeTrade,
  onOptimize,
  onDrinkPotion,
  onGivePotion,
  onUpdateProfile,
  onEquipRelic,
  onToggleEquipSpell,
  onChoosePerk,
  onSelectHero,
  onClose,
}) => {
  const allies = allHeroes.filter((h) => h.id !== hero.id);
  const [tradeTargetId, setTradeTargetId] = useState<string>(allies[0]?.id ?? '');
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(hero.name);
  const [giftNotice, setGiftNotice] = useState<string | null>(null);

  useEffect(() => {
    setTradeTargetId((prev) =>
      prev && allies.some((a) => a.id === prev) ? prev : allies[0]?.id ?? ''
    );
    setDraftName(hero.name);
  }, [hero.id]);

  const targetAlly = allies.find((a) => a.id === tradeTargetId) ?? allies[0] ?? null;

  const flashGift = (msg: string) => {
    setGiftNotice(msg);
    setTimeout(() => {
      setGiftNotice((cur) => (cur === msg ? null : cur));
    }, 2600);
  };

  const backpack = hero.backpack ?? [];
  const weaponCount = hero.loot.filter((i) => i.slot === 'WEAPON').length;
  const armorCount = hero.loot.filter((i) => i.slot === 'ARMOR').length;
  const trinketCount = hero.loot.filter((i) => i.slot === 'TRINKET').length;
  const synergy = getActiveZoneSynergy(hero);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${hero.name} Character Sheet`}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 8, 12, 0.86)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 'var(--z-modal, 60)' as unknown as number,
        padding: 16,
      }}
    >
      <div className="parchment-card" style={{ maxWidth: 840, width: '100%', padding: 22, maxHeight: '90vh', overflowY: 'auto' }}>
        {/* 1-Click Party Character Switcher Tabs */}
        {allHeroes.length > 1 && onSelectHero && (
          <div
            style={{
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              marginBottom: 14,
              paddingBottom: 12,
              borderBottom: '1px solid rgba(250, 204, 21, 0.22)',
            }}
          >
            {allHeroes.map((member) => {
              const active = member.id === hero.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  className={`btn ${active ? 'btn-gold' : ''}`}
                  style={{
                    padding: '5px 10px',
                    fontSize: '0.78rem',
                    gap: 7,
                    borderColor: active ? '#fde68a' : 'rgba(255,255,255,0.16)',
                  }}
                  onClick={() => onSelectHero(member.id)}
                >
                  <img
                    src={getHeroPortrait(member.classId, member.portraitId)}
                    alt={member.name}
                    width={22}
                    height={22}
                    style={{ width: 22, height: 22, borderRadius: 5, objectFit: 'cover' }}
                  />
                  <span>
                    {member.name} <span style={{ opacity: 0.8 }}>({member.gold ?? 0}g)</span>
                    {getPendingMilestoneLevel(member) ? ' ★' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <img
              src={getHeroPortrait(hero.classId, hero.portraitId)}
              alt={`${hero.name} portrait`}
              width={64}
              height={64}
              loading="lazy"
              decoding="async"
              style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', border: '2px solid rgba(250, 204, 21, 0.35)' }}
            />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>
                  {hero.name} <span style={{ fontSize: '0.88rem', color: '#fde68a' }}>Tier {getHeroMilestoneTier(hero)} {hero.classId}</span>
                </span>
                {canManage && (
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '3px 9px', fontSize: '0.72rem', whiteSpace: 'nowrap', flexShrink: 0 }}
                    onClick={() => {
                      setDraftName(hero.name);
                      setEditingProfile((v) => !v);
                    }}
                  >
                    <Pencil size={12} /> {editingProfile ? 'Hide' : 'Edit'}
                  </button>
                )}
              </h2>
              <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {(() => {
                  const acInfo = getHeroACBreakdown(hero);
                  return (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <HeartMeter hp={hero.hp} maxHp={hero.maxHp} variant="HERO" size={14} />
                        {hero.maxHp >= MAX_HERO_HP_CAP && (
                          <span className="badge" style={{ background: '#261f12', border: '1px solid #b89348', color: '#fef08a', fontSize: '0.64rem' }}>
                            4 Hearts MAX
                          </span>
                        )}
                        <span>
                          AC: <strong>{acInfo.effectiveAc}</strong>
                          {acInfo.overflowAc > 0 && (
                            <span style={{ color: '#e3cea3', fontSize: '0.74rem' }}>
                              {' '}(Cap 20 • +{acInfo.overflowHpBonus} Overflow HP)
                            </span>
                          )}
                        </span>
                        {hero.crackedArmor && (
                          <span className="badge" style={{ background: '#731a22', border: '1px solid #f87171', color: '#fecaca', fontSize: '0.66rem' }}>
                            🛡 Armor Cracked (-3 AC — Repair at Town/Camp)
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: '0.78rem' }}>
                        <span>Zone: <strong>{hero.zone}</strong></span>
                        <span>
                          • Milestone: <strong style={{ color: '#fef08a' }}>Tier {getHeroMilestoneTier(hero)}/4</strong>
                          {getHeroMilestoneTier(hero) < 4 && (
                            <span style={{ color: '#94a3b8', fontSize: '0.72rem' }}>
                              {' '}(Feats {hero.xp ?? 0}/{hero.xpToNext ?? 1})
                            </span>
                          )}
                        </span>
                        <span>• Gold: <strong style={{ color: '#fde047' }}>{hero.gold ?? 0}g</strong></span>
                        {(() => {
                          const slots = getHeroSlotUsage(hero);
                          const san = getHeroSanityState(hero);
                          return (
                            <>
                              <span
                                className="badge"
                                style={{ background: '#181424', border: '1px solid #b89348', color: '#e3cea3', fontSize: '0.68rem' }}
                                title={`10 Equipped Breakdown — Gear: ${slots.equippedGearCount}, Relic/Potions: ${slots.equippedUtilityCount}, Spells: ${slots.spellScholarFree ? '0 (Spell Scholar)' : slots.equippedSpellCount} | Carried Pack: ${slots.carriedUsed}/${slots.carriedMax}`}
                              >
                                🎒 Equipped {slots.equippedUsed}/{slots.equippedMax} (Gear {slots.equippedGearCount} • Util {slots.equippedUtilityCount} • Spells {slots.equippedSpellCount}) • Pack {slots.carriedUsed}/{slots.carriedMax}
                              </span>
                              <span
                                className="badge"
                                style={{
                                  background: san.stage === 'STEADY' ? '#1f1730' : '#4f1218',
                                  border: `1px solid ${san.stage === 'STEADY' ? '#9268c7' : '#f87171'}`,
                                  color: san.stage === 'STEADY' ? '#e9d5ff' : '#fecaca',
                                  fontSize: '0.68rem',
                                }}
                                title={`ICRPG Sanity Heart: ${san.label}`}
                              >
                                🧠 Sanity {san.sanity}/{san.maxSanity}
                              </span>
                            </>
                          );
                        })()}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 4 }}>
                        {(CLASS_MASTERY_ABILITIES[hero.classId] ?? []).map((ab, idx) => {
                          const threshold = MASTERY_THRESHOLDS[idx];
                          const unlocked = (hero.nat20Count ?? 0) >= threshold;
                          return (
                            <span
                              key={ab.name}
                              className="badge"
                              style={{
                                background: unlocked ? '#2a1d3d' : 'rgba(15, 20, 32, 0.55)',
                                border: `1px solid ${unlocked ? '#b89348' : 'rgba(148, 163, 184, 0.25)'}`,
                                color: unlocked ? '#fef08a' : '#94a3b8',
                                fontSize: '0.64rem',
                                padding: '2px 7px',
                              }}
                              title={`${ab.name} (${threshold} Nat 20s): ${ab.summary}`}
                            >
                              {unlocked ? '★' : '🔒'} {ab.name} ({Math.min(hero.nat20Count ?? 0, threshold)}/{threshold})
                            </span>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </div>
              {synergy && (
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#6ee7b7', marginTop: 2 }}>
                  ✦ Active Zone Synergy: {synergy}
                </div>
              )}
              {hero.pathTitle && hero.activePathId && (
                <div
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    color: PATH_CATALOG[hero.activePathId].accentColor,
                    marginTop: 2,
                  }}
                >
                  ★ {hero.pathTitle} (6/6 {PATH_CATALOG[hero.activePathId].name} Master • +2 Effort)
                </div>
              )}
              {(() => {
                const pendingLv = getPendingMilestoneLevel(hero);
                if (!pendingLv || !onChoosePerk) return null;
                return (
                  <button
                    type="button"
                    className="btn btn-gold"
                    style={{ marginTop: 6, padding: '5px 12px', fontSize: '0.78rem', fontWeight: 800 }}
                    onClick={() => onChoosePerk(hero.id)}
                  >
                    <Sparkles size={13} /> Choose Lv{pendingLv} Milestone Perk!
                  </button>
                );
              })()}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexShrink: 0, alignItems: 'center' }}>
            {canManage && !hero.isAiCompanion && (
              <button
                type="button"
                className="btn"
                style={{ padding: '7px 11px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                title="Download portable .hero.json character card"
                onClick={() => downloadHeroJson(hero)}
              >
                <Download size={14} /> Save Card
              </button>
            )}
            {canManage && !inCombat && (
              <button
                className="btn btn-gold"
                style={{ padding: '7px 11px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                onClick={() => onOptimize(hero.id)}
              >
                <Wand2 size={14} /> Auto-Optimize
              </button>
            )}
            <button
              className="btn"
              style={{ padding: '7px 11px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
              onClick={onClose}
            >
              <X size={14} /> Close
            </button>
          </div>
        </div>

        {editingProfile && canManage && (
          <div style={{ marginBottom: 14, padding: 12, borderRadius: 10, background: 'rgba(140, 109, 67, 0.14)', border: '1px solid rgba(167, 139, 250, 0.28)' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Name:</label>
              <input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={28}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  border: '1px solid rgba(250, 204, 21, 0.35)',
                  background: 'rgba(15, 20, 32, 0.78)',
                  color: '#f8fafc',
                  fontWeight: 700,
                }}
              />
              <button
                type="button"
                className="btn btn-gold"
                style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                onClick={() => {
                  onUpdateProfile(hero.id, { name: draftName });
                  setEditingProfile(false);
                }}
              >
                Save Name
              </button>
            </div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: 6 }}>
              Choose Portrait (All-Human Cast):
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {HERO_PORTRAIT_GALLERY.map((p) => {
                const active = (hero.portraitId ?? `${hero.classId.toLowerCase()}-default`) === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    title={`${p.label} (${p.classHint})`}
                    onClick={() => onUpdateProfile(hero.id, { portraitId: p.id })}
                    style={{
                      padding: 2,
                      borderRadius: 8,
                      border: active ? '2px solid #fde68a' : '1px solid rgba(167, 139, 250, 0.28)',
                      background: active ? 'rgba(139, 92, 246, 0.28)' : 'rgba(22, 27, 42, 0.72)',
                      cursor: 'pointer',
                    }}
                  >
                    <img
                      src={p.src}
                      alt={p.label}
                      style={{ width: 46, height: 46, borderRadius: 6, objectFit: 'cover', display: 'block' }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 6 ICRPG Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8, marginBottom: 16 }}>
          {STATS.map((s) => (
            <div key={s} style={{ padding: '8px 6px', borderRadius: 8, background: 'rgba(22, 27, 42, 0.72)', border: '1px solid rgba(167, 139, 250, 0.28)', textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#fde68a' }}>{s}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>+{getHeroStat(hero, s)}</div>
            </div>
          ))}
        </div>

        {inCombat && (
          <div style={{ marginBottom: 12, padding: '6px 10px', borderRadius: 6, background: 'rgba(180,83,9,0.12)', border: '1px solid #b45309', fontSize: '0.78rem', color: '#fde68a' }}>
            In Combat: Equipping, unequipping, or passing an item to an ally in the same/adjacent zone costs <strong>1 Action</strong>.
          </div>
        )}

        {/* Prominent Ally Gift & 2-Way Trade Hub */}
        {allies.length > 0 && canManage && (
          <div
            style={{
              marginBottom: 14,
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(15, 20, 32, 0.78)',
              border: '1px solid rgba(250, 204, 21, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: '0.8rem' }}>
              <ArrowRightLeft size={14} color="#fde68a" />
              <strong style={{ color: '#fde68a' }}>Gift or Trade with:</strong>
              {allies.map((a) => {
                const selected = targetAlly?.id === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    className={`btn ${selected ? 'btn-gold' : ''}`}
                    style={{ padding: '4px 9px', fontSize: '0.74rem', gap: 6 }}
                    onClick={() => setTradeTargetId(a.id)}
                  >
                    <img
                      src={getHeroPortrait(a.classId, a.portraitId)}
                      alt={a.name}
                      width={18}
                      height={18}
                      style={{ width: 18, height: 18, borderRadius: 4, objectFit: 'cover' }}
                    />
                    {a.name} ({a.gold ?? 0}g)
                  </button>
                );
              })}
            </div>
            {targetAlly && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: '0.78rem' }}>
                <span style={{ color: '#cbd5e1' }}>
                  Send Gold to <strong>{targetAlly.name}</strong>:
                </span>
                {[5, 10, 25].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="btn"
                    disabled={(hero.gold ?? 0) < amt}
                    style={{ padding: '3px 9px', fontSize: '0.72rem' }}
                    onClick={() => {
                      onGiftGold(hero.id, targetAlly.id, amt);
                      flashGift(`✓ Sent ${amt}g to ${targetAlly.name}!`);
                    }}
                  >
                    +{amt}g
                  </button>
                ))}
                {!inCombat && (
                  <button
                    type="button"
                    className="btn btn-gold"
                    style={{ padding: '4px 11px', fontSize: '0.74rem', marginLeft: 'auto' }}
                    onClick={() => {
                      onProposeTrade(hero.id, targetAlly.id);
                      onClose();
                    }}
                  >
                    <ArrowRightLeft size={12} /> 2-Way Trade with {targetAlly.name}
                  </button>
                )}
              </div>
            )}
            {giftNotice && (
              <div
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  background: 'rgba(16, 185, 129, 0.16)',
                  border: '1px solid rgba(52, 211, 153, 0.45)',
                  color: '#6ee7b7',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                {giftNotice}
              </div>
            )}
          </div>
        )}

        {/* Permanent Sun-Crown Boons (from rolling a Natural 12 on the d12 Fate Die) */}
        {hero.boons && hero.boons.length > 0 && (
          <div
            style={{
              marginBottom: 14,
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(120, 82, 16, 0.28)',
              border: '1px solid rgba(250, 204, 21, 0.5)',
            }}
          >
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fef08a', marginBottom: 6 }}>
              ✦ Sun-Crown Boons ({hero.boons.length})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {hero.boons.map((boon, idx) => (
                <span
                  key={`${boon.id}_${idx}`}
                  className="badge"
                  title={boon.description}
                  style={{
                    background: 'rgba(250, 204, 21, 0.16)',
                    border: '1px solid rgba(250, 204, 21, 0.55)',
                    color: '#fef08a',
                    fontSize: '0.72rem',
                    padding: '2px 8px',
                  }}
                >
                  ✦ {boon.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Gothic Battle Scars (from Avoid Death) */}
        {hero.scars && hero.scars.length > 0 && (
          <div
            style={{
              marginBottom: 14,
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(69, 10, 10, 0.35)',
              border: '1px solid rgba(248, 113, 113, 0.4)',
            }}
          >
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fca5a5', marginBottom: 6 }}>
              Battle Scars ({hero.scars.length}) • -{hero.scars.length} Max HP
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {hero.scars.map((scar, idx) => (
                <span
                  key={`${scar}_${idx}`}
                  className="badge"
                  style={{
                    background: 'rgba(127, 29, 29, 0.45)',
                    border: '1px solid rgba(248, 113, 113, 0.45)',
                    color: '#fecaca',
                    fontSize: '0.7rem',
                    padding: '2px 8px',
                  }}
                >
                  ✦ {scar}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Backpack Potions & Tonics (Drink Anytime or Free Action in Combat) */}
        <div
          style={{
            marginBottom: 16,
            padding: 12,
            borderRadius: 10,
            background: 'rgba(15, 24, 30, 0.78)',
            border: '1px solid rgba(52, 211, 153, 0.35)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
            <strong style={{ fontSize: '0.9rem', color: '#6ee7b7' }}>
              <FlaskConical size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Potions &amp; Tonics ({hero.potions?.length ?? 0}/5)
            </strong>
            <span style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>
              Drink anytime on the map, or 1/turn Free Action in combat
            </span>
          </div>
          {!hero.potions || hero.potions.length === 0 ? (
            <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
              No potions stowed yet — buy healing potions &amp; tonics in Town Shops or from Travelling NPCs.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {hero.potions.map((pot) => (
                <div
                  key={pot.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: 'rgba(16, 185, 129, 0.1)',
                    border: '1px solid rgba(52, 211, 153, 0.3)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#ecfdf5' }}>
                      {pot.name}{' '}
                      <span style={{ color: '#6ee7b7', fontWeight: 600 }}>
                        (+{pot.healAmount} HP{pot.cleansesAilments ? ' • Cleanse' : ''}{pot.grantsHeroCoin ? ' • +1 Coin' : ''})
                      </span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>{pot.description}</div>
                  </div>
                  {canManage && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      {onDrinkPotion && (
                        <button
                          type="button"
                          className="btn"
                          disabled={inCombat && Boolean(hero.potionUsedThisTurn)}
                          style={{
                            padding: '5px 11px',
                            fontSize: '0.74rem',
                            whiteSpace: 'nowrap',
                            borderColor: 'rgba(52, 211, 153, 0.65)',
                            background: 'rgba(16, 185, 129, 0.28)',
                            color: '#ecfdf5',
                          }}
                          onClick={() => {
                            onDrinkPotion(hero.id, pot.id);
                            flashGift(`✓ ${hero.name} drank ${pot.name}!`);
                          }}
                        >
                          <FlaskConical size={12} /> Drink
                        </button>
                      )}
                      {onGivePotion && targetAlly && !inCombat && (
                        <button
                          type="button"
                          className="btn"
                          style={{
                            padding: '5px 9px',
                            fontSize: '0.72rem',
                            whiteSpace: 'nowrap',
                            borderColor: '#b89348',
                            background: '#261f12',
                            color: '#fef08a',
                          }}
                          onClick={() => {
                            onGivePotion(hero.id, targetAlly.id, pot.id);
                            flashGift(`✓ Handed ${pot.name} to ${targetAlly.name}!`);
                          }}
                          title={`Hand ${pot.name} to ${targetAlly.name}`}
                        >
                          Give → {targetAlly.name.split(' ')[0]}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dedicated 6-Slot Path Altar */}
        <div
          style={{
            marginBottom: 16,
            padding: 12,
            borderRadius: 10,
            background: 'rgba(15, 20, 32, 0.72)',
            border: hero.activePathId
              ? `1.5px solid ${PATH_CATALOG[hero.activePathId].accentColor}66`
              : '1px solid rgba(167, 139, 250, 0.25)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong
              style={{
                fontSize: '0.9rem',
                color: hero.activePathId ? PATH_CATALOG[hero.activePathId].accentColor : '#fde68a',
              }}
            >
              <Sparkles size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              {hero.activePathId
                ? `Path of the ${PATH_CATALOG[hero.activePathId].name} (${hero.pathItems?.length ?? 0}/6)`
                : 'Path Altar (0/6 — No Path Chosen)'}
            </strong>
            <span style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>
              {hero.activePathId
                ? hero.pathTitle
                  ? `★ Title: ${hero.pathTitle}`
                  : `6/6 unlocks "${PATH_CATALOG[hero.activePathId].title}"`
                : 'Hunt Path Lairs (❖), Bosses & Treasure to begin a Path'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
            {[1, 2, 3, 4, 5, 6].map((slotNum) => {
              const relic = (hero.pathItems ?? []).find((p) => p.pieceIndex === slotNum);
              const accent = hero.activePathId ? PATH_CATALOG[hero.activePathId].accentColor : '#64748b';
              return (
                <div
                  key={slotNum}
                  title={relic ? `${relic.name}: ${relic.description}` : `Unfound Path Relic #${slotNum}`}
                  style={{
                    padding: '8px 6px',
                    borderRadius: 8,
                    textAlign: 'center',
                    background: relic ? `${accent}1e` : 'rgba(10, 12, 18, 0.65)',
                    border: relic ? `1.5px solid ${accent}` : '1px dashed rgba(148, 163, 184, 0.28)',
                    minHeight: 62,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: 2,
                  }}
                >
                  <div style={{ fontSize: '0.66rem', fontWeight: 800, color: relic ? accent : '#64748b' }}>
                    {relic ? `❖ ${slotNum}/6` : `Slot ${slotNum}`}
                  </div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 700, color: relic ? '#f8fafc' : '#475569', lineHeight: 1.2 }}>
                    {relic ? relic.name : 'Empty'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Equipped Loadout & Backpack */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
          <div style={{ padding: 12, borderRadius: 8, background: 'rgba(140,109,67,0.1)', border: '1px solid rgba(167, 139, 250, 0.28)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong style={{ fontSize: '0.9rem' }}>
                <Shield size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                Equipped Loadout
              </strong>
              <span style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>
                W:{weaponCount}/1 • A:{armorCount}/1 • T:{trinketCount}/2
              </span>
            </div>

            {hero.loot.length === 0 ? (
              <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>No items equipped.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {hero.loot.map((item, idx) => {
                  const meta = RARITY_META[item.rarity ?? 'WHITE'];
                  return (
                  <div key={`${item.id}_${idx}`} style={{ padding: 8, borderRadius: 6, background: 'rgba(15, 20, 32, 0.78)', border: `2px solid ${meta.border}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700 }}>
                      <span>{item.name}</span>
                      <span style={{ fontSize: '0.68rem', color: '#fde68a' }}>{meta.label} • {item.slot}</span>
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#cbd5e1', margin: '2px 0 6px' }}>
                      {item.description}
                      {item.lore && (
                        <div style={{ fontStyle: 'italic', color: '#fde68a', marginTop: 2 }}>{item.lore}</div>
                      )}
                    </div>
                    {canManage && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn" style={{ padding: '3px 8px', fontSize: '0.72rem' }} onClick={() => onUnequip(hero.id, idx)}>
                          Unequip
                        </button>
                        {targetAlly && (
                          <button
                            className="btn"
                            disabled={inCombat}
                            title={inCombat ? 'Gifting items is available out of combat' : `Gift ${item.name} to ${targetAlly.name}`}
                            style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                            onClick={() => {
                              onGiveItem(hero.id, targetAlly.id, 'EQUIPPED', idx);
                              flashGift(`✓ Gifted ${item.name} to ${targetAlly.name}!`);
                            }}
                          >
                            Gift to {targetAlly.name} →
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          <div style={{ padding: 12, borderRadius: 8, background: 'rgba(140,109,67,0.1)', border: '1px solid rgba(167, 139, 250, 0.28)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong style={{ fontSize: '0.9rem' }}>
                <Backpack size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                Backpack ({backpack.length})
              </strong>
              <span style={{ fontSize: '0.72rem', color: '#fed7aa', fontWeight: 700 }}>
                <Flame size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                {hero.cinderDust ?? 0} Cinder Dust
              </span>
            </div>

            {backpack.length === 0 ? (
              <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>Backpack is empty.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {backpack.map((item, idx) => {
                  const meta = RARITY_META[item.rarity ?? 'WHITE'];
                  return (
                  <div key={`${item.id}_${idx}`} style={{ padding: 8, borderRadius: 6, background: 'rgba(15, 20, 32, 0.78)', border: `2px solid ${meta.border}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700 }}>
                      <span>{item.name}</span>
                      <span style={{ fontSize: '0.68rem', color: '#fde68a' }}>{meta.label} • {item.slot}</span>
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#cbd5e1', margin: '2px 0 6px' }}>
                      {item.description}
                      {item.lore && (
                        <div style={{ fontStyle: 'italic', color: '#fde68a', marginTop: 2 }}>{item.lore}</div>
                      )}
                    </div>
                    {canManage && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn btn-gold" style={{ padding: '3px 8px', fontSize: '0.72rem' }} onClick={() => onEquip(hero.id, idx)}>
                          Equip
                        </button>
                        {onSalvage && (() => {
                          const y = getSalvageYield(item);
                          return (
                            <button
                              type="button"
                              className="btn"
                              disabled={inCombat}
                              title={inCombat ? 'Salvaging is available out of combat' : `Salvage ${item.name} into +${y.dust} Cinder Dust & +${y.gold}g`}
                              style={{ padding: '3px 8px', fontSize: '0.72rem', borderColor: 'rgba(245, 158, 11, 0.45)', color: '#fcd34d' }}
                              onClick={() => onSalvage(hero.id, idx)}
                            >
                              <Flame size={11} /> Salvage (+{y.dust} Dust)
                            </button>
                          );
                        })()}
                        {targetAlly && (
                          <button
                            className="btn"
                            disabled={inCombat}
                            title={inCombat ? 'Gifting items is available out of combat' : `Gift ${item.name} to ${targetAlly.name}`}
                            style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                            onClick={() => {
                              onGiveItem(hero.id, targetAlly.id, 'BACKPACK', idx);
                              flashGift(`✓ Gifted ${item.name} to ${targetAlly.name}!`);
                            }}
                          >
                            Gift to {targetAlly.name} →
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Tactical Utility Relic Belt */}
        {hero.utilityRelic && (
          <div
            style={{
              marginBottom: 12,
              padding: 12,
              borderRadius: 4,
              background: 'rgba(17, 15, 25, 0.72)',
              border: '1px solid rgba(184, 147, 72, 0.35)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <strong style={{ fontSize: '0.88rem', color: '#e3cea3' }}>
                {UTILITY_RELIC_CATALOG[hero.utilityRelic.id].icon} Equipped Utility Relic:{' '}
                {UTILITY_RELIC_CATALOG[hero.utilityRelic.id].name} ({hero.utilityRelic.charges}/{hero.utilityRelic.maxCharges} charges)
              </strong>
              <span style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>
                Free Tactical Action (1/turn) • Recharges at Town or Camp
              </span>
            </div>
            <div style={{ fontSize: '0.76rem', color: '#cbd5e1', marginTop: 4 }}>
              {UTILITY_RELIC_CATALOG[hero.utilityRelic.id].description}
            </div>
            {canManage && !inCombat && onEquipRelic && (hero.ownedRelics?.length ?? 0) > 1 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                {hero.ownedRelics!.map((rid) => {
                  const def = UTILITY_RELIC_CATALOG[rid];
                  const active = hero.utilityRelic?.id === rid;
                  return (
                    <button
                      key={rid}
                      type="button"
                      className={`btn ${active ? 'btn-gold' : ''}`}
                      style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                      disabled={active}
                      onClick={() => onEquipRelic(hero.id, rid)}
                    >
                      {def.icon} {def.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Known Abilities / Spells / Prayers */}
        <div style={{ padding: 12, borderRadius: 4, background: 'rgba(17, 15, 25, 0.72)', border: '1px solid rgba(146, 104, 199, 0.35)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <strong style={{ fontSize: '0.9rem', color: '#e3cea3' }}>
              <Swords size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Spellbook, Prayers &amp; Combat Abilities ({getHeroAllAbilities(hero).length})
            </strong>
            {(() => {
              const slots = getHeroSlotUsage(hero);
              return (
                <span
                  className="badge"
                  style={{ background: '#1f1730', border: '1px solid #9268c7', color: '#e9d5ff', fontSize: '0.7rem' }}
                >
                  {slots.spellScholarFree
                    ? '★ Spell Scholar: INT Spells = 0 Slots!'
                    : `Equipped Slots: ${slots.equippedUsed}/${slots.equippedMax} • Carried: ${slots.carriedUsed}/${slots.carriedMax}`}
                </span>
              );
            })()}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8, marginTop: 8 }}>
            {getHeroAllAbilities(hero).map((ab) => {
              const tier = getAbilitySpellTier(ab);
              const isMagic = isRollToCastAbility(ab);
              const equipped = isSpellEquipped(hero, ab);
              return (
                <div
                  key={ab.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 4,
                    background: isMagic && !equipped ? 'rgba(15, 20, 32, 0.42)' : 'rgba(15, 20, 32, 0.78)',
                    border: isMagic && !equipped ? '1px dashed rgba(148, 163, 184, 0.3)' : '1px solid rgba(146, 104, 199, 0.45)',
                    fontSize: '0.78rem',
                    opacity: isMagic && !equipped ? 0.78 : 1,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ color: '#f8fafc' }}>{ab.name}</strong>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ fontSize: '0.68rem', color: '#d8b4fe' }}>
                        {tier ? `T${tier}${tier > 1 ? ` (+${tier - 1} TN)` : ''}` : `${ab.stat} d${ab.effortDie}`}
                      </span>
                      {isMagic && canManage && onToggleEquipSpell && (
                        <button
                          type="button"
                          className="btn"
                          disabled={inCombat}
                          onClick={() => onToggleEquipSpell(hero.id, ab.id)}
                          style={{
                            padding: '1px 7px',
                            minHeight: 22,
                            fontSize: '0.66rem',
                            borderColor: equipped ? '#34d399' : '#b89348',
                            backgroundColor: equipped ? '#12382b' : '#261f12',
                            color: equipped ? '#a7f3d0' : '#fef08a',
                          }}
                          title={
                            inCombat
                              ? 'Swap Equipped/Carried spells outside combat (Town, Overland, or Camp)'
                              : equipped
                                ? 'Stow in Carried pack (frees 1 Equipped Slot)'
                                : 'Prepare in your 10 Equipped Slots'
                          }
                        >
                          {equipped ? 'Equipped' : 'Equip'}
                        </button>
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#cbd5e1', marginTop: 3 }}>{ab.description}</div>
                </div>
              );
            })}
          </div>
          {(() => {
            const upcoming = getUpcomingClassSpells(hero.classId, hero.level ?? 1);
            if (upcoming.length === 0) return null;
            return (
              <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: '0.74rem', color: '#cbd5e1' }}>
                <strong style={{ color: '#e3cea3' }}>Upcoming Level Unlocks:</strong>{' '}
                {upcoming.slice(0, 4).map((u) => `Lv${u.unlockLevel} ${u.name} (T${u.spellTier ?? 1})`).join(' • ')}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
