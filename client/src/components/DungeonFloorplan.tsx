import React, { useEffect, useState } from 'react';
import {
  canMoveToDungeonRoom,
  getVisibleRoomIds,
  pickBestHeroForCheck,
  type DungeonFloorplanState,
  type Hero,
  type PartyVoteState,
  type PlayerSession,
} from '@four-zones/shared';
import { getHeroPortrait, getRoomBackdrop } from '../assets/artMap.ts';
import {
  CheckCircle2,
  Compass,
  Crown,
  Dices,
  KeyRound,
  Lock,
  ScrollText,
  Sparkles,
  Swords,
} from 'lucide-react';

interface Props {
  dungeon: DungeonFloorplanState;
  heroes: Hero[];
  playerId: string | null;
  isHost: boolean;
  isLeader?: boolean;
  players?: PlayerSession[];
  activeVote?: PartyVoteState | null;
  canLeaveToOverland?: boolean;
  supplies?: number;
  maxSupplies?: number;
  onDrinkPotion?: (heroId: string, potionId: string) => void;
  onMoveToRoom: (targetRoomId: string) => void;
  onChooseOption: (choiceId: string, heroId: string) => void;
  onLeaderForceVote?: (optionId?: string) => void;
  onLeaveToOverland?: () => void;
  onDescendMegaFloor?: () => void;
}

