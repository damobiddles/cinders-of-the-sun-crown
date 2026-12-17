import React, { useEffect, useState } from 'react';
import type { Hero, OverlandEventState, PartyVoteState, PlayerSession } from '@four-zones/shared';
import { ArrowRight, BookOpen, Coins, Compass, Crown, Dices, Moon, Sparkles, Store, Swords } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine.ts';

interface Props {
  event: OverlandEventState;
  heroes: Hero[];
  defaultHeroId?: string;
  partyGold: number;
  players?: PlayerSession[];
  activeVote?: PartyVoteState | null;
  isLeader?: boolean;
  onChoose: (choiceId: string) => void;
  onLeaderForceVote?: (optionId: string) => void;
  onBuyOffer: (offerId: string, heroId: string, onSuccess?: () => void) => void;
  onDismiss: () => void;
}

export const OverlandEventModal: React.FC<Props> = ({
  event,
  heroes,
  defaultHeroId,
  partyGold,
  players = [],
  activeVote,
  isLeader = false,
  onChoose,
  onLeaderForceVote,
  onBuyOffer,
  onDismiss,
}) => {
  const [selectedHeroId, setSelectedHeroId] = useState<string>(defaultHeroId || (heroes[0]?.id ?? ''));
  const [purchaseNotice, setPurchaseNotice] = useState<string | null>(null);
  const [treasureFace, setTreasureFace] = useState<number>(20);
  const [treasureRevealed, setTreasureRevealed] = useState<boolean>(false);
  const selectedHero = heroes.find((h) => h.id === selectedHeroId) ?? heroes[0];

  // Dramatic upbeat d20 Wilderness Treasure Roll animation (never uses death music!)
  useEffect(() => {
    const tr = event.treasureRoll;
    if (!tr) {
      setTreasureRevealed(false);
      return;
    }
    setTreasureRevealed(false);
    soundEngine.playDiceRoll();
    const delays = [50, 65, 85, 110, 150, 210, 290];
    const timers: ReturnType<typeof setTimeout>[] = [];
    let elapsed = 0;
    delays.forEach((d) => {
      elapsed += d;
      timers.push(
        setTimeout(() => {
          setTreasureFace((prev) => {
            let next = 1 + Math.floor(Math.random() * 20);
            if (next === prev) next = (next % 20) + 1;
            return next;
          });
        }, elapsed)
      );
    });
    timers.push(
      setTimeout(() => {
        setTreasureFace(tr.roll);
        setTreasureRevealed(true);
        if (tr.rarity === 'GOLD') soundEngine.playChoir();
        else soundEngine.playEquip();
      }, elapsed + 260)
    );
    return () => timers.forEach(clearTimeout);
  }, [event.id, event.treasureRoll?.itemName, event.treasureRoll?.roll]);

  const Icon =
    event.kind === 'MERCHANT'
      ? Store
      : event.kind === 'LANDMARK'
        ? Compass
        : event.kind === 'JACKPOT'
          ? Crown
          : event.kind === 'OMEN'
            ? Moon
            : event.kind === 'STORY'
              ? BookOpen
              : Sparkles;

  return (
    <div className="duel-clash-backdrop" role="dialog" aria-modal="true" aria-label={event.title}>
      <div
        className="stone-panel duel-clash-stage"
        style={{
          maxWidth: 680,
          width: '94vw',
          border:
            event.kind === 'LANDMARK' || event.kind === 'JACKPOT'
              ? '2px solid #facc15'
              : event.kind === 'MERCHANT'
                ? '2px solid #34d399'
                : event.kind === 'OMEN'
                  ? '2px solid #a855f7'
                  : '2px solid rgba(196, 181, 253, 0.55)',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          <span
            className="badge"
            style={{
              background: 'rgba(250, 204, 21, 0.16)',
              border: '1px solid rgba(250, 204, 21, 0.4)',
              color: '#fde68a',
            }}
          >
            <Icon size={12} /> {event.subtitle}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span
              className="badge"
              style={{
                background: 'rgba(250, 204, 21, 0.16)',
                border: '1px solid rgba(250, 204, 21, 0.42)',
                color: '#fde68a',
                fontWeight: 700,
              }}
            >
              <Coins size={12} /> Party Gold: {partyGold}g
            </span>
            {event.d100Roll !== undefined && (
              <span
                className="badge"
                style={{ background: 'rgba(15, 23, 42, 0.78)', border: '1px solid rgba(255,255,255,0.18)', color: '#c4b5fd' }}
              >
                d100 = {event.d100Roll}
              </span>
            )}
          </div>
        </div>

        {/* Always-visible compact Party HP & Ailment Strip */}
        {event.kind !== 'MERCHANT' && heroes.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 6,
              marginBottom: 12,
              padding: '6px 10px',
              borderRadius: 8,
              background: 'rgba(11, 14, 24, 0.72)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              fontSize: '0.74rem',
            }}
          >
            {heroes.map((h) => (
              <span
                key={h.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  color: h.hp <= Math.ceil(h.maxHp * 0.45) ? '#fca5a5' : '#cbd5e1',
                }}
              >
                <strong style={{ color: '#f8fafc' }}>{h.name}</strong> {h.hp}/{h.maxHp} HP
                {(h.ailments?.length ?? 0) > 0 && (
                  <span style={{ color: '#f87171', fontWeight: 700 }}>• Sick</span>
                )}
              </span>
            ))}
          </div>
        )}

        <h2 className="font-display" style={{ margin: '0 0 10px', fontSize: '1.5rem', color: '#fef08a' }}>
          {event.title}
        </h2>

        <p
          style={{
            margin: '0 0 16px',
            fontFamily: 'var(--font-serif)',
            fontStyle: 'italic',
            fontSize: 'var(--text-base)',
            lineHeight: 1.55,
            color: '#e2e8f0',
          }}
        >
          {event.prose}
        </p>

        {/* Live d20 Skill-Check Roll Readout */}
        {event.rollResult && (
          <div
            style={{
              marginBottom: 12,
              padding: '10px 14px',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
              background: event.rollResult.success
                ? 'rgba(16, 185, 129, 0.16)'
                : 'rgba(239, 68, 68, 0.18)',
              border: event.rollResult.success
                ? '1px solid rgba(52, 211, 153, 0.55)'
                : '1px solid rgba(248, 113, 113, 0.55)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#f8fafc', fontSize: 'var(--text-sm)' }}>
              <Dices size={16} color={event.rollResult.success ? '#34d399' : '#f87171'} />
              {event.rollResult.heroName} ({event.rollResult.stat}): d20 ({event.rollResult.roll}) + {event.rollResult.bonus} ={' '}
              <strong style={{ color: '#fef08a' }}>{event.rollResult.total}</strong> vs TN {event.rollResult.targetNumber}
            </span>
            <span
              className="badge"
              style={{
                background: event.rollResult.success ? '#059669' : '#dc2626',
                color: '#fff',
                fontWeight: 800,
              }}
            >
              {event.rollResult.success ? '✓ SUCCESS' : '✕ FAILED'}
            </span>
          </div>
        )}

        {/* Dramatic d20 Wilderness Treasure Roll Stage (upbeat treasure SFX, never death music) */}
        {event.treasureRoll && (
          <div
            style={{
              marginBottom: 14,
              padding: '12px 16px',
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              flexWrap: 'wrap',
              background: '#110f19',
              border:
                treasureRevealed && event.treasureRoll.rarity === 'GOLD'
                  ? '2px solid #e3cea3'
                  : treasureRevealed && event.treasureRoll.rarity === 'PURPLE'
                    ? '2px solid #c29ee8'
                    : '1px solid #4a3d2b',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 4,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#1c1529',
                  border: '1.5px solid #b89348',
                  color: '#e3cea3',
                  fontWeight: 800,
                }}
              >
                <span className="font-display" style={{ fontSize: '1.35rem', lineHeight: 1 }}>
                  {treasureFace}
                </span>
                <span style={{ fontSize: '0.58rem', letterSpacing: '0.1em' }}>d20 LOOT</span>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#c4a35a', fontWeight: 700 }}>
                  {treasureRevealed ? 'Wilderness Treasure Revealed!' : 'Rolling Wilderness Treasure Chest…'}
                </div>
                <div style={{ fontWeight: 700, color: '#f0e7d8', fontSize: '0.94rem', marginTop: 2 }}>
                  {treasureRevealed
                    ? `${event.treasureRoll.itemName} (${event.treasureRoll.rarity}) → ${event.treasureRoll.recipientName}`
                    : '1–8 White • 9–14 Green • 15–18 Blue • 19 Purple • 20 Gold!'}
                </div>
              </div>
            </div>
            {treasureRevealed && (
              <span
                className="badge"
                style={{
                  background:
                    event.treasureRoll.rarity === 'GOLD'
                      ? '#8c6222'
                      : event.treasureRoll.rarity === 'PURPLE'
                        ? '#462768'
                        : event.treasureRoll.rarity === 'BLUE'
                          ? '#1e3a5f'
                          : event.treasureRoll.rarity === 'GREEN'
                            ? '#184735'
                            : '#2b2836',
                  border: '1px solid #b89348',
                  color: '#fff',
                }}
              >
                {event.treasureRoll.rarity === 'GOLD' ? '✦ NAT 20 LEGENDARY' : event.treasureRoll.rarity}
              </span>
            )}
          </div>
        )}

        {/* Outcome Box (when resolved) */}
        {event.outcomeText && (
          <div
            style={{
              marginBottom: 16,
              padding: '12px 14px',
              borderRadius: 10,
              background: event.rollResult && !event.rollResult.success
                ? 'rgba(239, 68, 68, 0.14)'
                : 'rgba(16, 185, 129, 0.14)',
              border: event.rollResult && !event.rollResult.success
                ? '1px solid rgba(248, 113, 113, 0.45)'
                : '1px solid rgba(52, 211, 153, 0.45)',
              color: event.rollResult && !event.rollResult.success ? '#fecaca' : '#a7f3d0',
              fontSize: 'var(--text-sm)',
              fontWeight: 600,
            }}
          >
            ✦ {event.outcomeText}
          </div>
        )}

        {/* Story / Dilemma / Jackpot Choices */}
        {!event.resolved && event.choices && event.choices.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 8 }}>
            {event.choices.map((c) => {
              const goldCost =
                c.id === 'tip' || c.id === 'tip_map' || c.id === 'offer' || c.id === 'gamble_bone_dice' ? 10 : 0;
              const cannotAfford = goldCost > 0 && partyGold < goldCost;
              const voters =
                activeVote?.kind === 'OVERLAND_EVENT_CHOICE'
                  ? Object.entries(activeVote.votesByPlayerId)
                      .filter(([, opt]) => opt === c.id)
                      .map(([pid]) => players.find((p) => p.playerId === pid)?.name ?? 'Player')
                  : [];
              return (
                <div key={c.id} style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
                  <button
                    type="button"
                    className="btn"
                    disabled={cannotAfford}
                    style={{
                      flex: 1,
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      textAlign: 'left',
                      gap: 12,
                      borderColor: voters.length > 0 ? 'var(--gold-bright)' : c.statCheck ? 'rgba(167, 139, 250, 0.55)' : undefined,
                    }}
                    onClick={() => onChoose(c.id)}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, color: '#f8fafc' }}>{c.label}</span>
                        {cannotAfford && (
                          <span
                            className="badge"
                            style={{
                              background: 'rgba(239, 68, 68, 0.2)',
                              border: '1px solid rgba(248, 113, 113, 0.45)',
                              color: '#fca5a5',
                              fontSize: '0.68rem',
                              padding: '1px 7px',
                            }}
                          >
                            Need {goldCost}g (Have {partyGold}g)
                          </span>
                        )}
                        {c.statCheck && (
                          <span
                            className="badge"
                            style={{
                              background: 'rgba(139, 92, 246, 0.24)',
                              border: '1px solid rgba(196, 181, 253, 0.45)',
                              color: '#ddd6fe',
                              fontSize: '0.68rem',
                              padding: '1px 7px',
                            }}
                          >
                            <Dices size={10} /> {c.statCheck} TN {c.targetNumber ?? 12}
                          </span>
                        )}
                        {c.riskCombat && (
                          <span
                            className="badge"
                            style={{
                              background: 'rgba(239, 68, 68, 0.2)',
                              border: '1px solid rgba(248, 113, 113, 0.45)',
                              color: '#fca5a5',
                              fontSize: '0.66rem',
                              padding: '1px 6px',
                            }}
                          >
                            <Swords size={10} /> Risk: Fight
                          </span>
                        )}
                      </div>
                      {voters.length > 0 && (
                        <div style={{ fontSize: 'var(--text-xs)', color: '#fde047', marginTop: 3 }}>
                          Votes ({voters.length}): {voters.join(', ')}
                        </div>
                      )}
                    </div>
                    <span style={{ fontSize: 'var(--text-xs)', color: '#fde68a', textAlign: 'right' }}>{c.hint}</span>
                  </button>
                  {isLeader && activeVote?.kind === 'OVERLAND_EVENT_CHOICE' && onLeaderForceVote && (
                    <button
                      type="button"
                      className="btn btn-gold"
                      disabled={cannotAfford}
                      style={{ padding: '0 12px', fontSize: 'var(--text-xs)' }}
                      onClick={() => onLeaderForceVote(c.id)}
                      title="Party Leader: Lock in this choice now"
                    >
                      <Crown size={13} /> Lock In
                    </button>
                  )}
                </div>
              );
            })}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
              <button
                type="button"
                className="btn"
                style={{ padding: '5px 12px', fontSize: 'var(--text-xs)', color: '#cbd5e1' }}
                onClick={onDismiss}
              >
                Step Past &amp; Continue
              </button>
            </div>
          </div>
        )}

        {/* Travelling Merchant Stock */}
        {event.kind === 'MERCHANT' && event.merchantOffers && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1' }}>Buyer:</span>
                {heroes.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    className={`btn ${selectedHero?.id === h.id ? 'btn-gold' : ''}`}
                    style={{ padding: '4px 10px', fontSize: 'var(--text-xs)' }}
                    onClick={() => setSelectedHeroId(h.id)}
                  >
                    {h.name} ({h.gold ?? 0}g)
                  </button>
                ))}
              </div>
              <span className="badge" style={{ background: 'rgba(250,204,21,0.18)', color: '#fde047', padding: '5px 10px' }}>
                <Coins size={13} /> {selectedHero?.name ?? 'Hero'}: {selectedHero?.gold ?? 0}g (Party {partyGold}g)
              </span>
            </div>

            {purchaseNotice && (
              <div
                style={{
                  marginBottom: 10,
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: 'rgba(16, 185, 129, 0.16)',
                  border: '1px solid rgba(52, 211, 153, 0.5)',
                  color: '#6ee7b7',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 700,
                }}
              >
                {purchaseNotice}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {event.merchantOffers.map((offer) => {
                const kindBadge =
                  offer.kind === 'POTION'
                    ? 'Backpack Potion (Combat / Anytime)'
                    : offer.kind === 'TREASURE_MAP'
                      ? 'Marks Map ✕'
                      : 'Gear Card (Auto-Equips Weapons)';
                return (
                <div
                  key={offer.id}
                  className="parchment-card"
                  style={{
                    padding: '10px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    opacity: offer.sold ? 0.5 : 1,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 'var(--text-sm)', color: '#f8fafc' }}>{offer.name}</strong>
                      <span
                        className="badge"
                        style={{
                          background: 'rgba(250, 204, 21, 0.14)',
                          color: '#fde68a',
                          fontSize: '0.64rem',
                          padding: '1px 7px',
                        }}
                      >
                        {kindBadge}
                      </span>
                    </div>
                    <div style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1', marginTop: 2 }}>
                      {offer.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-gold"
                    disabled={offer.sold || (selectedHero?.gold ?? 0) < offer.cost || !selectedHero}
                    style={{ whiteSpace: 'nowrap' }}
                    onClick={() => {
                      if (!selectedHero) return;
                      const note =
                        offer.kind === 'POTION'
                          ? `✓ ${selectedHero.name} stowed ${offer.name} in their Potions & Tonics pouch (${Math.min(5, (selectedHero.potions?.length ?? 0) + 1)}/5) — open ${selectedHero.name}'s Gear & Trade sheet or drink in combat!`
                          : offer.kind === 'TREASURE_MAP'
                            ? `✓ ${selectedHero.name} bought ${offer.name} — look for the glowing ✕ on your Overland Map!`
                            : `✓ ${selectedHero.name} bought ${offer.name} — auto-equipped if a slot was open, otherwise placed in ${selectedHero.name}'s Backpack (check Gear & Trade)!`;
                      onBuyOffer(offer.id, selectedHero.id, () => setPurchaseNotice(note));
                    }}
                  >
                    {offer.sold ? 'Sold ✓' : `Buy (${offer.cost}g)`}
                  </button>
                </div>
                );
              })}
            </div>
          </div>
        )}

        {(event.resolved || event.kind === 'MERCHANT') && (
          <button
            type="button"
            className="btn btn-gold"
            style={{ width: '100%', padding: '11px 18px', fontSize: 'var(--text-base)' }}
            onClick={onDismiss}
          >
            Continue Journey <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
};
