import React, { useEffect, useRef, useState } from 'react';
import {
  canMoveToHex,
  getAveragePartyLevel,
  type Hero,
  type OverlandState,
  type PartyVoteState,
  type PlayerSession,
} from '@four-zones/shared';
import { getHeroPortrait } from '../assets/artMap.ts';
import {
  Castle,
  Coins,
  Compass,
  Crown,
  Dices,
  Eye,
  Flame,
  Map as MapIcon,
  Navigation,
  ScrollText,
  Skull,
  Sparkles,
  Store,
  X,
} from 'lucide-react';

interface Props {
  overland: OverlandState;
  heroes: Hero[];
  partyGold: number;
  players?: PlayerSession[];
  activeVote?: PartyVoteState | null;
  isLeader?: boolean;
  onMoveHex: (targetHexId: string) => void;
  onEnterTown: () => void;
  onEnterDungeon: () => void;
  onScout: () => void;
  onCamp: () => void;
  onLeaderForceVote?: (optionId?: string) => void;
}

const HEX_R = 56;
const X_STEP = HEX_R * 1.5;
const Y_STEP = Math.sqrt(3) * HEX_R;
const OFFSET_X = 72;
const OFFSET_Y = 72;
const WORLD_W = 2080;
const WORLD_H = 1660;
const VIEWPORT_H = 540;

function hexCenter(col: number, row: number): { cx: number; cy: number } {
  const cx = OFFSET_X + col * X_STEP;
  const cy = OFFSET_Y + row * Y_STEP + (col % 2 === 1 ? Y_STEP / 2 : 0);
  return { cx, cy };
}

function hexPoints(cx: number, cy: number, r = HEX_R - 1): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function compassDirection(dx: number, dy: number): string {
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  if (angle >= -22.5 && angle < 22.5) return 'E';
  if (angle >= 22.5 && angle < 67.5) return 'SE';
  if (angle >= 67.5 && angle < 112.5) return 'S';
  if (angle >= 112.5 && angle < 157.5) return 'SW';
  if (angle >= -67.5 && angle < -22.5) return 'NE';
  if (angle >= -112.5 && angle < -67.5) return 'N';
  if (angle >= -157.5 && angle < -112.5) return 'NW';
  return 'W';
}