export const DungeonFloorplan: React.FC<Props> = React.memo(({
  dungeon,
  heroes,
  playerId,
  isHost,
  isLeader = false,
  players = [],
  activeVote,
  canLeaveToOverland,
  supplies,
  maxSupplies = 8,
  onDrinkPotion,
  onMoveToRoom,
  onChooseOption,
  onLeaderForceVote,
  onLeaveToOverland,
  onDescendMegaFloor,
}) => {
  const controllableHeroes = heroes.filter(
    (h) => h.ownerPlayerId === playerId || (isHost && h.isAiCompanion)
  );
  const [selectedHeroId, setSelectedHeroId] = useState<string>(
    controllableHeroes[0]?.id ?? heroes[0]?.id ?? ''
  );

  const visibleIds = getVisibleRoomIds(dungeon);
  const currentRoom = dungeon.rooms[dungeon.currentRoomId];
  const roomsList = Object.values(dungeon.rooms).filter((r) => visibleIds.has(r.id));

  // Auto-select the best specialist character for the current chamber's primary check
  useEffect(() => {
    const firstOpen = currentRoom?.choices.find((c) => !c.resolved && c.stat);
    if (firstOpen?.stat && controllableHeroes.length > 0) {
      const best = pickBestHeroForCheck(controllableHeroes, firstOpen.stat, firstOpen.label);
      if (best) setSelectedHeroId(best.id);
    }
  }, [dungeon.currentRoomId]);

  // Build unique corridor pairs where at least one endpoint is visited
  const corridors: Array<{ from: string; to: string }> = [];
  const seenEdges = new Set<string>();
  for (const r of roomsList) {
    for (const targetId of r.connections) {
      if (!visibleIds.has(targetId)) continue;
      const key = [r.id, targetId].sort().join('--');
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      corridors.push({ from: r.id, to: targetId });
    }
  }

  return (
    <div className="dungeon-layout-grid">
      {/* Left: Architectural Dungeon Floorplan */}
      <div className="stone-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Compass size={18} color="var(--gold-bright)" />
            <span className="font-display" style={{ fontSize: '1.05rem', color: 'var(--gold-bright)', fontWeight: 700 }}>
              {dungeon.title} — Floorplan
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {typeof supplies === 'number' && (
              <span
                className="badge"
                title={
                  supplies <= 0
                    ? 'Pitch Darkness! Out of Torches (-2 Atk in combat until restocked in Town).'
                    : 'Torches & Rations burn 1 pack every 2 newly explored dungeon rooms.'
                }
                style={{
                  background: supplies <= 0 ? '#3b1015' : supplies <= 2 ? '#362312' : '#1c1829',
                  border: supplies <= 0 ? '1px solid #e36872' : supplies <= 2 ? '1px solid #d97706' : '1px solid #4a3d2b',
                  color: supplies <= 0 ? '#fecaca' : supplies <= 2 ? '#fed7aa' : '#e3cea3',
                }}
              >
                🕯 {supplies <= 0 ? 'Pitch Darkness (-2 Atk)' : `Torches: ${supplies}/${maxSupplies}`}
              </span>
            )}
            <span
              className="badge"
              style={{
                background: dungeon.hasSunKey ? 'rgba(250,204,21,0.22)' : 'rgba(148,163,184,0.16)',
                color: dungeon.hasSunKey ? '#fde047' : '#94a3b8',
              }}
            >
              <KeyRound size={12} /> {dungeon.hasSunKey ? 'Sun-Key Found' : 'No Sun-Key'}
            </span>
            {dungeon.sunBlessing && (
              <span className="badge" style={{ background: 'rgba(16,185,129,0.2)', color: '#6ee7b7' }}>
                <Sparkles size={12} /> Sun-Blessing
              </span>
            )}
            {dungeon.bossWeakened && (
              <span className="badge" style={{ background: 'rgba(139,92,246,0.22)', color: '#ddd6fe' }}>
                Oath-Secret (-6 Boss HP)
              </span>
            )}
          </div>
        </div>

        {/* Compact Party Vitals & One-Tap Quick Potion Strip (great before Boss chambers!) */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 6,
            padding: '7px 10px',
            borderRadius: 3,
            background: '#0c0a12',
            border: '1px solid #3a3047',
          }}
        >
          {heroes.map((h) => {
            const firstPotion = h.potions?.[0];
            const canDrink =
              Boolean(onDrinkPotion && firstPotion && !h.isDead && h.hp < h.maxHp) &&
              (h.ownerPlayerId === playerId || (isHost && h.isAiCompanion));
            return (
              <div
                key={h.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 8px',
                  borderRadius: 2,
                  background: '#171422',
                  border: h.isDead ? '1px solid #731a22' : '1px solid #3a3047',
                  fontSize: '0.74rem',
                }}
              >
                <strong style={{ color: h.isDead ? '#fca5a5' : '#f0e7d8' }}>
                  {h.isDead ? '☠ ' : ''}{h.name}
                </strong>
                <span style={{ color: h.hp <= Math.ceil(h.maxHp * 0.4) ? '#fca5a5' : '#a7f3d0', fontWeight: 700 }}>
                  {h.hp}/{h.maxHp}
                </span>
                {canDrink && firstPotion && (
                  <button
                    type="button"
                    className="btn"
                    style={{
                      padding: '2px 7px',
                      minHeight: 24,
                      fontSize: '0.7rem',
                      borderColor: '#2d9970',
                      backgroundColor: '#12382b',
                      color: '#d1fae5',
                    }}
                    onClick={() => onDrinkPotion?.(h.id, firstPotion.id)}
                    title={`Drink ${firstPotion.name} (+${firstPotion.healAmount} HP & cleanse)`}
                  >
                    🧪 Drink ({h.potions?.length ?? 1})
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Active Co-Op Room Vote Banner */}
        {activeVote?.kind === 'DUNGEON_ROOM' && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              padding: '8px 12px',
              borderRadius: 8,
              background: 'rgba(250, 204, 21, 0.14)',
              border: '1px solid rgba(250, 204, 21, 0.48)',
              fontSize: 'var(--text-xs)',
              color: '#fef08a',
            }}
          >
            <div>
              <strong>Next Room Vote:</strong>{' '}
              {Object.entries(activeVote.optionLabels).map(([optId, label]) => {
                const count = Object.values(activeVote.votesByPlayerId).filter((v) => v === optId).length;
                if (count === 0) return null;
                return (
                  <span key={optId} style={{ marginRight: 10 }}>
                    {label} ({count}/{players.filter((p) => p.connected).length})
                  </span>
                );
              })}
            </div>
            {isLeader && onLeaderForceVote && (
              <button
                type="button"
                className="btn btn-gold"
                style={{ padding: '4px 10px', fontSize: 'var(--text-xs)' }}
                onClick={() => onLeaderForceVote()}
              >
                <Crown size={12} /> Force Advance (Leader)
              </button>
            )}
          </div>
        )}

        <div
          style={{
            position: 'relative',
            minHeight: 500,
            borderRadius: 4,
            border: '2px solid #4a3d2b',
            backgroundColor: '#07050b',
            backgroundImage:
              'linear-gradient(rgba(184,147,72,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(184,147,72,0.04) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
            boxShadow: 'inset 0 0 64px rgba(0, 0, 0, 0.85)',
            overflow: 'hidden',
          }}
        >
          {/* SVG Corridors */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          >
            {corridors.map(({ from, to }) => {
              const a = dungeon.rooms[from];
              const b = dungeon.rooms[to];
              const bothVisited = a.visited && b.visited;
              return (
                <line
                  key={`${from}-${to}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={bothVisited ? '#d4a84b' : '#64748b'}
                  strokeWidth="1.2"
                  strokeDasharray={bothVisited ? undefined : '2 1.5'}
                  opacity={bothVisited ? 0.85 : 0.55}
                />
              );
            })}
          </svg>

          {/* Chamber Nodes */}
          {roomsList.map((r) => {
            const isCurrent = r.id === dungeon.currentRoomId;
            const moveCheck = canMoveToDungeonRoom(dungeon, r.id);
            const isAdjacent = currentRoom.connections.includes(r.id);
            const isShrouded = !r.visited && !isCurrent;

            return (
              <button
                key={r.id}
                onClick={() => {
                  if (moveCheck.ok) onMoveToRoom(r.id);
                }}
                disabled={!moveCheck.ok && !isCurrent}
                className={isCurrent ? 'parchment-card active-turn' : 'stone-panel'}
                style={{
                  position: 'absolute',
                  left: `${r.x}%`,
                  top: `${r.y}%`,
                  transform: 'translate(-50%, -50%)',
                  width: 176,
                  padding: '8px 10px',
                  textAlign: 'left',
                  cursor: moveCheck.ok ? 'pointer' : 'default',
                  backgroundColor: isShrouded ? '#0b0812' : undefined,
                  border: isCurrent
                    ? '2px solid #b89348'
                    : isShrouded && moveCheck.ok
                      ? '1.5px dashed rgba(184, 147, 72, 0.65)'
                      : moveCheck.ok
                        ? '2px solid var(--gold)'
                        : isShrouded
                          ? '1px dashed #2e263b'
                          : '1px solid var(--stone-border)',
                  boxShadow: isShrouded ? '0 0 24px rgba(0, 0, 0, 0.9)' : undefined,
                  opacity: !isCurrent && !isAdjacent && !r.visited ? 0.68 : 1,
                }}
                title={
                  isShrouded
                    ? moveCheck.ok
                      ? 'Enter shadowed chamber'
                      : 'Unexplored chamber'
                    : moveCheck.ok
                      ? `Move party to ${r.name}`
                      : r.subtitle
                }
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: isShrouded ? '#9e92b0' : '#f8fafc' }}>
                    {isShrouded && !r.lockedBySeal && r.kind !== 'BOSS' ? '? Uncharted Chamber' : r.name}
                  </span>
                  {r.lockedBySeal ? (
                    <Lock size={13} color="#f87171" />
                  ) : r.kind === 'BOSS' ? (
                    <Crown size={14} color="#fbbf24" />
                  ) : !isShrouded && r.kind === 'COMBAT' && !r.cleared ? (
                    <Swords size={13} color="#f87171" />
                  ) : r.cleared ? (
                    <CheckCircle2 size={13} color={isCurrent ? '#15803d' : '#34d399'} />
                  ) : null}
                </div>

                <div style={{ fontSize: '0.67rem', color: isShrouded ? '#7a6f8c' : isCurrent ? '#cbd5e1' : '#94a3b8', marginTop: 2 }}>
                  {r.lockedBySeal
                    ? 'Sealed — Needs Sun-Key'
                    : r.kind === 'BOSS'
                      ? `Boss Encounter (TN ${r.targetNumber})`
                      : isShrouded
                        ? 'Shrouded in Darkness'
                        : r.kind === 'COMBAT' && !r.cleared
                          ? `Hostile Encounter (TN ${r.targetNumber})`
                          : r.subtitle}
                </div>

                {isCurrent && (
                  <div style={{ display: 'flex', gap: 4, marginTop: 6, alignItems: 'center' }}>
                    {heroes.map((h) => (
                      <img
                        key={h.id}
                        src={getHeroPortrait(h.classId, h.portraitId)}
                        alt={h.name}
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '1.5px solid #fde68a',
                        }}
                      />
                    ))}
                    <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#fde68a', marginLeft: 2 }}>
                      PARTY HERE
                    </span>
                  </div>
                )}

                {moveCheck.ok && (
                  <div style={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--gold-bright)', marginTop: 4 }}>
                    Click to Enter →
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Current Room Story, Choices & Journal */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="parchment-card" style={{ padding: 16 }}>
          <div
            style={{
              height: 118,
              borderRadius: 8,
              marginBottom: 12,
              backgroundImage: `linear-gradient(180deg, rgba(20,16,12,0.15) 0%, rgba(20,16,12,0.68) 100%), url("${getRoomBackdrop(currentRoom.backdropIndex)}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              display: 'flex',
              alignItems: 'flex-end',
              padding: 10,
              border: '1px solid rgba(250, 204, 21, 0.35)',
            }}
          >
            <div>
              <div style={{ fontSize: '0.7rem', color: '#fde68a', fontWeight: 700, textTransform: 'uppercase' }}>
                {currentRoom.kind} • Room Target {currentRoom.targetNumber}
              </div>
              <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#fff' }}>{currentRoom.name}</h2>
            </div>
          </div>

          <p style={{ margin: '0 0 14px', fontFamily: 'var(--font-serif)', fontSize: '1.05rem', lineHeight: 1.45, color: '#f8fafc' }}>
            {currentRoom.description}
          </p>

          {(dungeon.dungeonId === 'mor_kael' || dungeon.dungeonId === 'vael_rime') &&
            dungeon.megaFloor &&
            dungeon.megaFloor < (dungeon.maxMegaFloors ?? (dungeon.dungeonId === 'vael_rime' ? 7 : 5)) &&
            dungeon.rooms.sanctum?.cleared &&
            onDescendMegaFloor && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                <button
                  type="button"
                  className="btn btn-gold"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={onDescendMegaFloor}
                >
                  ⬇ Descend to Floor {dungeon.megaFloor + 1} / {dungeon.maxMegaFloors ?? (dungeon.dungeonId === 'vael_rime' ? 7 : 5)} (Checkpoint Saved! +4 HP)
                </button>
                {canLeaveToOverland && onLeaveToOverland && (
                  <button
                    type="button"
                    className="btn"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={onLeaveToOverland}
                  >
                    ← Retreat to Overland / Town (Keep Floor {dungeon.megaFloor + 1} Checkpoint)
                  </button>
                )}
              </div>
            )}

          {canLeaveToOverland && currentRoom.id === 'gate' && onLeaveToOverland && (
            <button
              className="btn"
              style={{ width: '100%', marginBottom: 12 }}
              onClick={onLeaveToOverland}
            >
              ← Return to Overland Realm Map
            </button>
          )}

          {currentRoom.choices.length > 0 && (
            <div style={{ borderTop: '1px solid #c4af89', paddingTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: '0.82rem', textTransform: 'uppercase', color: '#cbd5e1' }}>
                  Chamber Actions
                </strong>
                {controllableHeroes.length > 0 && (
                  <select
                    value={selectedHeroId}
                    onChange={(e) => setSelectedHeroId(e.target.value)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 6,
                      border: '1px solid rgba(250, 204, 21, 0.35)',
                      background: 'rgba(15, 20, 32, 0.78)',
                      color: '#f8fafc',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                    }}
                  >
                    {controllableHeroes.map((h) => (
                      <option key={h.id} value={h.id}>
                        Roller: {h.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {currentRoom.choices.map((c) => {
                  const missingKey = Boolean(c.requiresSunKey && !dungeon.hasSunKey);
                  return (
                    <button
                      key={c.id}
                      disabled={c.resolved || missingKey || controllableHeroes.length === 0}
                      onClick={() => onChooseOption(c.id, selectedHeroId)}
                      style={{
                        textAlign: 'left',
                        padding: '9px 11px',
                        borderRadius: 8,
                        border: c.resolved ? '1px solid rgba(167, 139, 250, 0.28)' : '1.5px solid #fde68a',
                        background: c.resolved ? 'rgba(0,0,0,0.06)' : 'rgba(22, 27, 42, 0.72)',
                        color: '#f8fafc',
                        cursor: c.resolved || missingKey ? 'default' : 'pointer',
                        opacity: c.resolved || missingKey ? 0.6 : 1,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, fontSize: '0.86rem' }}>
                        <span>{c.label}</span>
                        {c.resolved ? (
                          <span style={{ fontSize: '0.72rem', color: '#15803d' }}>Done ✓</span>
                        ) : c.stat ? (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.72rem', color: '#fde68a' }}>
                            <Dices size={13} /> {c.stat}
                          </span>
                        ) : null}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#cbd5e1', marginTop: 2 }}>
                        {c.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Story Journal */}
        <div className="stone-panel" style={{ padding: 14, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: 'var(--gold-bright)' }}>
            <ScrollText size={16} />
            <strong className="font-display" style={{ fontSize: '0.92rem' }}>Watchtower Story Journal</strong>
          </div>
          <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.84rem', fontFamily: 'var(--font-serif)' }}>
            {[...dungeon.storyJournal].reverse().map((entry, idx) => (
              <div
                key={idx}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  background: 'rgba(255,255,255,0.04)',
                  borderLeft: '3px solid var(--gold)',
                  color: '#e2e8f0',
                }}
              >
                {entry}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});
