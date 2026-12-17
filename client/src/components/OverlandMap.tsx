import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DANGER_RING_META,
  PATH_CATALOG,
  WORLD_REGIONS,
  canMoveToHex,
  getActiveRealmBlessings,
  getAveragePartyLevel,
  getDangerRingFromHub,
  getExpeditionStreakMeta,
  getPendingMilestoneLevel,
  getRegionForHex,
  type Hero,
  type OverlandState,
  type PartyVoteState,
  type PlayerSession,
} from '@four-zones/shared';
import { getHeroPortrait } from '../assets/artMap.ts';
import {
  FOG_OBSIDIAN,
  INK_BLACK,
  INK_CRIMSON,
  INK_CRIMSON_BRIGHT,
  INK_SEPIA,
  PARCHMENT_BG,
  ParchmentCompassRose,
  ParchmentDefs,
  TerrainInkSketch,
} from './ParchmentCartography.tsx';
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
  onEnterDungeon: (startFloor?: number) => void;
  onEnterPathLair: () => void;
  onScout: () => void;
  onCamp: () => void;
  onUseWaystone?: () => void;
  onPayRespects?: (traceId: string) => void;
  onOpenSunCrownAltar?: () => void;
  onOpenChronicle?: () => void;
  onOpenPerkHero?: (heroId: string) => void;
  onLeaderForceVote?: (optionId?: string) => void;
}

const HEX_R = 56;
const X_STEP = HEX_R * 1.5;
const Y_STEP = Math.sqrt(3) * HEX_R;
const OFFSET_X = 72;
const OFFSET_Y = 72;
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

