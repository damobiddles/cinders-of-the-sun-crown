import React, { useState } from 'react';
import {
  BLEAKMOOR_NPCS,
  type BleakmoorNpcId,
  type BleakmoorState,
  type Hero,
} from '@four-zones/shared';
import { getPortraitByKey } from '../assets/artMap.ts';
import { Coins, Compass, Shield, Sparkles, X } from 'lucide-react';

interface Props {
  npcId: BleakmoorNpcId;
  bleakmoor: BleakmoorState;
  heroes: Hero[];
  playerId: string | null;
  isHost: boolean;
  onBuyOffer: (heroId: string, offerId: string, onDone: (ok: boolean, message?: string) => void) => void;
  onRevealSites: () => void;
  onClose: () => void;
}

const STAGE_LABELS: Record<number, string> = {
  0: 'Unstarted — Seek Master Alden Grime',
  1: 'Act I — Clear the Cracked Witch-Pit',
  2: 'Act II — Shatter the Malkin Blood-Altar',
  3: 'Act III — Bind Mother Griselda in the Pendle Witch-Well',
  4: 'Complete — Mother Griselda Bound in Iron',
};

export const BleakmoorNpcModal: React.FC<Props> = ({
  npcId,
  bleakmoor,
  heroes,
  playerId,
  isHost,
  onBuyOffer,
  onRevealSites,
  onClose,
}) => {
  const npc = BLEAKMOOR_NPCS[npcId];
  const manageableHeroes = heroes.filter(
    (h) => h.ownerPlayerId === playerId || (isHost && h.isAiCompanion)
  );
  const selectable = manageableHeroes.length > 0 ? manageableHeroes : heroes;
  const [selectedHeroId, setSelectedHeroId] = useState<string>(selectable[0]?.id ?? '');
  const [buyingOfferId, setBuyingOfferId] = useState<string | null>(null);
  const [purchaseNotice, setPurchaseNotice] = useState<string | null>(null);
  const selectedHero = selectable.find((h) => h.id === selectedHeroId) ?? selectable[0] ?? null;
  const dialogue = npc.dialogueByStage[bleakmoor.storyStage] ?? npc.dialogueByStage[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={npc.name}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 82,
        background: 'rgba(6, 8, 12, 0.86)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="stone-panel"
        style={{
          maxWidth: 740,
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: 24,
          borderColor: `${npc.accentColor}88`,
          boxShadow: `0 0 42px ${npc.accentColor}26, 0 24px 64px rgba(0,0,0,0.85)`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <img
              src={getPortraitByKey(npc.portraitKey)}
              alt={npc.name}
              width={78}
              height={78}
              style={{
                width: 78,
                height: 78,
                borderRadius: 12,
                objectFit: 'cover',
                border: `2px solid ${npc.accentColor}`,
                boxShadow: '0 8px 20px rgba(0,0,0,0.6)',
                flexShrink: 0,
              }}
            />
            <div>
              <div style={{ fontSize: '0.72rem', color: npc.accentColor, textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>
                The Bleakmoor • {npc.locationName}
              </div>
              <h2 className="font-display" style={{ margin: '2px 0', color: 'var(--gold-bright)', fontSize: '1.35rem' }}>
                {npc.name}
              </h2>
              <div style={{ fontSize: '0.84rem', color: '#cbd5e1', fontStyle: 'italic', fontFamily: 'var(--font-serif)' }}>
                {npc.title}
              </div>
            </div>
          </div>
          <button type="button" className="btn" onClick={onClose}>
            <X size={15} /> Leave
          </button>
        </div>

        {/* Current 3-Act Story Tracker */}
        <div
          style={{
            padding: '8px 12px',
            borderRadius: 8,
            background: 'rgba(15, 20, 32, 0.78)',
            border: `1px solid ${npc.accentColor}44`,
            marginBottom: 14,
            fontSize: '0.78rem',
            color: '#fde68a',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <span>
            <Sparkles size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            <strong>Witch-Hunt Chronicle:</strong> {STAGE_LABELS[bleakmoor.storyStage]}
          </span>
          {npcId === 'morwenna_blackshoe' && (
            <button
              type="button"
              className="btn btn-gold"
              style={{ padding: '5px 10px', fontSize: '0.74rem' }}
              onClick={onRevealSites}
            >
              <Compass size={13} /> Mark Witch-Sites on Map
            </button>
          )}
        </div>

        {/* Atmospheric Folk-Horror Dialogue */}
        <blockquote
          style={{
            margin: '0 0 18px',
            padding: '14px 16px',
            borderLeft: `3px solid ${npc.accentColor}`,
            background: 'rgba(17, 20, 28, 0.72)',
            borderRadius: '0 10px 10px 0',
            fontFamily: 'var(--font-serif)',
            fontStyle: 'italic',
            fontSize: '1rem',
            lineHeight: 1.55,
            color: '#f8fafc',
          }}
        >
          “{dialogue}”
        </blockquote>

        {/* Hero Selector for Purchasing Witch-Hunter Gear */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginBottom: 6, fontWeight: 600 }}>
            <Shield size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Who is purchasing Witch-Hunter wares?
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {selectable.map((h) => (
              <button
                key={h.id}
                type="button"
                className={`btn ${selectedHero?.id === h.id ? 'btn-gold' : ''}`}
                style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                onClick={() => setSelectedHeroId(h.id)}
              >
                {h.name} ({h.gold ?? 0}g)
              </button>
            ))}
          </div>
        </div>

        {/* Instant Purchase Feedback Banner */}
        {purchaseNotice && (
          <div
            style={{
              marginBottom: 10,
              padding: '7px 12px',
              borderRadius: 4,
              backgroundColor: '#12382b',
              border: '1px solid #2d9970',
              color: '#d1fae5',
              fontSize: '0.8rem',
              fontWeight: 700,
            }}
          >
            ✓ {purchaseNotice}
          </div>
        )}

        {/* Shop Offers */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {npc.shopOffers.map((offer) => {
            const canAfford = (selectedHero?.gold ?? 0) >= offer.cost;
            const isBuying = buyingOfferId === offer.id;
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
                }}
              >
                <div>
                  <strong style={{ color: '#fef08a', fontSize: '0.92rem' }}>{offer.name}</strong>
                  <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 2 }}>
                    {offer.description}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-gold"
                  disabled={!selectedHero || !canAfford || buyingOfferId !== null}
                  style={{ whiteSpace: 'nowrap', padding: '7px 12px', fontSize: '0.8rem' }}
                  onClick={() => {
                    if (!selectedHero || buyingOfferId !== null) return;
                    setBuyingOfferId(offer.id);
                    onBuyOffer(selectedHero.id, offer.id, (ok, msg) => {
                      setBuyingOfferId(null);
                      if (ok) {
                        setPurchaseNotice(msg ?? `${selectedHero.name} bought ${offer.name}!`);
                      }
                    });
                  }}
                >
                  <Coins size={13} /> {isBuying ? 'Buying…' : `Buy (${offer.cost}g)`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
