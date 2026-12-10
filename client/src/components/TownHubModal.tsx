import React, { useState } from 'react';
import {
  AILMENT_META,
  BLUE_FEATHER_GHOSTS,
  SHOP_ITEMS,
  getSellValue,
  type BountyState,
  type GhostQuestState,
  type Hero,
  type SettlementNode,
} from '@four-zones/shared';
import { soundEngine } from '../audio/soundEngine.ts';
import {
  Beer,
  Coins,
  Dices,
  Ghost,
  HeartPulse,
  ScrollText,
  Shield,
  Sparkles,
  Store,
  Volume2,
  X,
} from 'lucide-react';

interface Props {
  settlement: SettlementNode | null;
  inCrookedRaven?: boolean;
  heroes: Hero[];
  defaultHeroId?: string;
  partyGold: number;
  quests: GhostQuestState[];
  bounties: BountyState[];
  onAction: (
    action: 'PUB_REST' | 'TEMPLE_HEAL' | 'SHRINE_CLEANSE' | 'TEMPLE_LIFT_CURSE' | 'BUY_ITEM',
    heroId?: string,
    itemId?: string
  ) => void;
  onPlayGhostDice: (ghostId: string, heroId: string, wager: number) => void;
  onAcceptQuest: (questId: string) => void;
  onTurnInQuest: (questId: string, heroId: string) => void;
  onAcceptBounty: (bountyId: string) => void;
  onTurnInBounty: (bountyId: string) => void;
  onBuyGhostRound: () => void;
  onSellItem: (heroId: string, backpackIndex: number) => void;
  onLeave: () => void;
}

type TownTab = 'PUB' | 'TEMPLE' | 'MERCHANT' | 'WIZARD';