const OverlandMapInner: React.FC<Props> = React.memo(({
  overland,
  heroes,
  partyGold,
  players = [],
  activeVote,
  isLeader = false,
  onMoveHex,
  onEnterTown,
  onEnterDungeon,
  onEnterPathLair,
  onScout,
  onCamp,
  onUseWaystone,
  onPayRespects,
  onOpenSunCrownAltar,
  onOpenChronicle,
  onOpenPerkHero,
  onLeaderForceVote,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportW, setViewportW] = useState(760);
  const [viewportH, setViewportH] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth <= 960
      ? Math.max(420, Math.min(580, Math.round(window.innerHeight * 0.54)))
      : VIEWPORT_H
  );
  const [mapZoom, setMapZoom] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth <= 960 ? 0.82 : 1
  );
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const panRafRef = useRef<number | null>(null);
  const pendingPanRef = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const [showMinimap, setShowMinimap] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 960 : true
  );
  const [showTableModal, setShowTableModal] = useState(false);
  const [hoveredHexId, setHoveredHexId] = useState<string | null>(null);
  const maxMorKaelFloor = Math.max(1, Math.min(5, overland.morKaelFloorUnlocked ?? 1));
  const [selectedMorKaelFloor, setSelectedMorKaelFloor] = useState<number>(maxMorKaelFloor);
  useEffect(() => {
    setSelectedMorKaelFloor(maxMorKaelFloor);
  }, [maxMorKaelFloor]);
  const maxVaelRimeFloor = Math.max(1, Math.min(7, overland.vaelRimeFloorUnlocked ?? 1));
  const [selectedVaelRimeFloor, setSelectedVaelRimeFloor] = useState<number>(maxVaelRimeFloor);
  useEffect(() => {
    setSelectedVaelRimeFloor(maxVaelRimeFloor);
  }, [maxVaelRimeFloor]);
  const onMoveHexRef = useRef(onMoveHex);
  onMoveHexRef.current = onMoveHex;

  useEffect(() => {
    setHoveredHexId(null);
    setPanOffset({ x: 0, y: 0 });
  }, [overland.currentHexId]);

  useEffect(() => {
    return () => {
      if (panRafRef.current !== null) {
        cancelAnimationFrame(panRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      setViewportW(el.clientWidth || 760);
      if (typeof window !== 'undefined') {
        setViewportH(
          window.innerWidth <= 960
            ? Math.max(420, Math.min(580, Math.round(window.innerHeight * 0.54)))
            : VIEWPORT_H
        );
      }
    };
    update();
    const obs = new ResizeObserver(update);
    obs.observe(el);
    window.addEventListener('resize', update);
    return () => {
      obs.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const avgLevel = getAveragePartyLevel(heroes);
  const realmBlessings = getActiveRealmBlessings(overland);
  const maxSupplies = 8 + realmBlessings.maxSuppliesBonus;
  const supplies = overland.supplies ?? 6;
  const expeditionStreak = overland.expeditionStreak ?? 0;
  const streakMeta = getExpeditionStreakMeta(expeditionStreak);
  const currentHex = overland.hexes[overland.currentHexId]!;
  const worldW = Math.max(2080, Math.round(OFFSET_X * 2 + overland.cols * X_STEP));
  const worldH = Math.max(1660, Math.round(OFFSET_Y * 2 + overland.rows * Y_STEP + Y_STEP * 0.5));
  const { cx: partyCx, cy: partyCy } = hexCenter(currentHex.col, currentHex.row);

  const vbW = Math.min(worldW, Math.max(320, viewportW / mapZoom));
  const vbH = Math.min(worldH, Math.max(280, viewportH / mapZoom));
  const vbX = Math.max(0, Math.min(Math.max(0, worldW - vbW), partyCx - vbW / 2 - panOffset.x / mapZoom));
  const vbY = Math.max(0, Math.min(Math.max(0, worldH - vbH), partyCy - vbH / 2 - panOffset.y / mapZoom));

  const currentRegionId = currentHex.regionId ?? getRegionForHex(currentHex.col, currentHex.row);
  const currentRegion = WORLD_REGIONS.find((r) => r.id === currentRegionId) ?? WORLD_REGIONS[0];
  const currentDangerRing = currentHex.dangerRing ?? getDangerRingFromHub(currentHex.col, currentHex.row);
  const currentDangerMeta = DANGER_RING_META[currentDangerRing] ?? DANGER_RING_META[1];
  const waystoneCount = overland.waystones ?? 0;

  const settlement = currentHex?.settlementId
    ? overland.settlements[currentHex.settlementId]
    : null;
  const dungeonLoc = currentHex?.dungeonId
    ? overland.dungeons[currentHex.dungeonId]
    : null;
  const pathLairLoc = Object.values(overland.pathLairs ?? {}).find(
    (l) => l.hexId === currentHex.id
  ) ?? null;
  const clearedCount = Object.values(overland.dungeons).filter((d) => d.cleared).length;

  // Local Compass calculations (memoized so panning/hovering doesn't re-sort all settlements & dungeons)
  const nearestSettlement = useMemo(
    () =>
      Object.values(overland.settlements)
        .map((s) => {
          const h = overland.hexes[s.hexId];
          const dist = Math.abs(h.col - currentHex.col) + Math.abs(h.row - currentHex.row);
          return { node: s, hex: h, dist };
        })
        .sort((a, b) => a.dist - b.dist)[0],
    [overland.settlements, overland.hexes, currentHex.col, currentHex.row]
  );

  const nearestDungeon = useMemo(
    () =>
      Object.values(overland.dungeons)
        .filter((d) => !d.cleared)
        .map((d) => {
          const h = overland.hexes[d.hexId];
          const dist = Math.abs(h.col - currentHex.col) + Math.abs(h.row - currentHex.row);
          return { node: d, hex: h, dist };
        })
        .sort((a, b) => a.dist - b.dist)[0],
    [overland.dungeons, overland.hexes, currentHex.col, currentHex.row]
  );

  // Memoized corner minimap dots (O(1) Set lookups, skipped during pan/hover frames)
  const minimapDots = useMemo(() => {
    const bossHexSet = new Set(
      Object.values(overland.roamingBosses ?? {})
        .filter((b) => !b.defeated)
        .map((b) => b.hexId)
    );
    const treasureSet = new Set(overland.treasureHexIds ?? []);
    const lairHexSet = new Set(
      Object.values(overland.pathLairs ?? {})
        .filter((l) => !l.cleared)
        .map((l) => l.hexId)
    );
    const dots: Array<{ id: string; cx: number; cy: number; fill: string }> = [];
    for (const h of Object.values(overland.hexes)) {
      if (!h.visited) continue;
      const { cx, cy } = hexCenter(h.col, h.row);
      const fill =
        h.id === overland.currentHexId
          ? '#facc15'
          : bossHexSet.has(h.id) || h.dungeonId || lairHexSet.has(h.id) || treasureSet.has(h.id)
            ? INK_CRIMSON_BRIGHT
            : h.settlementId || (overland.crookedRavenDiscovered && h.id === overland.crookedRavenHexId)
              ? '#f0e7d8'
              : h.terrain === 'SEA' || h.terrain === 'LAKE'
                ? '#648394'
                : '#cbb892';
      dots.push({ id: h.id, cx, cy, fill });
    }
    return dots;
  }, [
    overland.hexes,
    overland.roamingBosses,
    overland.treasureHexIds,
    overland.pathLairs,
    overland.currentHexId,
    overland.crookedRavenDiscovered,
    overland.crookedRavenHexId,
  ]);

  return (
    <div className="overland-layout-grid">
      {/* Left: Local Area Camera Viewport over 32x26 Realm */}
      <div className="stone-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0, maxWidth: '100%' }}>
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
            {onOpenChronicle && (
              <button
                type="button"
                className="btn"
                onClick={onOpenChronicle}
                title="Open Campaign Chronicle & Hall of Champions"
                style={{ padding: '4px 10px', fontSize: '0.74rem' }}
              >
                📜 Chronicle
              </button>
            )}
            <button
              type="button"
              className="btn"
              onClick={onOpenSunCrownAltar}
              title="Open the Reforging Sun-Crown Altar — view lit Shards & permanent party-wide Realm Blessings"
              style={{
                padding: '4px 10px',
                fontSize: '0.74rem',
                background: 'rgba(250, 204, 21, 0.18)',
                borderColor: 'rgba(250, 204, 21, 0.55)',
                color: '#fef08a',
              }}
            >
              <Crown size={13} /> Sun-Crown {clearedCount}/{Object.keys(overland.dungeons).length}
            </button>
            <span
              className="badge"
              title={
                supplies <= 0
                  ? 'Out of Supplies! Combat suffers -2 Atk (In the Dark) and Cold Camp only restores +2 HP. Buy Torch & Ration Packs in Town.'
                  : `Party Torchlight & Rations (max ${maxSupplies}). Consumes 1 on Make Camp (+${realmBlessings.warmCampHeal} HP) or every 2 turns marching in Night, Caves, Witchmoor, or Volcano.`
              }
              style={{
                background:
                  supplies <= 0
                    ? 'rgba(220, 38, 38, 0.28)'
                    : supplies <= 2
                      ? 'rgba(249, 115, 22, 0.24)'
                      : 'rgba(245, 158, 11, 0.2)',
                border:
                  supplies <= 0
                    ? '1px solid rgba(248, 113, 113, 0.7)'
                    : '1px solid rgba(245, 158, 11, 0.45)',
                color: supplies <= 0 ? '#fecaca' : supplies <= 2 ? '#fed7aa' : '#fde68a',
              }}
            >
              🕯 Supplies: {supplies}/{maxSupplies}
              {supplies <= 0 ? ' (Pitch Dark -2 Atk • Starving -1 HP/hex)' : ''}
            </span>
            {expeditionStreak > 0 && (
              <span
                className="badge"
                title={`Expedition Streak ${expeditionStreak}/5 (${streakMeta.label}): ${streakMeta.rewardMult}× XP & Gold, +${streakMeta.enemyAtkBonus} Enemy Atk, +${streakMeta.enemyDmgBonus} Enemy DMG. Return to any Town to safely bank +${expeditionStreak * 15}g & +${expeditionStreak * 5} Cinder Dust!`}
                style={{
                  background: 'rgba(234, 88, 12, 0.24)',
                  border: '1px solid rgba(251, 146, 60, 0.65)',
                  color: '#fdba74',
                }}
              >
                🔥 Streak {expeditionStreak}/5 ({streakMeta.rewardMult}× • Bank {expeditionStreak * 15}g)
              </span>
            )}
            <span
              className="badge"
              title={`${currentRegion.name} — ${currentRegion.subtitle}. Danger Ring ${currentDangerRing}: +${currentDangerMeta.atkBonus} Enemy Atk, +${currentDangerMeta.dmgBonus} Enemy DMG, ${currentDangerMeta.rewardMult}× XP & Gold!`}
              style={{
                background: 'rgba(15, 20, 32, 0.85)',
                border: `1px solid ${currentDangerMeta.color}88`,
                color: currentDangerMeta.color,
              }}
            >
              {currentRegion.name} • Ring {currentDangerRing}: {currentDangerMeta.label} ({currentDangerMeta.rewardMult}×)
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
          {players.filter((p) => p.connected).length > 1 && (
            <span style={{ color: isLeader ? '#fde68a' : '#93c5fd', fontWeight: 600 }}>
              <Crown size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              {isLeader
                ? 'You are navigating (Crown)'
                : 'Party Leader navigates • Click any adjacent hex to suggest a route'}
            </span>
          )}
        </div>

        {/* Active Party Destination Vote Banner (2+ human players) */}
        {activeVote &&
          (activeVote.kind === 'OVERLAND_HEX' ||
            activeVote.kind === 'ENTER_TOWN' ||
            activeVote.kind === 'ENTER_DUNGEON' ||
            activeVote.kind === 'ENTER_PATH_LAIR') && (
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

        {/* Zoomed Local Viewport — Pale Parchment Cartography (Touch-Pan & Zoom Enabled) */}
        <div
          ref={viewportRef}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            dragRef.current = {
              active: true,
              startX: e.clientX,
              startY: e.clientY,
              origX: panOffset.x,
              origY: panOffset.y,
            };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return;
            const dx = e.clientX - dragRef.current.startX;
            const dy = e.clientY - dragRef.current.startY;
            if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
              pendingPanRef.current = { x: dragRef.current.origX + dx, y: dragRef.current.origY + dy };
              if (panRafRef.current === null) {
                panRafRef.current = requestAnimationFrame(() => {
                  panRafRef.current = null;
                  if (pendingPanRef.current) {
                    setPanOffset(pendingPanRef.current);
                    pendingPanRef.current = null;
                  }
                });
              }
            }
          }}
          onPointerUp={() => {
            dragRef.current.active = false;
          }}
          onPointerCancel={() => {
            dragRef.current.active = false;
          }}
          style={{
            position: 'relative',
            width: '100%',
            height: viewportH,
            borderRadius: 4,
            overflow: 'hidden',
            border: '2px solid rgba(184, 147, 72, 0.55)',
            background: PARCHMENT_BG,
            boxShadow: 'inset 0 0 38px rgba(92, 68, 32, 0.28)',
            touchAction: 'none',
            cursor: 'grab',
          }}
        >
          {/* Floating Zoom & Center Controls for iPad / Touch & Desktop */}
          <div
            style={{
              position: 'absolute',
              top: 10,
              right: 10,
              zIndex: 12,
              display: 'flex',
              gap: 4,
              background: 'rgba(14, 12, 21, 0.88)',
              padding: 4,
              borderRadius: 3,
              border: '1px solid #4a3d2b',
            }}
          >
            <button
              type="button"
              className="btn"
              style={{ padding: '4px 9px', minHeight: 32, fontSize: '0.82rem' }}
              onClick={() => setMapZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
              title="Zoom Out"
            >
              −
            </button>
            <button
              type="button"
              className="btn"
              style={{ padding: '4px 9px', minHeight: 32, fontSize: '0.72rem' }}
              onClick={() => {
                setPanOffset({ x: 0, y: 0 });
                setMapZoom(typeof window !== 'undefined' && window.innerWidth <= 960 ? 0.82 : 1);
              }}
              title="Center on Party"
            >
              Center
            </button>
            <button
              type="button"
              className="btn"
              style={{ padding: '4px 9px', minHeight: 32, fontSize: '0.82rem' }}
              onClick={() => setMapZoom((z) => Math.min(1.35, Number((z + 0.15).toFixed(2))))}
              title="Zoom In"
            >
              +
            </button>
          </div>
          <svg
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            preserveAspectRatio="xMidYMid slice"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
          >
              <ParchmentDefs />

              {/* Warm Pale Parchment Base with Zero-Cost Repeating Fiber Pattern & Cartographic Frame */}
              <rect x="0" y="0" width={worldW} height={worldH} fill="url(#parchment-paper)" />
              <rect x="0" y="0" width={worldW} height={worldH} fill="url(#parchment-fibers)" style={{ pointerEvents: 'none' }} />
              <rect
                x="14"
                y="14"
                width={worldW - 28}
                height={worldH - 28}
                fill="none"
                stroke={INK_SEPIA}
                strokeWidth="1.5"
                opacity="0.35"
              />
              <ParchmentCompassRose x={150} y={180} />
              <ParchmentCompassRose x={worldW - 160} y={worldH - 160} />

              {/* 7 Calligraphic Parchment Region Banners across the 32x26 Realm */}
              <g style={{ pointerEvents: 'none' }}>
                {WORLD_REGIONS.map((reg) => {
                  const { cx, cy } = hexCenter(reg.centerCol, reg.centerRow);
                  return (
                    <g key={reg.id} transform={`translate(${cx}, ${cy})`}>
                      <text
                        textAnchor="middle"
                        y="0"
                        fontSize="24"
                        fontWeight="800"
                        letterSpacing="0.16em"
                        fill={reg.id === 'BLEAKMOOR_WITCHFELLS' || reg.id === 'EMBER_CALDERA' ? INK_CRIMSON : INK_SEPIA}
                        opacity="0.46"
                        style={{ fontFamily: 'var(--font-display, Georgia, serif)', textTransform: 'uppercase' }}
                      >
                        {reg.name}
                      </text>
                      <text
                        textAnchor="middle"
                        y="18"
                        fontSize="12"
                        fontStyle="italic"
                        letterSpacing="0.06em"
                        fill={INK_SEPIA}
                        opacity="0.42"
                        style={{ fontFamily: 'var(--font-serif, Georgia, serif)' }}
                      >
                        {reg.subtitle}
                      </text>
                    </g>
                  );
                })}
              </g>

              {useMemo(() => {
                const treasureSet = new Set(overland.treasureHexIds ?? []);
                const bossByHex = new Map(
                  Object.values(overland.roamingBosses ?? {})
                    .filter((b) => !b.defeated)
                    .map((b) => [b.hexId, b] as const)
                );
                const lairByHex = new Map(
                  Object.values(overland.pathLairs ?? {}).map((l) => [l.hexId, l] as const)
                );
                const traceByHex = new Map<string, NonNullable<OverlandState['hexTraces']>>();
                for (const tr of overland.hexTraces ?? []) {
                  const arr = traceByHex.get(tr.hexId) ?? [];
                  arr.push(tr);
                  traceByHex.set(tr.hexId, arr);
                }
                const hexValues = Object.values(overland.hexes);
                const visitedHexList = hexValues.filter((h) => h.visited);
                const unvisitedHexList = hexValues.filter((h) => !h.visited);

                // Find unvisited hexes bordering at least one visited hex for the soft smoky edge bleed
                const frontierFogHexes = unvisitedHexList.filter((h) => {
                  const offsets = h.col % 2 === 1
                    ? [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [0, -1]]
                    : [[1, -1], [1, 0], [0, 1], [-1, 0], [-1, -1], [0, -1]];
                  return offsets.some(([dc, dr]) => overland.hexes[`${h.col + dc},${h.row + dr}`]?.visited);
                });

                return (
                  <>
                    {/* Layer 1: Explored Parchment Hexes */}
                    {visitedHexList.map((h) => {
                      const { cx, cy } = hexCenter(h.col, h.row);
                      const isCurrent = h.id === overland.currentHexId;
                      const moveCheck = canMoveToHex(overland, h.id);
                      const dNode = h.dungeonId ? overland.dungeons[h.dungeonId] : null;
                      const sNode = h.settlementId ? overland.settlements[h.settlementId] : null;
                      const isTreasure = treasureSet.has(h.id);
                      const roamingBoss = bossByHex.get(h.id) ?? null;
                      const pathLair = lairByHex.get(h.id) ?? null;
                      const hexTraces = traceByHex.get(h.id) ?? [];
                      const hasTombstone = hexTraces.some((t) => t.kind === 'TOMBSTONE');
                      const hasBossScar = hexTraces.some((t) => t.kind === 'BOSS_SCAR');
                      const hasMajorSite = Boolean(
                        sNode ||
                          dNode ||
                          pathLair ||
                          roamingBoss ||
                          isTreasure ||
                          (h.landmarkId && overland.landmarks?.[h.landmarkId]) ||
                          (overland.crookedRavenDiscovered && h.id === overland.crookedRavenHexId)
                      );

                      return (
                        <g
                          key={h.id}
                          onMouseEnter={moveCheck.ok ? () => setHoveredHexId(h.id) : undefined}
                          onMouseLeave={moveCheck.ok ? () => setHoveredHexId((cur) => (cur === h.id ? null : cur)) : undefined}
                          onClick={moveCheck.ok ? () => onMoveHexRef.current(h.id) : undefined}
                          style={{ cursor: moveCheck.ok ? 'pointer' : 'default' }}
                        >
                          {/* Hex Fill & Subtle Thin Gold Grid Lines */}
                          <polygon
                            points={hexPoints(cx, cy)}
                            fill={
                              isCurrent
                                ? 'rgba(163, 27, 27, 0.08)'
                                : moveCheck.ok
                                  ? 'rgba(212, 162, 42, 0.06)'
                                  : h.terrain === 'SEA'
                                    ? 'rgba(148, 170, 178, 0.14)'
                                    : 'transparent'
                            }
                            stroke={
                              isCurrent
                                ? INK_CRIMSON
                                : moveCheck.ok
                                  ? 'rgba(184, 134, 32, 0.65)'
                                  : 'rgba(176, 134, 48, 0.34)'
                            }
                            strokeWidth={isCurrent ? 2 : moveCheck.ok ? 1.35 : 0.85}
                          />

                          {/* Hand-Drawn Ink Terrain Sketches */}
                          <TerrainInkSketch
                            terrain={h.terrain}
                            cx={cx}
                            cy={cy}
                            col={h.col}
                            row={h.row}
                            hasMajorSite={hasMajorSite}
                          />

                    {/* Subtle Terrain Label on Visited Empty Hexes */}
                    {h.visited && !hasMajorSite && h.terrain !== 'SEA' && (
                      <text
                        x={cx}
                        y={cy + 34}
                        textAnchor="middle"
                        fontSize="8.5"
                        fontFamily="var(--font-serif)"
                        letterSpacing="0.06em"
                        fill={INK_SEPIA}
                        fontWeight="600"
                        opacity={0.72}
                        style={{ pointerEvents: 'none' }}
                      >
                        {h.terrain}
                      </text>
                    )}

                    {/* Charcoal-Black Ink: Settlements & Hub Town */}
                    {h.visited && sNode && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="14"
                          fill={PARCHMENT_BG}
                          stroke={INK_BLACK}
                          strokeWidth={sNode.isHub ? '2.2' : '1.6'}
                        />
                        {sNode.isHub && (
                          <circle
                            cx={cx}
                            cy={cy - 10}
                            r="17"
                            fill="none"
                            stroke={INK_CRIMSON}
                            strokeWidth="1"
                            strokeDasharray="3 2"
                          />
                        )}
                        <text x={cx} y={cy - 5} textAnchor="middle" fontSize="13.5" fill={INK_BLACK} fontWeight="bold">
                          {sNode.isHub ? '★' : '⌂'}
                        </text>
                        <rect
                          x={cx - 50}
                          y={cy + 8}
                          width="100"
                          height="15"
                          rx="3"
                          fill="rgba(248, 242, 226, 0.92)"
                          stroke="rgba(33, 25, 18, 0.25)"
                          strokeWidth="0.8"
                        />
                        <text
                          x={cx}
                          y={cy + 18.5}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontFamily="var(--font-serif)"
                          fill={INK_BLACK}
                          fontWeight="bold"
                        >
                          {sNode.name.replace(' (Hub Town)', '')}
                        </text>
                      </g>
                    )}

                    {/* Charcoal-Black & Crimson Ink: The Crooked Raven */}
                    {h.visited && overland.crookedRavenDiscovered && h.id === overland.crookedRavenHexId && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="15"
                          fill={PARCHMENT_BG}
                          stroke={INK_BLACK}
                          strokeWidth="2"
                        />
                        <text x={cx} y={cy - 5} textAnchor="middle" fontSize="13" fill={INK_CRIMSON} fontWeight="bold">
                          🕯
                        </text>
                        <rect
                          x={cx - 56}
                          y={cy + 8}
                          width="112"
                          height="15"
                          rx="3"
                          fill="rgba(248, 242, 226, 0.94)"
                          stroke={INK_BLACK}
                          strokeWidth="0.8"
                        />
                        <text
                          x={cx}
                          y={cy + 18.5}
                          textAnchor="middle"
                          fontSize="9.2"
                          fontFamily="var(--font-serif)"
                          fill={INK_BLACK}
                          fontWeight="bold"
                        >
                          The Crooked Raven
                        </text>
                      </g>
                    )}

                    {/* Charcoal-Black Ink: Ancient Landmarks */}
                    {h.visited && h.landmarkId && overland.landmarks?.[h.landmarkId] && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="12.5"
                          fill={PARCHMENT_BG}
                          stroke={INK_BLACK}
                          strokeWidth="1.5"
                        />
                        <text x={cx} y={cy - 5.5} textAnchor="middle" fontSize="12.5" fill={INK_BLACK} fontWeight="bold">
                          ✦
                        </text>
                        <rect
                          x={cx - 54}
                          y={cy + 7}
                          width="108"
                          height="14.5"
                          rx="3"
                          fill="rgba(248, 242, 226, 0.9)"
                          stroke="rgba(33, 25, 18, 0.22)"
                          strokeWidth="0.7"
                        />
                        <text
                          x={cx}
                          y={cy + 17.5}
                          textAnchor="middle"
                          fontSize="8.8"
                          fontFamily="var(--font-serif)"
                          fill={INK_SEPIA}
                          fontWeight="bold"
                        >
                          {overland.landmarks[h.landmarkId].name}
                        </text>
                      </g>
                    )}

                    {/* Crimson-Red Ink: Dungeons */}
                    {h.visited && dNode && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="15"
                          fill={dNode.cleared ? PARCHMENT_BG : INK_CRIMSON}
                          stroke={INK_BLACK}
                          strokeWidth="1.8"
                        />
                        <text
                          x={cx}
                          y={cy - 5}
                          textAnchor="middle"
                          fontSize="14"
                          fill={dNode.cleared ? INK_BLACK : '#fdf6e7'}
                          fontWeight="bold"
                        >
                          {dNode.cleared ? '✓' : '☠'}
                        </text>
                        <rect
                          x={cx - 56}
                          y={cy + 8}
                          width="112"
                          height="15"
                          rx="3"
                          fill="rgba(248, 242, 226, 0.94)"
                          stroke={INK_CRIMSON}
                          strokeWidth="0.9"
                        />
                        <text
                          x={cx}
                          y={cy + 18.5}
                          textAnchor="middle"
                          fontSize="9.2"
                          fontFamily="var(--font-serif)"
                          fill={INK_CRIMSON}
                          fontWeight="bold"
                        >
                          {dNode.name}
                        </text>
                      </g>
                    )}

                    {/* Hand-Inked Persistent Traces: Fallen Character Tombstones & Boss Battle Scars */}
                    {h.visited && (hasTombstone || hasBossScar) && (
                      <g style={{ pointerEvents: 'none' }}>
                        {hasBossScar && (
                          <g transform={`translate(${cx + (hasMajorSite ? -24 : 0)}, ${cy + (hasMajorSite ? -22 : 12)})`}>
                            <circle
                              r="8"
                              fill="rgba(127, 29, 29, 0.22)"
                              stroke={INK_CRIMSON}
                              strokeWidth="1.2"
                              strokeDasharray="2.5 1.5"
                            />
                            <path d="M -4 -4 L 4 4 M 4 -4 L -4 4" stroke={INK_CRIMSON} strokeWidth="1.6" strokeLinecap="round" />
                          </g>
                        )}
                        {hasTombstone && (
                          <g transform={`translate(${cx + (hasMajorSite ? 24 : 0)}, ${cy + (hasMajorSite ? -22 : -10)})`}>
                            <path
                              d="M -7 7 L -7 -2 A 7 7 0 0 1 7 -2 L 7 7 Z"
                              fill="#e5dcc5"
                              stroke={INK_BLACK}
                              strokeWidth="1.6"
                            />
                            <path d="M 0 -5 L 0 3 M -3 -2 L 3 -2" stroke={INK_BLACK} strokeWidth="1.3" strokeLinecap="round" />
                          </g>
                        )}
                      </g>
                    )}

                    {/* Crimson-Red Ink: Buried Treasure X */}
                    {h.visited && isTreasure && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="14"
                          fill={PARCHMENT_BG}
                          stroke={INK_CRIMSON}
                          strokeWidth="2"
                          strokeDasharray="4 2"
                        />
                        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="16" fill={INK_CRIMSON_BRIGHT} fontWeight="bold">
                          ✕
                        </text>
                        <rect
                          x={cx - 48}
                          y={cy + 8}
                          width="96"
                          height="15"
                          rx="3"
                          fill="rgba(248, 242, 226, 0.94)"
                          stroke={INK_CRIMSON}
                          strokeWidth="0.8"
                        />
                        <text
                          x={cx}
                          y={cy + 18.5}
                          textAnchor="middle"
                          fontSize="9"
                          fontFamily="var(--font-serif)"
                          fill={INK_CRIMSON}
                          fontWeight="bold"
                        >
                          Buried Treasure
                        </text>
                      </g>
                    )}

                    {/* Crimson-Red Ink: Roaming Terrors */}
                    {h.visited && roamingBoss && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy - 10}
                          r="15.5"
                          fill={INK_CRIMSON_BRIGHT}
                          stroke={INK_BLACK}
                          strokeWidth="2"
                        />
                        <text x={cx} y={cy - 4.5} textAnchor="middle" fontSize="14.5" fill="#fdf6e7" fontWeight="bold">
                          ☠
                        </text>
                        <rect
                          x={cx - 54}
                          y={cy + 8}
                          width="108"
                          height="15"
                          rx="3"
                          fill="rgba(248, 242, 226, 0.95)"
                          stroke={INK_CRIMSON_BRIGHT}
                          strokeWidth="1"
                        />
                        <text
                          x={cx}
                          y={cy + 18.5}
                          textAnchor="middle"
                          fontSize="9.2"
                          fontFamily="var(--font-serif)"
                          fill={INK_CRIMSON_BRIGHT}
                          fontWeight="bold"
                        >
                          {roamingBoss.name}
                        </text>
                      </g>
                    )}

                    {/* Crimson-Red Ink: Path Lairs */}
                    {h.visited && pathLair && (
                      <g style={{ pointerEvents: 'none' }}>
                        <polygon
                          points={`${cx},${cy - 25} ${cx + 14},${cy - 10} ${cx},${cy + 5} ${cx - 14},${cy - 10}`}
                          fill={pathLair.cleared ? PARCHMENT_BG : INK_CRIMSON}
                          stroke={INK_BLACK}
                          strokeWidth="1.6"
                        />
                        <text
                          x={cx}
                          y={cy - 5.5}
                          textAnchor="middle"
                          fontSize="12.5"
                          fill={pathLair.cleared ? INK_BLACK : '#fdf6e7'}
                          fontWeight="bold"
                        >
                          {pathLair.cleared ? '✓' : '❖'}
                        </text>
                        <rect
                          x={cx - 54}
                          y={cy + 8}
                          width="108"
                          height="15"
                          rx="3"
                          fill="rgba(248, 242, 226, 0.94)"
                          stroke={INK_CRIMSON}
                          strokeWidth="0.85"
                        />
                        <text
                          x={cx}
                          y={cy + 18.5}
                          textAnchor="middle"
                          fontSize="9"
                          fontFamily="var(--font-serif)"
                          fill={INK_CRIMSON}
                          fontWeight="bold"
                        >
                          {PATH_CATALOG[pathLair.pathId].name} Lair
                        </text>
                      </g>
                    )}

                    {/* Bleakmoor Friendly NPCs & 3-Act Witch-Hunt Sites */}
                    {h.visited && overland.bleakmoor && (() => {
                      const bm = overland.bleakmoor;
                      let label: string | null = null;
                      let glyph = '✦';
                      let badgeFill = '#2d1b4e';
                      let textColor = '#fde68a';
                      let cleared = false;
                      if (h.id === bm.npcHexes.alden_grime) {
                        label = 'Alden Grime';
                        glyph = '⛨';
                        badgeFill = '#78350f';
                      } else if (h.id === bm.npcHexes.morwenna_blackshoe) {
                        label = 'Morwenna';
                        glyph = '☾';
                        badgeFill = '#4c1d95';
                      } else if (h.id === bm.siteHexes.crackedPit) {
                        label = 'Cracked Pit';
                        cleared = bm.pitCleared;
                        glyph = cleared ? '✓' : '☠';
                        badgeFill = cleared ? PARCHMENT_BG : INK_CRIMSON;
                        textColor = cleared ? INK_BLACK : '#fdf6e7';
                      } else if (h.id === bm.siteHexes.bloodAltar) {
                        label = 'Blood-Altar';
                        cleared = bm.altarCleared;
                        glyph = cleared ? '✓' : '☠';
                        badgeFill = cleared ? PARCHMENT_BG : INK_CRIMSON;
                        textColor = cleared ? INK_BLACK : '#fdf6e7';
                      } else if (h.id === bm.siteHexes.witchWell) {
                        label = 'Witch-Well';
                        cleared = bm.griseldaBound;
                        glyph = cleared ? '✓' : '♛';
                        badgeFill = cleared ? PARCHMENT_BG : '#7f1d1d';
                        textColor = cleared ? INK_BLACK : '#fde047';
                      }
                      if (!label) return null;
                      return (
                        <g style={{ pointerEvents: 'none' }}>
                          <circle
                            cx={cx}
                            cy={cy - 10}
                            r="14"
                            fill={badgeFill}
                            stroke={INK_BLACK}
                            strokeWidth="1.6"
                          />
                          <text
                            x={cx}
                            y={cy - 5.5}
                            textAnchor="middle"
                            fontSize="13"
                            fill={textColor}
                            fontWeight="bold"
                          >
                            {glyph}
                          </text>
                          <rect
                            x={cx - 46}
                            y={cy + 8}
                            width="92"
                            height="15"
                            rx="3"
                            fill="rgba(248, 242, 226, 0.95)"
                            stroke={INK_BLACK}
                            strokeWidth="0.9"
                          />
                          <text
                            x={cx}
                            y={cy + 18.5}
                            textAnchor="middle"
                            fontSize="9"
                            fontFamily="var(--font-serif)"
                            fill={INK_BLACK}
                            fontWeight="bold"
                          >
                            {label}
                          </text>
                        </g>
                      );
                    })()}

                    {/* Party Crimson Pennant */}
                    {isCurrent && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle cx={cx} cy={cy} r="13.5" fill={INK_CRIMSON_BRIGHT} stroke="#f8f2e2" strokeWidth="2.5" />
                        <circle cx={cx} cy={cy} r="15.5" fill="none" stroke={INK_BLACK} strokeWidth="1.2" />
                        <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11.5" fill="#fdf6e7" fontWeight="bold">
                          ★
                        </text>
                      </g>
                    )}

                    {/* Non-Leader Map Route Suggestion Ping */}
                    {overland.mapPing && overland.mapPing.hexId === h.id && (
                      <g style={{ pointerEvents: 'none' }}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r="26"
                          fill="rgba(250, 204, 21, 0.16)"
                          stroke="#f59e0b"
                          strokeWidth="2.5"
                          strokeDasharray="6 4"
                        />
                        <rect
                          x={cx - 56}
                          y={cy - 44}
                          width="112"
                          height="18"
                          rx="9"
                          fill="#18120a"
                          stroke="#facc15"
                          strokeWidth="1.2"
                        />
                        <text
                          x={cx}
                          y={cy - 32}
                          textAnchor="middle"
                          fontSize="9.5"
                          fill="#fef08a"
                          fontWeight="bold"
                        >
                          ✦ {overland.mapPing.playerName} suggests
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
                            fill={INK_CRIMSON}
                            stroke={PARCHMENT_BG}
                            strokeWidth="1.5"
                          />
                          <text
                            x={cx}
                            y={cy - 27}
                            textAnchor="middle"
                            fontSize="9.5"
                            fill="#fdf6e7"
                            fontWeight="800"
                          >
                            VOTE {Object.values(activeVote.votesByPlayerId).filter((v) => v === h.id).length}
                          </text>
                        </g>
                      )}
                    </g>
                      );
                    })}

                    {/* Layer 2A: Soft Tattered Smoky Edge Bleed on Fog Frontier */}
                    <g filter="url(#fog-edge-blur)" opacity={0.65} style={{ pointerEvents: 'none' }}>
                      {frontierFogHexes.map((h) => {
                        const { cx, cy } = hexCenter(h.col, h.row);
                        return (
                          <polygon
                            key={`fog-edge-${h.id}`}
                            points={hexPoints(cx, cy, HEX_R + 5)}
                            fill={FOG_OBSIDIAN}
                          />
                        );
                      })}
                    </g>

                    {/* Layer 2B: Seamless Obsidian Shadow-Mist Fog of War (Zero Marks, Zero Seam Bleed) */}
                    <g style={{ pointerEvents: 'none' }}>
                      {unvisitedHexList.map((h) => {
                        const { cx, cy } = hexCenter(h.col, h.row);
                        return (
                          <polygon
                            key={`fog-${h.id}`}
                            points={hexPoints(cx, cy, HEX_R + 2)}
                            fill="url(#fog-shadow-mist)"
                            stroke="none"
                          />
                        );
                      })}
                    </g>

                    {/* Layer 2C: Clickable Adjacent Frontier Fog Hexes Only (Dim Tarnished-Gold Outline) */}
                    {unvisitedHexList.map((h) => {
                      const moveCheck = canMoveToHex(overland, h.id);
                      const hasPing = Boolean(overland.mapPing && overland.mapPing.hexId === h.id);
                      const hasVote =
                        activeVote?.kind === 'OVERLAND_HEX' &&
                        Object.values(activeVote.votesByPlayerId).includes(h.id);
                      if (!moveCheck.ok && !hasPing && !hasVote) return null;
                      const { cx, cy } = hexCenter(h.col, h.row);
                      return (
                        <g
                          key={`fog-act-${h.id}`}
                          onMouseEnter={moveCheck.ok ? () => setHoveredHexId(h.id) : undefined}
                          onMouseLeave={moveCheck.ok ? () => setHoveredHexId((cur) => (cur === h.id ? null : cur)) : undefined}
                          onClick={moveCheck.ok ? () => onMoveHexRef.current(h.id) : undefined}
                          style={{ cursor: moveCheck.ok ? 'pointer' : 'default' }}
                        >
                          {moveCheck.ok && (
                            <polygon
                              points={hexPoints(cx, cy, HEX_R - 1.5)}
                              fill="rgba(70, 39, 104, 0.14)"
                              stroke="rgba(184, 147, 72, 0.56)"
                              strokeWidth="1.5"
                              strokeDasharray="6 4"
                            />
                          )}
                          {hasPing && overland.mapPing && (
                            <g style={{ pointerEvents: 'none' }}>
                              <circle
                                cx={cx}
                                cy={cy}
                                r="26"
                                fill="rgba(250, 204, 21, 0.16)"
                                stroke="#f59e0b"
                                strokeWidth="2.5"
                                strokeDasharray="6 4"
                              />
                              <rect
                                x={cx - 56}
                                y={cy - 44}
                                width="112"
                                height="18"
                                rx="4"
                                fill="#110f19"
                                stroke="#b89348"
                                strokeWidth="1.2"
                              />
                              <text
                                x={cx}
                                y={cy - 32}
                                textAnchor="middle"
                                fontSize="9.5"
                                fill="#e3cea3"
                                fontWeight="bold"
                              >
                                ✦ {overland.mapPing.playerName} suggests
                              </text>
                            </g>
                          )}
                          {hasVote && activeVote && (
                            <g style={{ pointerEvents: 'none' }}>
                              <rect
                                x={cx - 28}
                                y={cy - 40}
                                width="56"
                                height="18"
                                rx="4"
                                fill={INK_CRIMSON}
                                stroke="#e3cea3"
                                strokeWidth="1.3"
                              />
                              <text
                                x={cx}
                                y={cy - 27}
                                textAnchor="middle"
                                fontSize="9.5"
                                fill="#fdf6e7"
                                fontWeight="800"
                              >
                                VOTE {Object.values(activeVote.votesByPlayerId).filter((v) => v === h.id).length}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </>
                );
              }, [overland, activeVote])}

              {/* Dashed Crimson Hover March Arrow + Hovered Hex Highlight + Floating Callout (No Spoilers on Unvisited) */}
              {hoveredHexId && (() => {
                const hHex = overland.hexes[hoveredHexId];
                if (!hHex || !canMoveToHex(overland, hoveredHexId).ok) return null;
                const { cx: hx, cy: hy } = hexCenter(hHex.col, hHex.row);
                const dx = hx - partyCx;
                const dy = hy - partyCy;
                const dist = Math.hypot(dx, dy) || 1;
                const startX = partyCx + (dx / dist) * 18;
                const startY = partyCy + (dy / dist) * 18;
                const endX = hx - (dx / dist) * 16;
                const endY = hy - (dy / dist) * 16;

                let calloutText = 'March into the Uncharted →';
                if (hHex.visited) {
                  const sName = hHex.settlementId ? overland.settlements[hHex.settlementId]?.name.replace(' (Hub Town)', '') : null;
                  const dName = hHex.dungeonId ? overland.dungeons[hHex.dungeonId]?.name : null;
                  const lName = Object.values(overland.pathLairs ?? {}).find((l) => l.hexId === hHex.id)?.name ?? null;
                  const bName = Object.values(overland.roamingBosses ?? {}).find((b) => !b.defeated && b.hexId === hHex.id)?.name ?? null;
                  const tLabel = (overland.treasureHexIds ?? []).includes(hHex.id) ? 'Buried Treasure ✕' : null;
                  const destLabel = sName ?? dName ?? bName ?? lName ?? tLabel ?? `${hHex.terrain} Wilds`;
                  calloutText = `March to ${destLabel} →`;
                }
                const boxW = Math.max(134, calloutText.length * 6.4 + 22);

                return (
                  <g style={{ pointerEvents: 'none' }}>
                    <polygon
                      points={hexPoints(hx, hy, HEX_R - 1.5)}
                      fill={hHex.visited ? 'url(#parchment-hover-glow)' : 'rgba(184, 147, 72, 0.16)'}
                      stroke={hHex.visited ? '#b57f14' : '#e3cea3'}
                      strokeWidth="2.2"
                    />
                    <line
                      x1={startX}
                      y1={startY}
                      x2={endX}
                      y2={endY}
                      stroke={INK_CRIMSON_BRIGHT}
                      strokeWidth="2.6"
                      strokeDasharray="6 4"
                      markerEnd="url(#crimson-march-arrow)"
                    />
                    <rect
                      x={hx - boxW / 2}
                      y={hy - 46}
                      width={boxW}
                      height="22"
                      rx="3"
                      fill={hHex.visited ? '#fbf6e8' : '#110f19'}
                      stroke={hHex.visited ? INK_CRIMSON_BRIGHT : '#b89348'}
                      strokeWidth="1.5"
                    />
                    <text
                      x={hx}
                      y={hy - 31.5}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontFamily="var(--font-serif)"
                      fontWeight="700"
                      fill={hHex.visited ? INK_CRIMSON : '#e3cea3'}
                    >
                      {calloutText}
                    </text>
                  </g>
                );
              })()}
            </svg>

          {/* Corner Discovered Minimap — Explored Parchment Carving Out of Obsidian Void */}
          {showMinimap && (
            <div
              style={{
                position: 'absolute',
                right: 10,
                bottom: 10,
                width: 208,
                height: 166,
                borderRadius: 4,
                background: 'rgba(9, 7, 14, 0.96)',
                border: '1.5px solid #4a3d2b',
                padding: 4,
                boxShadow: '0 8px 24px rgba(0,0,0,0.65)',
              }}
            >
              <svg viewBox={`0 0 ${worldW} ${worldH}`} style={{ width: '100%', height: '100%' }}>
                {minimapDots.map((d) => (
                  <circle key={d.id} cx={d.cx} cy={d.cy} r={28} fill={d.fill} />
                ))}
              </svg>
            </div>
          )}
        </div>

        <div style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <span>★ Hub Town</span>
          <span>⌂ Settlement (10)</span>
          <span>✦ Landmark (8)</span>
          <span style={{ color: '#fca5a5' }}>❖ Path Lair (6)</span>
          <span style={{ color: '#fca5a5' }}>✕ Treasure</span>
          <span style={{ color: '#fca5a5' }}>☠ Dungeon / Terror</span>
          <span style={{ color: 'var(--gold-bright)' }}>Hover & click any adjacent hex to march (d100)</span>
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
                alt="The Crooked Raven haunted forest tavern"
                width={320}
                height={150}
                loading="lazy"
                decoding="async"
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
              <p style={{ margin: '0 0 10px', fontFamily: 'var(--font-serif)', fontSize: '1.02rem', color: '#e2e8f0' }}>
                {dungeonLoc.subtitle} —{' '}
                {dungeonLoc.id === 'mor_kael'
                  ? `Checkpoint Unlocked: Floor ${maxMorKaelFloor}/5${overland.morKaelCleared ? ' (Hollow Sovereign Vanquished ✓)' : ''}.`
                  : dungeonLoc.id === 'vael_rime'
                    ? `Checkpoint Unlocked: Floor ${maxVaelRimeFloor}/7${overland.vaelRimeCleared ? ' (Glacier Monarch Vanquished ✓)' : ''}.`
                    : dungeonLoc.cleared
                      ? 'Already Conquered!'
                      : 'A dark dungeon floorplan awaits inside.'}
              </p>
              {dungeonLoc.id === 'mor_kael' && maxMorKaelFloor > 1 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                  {Array.from({ length: maxMorKaelFloor }, (_, idx) => idx + 1).map((fl) => (
                    <button
                      key={fl}
                      type="button"
                      className={`btn ${selectedMorKaelFloor === fl ? 'btn-gold' : ''}`}
                      style={{ padding: '4px 10px', fontSize: '0.74rem', minHeight: 32 }}
                      onClick={() => setSelectedMorKaelFloor(fl)}
                    >
                      Floor {fl}
                    </button>
                  ))}
                </div>
              )}
              {dungeonLoc.id === 'vael_rime' && maxVaelRimeFloor > 1 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                  {Array.from({ length: maxVaelRimeFloor }, (_, idx) => idx + 1).map((fl) => (
                    <button
                      key={fl}
                      type="button"
                      className={`btn ${selectedVaelRimeFloor === fl ? 'btn-gold' : ''}`}
                      style={{ padding: '4px 10px', fontSize: '0.74rem', minHeight: 32 }}
                      onClick={() => setSelectedVaelRimeFloor(fl)}
                    >
                      Floor {fl}
                    </button>
                  ))}
                </div>
              )}
              <button
                className="btn btn-danger"
                style={{ width: '100%' }}
                disabled={dungeonLoc.id !== 'mor_kael' && dungeonLoc.id !== 'vael_rime' && dungeonLoc.cleared}
                onClick={() =>
                  onEnterDungeon(
                    dungeonLoc.id === 'mor_kael'
                      ? selectedMorKaelFloor
                      : dungeonLoc.id === 'vael_rime'
                        ? selectedVaelRimeFloor
                        : undefined
                  )
                }
              >
                <Skull size={16} />{' '}
                {dungeonLoc.id === 'mor_kael'
                  ? `Enter Black Spire (Floor ${selectedMorKaelFloor}/5)`
                  : dungeonLoc.id === 'vael_rime'
                    ? `Enter Frostbound Citadel (Floor ${selectedVaelRimeFloor}/7)`
                    : dungeonLoc.cleared
                      ? 'Dungeon Cleared ✓'
                      : `Enter ${dungeonLoc.name}`}
              </button>
            </>
          ) : pathLairLoc ? (
            <>
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  color: PATH_CATALOG[pathLairLoc.pathId].accentColor,
                  marginTop: 4,
                }}
              >
                ❖ PATH OF THE {PATH_CATALOG[pathLairLoc.pathId].name.toUpperCase()} LAIR
              </div>
              <h2 style={{ margin: '2px 0 6px', fontSize: '1.22rem' }}>{pathLairLoc.name}</h2>
              <p style={{ margin: '0 0 12px', fontFamily: 'var(--font-serif)', fontSize: '1rem', color: '#e2e8f0' }}>
                Guarded by <strong>{pathLairLoc.guardianName}</strong> ({pathLairLoc.guardianTitle}).{' '}
                {pathLairLoc.cleared
                  ? 'You have already claimed this Lair’s sacred Path Relic!'
                  : `Defeat the guardian to claim a guaranteed ${PATH_CATALOG[pathLairLoc.pathId].name} Path Relic!`}
              </p>
              <button
                className="btn btn-gold"
                style={{ width: '100%' }}
                disabled={pathLairLoc.cleared}
                onClick={onEnterPathLair}
              >
                <Sparkles size={16} />{' '}
                {pathLairLoc.cleared
                  ? 'Path Lair Cleared ✓'
                  : `Challenge ${pathLairLoc.guardianName}`}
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
                  disabled={
                    overland.scoutedHexId === currentHex.id ||
                    (players.filter((p) => p.connected).length > 1 && !isLeader)
                  }
                  onClick={onScout}
                  title={
                    players.filter((p) => p.connected).length > 1 && !isLeader
                      ? 'Only the Party Leader (Crown) can scout ahead'
                      : 'Roll WIS/DEX vs TN 11 to reveal 2 hexes and secure camp'
                  }
                >
                  <Eye size={15} />{' '}
                  {overland.scoutedHexId === currentHex.id
                    ? 'Area Scouted ✓'
                    : players.filter((p) => p.connected).length > 1 && !isLeader
                      ? 'Scout (Leader)'
                      : 'Scout Ahead'}
                </button>
                <button
                  className="btn btn-gold"
                  onClick={onCamp}
                  title={
                    supplies > 0
                      ? overland.scoutedHexId === currentHex.id
                        ? 'Warm Camp (-1 Supply): Safe +5 HP all & advance to Dawn'
                        : 'Warm Camp (-1 Supply): +5 HP & Dawn, 25% Night-Watch Ambush risk unless scouted'
                      : overland.scoutedHexId === currentHex.id
                        ? 'Cold Camp (0 Supplies): +2 HP all & advance to Dawn'
                        : 'Cold Camp (0 Supplies): +2 HP & Dawn, 45% Night-Watch Ambush risk unless scouted'
                  }
                >
                  <Flame size={15} />{' '}
                  {supplies > 0 ? `Make Camp (+${realmBlessings.warmCampHeal} HP, -1 Supply)` : 'Cold Camp (+2 HP)'}
                </button>
              </div>
              {onUseWaystone && (
                <button
                  type="button"
                  className="btn"
                  disabled={waystoneCount <= 0}
                  onClick={onUseWaystone}
                  style={{
                    width: '100%',
                    marginTop: 8,
                    justifyContent: 'center',
                    borderColor: waystoneCount > 0 ? 'rgba(196, 181, 253, 0.65)' : undefined,
                    background: waystoneCount > 0 ? 'rgba(82, 57, 126, 0.42)' : undefined,
                    color: waystoneCount > 0 ? '#ede9fe' : '#94a3b8',
                  }}
                  title={
                    waystoneCount > 0
                      ? `Shatter 1 Waystone of Return to warp immediately to ${nearestSettlement?.node.name ?? 'the nearest settlement'} (Overland only)`
                      : 'Buy a Waystone of Return (120g) at any Town or win one from Bosses & Elites'
                  }
                >
                  <Sparkles size={14} /> Waystone of Return ({waystoneCount}/3)
                  {waystoneCount > 0 && nearestSettlement ? ` → ${nearestSettlement.node.name}` : ''}
                </button>
              )}
            </>
          )}

          {(() => {
            const hereTraces = (overland.hexTraces ?? []).filter((t) => t.hexId === currentHex.id);
            if (hereTraces.length === 0) return null;
            return (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {hereTraces.map((tr) => (
                  <div
                    key={tr.id}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 9,
                      background:
                        tr.kind === 'TOMBSTONE'
                          ? 'rgba(15, 20, 32, 0.85)'
                          : 'rgba(127, 29, 29, 0.28)',
                      border:
                        tr.kind === 'TOMBSTONE'
                          ? '1px solid rgba(148, 163, 184, 0.45)'
                          : '1px solid rgba(248, 113, 113, 0.45)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        color: tr.kind === 'TOMBSTONE' ? '#e2e8f0' : '#fca5a5',
                        marginBottom: 2,
                      }}
                    >
                      {tr.kind === 'TOMBSTONE' ? '🪦 Fallen Cairn — ' : '⚔ Battle Scar — '}
                      {tr.title}
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontStyle: 'italic',
                        fontSize: '0.82rem',
                        color: '#cbd5e1',
                        marginBottom: tr.kind === 'TOMBSTONE' && !tr.paidRespects ? 8 : 0,
                      }}
                    >
                      {tr.epitaph}
                    </div>
                    {tr.kind === 'TOMBSTONE' && onPayRespects && (
                      <button
                        type="button"
                        className="btn btn-gold"
                        disabled={Boolean(tr.paidRespects)}
                        onClick={() => onPayRespects(tr.id)}
                        style={{ width: '100%', padding: '5px 10px', fontSize: '0.76rem' }}
                      >
                        {tr.paidRespects
                          ? '🕯 Respects Paid ✓'
                          : '🕯 Pay Respects (+1 Hero Coin)'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            );
          })()}

          <div style={{ marginTop: 14, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {heroes.map((h) => {
              const pendingPerkLvl = getPendingMilestoneLevel(h);
              return (
                <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(0,0,0,0.08)', padding: '4px 8px', borderRadius: 6, fontSize: '0.74rem' }}>
                  <img
                    src={getHeroPortrait(h.classId, h.portraitId)}
                    alt={h.name}
                    width={20}
                    height={20}
                    loading="lazy"
                    decoding="async"
                    style={{ width: 20, height: 20, borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <strong>{h.name}</strong>
                  <span>Tier {h.milestonesEarned ?? Math.max(0, Math.min(4, Math.floor(((h.level ?? 1) - 1) / 2)))}</span>
                  <span style={{ color: '#fca5a5' }}>{h.hp}/{h.maxHp}</span>
                  {pendingPerkLvl && onOpenPerkHero && (
                    <button
                      type="button"
                      className="btn btn-gold"
                      onClick={() => onOpenPerkHero(h.id)}
                      style={{ padding: '2px 7px', fontSize: '0.68rem', minHeight: 24 }}
                    >
                      ✨ Tier {Math.max(1, Math.min(4, Math.floor(pendingPerkLvl / 2)))} Perk!
                    </button>
                  )}
                </div>
              );
            })}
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
                {d.name} (Tier {Math.min(4, d.recommendedLevel)})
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
});

export const OverlandMap: React.FC<Props> = React.memo((props) => {
  if (!props.overland.hexes[props.overland.currentHexId]) return null;
  return <OverlandMapInner {...props} />;
});
