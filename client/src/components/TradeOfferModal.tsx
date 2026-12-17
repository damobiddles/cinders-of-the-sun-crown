import React from 'react';
import { RARITY_META, type Hero, type PendingTradeState } from '@four-zones/shared';
import { ArrowRightLeft, Check, Coins, X } from 'lucide-react';

interface Props {
  trade: PendingTradeState;
  heroes: Hero[];
  playerId: string;
  onUpdateOffer: (gold: number, backpackIndices: number[], equippedIndices: number[]) => void;
  onToggleAccept: () => void;
  onCancel: () => void;
}

export const TradeOfferModal: React.FC<Props> = ({
  trade,
  heroes,
  playerId,
  onUpdateOffer,
  onToggleAccept,
  onCancel,
}) => {
  const isFrom = trade.from.playerId === playerId;
  const isTo = trade.to.playerId === playerId;
  if (!isFrom && !isTo) return null;

  const mySide = isFrom ? trade.from : trade.to;
  const theirSide = isFrom ? trade.to : trade.from;

  const myHero = heroes.find((h) => h.id === mySide.heroId);
  const theirHero = heroes.find((h) => h.id === theirSide.heroId);
  if (!myHero || !theirHero) return null;

  const myEqIndices = mySide.equippedIndices ?? [];
  const theirEqIndices = theirSide.equippedIndices ?? [];

  const toggleIndex = (idx: number) => {
    const next = mySide.backpackIndices.includes(idx)
      ? mySide.backpackIndices.filter((i) => i !== idx)
      : [...mySide.backpackIndices, idx];
    onUpdateOffer(mySide.gold, next, myEqIndices);
  };

  const toggleEquippedIndex = (idx: number) => {
    const next = myEqIndices.includes(idx)
      ? myEqIndices.filter((i) => i !== idx)
      : [...myEqIndices, idx];
    onUpdateOffer(mySide.gold, mySide.backpackIndices, next);
  };

  return (
    <div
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
      <div
        className="stone-panel"
        style={{
          maxWidth: 740,
          width: '100%',
          padding: 22,
          borderColor: 'rgba(250, 204, 21, 0.5)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--gold-bright)' }}>
            <ArrowRightLeft size={18} />
            <h2 className="font-display" style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
              Party Trade: {myHero.name} ↔ {theirHero.name}
            </h2>
          </div>
          <button type="button" className="btn" onClick={onCancel}>
            <X size={14} /> Cancel
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* Your Side */}
          <div
            style={{
              padding: 14,
              borderRadius: 10,
              background: 'rgba(255, 255, 255, 0.04)',
              border: mySide.accepted ? '1.5px solid #34d399' : '1px solid var(--stone-border)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <strong style={{ color: '#fef08a' }}>Your Offer ({myHero.name})</strong>
              <span style={{ fontSize: 'var(--text-xs)', color: '#fde047' }}>
                <Coins size={11} style={{ verticalAlign: 'middle' }} /> {myHero.gold ?? 0}g available
              </span>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, fontSize: 'var(--text-xs)' }}>
              <span>Offer Gold:</span>
              <input
                type="number"
                min={0}
                max={myHero.gold ?? 0}
                value={mySide.gold}
                onChange={(e) => onUpdateOffer(Math.max(0, Number(e.target.value) || 0), mySide.backpackIndices, myEqIndices)}
                style={{
                  width: 80,
                  background: '#11141c',
                  color: '#fde047',
                  border: '1px solid var(--stone-border)',
                  borderRadius: 6,
                  padding: '4px 8px',
                }}
              />
            </label>

            <div style={{ fontSize: 'var(--text-xs)', color: '#94a3b8', marginBottom: 6 }}>
              Select Equipped or Backpack Items to Trade:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
              {(myHero.loot ?? []).length === 0 && (myHero.backpack ?? []).length === 0 && (
                <div style={{ fontSize: 'var(--text-xs)', color: '#64748b', fontStyle: 'italic' }}>
                  No items available to trade.
                </div>
              )}
              {(myHero.loot ?? []).map((item, idx) => {
                const selected = myEqIndices.includes(idx);
                const rMeta = RARITY_META[item.rarity ?? 'WHITE'];
                return (
                  <button
                    key={`eq_${item.id}_${idx}`}
                    type="button"
                    className="btn"
                    onClick={() => toggleEquippedIndex(idx)}
                    style={{
                      justifyContent: 'space-between',
                      padding: '6px 10px',
                      fontSize: 'var(--text-xs)',
                      borderColor: selected ? '#facc15' : rMeta.border,
                      background: selected ? 'rgba(250, 204, 21, 0.16)' : 'rgba(17, 20, 28, 0.8)',
                    }}
                  >
                    <span style={{ color: rMeta.color, fontWeight: 700 }}>
                      {item.name} <span style={{ color: '#94a3b8', fontWeight: 500 }}>[Equipped]</span>
                    </span>
                    <span>{selected ? '✓ Offered' : 'Add'}</span>
                  </button>
                );
              })}
              {(myHero.backpack ?? []).map((item, idx) => {
                const selected = mySide.backpackIndices.includes(idx);
                const rMeta = RARITY_META[item.rarity ?? 'WHITE'];
                return (
                  <button
                    key={`${item.id}_${idx}`}
                    type="button"
                    className="btn"
                    onClick={() => toggleIndex(idx)}
                    style={{
                      justifyContent: 'space-between',
                      padding: '6px 10px',
                      fontSize: 'var(--text-xs)',
                      borderColor: selected ? '#facc15' : rMeta.border,
                      background: selected ? 'rgba(250, 204, 21, 0.16)' : 'rgba(17, 20, 28, 0.8)',
                    }}
                  >
                    <span style={{ color: rMeta.color, fontWeight: 700 }}>{item.name}</span>
                    <span>{selected ? '✓ Offered' : 'Add'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Partner Side */}
          <div
            style={{
              padding: 14,
              borderRadius: 10,
              background: 'rgba(255, 255, 255, 0.04)',
              border: theirSide.accepted ? '1.5px solid #34d399' : '1px solid var(--stone-border)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <strong style={{ color: '#c4b5fd' }}>{theirHero.name}’s Offer</strong>
              <span style={{ fontSize: 'var(--text-xs)', color: theirSide.accepted ? '#6ee7b7' : '#94a3b8' }}>
                {theirSide.accepted ? '✓ Locked In' : 'Choosing…'}
              </span>
            </div>

            <div style={{ marginBottom: 10, fontSize: 'var(--text-sm)', color: '#fde047', fontWeight: 700 }}>
              <Coins size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              {theirSide.gold}g offered
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
              {theirSide.backpackIndices.length === 0 && theirEqIndices.length === 0 && (
                <div style={{ fontSize: 'var(--text-xs)', color: '#64748b', fontStyle: 'italic' }}>
                  No items offered yet.
                </div>
              )}
              {theirEqIndices.map((idx) => {
                const item = theirHero.loot?.[idx];
                if (!item) return null;
                const rMeta = RARITY_META[item.rarity ?? 'WHITE'];
                return (
                  <div
                    key={`teq_${item.id}_${idx}`}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: `1px solid ${rMeta.border}`,
                      background: 'rgba(17, 20, 28, 0.8)',
                      fontSize: 'var(--text-xs)',
                    }}
                  >
                    <div style={{ color: rMeta.color, fontWeight: 700 }}>
                      {item.name} <span style={{ color: '#94a3b8', fontWeight: 500 }}>[Equipped]</span>
                    </div>
                    <div style={{ color: '#94a3b8' }}>{item.description}</div>
                  </div>
                );
              })}
              {theirSide.backpackIndices.map((idx) => {
                const item = theirHero.backpack?.[idx];
                if (!item) return null;
                const rMeta = RARITY_META[item.rarity ?? 'WHITE'];
                return (
                  <div
                    key={`${item.id}_${idx}`}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: `1px solid ${rMeta.border}`,
                      background: 'rgba(17, 20, 28, 0.8)',
                      fontSize: 'var(--text-xs)',
                    }}
                  >
                    <div style={{ color: rMeta.color, fontWeight: 700 }}>{item.name}</div>
                    <div style={{ color: '#94a3b8' }}>{item.description}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn" onClick={onCancel}>
            Cancel Trade
          </button>
          <button
            type="button"
            className={`btn ${mySide.accepted ? '' : 'btn-gold'}`}
            style={mySide.accepted ? { borderColor: '#34d399', color: '#6ee7b7' } : undefined}
            onClick={onToggleAccept}
          >
            <Check size={14} /> {mySide.accepted ? 'Accepted (Waiting for Partner…)' : 'Accept Trade'}
          </button>
        </div>
      </div>
    </div>
  );
};