export const TownHubModal: React.FC<Props> = ({
  settlement,
  inCrookedRaven = false,
  heroes,
  defaultHeroId,
  partyGold,
  quests,
  bounties,
  onAction,
  onPlayGhostDice,
  onAcceptQuest,
  onTurnInQuest,
  onAcceptBounty,
  onTurnInBounty,
  onBuyGhostRound,
  onSellItem,
  onLeave,
}) => {
  const [tab, setTab] = useState<TownTab>('PUB');
  const totalAilments = heroes.reduce((sum, h) => sum + (h.ailments?.length ?? 0), 0);
  const isHub = Boolean(settlement?.isHub);
  const [selectedHeroId, setSelectedHeroId] = useState<string>(defaultHeroId || (heroes[0]?.id ?? ''));
  const [activeGhostId, setActiveGhostId] = useState<string>(BLUE_FEATHER_GHOSTS[0].id);
  const [ghostQuote, setGhostQuote] = useState<string>(BLUE_FEATHER_GHOSTS[0].quotes[0]);

  const selectedHero = heroes.find((h) => h.id === selectedHeroId) ?? heroes[0];
  const activeGhost =
    BLUE_FEATHER_GHOSTS.find((g) => g.id === activeGhostId) ?? BLUE_FEATHER_GHOSTS[0];

  const handleTalkToGhost = (ghostId: string) => {
    const g = BLUE_FEATHER_GHOSTS.find((x) => x.id === ghostId);
    if (!g) return;
    setActiveGhostId(g.id);
    const q = g.quotes[Math.floor(Math.random() * g.quotes.length)];
    setGhostQuote(q);
    const clip = g.voiceClips[Math.floor(Math.random() * g.voiceClips.length)];
    soundEngine.playGhostVoice(clip);
  };

  const filteredItems = SHOP_ITEMS.filter((item) => {
    if (tab === 'MERCHANT') return item.category === 'WEAPON' || item.category === 'ARMOR' || item.category === 'POTION';
    if (tab === 'WIZARD') return item.category === 'SPELL' || item.category === 'TRINKET' || item.category === 'POTION';
    if (tab === 'TEMPLE') return item.category === 'PRAYER';
    return false;
  });

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 8, 12, 0.86)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 60,
        padding: 16,
      }}
    >
      <div className="stone-panel" style={{ maxWidth: 960, width: '100%', padding: 22, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: '0.72rem', color: inCrookedRaven ? '#7dd3fc' : 'var(--gold)', textTransform: 'uppercase', fontWeight: 700 }}>
              {inCrookedRaven ? 'Wild Forest-Lake Refuge' : isHub ? 'Grand Hub Town' : 'Regional Settlement'}
            </div>
            <h2 style={{ margin: 0, color: inCrookedRaven ? '#7dd3fc' : 'var(--gold-bright)' }}>
              {inCrookedRaven ? 'The Crooked Raven — Hidden Ghost Tavern' : settlement?.name ?? 'Settlement'}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {selectedHero && (
              <span
                className="badge"
                style={{
                  background: 'rgba(250,204,21,0.22)',
                  border: '1px solid rgba(250,204,21,0.45)',
                  color: '#fde047',
                  padding: '6px 12px',
                  fontSize: '0.82rem',
                }}
              >
                <Coins size={14} /> {selectedHero.name}: {selectedHero.gold ?? 0}g
              </span>
            )}
            <span
              className="badge"
              style={{
                background: 'rgba(148,163,184,0.16)',
                color: '#cbd5e1',
                padding: '6px 10px',
                fontSize: '0.78rem',
              }}
            >
              Party Total: {partyGold}g
            </span>
            <button className="btn" onClick={onLeave}>
              <X size={15} /> {inCrookedRaven ? 'Leave Tavern' : 'Leave Town'}
            </button>
          </div>
        </div>

        {/* Building Tabs (hidden inside The Crooked Raven) */}
        {!inCrookedRaven && settlement && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            <button className={`btn ${tab === 'PUB' ? 'btn-gold' : ''}`} onClick={() => setTab('PUB')}>
              <Beer size={15} />{' '}
              {settlement.isHub ? 'The Gilded Tankard' : 'Regional Tavern & Bounties'}
            </button>
            <button className={`btn ${tab === 'TEMPLE' ? 'btn-gold' : ''}`} onClick={() => setTab('TEMPLE')}>
              <HeartPulse size={15} /> Temple of the Dawn
            </button>
            <button className={`btn ${tab === 'MERCHANT' ? 'btn-gold' : ''}`} onClick={() => setTab('MERCHANT')}>
              <Store size={15} /> {settlement.isHub ? 'Ironwright Merchant' : 'Local Merchant'}
            </button>
            {settlement.isHub && (
              <button className={`btn ${tab === 'WIZARD' ? 'btn-gold' : ''}`} onClick={() => setTab('WIZARD')}>
                <Sparkles size={15} /> Hedge Wizard’s Shop
              </button>
            )}
          </div>
        )}

        {/* Hero Selector */}
        <div style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>Active Hero:</span>
          {heroes.map((h) => (
            <button
              key={h.id}
              className={`btn ${selectedHero?.id === h.id ? 'btn-gold' : ''}`}
              style={{ padding: '5px 10px', fontSize: '0.78rem' }}
              onClick={() => setSelectedHeroId(h.id)}
            >
              {h.name} ({h.classId} Lv{h.level}) — {h.hp}/{h.maxHp} HP • {h.gold ?? 0}g
            </button>
          ))}
        </div>

        {!inCrookedRaven && settlement && tab === 'PUB' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="parchment-card" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ maxWidth: 640 }}>
                <h3 style={{ margin: '0 0 4px' }}>
                  {isHub ? 'The Gilded Tankard (Alderhold)' : `${settlement.name} Tavern`}
                </h3>
                <div style={{ fontSize: '0.86rem', color: '#e2e8f0', fontFamily: 'var(--font-serif)', marginBottom: 6 }}>
                  {settlement.description}
                </div>
                <div style={{ fontSize: '0.88rem', color: '#fde68a', fontStyle: 'italic', fontFamily: 'var(--font-serif)' }}>
                  “{settlement.localStory}”
                </div>
              </div>
              <button
                className="btn btn-gold"
                disabled={partyGold < 15}
                onClick={() => onAction('PUB_REST')}
              >
                <Beer size={14} /> Sleep, Rest & Drink (15g — Full HP & Clear Effects)
              </button>
            </div>

            {settlement.hasShrine && (
              <div className="parchment-card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, borderColor: '#38bdf8' }}>
                <div>
                  <strong style={{ color: '#7dd3fc' }}>Regional Cleansing Shrine</strong>
                  <div style={{ fontSize: '0.8rem', color: '#e2e8f0' }}>
                    {totalAilments > 0
                      ? `Party has ${totalAilments} active Wild Ailment(s): ${heroes
                          .flatMap((h) => (h.ailments ?? []).map((a) => `${h.name}: ${AILMENT_META[a].label} (${AILMENT_META[a].penaltyText})`))
                          .join(', ')}`
                      : 'The basin shimmers with pure mountain water. Your party is free of Wild Ailments.'}
                  </div>
                </div>
                <button
                  className="btn btn-gold"
                  disabled={partyGold < 10 || totalAilments === 0}
                  onClick={() => onAction('SHRINE_CLEANSE')}
                >
                  <Sparkles size={14} /> Cleanse Wild Ailments (10g)
                </button>
              </div>
            )}

            <div className="stone-panel" style={{ padding: 14 }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--gold-bright)', marginBottom: 8 }}>
                <Shield size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Regional Bounty Board ({settlement.name})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {bounties
                  .filter(
                    (b) =>
                      b.settlementId === settlement.id ||
                      b.status === 'ACTIVE' ||
                      b.status === 'READY'
                  )
                  .map((b) => (
                    <div
                      key={b.id}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        background: '#11141c',
                        border: `1px solid ${b.status === 'READY' ? '#34d399' : 'var(--stone-border)'}`,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: '0.84rem', color: '#fef08a' }}>
                          {b.title} <span style={{ color: '#94a3b8', fontWeight: 500 }}>({b.settlementName})</span>
                        </strong>
                        <span className="badge" style={{ background: 'rgba(255,255,255,0.1)', color: b.status === 'COMPLETED' ? '#6ee7b7' : '#fde68a' }}>
                          {b.status === 'COMPLETED' ? 'Done ✓' : `${b.progress}/${b.goal}`}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#cbd5e1', margin: '3px 0 6px' }}>
                        {b.description} • Reward: {b.rewardGold}g, {b.rewardXp} XP
                      </div>
                      {b.status === 'AVAILABLE' && (
                        <button className="btn btn-gold" style={{ padding: '4px 10px', fontSize: '0.74rem' }} onClick={() => onAcceptBounty(b.id)}>
                          Accept Bounty
                        </button>
                      )}
                      {b.status === 'READY' && (
                        <button className="btn btn-gold" style={{ padding: '4px 10px', fontSize: '0.74rem' }} onClick={() => onTurnInBounty(b.id)}>
                          Claim Bounty (+{b.rewardGold}g, +{b.rewardXp} XP)
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {inCrookedRaven && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                position: 'relative',
                height: 165,
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid rgba(192, 132, 252, 0.4)',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.6)',
              }}
            >
              <img
                src="/assets/art/crooked-raven.webp"
                alt="The Crooked Raven"
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 42%' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(90deg, rgba(10,12,20,0.88) 0%, rgba(10,12,20,0.45) 55%, rgba(10,12,20,0.15) 100%)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  padding: '16px 22px',
                }}
              >
                <div className="font-display" style={{ fontSize: '1.35rem', color: '#e9d5ff', fontWeight: 800 }}>
                  Welcome to The Crooked Raven
                </div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '0.96rem', color: '#cbd5e1', maxWidth: 480, marginTop: 4 }}>
                  Violet lanterns flicker in the lakeside mist. Eight spectral Dawnwatch legends share tales, 2d6 dice, and forgotten quests inside.
                </div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: 14 }}>
            {/* Left: Spectral Patrons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="parchment-card" style={{ padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 6, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1rem' }}>Spectral Patrons</strong>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-gold" style={{ padding: '5px 9px', fontSize: '0.72rem' }} disabled={partyGold < 15} onClick={() => onAction('PUB_REST')}>
                      <Beer size={12} /> Sleep & Rest (15g, Full HP)
                    </button>
                    <button
                      className="btn"
                      style={{ padding: '5px 9px', fontSize: '0.72rem', borderColor: '#a78bfa' }}
                      disabled={partyGold < 15}
                      onClick={() => {
                        soundEngine.playVictory();
                        onBuyGhostRound();
                      }}
                    >
                      <Ghost size={12} /> Ghost Round (15g, +1 Coin All)
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                  {BLUE_FEATHER_GHOSTS.map((g) => {
                    const active = g.id === activeGhost.id;
                    const hasReady = quests.some((q) => q.ghostId === g.id && q.status === 'READY');
                    const hasAvail = quests.some((q) => q.ghostId === g.id && q.status === 'AVAILABLE');
                    return (
                      <button
                        key={g.id}
                        onClick={() => handleTalkToGhost(g.id)}
                        style={{
                          textAlign: 'left',
                          padding: '8px 9px',
                          borderRadius: 8,
                          border: active ? '2px solid #5b21b6' : '1px solid rgba(167, 139, 250, 0.28)',
                          background: active ? '#e9dff5' : 'rgba(22, 27, 42, 0.72)',
                          color: '#f8fafc',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 800, fontSize: '0.82rem' }}>
                          <span>{g.name}</span>
                          {hasReady ? (
                            <span style={{ color: '#15803d' }}>?</span>
                          ) : hasAvail ? (
                            <span style={{ color: '#b45309' }}>!</span>
                          ) : null}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#cbd5e1' }}>{g.title}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Active Ghost Dialogue, 2d6 Dice Table & Quests */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="parchment-card" style={{ padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#5b21b6', textTransform: 'uppercase' }}>
                      {activeGhost.title}
                    </div>
                    <h3 style={{ margin: '2px 0 4px' }}>{activeGhost.name}</h3>
                  </div>
                  <button
                    className="btn"
                    style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                    onClick={() => handleTalkToGhost(activeGhost.id)}
                  >
                    <Volume2 size={13} /> Speak
                  </button>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1', marginBottom: 8 }}>{activeGhost.bio}</div>
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 6,
                    background: 'rgba(91, 33, 182, 0.08)',
                    borderLeft: '3px solid #7c3aed',
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1rem',
                    fontStyle: 'italic',
                    marginBottom: 12,
                  }}
                >
                  {ghostQuote}
                </div>

                {/* Tavern Dice Mini-Game */}
                <div style={{ borderTop: '1px solid #c4af89', paddingTop: 10 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#fde68a', marginBottom: 6 }}>
                    <Dices size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    Ghostly 2d6 Tavern Dice (Roll higher than {activeGhost.name}!)
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      className="btn btn-gold"
                      style={{ flex: 1 }}
                      disabled={partyGold < 10 || !selectedHero}
                      onClick={() => {
                        soundEngine.playDiceRoll();
                        onPlayGhostDice(activeGhost.id, selectedHero.id, 10);
                      }}
                    >
                      Wager 10g
                    </button>
                    <button
                      className="btn btn-gold"
                      style={{ flex: 1 }}
                      disabled={partyGold < 25 || !selectedHero}
                      onClick={() => {
                        soundEngine.playDiceRoll();
                        onPlayGhostDice(activeGhost.id, selectedHero.id, 25);
                      }}
                    >
                      Wager 25g
                    </button>
                  </div>
                </div>
              </div>

              {/* Ghost Fetch & Bounty Quests */}
              <div className="stone-panel" style={{ padding: 12 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gold-bright)', marginBottom: 8 }}>
                  <ScrollText size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  The Crooked Raven Quest Board
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
                  {quests.map((q) => {
                    const giver = BLUE_FEATHER_GHOSTS.find((g) => g.id === q.ghostId);
                    return (
                      <div
                        key={q.id}
                        style={{
                          padding: 10,
                          borderRadius: 8,
                          background: '#11141c',
                          border: `1px solid ${q.status === 'READY' ? '#34d399' : 'var(--stone-border)'}`,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: '0.84rem', color: '#fef08a' }}>
                            {q.title} <span style={{ color: '#94a3b8', fontWeight: 500 }}>({giver?.name})</span>
                          </strong>
                          <span className="badge" style={{ background: 'rgba(255,255,255,0.1)', color: q.status === 'COMPLETED' ? '#6ee7b7' : '#fde68a' }}>
                            {q.status === 'COMPLETED' ? 'Done ✓' : `${q.progress}/${q.goal}`}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#cbd5e1', margin: '4px 0 6px' }}>
                          {q.description} • Reward: {q.rewardGold}g, {q.rewardXp} XP{q.rewardLoot ? `, ${q.rewardLoot.name}` : ''}
                        </div>
                        {q.status === 'AVAILABLE' && (
                          <button className="btn btn-gold" style={{ padding: '4px 10px', fontSize: '0.74rem' }} onClick={() => onAcceptQuest(q.id)}>
                            Accept Quest
                          </button>
                        )}
                        {q.status === 'READY' && selectedHero && (
                          <button className="btn btn-gold" style={{ padding: '4px 10px', fontSize: '0.74rem' }} onClick={() => onTurnInQuest(q.id, selectedHero.id)}>
                            Turn In to {giver?.name} (Give Loot to {selectedHero.name})
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Regional Tavern Bounty Board */}
              <div className="stone-panel" style={{ padding: 12 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gold-bright)', marginBottom: 8 }}>
                  <Shield size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Tavern Bounty Board ({settlement?.name ?? 'The Crooked Raven'})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
                  {bounties
                    .filter(
                      (b) =>
                        (settlement && b.settlementId === settlement.id) ||
                        b.status === 'ACTIVE' ||
                        b.status === 'READY'
                    )
                    .map((b) => (
                      <div
                        key={b.id}
                        style={{
                          padding: 9,
                          borderRadius: 8,
                          background: '#11141c',
                          border: `1px solid ${b.status === 'READY' ? '#34d399' : 'var(--stone-border)'}`,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: '0.82rem', color: '#fef08a' }}>
                            {b.title} <span style={{ color: '#94a3b8', fontWeight: 500 }}>({b.settlementName})</span>
                          </strong>
                          <span className="badge" style={{ background: 'rgba(255,255,255,0.1)', color: b.status === 'COMPLETED' ? '#6ee7b7' : '#fde68a' }}>
                            {b.status === 'COMPLETED' ? 'Done ✓' : `${b.progress}/${b.goal}`}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#cbd5e1', margin: '3px 0 6px' }}>
                          {b.description} • Reward: {b.rewardGold}g, {b.rewardXp} XP
                        </div>
                        {b.status === 'AVAILABLE' && (
                          <button className="btn btn-gold" style={{ padding: '4px 10px', fontSize: '0.72rem' }} onClick={() => onAcceptBounty(b.id)}>
                            Accept Bounty
                          </button>
                        )}
                        {b.status === 'READY' && (
                          <button className="btn btn-gold" style={{ padding: '4px 10px', fontSize: '0.72rem' }} onClick={() => onTurnInBounty(b.id)}>
                            Claim Bounty (+{b.rewardGold}g, +{b.rewardXp} XP)
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
          </div>
        )}

        {!inCrookedRaven && tab === 'TEMPLE' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="parchment-card" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <strong>Dawn-Priest Healing, Revival & Cleansing</strong>
                <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
                  Restores every hero in the party to Full HP, cures Dying, and cleanses all Wild Ailments{totalAilments > 0 ? ` (${totalAilments} active)` : ''}.
                </div>
              </div>
              <button className="btn btn-gold" disabled={partyGold < 20} onClick={() => onAction('TEMPLE_HEAL')}>
                <HeartPulse size={15} /> Full Party Heal (20g)
              </button>
            </div>

            {heroes.some((h) => Boolean(h.darkCurse)) && (
              <div className="parchment-card" style={{ padding: 16, borderColor: 'rgba(248, 113, 113, 0.5)' }}>
                <strong style={{ color: '#fca5a5' }}>Dawn-Temple Exorcism — Lift Dark Curse (20g)</strong>
                <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginBottom: 10 }}>
                  Purify a Werewolf or Vampire bite before transformation — or lift a full transformation if you wish to return to mortal form.
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {heroes
                    .filter((h) => Boolean(h.darkCurse))
                    .map((h) => {
                      const c = h.darkCurse!;
                      const icon = c.kind === 'WEREWOLF' ? '🐺' : '🦇';
                      const label =
                        c.stage === 'BITTEN'
                          ? `${icon} Cure ${h.name}'s Bite (${c.hexesLeft} hexes left) — 20g`
                          : `${icon} Lift ${h.name}'s ${c.kind === 'WEREWOLF' ? 'Werewolf' : 'Vampire'} Curse — 20g`;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          className="btn btn-gold"
                          disabled={partyGold < 20}
                          onClick={() => onAction('TEMPLE_LIFT_CURSE', h.id)}
                        >
                          {label}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
              {filteredItems.map((item) => (
                <div key={item.id} className="parchment-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 800 }}>{item.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 3 }}>{item.description}</div>
                  </div>
                  <button
                    className="btn btn-gold"
                    disabled={(selectedHero?.gold ?? 0) < item.cost || !selectedHero}
                    onClick={() => onAction('BUY_ITEM', selectedHero?.id, item.id)}
                  >
                    Learn ({item.cost}g)
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {!inCrookedRaven && (tab === 'MERCHANT' || tab === 'WIZARD') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
              {filteredItems.map((item) => (
                <div key={item.id} className="parchment-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.92rem' }}>{item.name}</strong>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#fde68a' }}>
                        Lv{item.minLevel}+
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 4 }}>{item.description}</div>
                  </div>
                  <button
                    className="btn btn-gold"
                    disabled={(selectedHero?.gold ?? 0) < item.cost || !selectedHero}
                    onClick={() => onAction('BUY_ITEM', selectedHero?.id, item.id)}
                  >
                    <Shield size={14} /> Buy ({item.cost}g)
                  </button>
                </div>
              ))}
            </div>

            {selectedHero && (selectedHero.backpack?.length ?? 0) > 0 && (
              <div className="stone-panel" style={{ padding: 14 }}>
                <strong style={{ color: 'var(--gold-bright)', fontSize: '0.9rem' }}>
                  Sell from {selectedHero.name}'s Backpack
                </strong>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8, marginTop: 8 }}>
                  {(selectedHero.backpack ?? []).map((item, idx) => (
                    <div key={`${item.id}_${idx}`} style={{ padding: 8, borderRadius: 8, background: '#11141c', border: '1px solid var(--stone-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div style={{ fontSize: '0.78rem' }}>
                        <strong>{item.name}</strong>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{item.description}</div>
                      </div>
                      <button
                        className="btn btn-gold"
                        style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                        onClick={() => onSellItem(selectedHero.id, idx)}
                      >
                        +{getSellValue(item.id)}g
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
