import React from 'react';
import type { TerrainType } from '@four-zones/shared';

export const INK_BLACK = '#211912';
export const INK_SEPIA = '#5c4b37';
export const INK_CRIMSON = '#a31b1b';
export const INK_CRIMSON_BRIGHT = '#c81e1e';
export const PARCHMENT_BG = '#f4ecd6';
export const PARCHMENT_VEIL = '#09070e';
export const FOG_OBSIDIAN = '#09070e';

/** Shared SVG <defs> for warm pale parchment paper, subtle vignette, and crimson hover arrowhead */
export const ParchmentDefs: React.FC = () => (
  <defs>
    <radialGradient id="parchment-paper" cx="50%" cy="48%" r="68%">
      <stop offset="0%" stopColor="#f8f2e2" />
      <stop offset="65%" stopColor="#f1e6cc" />
      <stop offset="100%" stopColor="#e2d1ae" />
    </radialGradient>

    <radialGradient id="parchment-hover-glow" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stopColor="rgba(212, 162, 42, 0.28)" />
      <stop offset="100%" stopColor="rgba(212, 162, 42, 0.08)" />
    </radialGradient>

    <pattern id="parchment-fibers" width="120" height="120" patternUnits="userSpaceOnUse">
      <circle cx="18" cy="24" r="0.9" fill="#8b7355" opacity="0.16" />
      <circle cx="74" cy="14" r="0.7" fill="#6b563c" opacity="0.14" />
      <circle cx="104" cy="58" r="1.0" fill="#8b7355" opacity="0.12" />
      <circle cx="42" cy="86" r="0.8" fill="#6b563c" opacity="0.15" />
      <circle cx="88" cy="102" r="0.75" fill="#8b7355" opacity="0.13" />
      <path d="M 10 64 Q 24 61 36 65" stroke="#8b7355" strokeWidth="0.6" fill="none" opacity="0.12" />
      <path d="M 66 42 Q 82 45 96 40" stroke="#8b7355" strokeWidth="0.55" fill="none" opacity="0.11" />
    </pattern>

    {/* Layered Obsidian Shadow-Mist pattern for dark, brooding Fog of War */}
    <pattern id="fog-shadow-mist" width="240" height="240" patternUnits="userSpaceOnUse">
      <rect width="240" height="240" fill="#08060c" />
      <ellipse cx="48" cy="56" rx="74" ry="44" fill="#130e1e" opacity="0.72" />
      <ellipse cx="176" cy="40" rx="68" ry="38" fill="#161024" opacity="0.62" />
      <ellipse cx="122" cy="134" rx="88" ry="50" fill="#100c1a" opacity="0.78" />
      <ellipse cx="212" cy="176" rx="66" ry="42" fill="#171126" opacity="0.58" />
      <ellipse cx="42" cy="196" rx="72" ry="40" fill="#120d1d" opacity="0.66" />
      <ellipse cx="110" cy="78" rx="46" ry="26" fill="#06040a" opacity="0.68" />
      <ellipse cx="188" cy="120" rx="52" ry="28" fill="#050408" opacity="0.72" />
    </pattern>

    {/* Soft tattered smoky edge filter for the Fog of War boundary */}
    <filter id="fog-edge-blur" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="7" />
    </filter>

    <marker
      id="crimson-march-arrow"
      viewBox="0 0 12 12"
      refX="9"
      refY="6"
      markerWidth="8"
      markerHeight="8"
      orient="auto-start-reverse"
    >
      <path d="M 1 1.5 L 10.5 6 L 1 10.5 L 3.2 6 Z" fill={INK_CRIMSON_BRIGHT} />
    </marker>
  </defs>
);

/** Small deterministic offset so neighboring trees/mountains feel hand-sketched rather than copy-pasted */
function jitter(col: number, row: number, salt: number): number {
  const n = Math.sin(col * 12.9898 + row * 78.233 + salt * 37.719) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1; // -1..1
}