export const OverlandMap: React.FC<Props> = ({
  overland,
  heroes,
  partyGold,
  players = [],
  activeVote,
  isLeader = false,
  onMoveHex,
  onEnterTown,
  onEnterDungeon,
  onScout,
  onCamp,
  onLeaderForceVote,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportW, setViewportW] = useState(760);
  const [showMinimap, setShowMinimap] = useState(true);
  const [showTableModal, setShowTableModal] = useState(false);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => setViewportW(el.clientWidth || 760);
    update();
    const obs = new ResizeObserver(update);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const avgLevel = getAveragePartyLevel(heroes);
  const currentHex = overland.hexes[overland.currentHexId];
  const { cx: partyCx, cy: partyCy } = hexCenter(currentHex.col, currentHex.row);

  const camX = Math.max(0, Math.min(WORLD_W - viewportW, partyCx - viewportW / 2));
  const camY = Math.max(0, Math.min(WORLD_H - VIEWPORT_H, partyCy - VIEWPORT_H / 2));

  const settlement = currentHex?.settlementId
    ? overland.settlements[currentHex.settlementId]
    : null;
  const dungeonLoc = currentHex?.dungeonId
    ? overland.dungeons[currentHex.dungeonId]
    : null;
  const clearedCount = Object.values(overland.dungeons).filter((d) => d.cleared).length;

  // Local Compass calculations
  const nearestSettlement = Object.values(overland.settlements)
    .map((s) => {
      const h = overland.hexes[s.hexId];
      const dist = Math.abs(h.col - currentHex.col) + Math.abs(h.row - currentHex.row);
      return { node: s, hex: h, dist };
    })
    .sort((a, b) => a.dist - b.dist)[0];

  const nearestDungeon = Object.values(overland.dungeons)
    .filter((d) => !d.cleared)
    .map((d) => {
      const h = overland.hexes[d.hexId];
      const dist = Math.abs(h.col - currentHex.col) + Math.abs(h.row - currentHex.row);
      return { node: d, hex: h, dist };
    })
    .sort((a, b) => a.dist - b.dist)[0];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(480px, 1.5fr) minmax(300px, 1fr)', gap: 16, alignItems: 'stretch' }}>
      {/* Left: Local Area Camera Viewport over 24x16 Realm */}
      <div className="stone-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Compass size={18} color="var(--gold-bright)" />
            <span className="font-display" style={{ fontSize: '1.05rem', color: 'var(--gold-bright)', fontWeight: 700 }}>
              Realm of Ashenfell — Local Area ({overland.cols}×{overland.rows})
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="badge" style={{ background: 'rgba(250,204,21,0.2)', color: '#fde047' }}>
              <Coins size={12} /> {partyGold}g
            </span>
            <span className="badge" style={{ background: 'rgba(139,92,246,0.22)', color: '#ddd6fe' }}>
              <Sparkles size={12} /> Lv {avgLevel}
            </span>
            <span className="badge" style={{ background: 'rgba(16,185,129,0.2)', color: '#6ee7b7' }}>
              <Crown size={12} /> {clearedCount}/4
            </span>
            <span className="badge" style={{ background: 'rgba(59,130,246,0.2)', color: '#bfdbfe' }}>
              {overland.timeOfDay ?? 'DAWN'} • {overland.weather ?? 'CLEAR'}
            </span>
            <button
              className={`btn ${showMinimap ? 'btn-gold' : ''}`}
              style={{ padding: '4px 10px', fontSize: '0.74rem' }}
              onClick={() => setShowMinimap((v) => !v)}
            >
              <MapIcon size={13} /> Minimap
            </button>
            <button
              className="btn"
              style={{ padding: '4px 10px', fontSize: '0.74rem' }}
              onClick={() => setShowTableModal(true)}
            >
              <Dices size={13} /> d100 Table
            </button>
          </div>
        </div>

        {/* Local Compass */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            padding: '6px 12px',
            borderRadius: 8,
            background: '#11141c',
            border: '1px solid var(--stone-border)',
            fontSize: '0.78rem',
            color: '#cbd5e1',
          }}
        >
          {nearestSettlement && (
            <span>
              <Navigation size={12} color="var(--gold-bright)" style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Nearest Town: <strong style={{ color: '#fef08a' }}>{nearestSettlement.node.name}</strong>{' '}
              ({nearestSettlement.dist === 0
                ? 'Here'
                : `${compassDirection(nearestSettlement.hex.col - currentHex.col, nearestSettlement.hex.row - currentHex.row)}, ${nearestSettlement.dist} hexes`})
            </span>
          )}
          {nearestDungeon && (
            <span>
              <Skull size={12} color="#f87171" style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Nearest Dungeon: <strong style={{ color: '#fca5a5' }}>{nearestDungeon.node.name}</strong>{' '}
              ({nearestDungeon.dist === 0
                ? 'Here'
                : `${compassDirection(nearestDungeon.hex.col - currentHex.col, nearestDungeon.hex.row - currentHex.row)}, ${nearestDungeon.dist} hexes`})
            </span>
          )}
        </div>

        {/* Active Party Destination Vote Banner (2+ human players) */}
        {activeVote &&
          (activeVote.kind === 'OVERLAND_HEX' ||
            activeVote.kind === 'ENTER_TOWN' ||
            activeVote.kind === 'ENTER_DUNGEON') && (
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
                <strong>Party Destination Vote:</strong>{' '}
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
                  <Crown size={12} /> Force March (Leader)
                </button>
              )}
            </div>
          )}

        {/* Zoomed Local Viewport */}
        <div
          ref={viewportRef}
          style={{
            position: 'relative',
            width: '100%',
            height: VIEWPORT_H,
            borderRadius: 12,
            overflow: 'hidden',
            border: '2px solid rgba(250, 204, 21, 0.35)',
            background: '#0d0f14',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: WORLD_W,
              height: WORLD_H,
              transform: `translate3d(-${camX}px, -${camY}px, 0)`,
              transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <img
              src="/assets/art/world-map.webp"
              alt="Realm Map"
              style={{
                width: WORLD_W,
                height: WORLD_H,
                objectFit: 'cover',
                display: 'block',
                opacity: 0.9,
              }}
            />

            <svg
              viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
              style={{ position: 'absolute', inset: 0, width: WORLD_W, height: WORLD_H }}
            >
              {Object.values(overland.hexes).map((h) => {
                const { cx, cy } = hexCenter(h.col, h.row);
                const isCurrent = h.id === overland.currentHexId;
                const moveCheck = canMoveToHex(overland, h.id);
                const dNode = h.dungeonId ? overland.dungeons[h.dungeonId] : null;
                const sNode = h.settlementId ? overland.settlements[h.settlementId] : null;
                const isTreasure = (overland.treasureHexIds ?? []).includes(h.id);
                const roamingBoss = overland.roamingBosses
                  ? Object.values(overland.roamingBosses).find(
                      (b) => !b.defeated && b.hexId === h.id
                    ) ?? null
                  : null;

                return (
                  <g
                    key={h.id}
                    onClick={() => {
                      if (moveCheck.ok) onMoveHex(h.id);
                    }}
                    style={{ cursor: moveCheck.ok ? 'pointer' : 'default' }}
                  >
                    <polygon
                      points={hexPoints(cx, cy)}
                      fill={
                        !h.visited
                          ? 'rgba(10, 12, 16, 0.92)'
                          : isCurrent
                            ? 'rgba(250, 204, 21, 0.22)'
                            : moveCheck.ok
                              ? 'rgba(212, 168, 75, 0.14)'
                              : 'rgba(0, 0, 0, 0.04)'
                      }
                      stroke={
                        isCurrent
                          ? '#facc15'
                          : moveCheck.ok
                            ? 'rgba(242, 207, 120, 0.92)'
                            : h.visited
                              ? 'rgba(74, 59, 42, 0.48)'
                              : 'rgba(30, 35, 45, 0.5)'
                      }
                      strokeWidth={isCurrent ? 3.5 : moveCheck.ok ? 2.5 : 1}
                    />

                    {h.visited && (
                      <text
                        x={cx}
                        y={cy + 34}
                        textAnchor="middle"
                        fontSize="10"
                        fill={moveCheck.ok ? '#fef08a' : 'rgba(248,250,252,0.68)'}
                        fontWeight="600"
                        style={{ pointerEvents: 'none', textShadow: '0 1px 3px #000' }}
                      >
                        {h.terrain}
                      </text>
                    )}

                    {h.visited && sNode && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="15"
                          fill={sNode.isHub ? '#92400e' : '#1e293b'}
                          stroke="#fde68a"
                          strokeWidth="2"
                        />
                        <text x={cx} y={cy - 5} textAnchor="middle" fontSize="14" fill="#fef9c3" fontWeight="bold">
                          {sNode.isHub ? '★' : '⌂'}
                        </text>
                        <rect x={cx - 50} y={cy + 8} width="100" height="16" rx="4" fill="rgba(16,18,24,0.85)" />
                        <text x={cx} y={cy + 19} textAnchor="middle" fontSize="10" fill="#fde68a" fontWeight="bold">
                          {sNode.name.replace(' (Hub Town)', '')}
                        </text>
                      </g>
                    )}

                    {h.visited && overland.crookedRavenDiscovered && h.id === overland.crookedRavenHexId && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="16"
                          fill="#0c4a6e"
                          stroke="#7dd3fc"
                          strokeWidth="2.5"
                        />
                        <text x={cx} y={cy - 5} textAnchor="middle" fontSize="14" fill="#e0f2fe" fontWeight="bold">
                          🕯
                        </text>
                        <rect x={cx - 56} y={cy + 8} width="112" height="16" rx="4" fill="rgba(12, 24, 38, 0.9)" />
                        <text x={cx} y={cy + 19} textAnchor="middle" fontSize="9.5" fill="#7dd3fc" fontWeight="bold">
                          The Crooked Raven
                        </text>
                      </g>
                    )}

                    {h.visited && h.landmarkId && overland.landmarks?.[h.landmarkId] && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="13"
                          fill={overland.landmarks[h.landmarkId].discovered ? '#312e81' : '#78350f'}
                          stroke="#fde68a"
                          strokeWidth="2"
                        />
                        <text x={cx} y={cy - 5} textAnchor="middle" fontSize="13" fill="#fef08a" fontWeight="bold">
                          ✦
                        </text>
                        <rect x={cx - 54} y={cy + 7} width="108" height="15" rx="4" fill="rgba(16,18,24,0.88)" />
                        <text x={cx} y={cy + 18} textAnchor="middle" fontSize="9.2" fill="#fde68a" fontWeight="bold">
                          {overland.landmarks[h.landmarkId].name}
                        </text>
                      </g>
                    )}

                    {h.visited && dNode && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="15"
                          fill={dNode.cleared ? '#6ee7b7' : '#7f1d1d'}
                          stroke="#fca5a5"
                          strokeWidth="2"
                        />
                        <text x={cx} y={cy - 5} textAnchor="middle" fontSize="14" fill="#fff" fontWeight="bold">
                          {dNode.cleared ? '✓' : '☠'}
                        </text>
                        <rect x={cx - 56} y={cy + 8} width="112" height="16" rx="4" fill="rgba(28,12,16,0.9)" />
                        <text x={cx} y={cy + 19} textAnchor="middle" fontSize="9.5" fill="#fecaca" fontWeight="bold">
                          {dNode.name}
                        </text>
                      </g>
                    )}

                    {h.visited && isTreasure && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="15"
                          fill="#713f12"
                          stroke="#facc15"
                          strokeWidth="2.5"
                        />
                        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="16" fill="#fef08a" fontWeight="bold">
                          ✕
                        </text>
                        <rect x={cx - 50} y={cy + 8} width="100" height="16" rx="4" fill="rgba(28, 20, 8, 0.92)" />
                        <text x={cx} y={cy + 19} textAnchor="middle" fontSize="9.5" fill="#fde047" fontWeight="bold">
                          Buried Treasure
                        </text>
                      </g>
                    )}

                    {h.visited && roamingBoss && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="16"
                          fill="#991b1b"
                          stroke="#fca5a5"
                          strokeWidth="2.5"
                        />
                        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="15" fill="#fff" fontWeight="bold">
                          ☠
                        </text>
                        <rect x={cx - 56} y={cy + 8} width="112" height="16" rx="4" fill="rgba(45, 10, 14, 0.94)" />
                        <text x={cx} y={cy + 19} textAnchor="middle" fontSize="9.5" fill="#fecaca" fontWeight="bold">
                          {roamingBoss.name}
                        </text>
                      </g>
                    )}

                    {isCurrent && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle cx={cx} cy={cy} r="13" fill="#facc15" stroke="#1a1207" strokeWidth="2.5" />
                        <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11" fill="#1a1207" fontWeight="bold">
                          ★
                        </text>
                      </g>
                    )}

                    {activeVote?.kind === 'OVERLAND_HEX' &&
                      Object.values(activeVote.votesByPlayerId).includes(h.id) && (
                        <g style={{ pointerEvents: 'none' }}>
                          <rect
                            x={cx - 28}
                            y={cy - 40}
                            width="56"
                            height="18"
                            rx="9"
                            fill="#facc15"
                            stroke="#1a1207"
                            strokeWidth="1.5"
                          />
                          <text
                            x={cx}
                            y={cy - 27}
                            textAnchor="middle"
                            fontSize="10"
                            fill="#1a1207"
                            fontWeight="800"
                          >
                            VOTE {Object.values(activeVote.votesByPlayerId).filter((v) => v === h.id).length}
                          </text>
                        </g>
                      )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Corner Discovered Minimap */}
          {showMinimap && (
            <div
              style={{
                position: 'absolute',
                right: 10,
                bottom: 10,
                width: 208,
                height: 166,
                borderRadius: 8,
                background: 'rgba(12, 14, 20, 0.9)',
                border: '1.5px solid var(--gold)',
                padding: 4,
                boxShadow: '0 8px 24px rgba(0,0,0,0.75)',
              }}
            >
              <svg viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} style={{ width: '100%', height: '100%' }}>
                {Object.values(overland.hexes).map((h) => {
                  if (!h.visited) return null;
                  const { cx, cy } = hexCenter(h.col, h.row);
                  const hasBoss = overland.roamingBosses
                    ? Object.values(overland.roamingBosses).some((b) => !b.defeated && b.hexId === h.id)
                    : false;
                  const hasTreasure = (overland.treasureHexIds ?? []).includes(h.id);
                  const fill = h.id === overland.currentHexId
                    ? '#facc15'
                    : hasBoss
                      ? '#dc2626'
                      : hasTreasure
                        ? '#f59e0b'
                        : overland.crookedRavenDiscovered && h.id === overland.crookedRavenHexId
                          ? '#38bdf8'
                          : h.dungeonId
                            ? '#ef4444'
                            : h.settlementId
                              ? '#60a5fa'
                              : h.terrain === 'SEA'
                                ? '#1e3a8a'
                                : '#475569';
                  return <circle key={h.id} cx={cx} cy={cy} r={28} fill={fill} />;
                })}
              </svg>
            </div>
          )}
        </div>

        <div style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <span>★ Hub Town</span>
          <span>⌂ Settlement (10)</span>
          <span>✦ Landmark (8)</span>
          <span style={{ color: '#fde047' }}>✕ Treasure</span>
          <span style={{ color: '#fca5a5' }}>☠ Dungeon / Roaming Terror</span>
          <span style={{ color: 'var(--gold-bright)' }}>Click any glowing adjacent hex to march (rolls d100)</span>
        </div>
      </div>

      {/* Right: Current Hex Location & Overland Log */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="parchment-card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#fde68a', textTransform: 'uppercase' }}>
            Current Hex ({currentHex.col}, {currentHex.row}) • {currentHex.terrain}
          </div>

          {overland.currentHexId === overland.crookedRavenHexId ? (
            <>
              <img
                src="/assets/art/crooked-raven.webp"
                alt="The Crooked Raven"
                style={{
                  width: '100%',
                  height: 150,
                  objectFit: 'cover',
                  borderRadius: 10,
                  marginTop: 8,
                  marginBottom: 8,
                  border: '1px solid rgba(192, 132, 252, 0.45)',
                  boxShadow: '0 8px 22px rgba(0, 0, 0, 0.55)',
                }}
              />
              <h2 style={{ margin: '4px 0 6px', fontSize: '1.25rem', color: '#c4b5fd' }}>
                The Crooked Raven
              </h2>
              <p style={{ margin: '0 0 12px', fontFamily: 'var(--font-serif)', fontSize: '1.02rem', color: '#e2e8f0' }}>
                A crooked timber tavern hidden beside the forest-lake mist. Spectral lanterns glow behind leaded windows, and the ghosts of old adventurers await inside.
              </p>
              <button className="btn btn-gold" style={{ width: '100%' }} onClick={onEnterTown}>
                <Store size={16} /> Enter The Crooked Raven (Ghost Tavern)
              </button>
            </>
          ) : settlement ? (
            <>
              <h2 style={{ margin: '4px 0 6px', fontSize: '1.25rem' }}>{settlement.name}</h2>
              <p style={{ margin: '0 0 12px', fontFamily: 'var(--font-serif)', fontSize: '1.02rem', color: '#e2e8f0' }}>
                {settlement.description}
              </p>
              <button className="btn btn-gold" style={{ width: '100%' }} onClick={onEnterTown}>
                <Store size={16} /> Enter {settlement.isHub ? 'The Gilded Tankard & Shops' : 'Settlement Services'}
              </button>
            </>
          ) : dungeonLoc ? (
            <>
              <h2 style={{ margin: '4px 0 6px', fontSize: '1.25rem' }}>{dungeonLoc.name}</h2>
              <p style={{ margin: '0 0 12px', fontFamily: 'var(--font-serif)', fontSize: '1.02rem', color: '#e2e8f0' }}>
                {dungeonLoc.subtitle} — {dungeonLoc.cleared ? 'Already Conquered!' : 'A dark dungeon floorplan awaits inside.'}
              </p>
              <button
                className="btn btn-danger"
                style={{ width: '100%' }}
                disabled={dungeonLoc.cleared}
                onClick={onEnterDungeon}
              >
                <Skull size={16} /> {dungeonLoc.cleared ? 'Dungeon Cleared ✓' : `Enter ${dungeonLoc.name}`}
              </button>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <h2 style={{ margin: '4px 0 6px', fontSize: '1.2rem' }}>{currentHex.terrain} Wilds</h2>
                {overland.scoutedHexId === currentHex.id && (
                  <span
                    className="badge"
                    style={{
                      background: 'rgba(16, 185, 129, 0.2)',
                      color: '#6ee7b7',
                      border: '1px solid rgba(16, 185, 129, 0.45)',
                    }}
                  >
                    Camp Secured
                  </span>
                )}
              </div>
              <p style={{ margin: '0 0 12px', fontFamily: 'var(--font-serif)', fontSize: '1rem', color: '#e2e8f0' }}>
                March to any adjacent hex to explore, or scout the ridge and make camp before night falls.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  className="btn"
                  disabled={overland.scoutedHexId === currentHex.id}
                  onClick={onScout}
                  title="Roll WIS/DEX vs TN 11 to reveal 2 hexes and secure camp"
                >
                  <Eye size={15} />{' '}
                  {overland.scoutedHexId === currentHex.id ? 'Area Scouted ✓' : 'Scout Ahead'}
                </button>
                <button
                  className="btn btn-gold"
                  onClick={onCamp}
                  title={
                    overland.scoutedHexId === currentHex.id
                      ? 'Safe camp: +5 HP all & advance to Dawn'
                      : 'Free rest (+5 HP & Dawn), 25% Night-Watch Ambush risk unless scouted'
                  }
                >
                  <Flame size={15} /> Make Camp (+5 HP)
                </button>
              </div>
            </>
          )}

          <div style={{ marginTop: 14, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {heroes.map((h) => (
              <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(0,0,0,0.08)', padding: '4px 8px', borderRadius: 6, fontSize: '0.74rem' }}>
                <img
                  src={getHeroPortrait(h.classId, h.portraitId)}
                  alt={h.name}
                  style={{ width: 20, height: 20, borderRadius: '50%', objectFit: 'cover' }}
                />
                <strong>{h.name}</strong>
                <span>Lv{h.level}</span>
                <span style={{ color: '#fca5a5' }}>{h.hp}/{h.maxHp}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Overland Chronicle */}
        <div className="stone-panel" style={{ padding: 14, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: 'var(--gold-bright)' }}>
            <ScrollText size={16} />
            <strong className="font-display" style={{ fontSize: '0.92rem' }}>Overland Travel Log</strong>
          </div>
          <div style={{ maxHeight: 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem' }}>
            {[...overland.overlandLog].reverse().map((line, i) => (
              <div
                key={i}
                style={{
                  padding: '6px 9px',
                  borderRadius: 6,
                  background: 'rgba(255,255,255,0.04)',
                  borderLeft: '3px solid var(--gold)',
                }}
              >
                {line}
              </div>
            ))}
          </div>
        </div>

        {/* Quick Dungeon Tracker */}
        <div className="stone-panel" style={{ padding: 12 }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--gold)', fontWeight: 700, marginBottom: 6 }}>
            <Castle size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            REALM DUNGEONS
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: '0.74rem' }}>
            {Object.values(overland.dungeons).map((d) => (
              <div
                key={d.id}
                style={{
                  padding: '5px 8px',
                  borderRadius: 6,
                  background: '#11141c',
                  border: `1px solid ${d.cleared ? '#10b981' : 'var(--stone-border)'}`,
                  color: d.cleared ? '#6ee7b7' : '#cbd5e1',
                }}
              >
                {d.cleared ? '✓ ' : '• '}
                {d.name} (Lv{d.recommendedLevel}+)
              </div>
            ))}
          </div>
        </div>
      </div>

      {showTableModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(6, 8, 12, 0.84)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 75,
            padding: 16,
          }}
        >
          <div className="stone-panel" style={{ maxWidth: 640, width: '100%', padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, color: 'var(--gold-bright)' }}>Overland d100 Travel Table</h3>
              <button className="btn" onClick={() => setShowTableModal(false)}>
                <X size={14} /> Close
              </button>
            </div>
            <div style={{ fontSize: '0.84rem', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ padding: 10, borderRadius: 8, background: '#11141c' }}>
                <strong>01–25 • Quiet March (+15 XP):</strong> Terrain-flavored safe travel with atmospheric realm details.
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: '#11141c' }}>
                <strong>26–42 • Story Beat & Realm History (10 Unique):</strong> Interactive lore encounters, buffs, and hidden Treasure Maps (✕).
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: '#11141c' }}>
                <strong>43–56 • Barnaby’s Travelling Caravan:</strong> Buy Tonics, Hero Coins, Exploding Relics, or a Torn Treasure Map (20g).
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: '#11141c' }}>
                <strong>57–68 • Risk-vs-Reward Dilemma (8 Unique):</strong> Choose between bold Exploding Loot gambles or safe cleansing/gold.
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: '#11141c' }}>
                <strong>69–84 (Roads) / 69–78 (Wilds) • Discovery or Hazard:</strong> Wayfarer’s Cache (+Gold/+XP), or Bog-Miasma / Ash-Burn in deadly terrain.
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: '#2a1419', border: '1px solid #ef4444' }}>
                <strong>85–100 (Roads) / 79–100 (Wilds) • AMBUSH:</strong> Scaled Four-Zone Combat! Scouting Ahead lowers ambush odds by 6%.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
