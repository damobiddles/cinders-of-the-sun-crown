import React, { useEffect, useRef } from 'react';
import {
  RARITY_META,
  RARITY_ORDER,
  compareItemUpgrade,
  getSalvageYield,
  type GameRoomState,
  type LootRarity,
} from '@four-zones/shared';
import { ArrowRight, Flame, Sparkles, TrendingUp } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine.ts';

interface Props {
  room: GameRoomState;
  playerId: string | null;
  isLeader: boolean;
  onPickLoot: (heroId: string, lootId: string) => void;
  onSalvageLoot?: (heroId: string, lootId: string) => void;
  onFinishDraft: () => void;
}

export const LootDraftModal: React.FC<Props> = ({
  room,
  playerId,
  isLeader,
  onPickLoot,
  onSalvageLoot,
  onFinishDraft,
}) => {
  const revealedRoomRef = useRef<number | null>(null);

  useEffect(() => {
    if (room.phase !== 'LOOT_DRAFT' || !room.lootDraft) {
      revealedRoomRef.current = null;
      return;
    }
    if (revealedRoomRef.current === room.room.roomIndex) return;
    revealedRoomRef.current = room.room.roomIndex;

    let highestScore = 0;
    for (const cards of Object.values(room.lootDraft.choicesByHeroId)) {
      for (const c of cards) {
        const s = RARITY_META[c.rarity ?? 'WHITE'].score;
        if (s > highestScore) highestScore = s;
      }
    }
    const highestRarity: LootRarity = RARITY_ORDER[highestScore] ?? 'WHITE';
    soundEngine.playLootReveal(highestRarity);
  }, [room.phase, room.lootDraft, room.room.roomIndex]);

  if (room.phase !== 'LOOT_DRAFT' || !room.lootDraft) return null;
  const isHost = room.players.some((p) => p.playerId === playerId && p.isHost);
  const allPicked = room.heroes.every((h) => room.lootDraft!.pickedByHeroId[h.id] !== null);
  const canContinue = isLeader || isHost || room.players.length <= 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ICRPG Loot Chest"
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
      <div className="stone-panel" style={{ maxWidth: 880, width: '100%', padding: 24, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div className="badge" style={{ background: 'rgba(212,168,75,0.2)', color: 'var(--gold-bright)', marginBottom: 8 }}>
            <Sparkles size={12} /> Room Cleared • Breather (+3 HP)
          </div>
          <h2 style={{ margin: 0, color: 'var(--gold-bright)' }}>ICRPG Loot Chest</h2>
          <p style={{ margin: '6px 0 0', color: '#cbd5e1', fontSize: '0.9rem' }}>
            Each character claims 1 Loot Card — or salvages an unwanted drop into <strong>Cinder Dust &amp; Gold</strong> for the Town Forge.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {room.heroes.map((h) => {
            const choices = room.lootDraft!.choicesByHeroId[h.id] ?? [];
            const pickedId = room.lootDraft!.pickedByHeroId[h.id];
            const placement = room.lootDraft!.placementByHeroId?.[h.id];
            const canPick = h.ownerPlayerId === playerId || ((isLeader || isHost) && h.isAiCompanion);

            return (
              <div key={h.id} style={{ padding: 14, borderRadius: 10, background: '#11141c', border: '1px solid var(--stone-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong>{h.name} ({h.classId})</strong>
                    <span style={{ fontSize: '0.74rem', color: '#f59e0b' }}>
                      ✨ {h.cinderDust ?? 0} Dust
                    </span>
                  </div>
                  <span style={{ fontSize: '0.82rem', color: pickedId ? '#34d399' : '#fbbf24' }}>
                    {pickedId
                      ? placement === 'EQUIPPED'
                        ? 'Equipped ✓'
                        : placement === 'SALVAGED'
                          ? 'Salvaged for Dust ✓'
                          : placement === 'BACKPACK'
                            ? 'Stowed in Backpack ✓'
                            : 'Loot Claimed ✓'
                      : canPick
                        ? 'Choose 1 Card or Salvage'
                        : 'Waiting for player...'}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                  {choices.map((card) => {
                    const isChosen = pickedId === card.id;
                    const rarity = card.rarity ?? 'WHITE';
                    const meta = RARITY_META[rarity];
                    const upgrade = compareItemUpgrade(h, card);
                    const salvage = getSalvageYield(card);
                    const isHighTier = rarity === 'PURPLE' || rarity === 'GOLD';
                    return (
                      <div
                        key={card.id}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                          opacity: pickedId && !isChosen ? 0.45 : 1,
                        }}
                      >
                        <button
                          disabled={!canPick || Boolean(pickedId)}
                          onClick={() => onPickLoot(h.id, card.id)}
                          className="parchment-card"
                          style={{
                            padding: 12,
                            textAlign: 'left',
                            flex: 1,
                            cursor: canPick && !pickedId ? 'pointer' : 'default',
                            border: `2px solid ${meta.border}`,
                            outline: isChosen ? '3px solid var(--gold-bright)' : 'none',
                            boxShadow:
                              rarity === 'GOLD'
                                ? '0 0 24px rgba(250, 204, 21, 0.32)'
                                : rarity === 'PURPLE'
                                  ? '0 0 18px rgba(192, 132, 252, 0.28)'
                                  : undefined,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.68rem', fontWeight: 800, color: meta.color, textTransform: 'uppercase' }}>
                              {card.slot} • {meta.label}
                            </span>
                            <span style={{ display: 'inline-flex', gap: 4 }}>
                              {upgrade.isUpgrade && !pickedId && (
                                <span
                                  className="badge"
                                  style={{
                                    background: 'rgba(16, 185, 129, 0.24)',
                                    border: '1px solid rgba(52, 211, 153, 0.65)',
                                    color: '#a7f3d0',
                                    fontSize: '0.58rem',
                                    padding: '1px 5px',
                                  }}
                                >
                                  <TrendingUp size={10} /> UPGRADE
                                </span>
                              )}
                              {card.exploded && (
                                <span className="badge" style={{ background: '#facc15', color: '#1a1207', fontSize: '0.58rem', padding: '1px 5px' }}>
                                  EXPLODED!
                                </span>
                              )}
                            </span>
                          </div>
                          <div style={{ fontWeight: 800, fontSize: '0.95rem', margin: '3px 0 4px', color: isHighTier ? meta.color : '#f8fafc' }}>
                            {card.name}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#e2e8f0' }}>{card.description}</div>
                          {upgrade.deltas.length > 0 && !pickedId && (
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 5 }}>
                              {upgrade.deltas.map((d) => (
                                <span
                                  key={d}
                                  className="badge"
                                  style={{
                                    background: 'rgba(6, 78, 59, 0.5)',
                                    border: '1px solid rgba(52, 211, 153, 0.45)',
                                    color: '#6ee7b7',
                                    fontSize: '0.62rem',
                                    padding: '1px 5px',
                                  }}
                                >
                                  {d}
                                </span>
                              ))}
                            </div>
                          )}
                          {card.lore && (
                            <div style={{ fontSize: '0.73rem', fontStyle: 'italic', color: '#fde68a', marginTop: 5 }}>
                              {card.lore}
                            </div>
                          )}
                        </button>
                        {canPick && !pickedId && onSalvageLoot && (
                          <button
                            type="button"
                            className="btn"
                            onClick={() => onSalvageLoot(h.id, card.id)}
                            style={{
                              padding: '5px 8px',
                              fontSize: '0.72rem',
                              justifyContent: 'center',
                              background: 'rgba(24, 20, 32, 0.85)',
                              borderColor: 'rgba(245, 158, 11, 0.4)',
                              color: '#fcd34d',
                            }}
                            title={`Salvage ${card.name} into +${salvage.dust} Cinder Dust & +${salvage.gold}g`}
                          >
                            <Flame size={12} /> Salvage (+{salvage.dust} Dust, +{salvage.gold}g)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {allPicked && (
          <div style={{ marginTop: 20, textAlign: 'center' }}>
            {canContinue ? (
              <button
                type="button"
                className="btn btn-gold"
                style={{ padding: '12px 26px', fontSize: '0.96rem' }}
                onClick={onFinishDraft}
              >
                Continue to Next Room <ArrowRight size={16} />
              </button>
            ) : (
              <div style={{ fontSize: '0.88rem', color: '#fde68a' }}>
                Everyone has claimed their loot! Waiting for the Party Leader to continue…
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