export const TerrainInkSketch: React.FC<{
  terrain: TerrainType;
  cx: number;
  cy: number;
  col: number;
  row: number;
  hasMajorSite?: boolean;
}> = React.memo(({ terrain, cx, cy, col, row, hasMajorSite = false }) => {
  const jx = jitter(col, row, 1) * 3;
  const jy = jitter(col, row, 2) * 2.5;
  const opacity = hasMajorSite ? 0.34 : 0.78;

  if (terrain === 'CAVE_PEAKS') {
    return (
      <g
        transform={`translate(${cx + jx}, ${cy + jy})`}
        stroke={INK_BLACK}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={opacity}
        style={{ pointerEvents: 'none' }}
      >
        <path d="M -26 14 L -10 -15 L 4 14" strokeWidth="1.5" fill="#e6dac0" fillOpacity="0.72" />
        <path d="M -6 14 L 11 -18 L 28 14" strokeWidth="1.8" fill="#e0d2b4" fillOpacity="0.82" />
        {/* Shadowed arched cavern mouth */}
        <path d="M -2 14 L -2 3 Q 6 -6 14 3 L 14 14 Z" fill="#1e1924" fillOpacity="0.82" stroke={INK_BLACK} strokeWidth="1.3" />
        <path d="M 3 1 L 5 5 M 9 0 L 8 4" stroke="#c4b5fd" strokeWidth="0.9" opacity="0.75" />
      </g>
    );
  }

  if (terrain === 'ELVEN_WOODS') {
    return (
      <g
        transform={`translate(${cx + jx}, ${cy + jy})`}
        stroke={INK_BLACK}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={opacity}
        style={{ pointerEvents: 'none' }}
      >
        {/* Delicate elven moon-arch & slender silver-canopy trees */}
        <ellipse cx="0" cy="4" rx="26" ry="15" fill="rgba(52, 211, 153, 0.12)" stroke="none" />
        <path d="M -18 12 L -18 -2 M -23 0 Q -18 -12 -13 0 Q -18 -3 -23 0 Z" strokeWidth="1.2" fill="#d9ece3" fillOpacity="0.7" />
        <path d="M 18 12 L 18 -3 M 13 -1 Q 18 -13 23 -1 Q 18 -4 13 -1 Z" strokeWidth="1.2" fill="#d9ece3" fillOpacity="0.7" />
        <path d="M -8 12 L -8 -4 Q 0 -15 8 -4 L 8 12" stroke="#475569" strokeWidth="1.5" />
        <circle cx="0" cy="-9" r="2.2" fill="#34d399" stroke="none" opacity="0.85" />
      </g>
    );
  }

  if (terrain === 'MOUNTAIN') {
    return (
      <g
        transform={`translate(${cx + jx}, ${cy + jy})`}
        stroke={INK_BLACK}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={opacity}
        style={{ pointerEvents: 'none' }}
      >
        {/* Left smaller peak */}
        <path d="M -26 12 L -12 -10 L 0 12" strokeWidth="1.5" fill="#ede2c7" fillOpacity="0.65" />
        <path d="M -12 -10 L -11 -1 M -9 -4 L -5 6 M -7 2 L -3 10" strokeWidth="0.9" opacity="0.7" />
        {/* Right main Tolkien peak with right-slope hatch shading */}
        <path d="M -8 14 L 9 -18 L 27 14" strokeWidth="1.8" fill="#ede2c7" fillOpacity="0.8" />
        <path d="M 9 -18 L 10 -6 L 14 2 M 13 -10 L 18 4 M 17 -3 L 22 10 M 11 4 L 15 12" strokeWidth="1" opacity="0.72" />
        {/* Ridge base accent */}
        <path d="M -29 14 Q -4 11 29 15" strokeWidth="0.8" opacity="0.45" />
      </g>
    );
  }

  if (terrain === 'VOLCANO') {
    return (
      <g
        transform={`translate(${cx + jx}, ${cy + jy})`}
        stroke={INK_BLACK}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={hasMajorSite ? 0.42 : 0.88}
        style={{ pointerEvents: 'none' }}
      >
        <path d="M -26 16 L -8 -14 L 8 -14 L 26 16" strokeWidth="1.9" fill="#e5d5b5" fillOpacity="0.8" />
        {/* Crater rim in crimson ink */}
        <ellipse cx="0" cy="-14" rx="8" ry="2.6" stroke={INK_CRIMSON} strokeWidth="1.4" fill="rgba(163, 27, 27, 0.24)" />
        {/* Rising smoke wisps */}
        <path d="M -2 -18 Q -7 -26 -1 -31 Q 6 -34 3 -39" stroke={INK_SEPIA} strokeWidth="1.1" strokeDasharray="3 2" />
        <path d="M 4 -18 Q 10 -24 7 -30" stroke={INK_CRIMSON} strokeWidth="0.95" opacity="0.75" />
        {/* Slope hatches */}
        <path d="M 7 -11 L 14 6 M 12 -4 L 20 13 M -11 -6 L -17 10" strokeWidth="1" opacity="0.65" />
      </g>
    );
  }

  if (terrain === 'FOREST') {
    const trees = [
      { x: -16, y: -4, s: 0.92 },
      { x: 2, y: -12, s: 1.05 },
      { x: 17, y: -2, s: 0.88 },
      { x: -6, y: 11, s: 0.95 },
      { x: 12, y: 12, s: 0.84 },
    ];
    return (
      <g
        transform={`translate(${cx + jx * 0.6}, ${cy + jy * 0.6})`}
        stroke={INK_BLACK}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={opacity}
        style={{ pointerEvents: 'none' }}
      >
        {trees.map((t, i) => (
          <g key={i} transform={`translate(${t.x}, ${t.y}) scale(${t.s})`}>
            {/* Sketched conifer / woodland crown */}
            <path d="M 0 -11 L -6 -2 L -3 -2 L -8 5 L 8 5 L 3 -2 L 6 -2 Z" strokeWidth="1.25" fill="#e6dab9" fillOpacity="0.6" />
            <line x1="0" y1="5" x2="0" y2="9" strokeWidth="1.3" />
          </g>
        ))}
      </g>
    );
  }

  if (terrain === 'LAKE') {
    return (
      <g
        transform={`translate(${cx}, ${cy})`}
        fill="none"
        strokeLinecap="round"
        opacity={hasMajorSite ? 0.45 : 0.82}
        style={{ pointerEvents: 'none' }}
      >
        <ellipse cx="0" cy="0" rx="34" ry="22" fill="rgba(130, 158, 168, 0.16)" stroke={INK_SEPIA} strokeWidth="1.15" />
        <ellipse cx="0" cy="0" rx="28" ry="16.5" stroke={INK_SEPIA} strokeWidth="0.7" strokeDasharray="6 4" opacity="0.65" />
        <path d="M -16 -3 Q -10 -6 -4 -3 T 8 -3 T 18 -3" stroke={INK_BLACK} strokeWidth="1" opacity="0.65" />
        <path d="M -12 5 Q -6 2 0 5 T 12 5" stroke={INK_BLACK} strokeWidth="0.95" opacity="0.6" />
      </g>
    );
  }

  if (terrain === 'RIVER') {
    return (
      <g
        transform={`translate(${cx}, ${cy})`}
        fill="none"
        strokeLinecap="round"
        opacity={opacity}
        style={{ pointerEvents: 'none' }}
      >
        <path d="M -6 -36 Q 8 -14 -4 0 T 5 36" stroke="rgba(120, 150, 162, 0.34)" strokeWidth="10" />
        <path d="M -10 -36 Q 4 -14 -8 0 T 1 36" stroke={INK_BLACK} strokeWidth="1.2" opacity="0.75" />
        <path d="M -2 -36 Q 12 -14 0 0 T 9 36" stroke={INK_BLACK} strokeWidth="1.2" opacity="0.75" />
        <path d="M -5 -16 Q 0 -10 -3 -4 M -1 10 Q 3 16 1 22" stroke={INK_SEPIA} strokeWidth="0.85" />
      </g>
    );
  }

  if (terrain === 'SEA') {
    return (
      <g
        transform={`translate(${cx}, ${cy})`}
        fill="none"
        stroke={INK_SEPIA}
        strokeLinecap="round"
        opacity={0.58}
        style={{ pointerEvents: 'none' }}
      >
        <path d="M -24 -12 Q -18 -16 -12 -12 T 0 -12 T 12 -12 T 24 -12" strokeWidth="1.05" />
        <path d="M -20 2 Q -14 -2 -8 2 T 4 2 T 16 2" strokeWidth="1.05" />
        <path d="M -24 15 Q -18 11 -12 15 T 0 15 T 12 15 T 24 15" strokeWidth="0.95" />
      </g>
    );
  }

  if (terrain === 'ROAD') {
    return (
      <g
        transform={`translate(${cx}, ${cy})`}
        fill="none"
        strokeLinecap="round"
        opacity={opacity}
        style={{ pointerEvents: 'none' }}
      >
        <path d="M -32 4 Q -8 -4 10 2 T 34 -3" stroke={INK_SEPIA} strokeWidth="1.4" strokeDasharray="5 4" />
        <path d="M -32 8 Q -8 0 10 6 T 34 1" stroke={INK_SEPIA} strokeWidth="0.95" strokeDasharray="4 5" opacity="0.65" />
      </g>
    );
  }

  if (terrain === 'SWAMP') {
    return (
      <g
        transform={`translate(${cx + jx}, ${cy + jy})`}
        stroke={INK_BLACK}
        fill="none"
        strokeLinecap="round"
        opacity={opacity}
        style={{ pointerEvents: 'none' }}
      >
        {/* Flat bog water lines */}
        <line x1="-22" y1="6" x2="-4" y2="6" strokeWidth="1" opacity="0.65" />
        <line x1="2" y1="12" x2="22" y2="12" strokeWidth="1" opacity="0.65" />
        <line x1="-14" y1="-6" x2="8" y2="-6" strokeWidth="0.9" opacity="0.55" />
        {/* Reeds & cattail tufts */}
        <path d="M -14 6 L -16 -5 M -12 6 L -11 -7 M -10 6 L -7 -3" strokeWidth="1.15" />
        <path d="M 10 12 L 8 1 M 12 12 L 13 -1 M 14 12 L 17 3" strokeWidth="1.15" />
        <circle cx="-11" cy="-7" r="1.3" fill={INK_BLACK} />
        <circle cx="13" cy="-1" r="1.3" fill={INK_BLACK} />
      </g>
    );
  }

  if (terrain === 'BARREN') {
    return (
      <g
        transform={`translate(${cx + jx}, ${cy + jy})`}
        stroke={INK_SEPIA}
        fill="none"
        strokeLinecap="round"
        opacity={opacity * 0.85}
        style={{ pointerEvents: 'none' }}
      >
        <path d="M -18 4 L -11 -4 L -3 4 M 6 -6 L 14 -12 L 20 -5" strokeWidth="1.15" />
        <path d="M -8 12 L 0 8 L 8 13" strokeWidth="0.95" />
        <circle cx="-16" cy="-10" r="1" fill={INK_SEPIA} />
        <circle cx="14" cy="8" r="1" fill={INK_SEPIA} />
        <circle cx="2" cy="-2" r="0.9" fill={INK_SEPIA} />
      </g>
    );
  }

  if (terrain === 'WITCHMOOR') {
    return (
      <g
        transform={`translate(${cx + jx}, ${cy + jy})`}
        stroke={INK_BLACK}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={opacity}
        style={{ pointerEvents: 'none' }}
      >
        {/* Tilted standing witch-stone */}
        <path d="M -18 10 L -15 -11 L -9 -14 L -6 10 Z" strokeWidth="1.4" fill="#d9cfb8" fillOpacity="0.82" />
        {/* Twisted bare rowan bough */}
        <path d="M 8 12 L 10 -4 M 10 -4 L 3 -12 M 10 -4 L 18 -10 M 10 2 L 17 -2" strokeWidth="1.25" />
        {/* Drifting moor-mist & crimson salt-ward rune */}
        <path d="M -24 14 Q -4 10 22 14" stroke={INK_SEPIA} strokeWidth="0.95" strokeDasharray="4 3" />
        <circle cx="-12" cy="-2" r="2.2" stroke={INK_CRIMSON} strokeWidth="1.1" />
      </g>
    );
  }

  // GRASSLAND: gentle Tolkien rolling hills & tiny grass ticks
  return (
    <g
      transform={`translate(${cx + jx}, ${cy + jy})`}
      stroke={INK_SEPIA}
      fill="none"
      strokeLinecap="round"
      opacity={hasMajorSite ? 0.28 : 0.56}
      style={{ pointerEvents: 'none' }}
    >
      <path d="M -22 4 Q -10 -7 2 4" strokeWidth="1.1" />
      <path d="M -4 11 Q 8 2 20 11" strokeWidth="1" />
      <path d="M -12 -10 L -14 -14 M -10 -10 L -9 -14 M 12 -6 L 10 -10 M 14 -6 L 15 -10" strokeWidth="0.95" />
    </g>
  );
});

