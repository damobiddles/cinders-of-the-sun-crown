import React from 'react';
import { RARITY_META, type GameRoomState } from '@four-zones/shared';
import { Sparkles } from 'lucide-react';

interface Props {
  room: GameRoomState;
  playerId: string | null;
  onPickLoot: (heroId: string, lootId: string) => void;
}

export const LootDraftModal: React.FC<Props> = ({ room, playerId, onPickLoot }) => {
  if (room.phase !== 'LOOT_DRAFT' || !room.lootDraft) return null;
  const isHost = room.players.some((p) => p.playerId === playerId && p.isHost);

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
      <div className="stone-panel" style={{ maxWidth: 820, width: '100%', padding: 24, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div className="badge" style={{ background: 'rgba(212,168,75,0.2)', color: 'var(--gold-bright)', marginBottom: 8 }}>
            <Sparkles size={12} /> Room Cleared • Breather (+3 HP)
          </div>
          <h2 style={{ margin: 0, color: 'var(--gold-bright)' }}>ICRPG Loot Chest</h2>
          <p style={{ margin: '6px 0 0', color: '#cbd5e1', fontSize: '0.9rem' }}>
            Each hero chooses 1 Loot Card before descending to Room {room.room.roomIndex + 2} of {room.room.totalRooms}.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {room.heroes.map((h) => {
            const choices = room.lootDraft!.choicesByHeroId[h.id] ?? [];
            const pickedId = room.lootDraft!.pickedByHeroId[h.id];
            const canPick = h.ownerPlayerId === playerId || (isHost && h.isAiCompanion);

            return (
              <div key={h.id} style={{ padding: 14, borderRadius: 10, background: '#11141c', border: '1px solid var(--stone-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <strong>{h.name} ({h.classId})</strong>
                  <span style={{ fontSize: '0.82rem', color: pickedId ? '#34d399' : '#fbbf24' }}>
                    {pickedId ? 'Loot Claimed ✓' : canPick ? 'Choose 1 Card' : 'Waiting for player...'}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                  {choices.map((card) => {
                    const isChosen = pickedId === card.id;
                    const meta = RARITY_META[card.rarity ?? 'WHITE'];
                    return (
                      <button
                        key={card.id}
                        disabled={!canPick || Boolean(pickedId)}
                        onClick={() => onPickLoot(h.id, card.id)}
                        className="parchment-card"
                        style={{
                          padding: 12,
                          textAlign: 'left',
                          cursor: canPick && !pickedId ? 'pointer' : 'default',
                          opacity: pickedId && !isChosen ? 0.45 : 1,
                          border: `2px solid ${meta.border}`,
                          outline: isChosen ? '3px solid var(--gold-bright)' : 'none',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#fde68a', textTransform: 'uppercase' }}>
                            {card.slot} • {meta.label}
                          </span>
                          {card.exploded && (
                            <span className="badge" style={{ background: '#facc15', color: '#1a1207', fontSize: '0.6rem', padding: '1px 6px' }}>
                              EXPLODED!
                            </span>
                          )}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '0.95rem', margin: '2px 0 4px' }}>{card.name}</div>
                        <div style={{ fontSize: '0.8rem', color: '#e2e8f0' }}>{card.description}</div>
                        {card.lore && (
                          <div style={{ fontSize: '0.74rem', fontStyle: 'italic', color: '#fde68a', marginTop: 4 }}>
                            {card.lore}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