/** Delicate sepia mist curves shown on unexplored ("Uncharted") parchment hexes */
export const UnchartedVeilSketch: React.FC<{ cx: number; cy: number; col: number; row: number }> =
  React.memo(({ cx, cy, col, row }) => {
    if ((col + row) % 3 !== 0) return null;
    const jx = jitter(col, row, 5) * 6;
    const jy = jitter(col, row, 6) * 5;
    return (
      <g
        transform={`translate(${cx + jx}, ${cy + jy})`}
        stroke={INK_SEPIA}
        fill="none"
        strokeLinecap="round"
        opacity={0.22}
        style={{ pointerEvents: 'none' }}
      >
        <path d="M -16 0 Q -6 -6 4 0 T 18 -1" strokeWidth="1" strokeDasharray="3 4" />
      </g>
    );
  });

/** Classic black-and-red ink cartographic compass rose watermark */
export const ParchmentCompassRose: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x}, ${y})`} opacity={0.32} style={{ pointerEvents: 'none' }}>
    <circle cx="0" cy="0" r="52" fill="none" stroke={INK_BLACK} strokeWidth="1.2" />
    <circle cx="0" cy="0" r="46" fill="none" stroke={INK_SEPIA} strokeWidth="0.8" strokeDasharray="3 3" />
    {/* Cardinal points */}
    <polygon points="0,-62 9,-10 0,-18 -9,-10" fill={INK_CRIMSON} stroke={INK_BLACK} strokeWidth="0.9" />
    <polygon points="0,62 9,10 0,18 -9,10" fill={INK_BLACK} />
    <polygon points="62,0 10,9 18,0 10,-9" fill={INK_BLACK} />
    <polygon points="-62,0 -10,9 -18,0 -10,-9" fill={INK_BLACK} />
    <text x="0" y="-68" textAnchor="middle" fontSize="14" fontFamily="serif" fontWeight="bold" fill={INK_CRIMSON}>
      N
    </text>
    <text x="0" y="78" textAnchor="middle" fontSize="12" fontFamily="serif" fontWeight="bold" fill={INK_BLACK}>
      S
    </text>
    <text x="74" y="4" textAnchor="middle" fontSize="12" fontFamily="serif" fontWeight="bold" fill={INK_BLACK}>
      E
    </text>
    <text x="-74" y="4" textAnchor="middle" fontSize="12" fontFamily="serif" fontWeight="bold" fill={INK_BLACK}>
      W
    </text>
  </g>
);
