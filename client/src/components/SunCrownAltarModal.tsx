import React from 'react';
import {
  SUN_CROWN_SHARDS,
  getActiveRealmBlessings,
  type OverlandState,
} from '@four-zones/shared';
import { CheckCircle2, Crown, Lock, Sparkles, X } from 'lucide-react';

interface Props {
  overland: OverlandState;
  onClose: () => void;
}

export const SunCrownAltarModal: React.FC<Props> = ({ overland, onClose }) => {
  const blessings = getActiveRealmBlessings(overland);

  return (
    <div
      role="dialog"
      aria-label="Reforging the Sun-Crown Altar"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 8, 14, 0.88)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 82,
        padding: 14,
      }}
    >
      <div
        className="stone-panel"
        style={{
          maxWidth: 820,
          width: '100%',
          maxHeight: '90dvh',
          overflowY: 'auto',
          padding: 20,
          borderColor: 'rgba(250, 204, 21, 0.58)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.82), 0 0 42px rgba(250, 204, 21, 0.16)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Crown size={22} color="#facc15" />
            <div>
              <h2 className="font-display" style={{ margin: 0, fontSize: '1.28rem', color: '#fef08a' }}>
                Reforging the Sun-Crown ({blessings.shardsLit}/6 Shards)
              </h2>
              <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                Conquer each Dungeon to relight its Crown Shard and unlock a permanent party-wide Realm Blessing.
              </div>
            </div>
          </div>
          <button type="button" className="btn" onClick={onClose}>
            <X size={15} /> Close
          </button>
        </div>

        {/* Centerpiece Visual SVG Sun-Crown with 6 Dynamic Shards */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '14px 10px',
            marginBottom: 16,
            borderRadius: 12,
            background: 'radial-gradient(ellipse at 50% 60%, rgba(250, 204, 21, 0.14), rgba(10, 13, 22, 0.92) 72%)',
            border: '1px solid rgba(250, 204, 21, 0.28)',
          }}
        >
          <svg viewBox="0 0 360 120" width="320" height="106" aria-hidden="true">
            <path
              d="M 42 96 L 62 34 L 116 64 L 180 18 L 244 64 L 298 34 L 318 96 Z"
              fill={blessings.shardsLit === 6 ? 'rgba(250, 204, 21, 0.22)' : 'rgba(250, 204, 21, 0.07)'}
              stroke={blessings.shardsLit > 0 ? '#facc15' : '#475569'}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {SUN_CROWN_SHARDS.map((shard, i) => {
              const lit = Boolean(overland.dungeons?.[shard.dungeonId]?.cleared);
              const positions = [
                { cx: 74, cy: 76 },
                { cx: 116, cy: 76 },
                { cx: 158, cy: 62 },
                { cx: 202, cy: 62 },
                { cx: 244, cy: 76 },
                { cx: 286, cy: 76 },
              ];
              const pos = positions[i];
              return (
                <g key={shard.dungeonId}>
                  {lit && (
                    <circle
                      cx={pos.cx}
                      cy={pos.cy}
                      r="17"
                      fill={shard.color}
                      opacity="0.24"
                    />
                  )}
                  <polygon
                    points={`${pos.cx},${pos.cy - 11} ${pos.cx + 9},${pos.cy} ${pos.cx},${pos.cy + 11} ${pos.cx - 9},${pos.cy}`}
                    fill={lit ? shard.color : '#1e293b'}
                    stroke={lit ? '#fef9c3' : '#475569'}
                    strokeWidth="1.8"
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* 6 Shard Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))', gap: 10 }}>
          {SUN_CROWN_SHARDS.map((shard) => {
            const lit = Boolean(overland.dungeons?.[shard.dungeonId]?.cleared);
            return (
              <div
                key={shard.dungeonId}
                className="parchment-card"
                style={{
                  padding: 12,
                  border: lit
                    ? `1.5px solid ${shard.color}aa`
                    : '1px solid rgba(148, 163, 184, 0.22)',
                  opacity: lit ? 1 : 0.78,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <strong style={{ color: lit ? shard.color : '#94a3b8', fontSize: '0.88rem' }}>
                    {shard.shardName}
                  </strong>
                  {lit ? (
                    <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.22)', color: '#6ee7b7', fontSize: '0.66rem' }}>
                      <CheckCircle2 size={11} /> LIT
                    </span>
                  ) : (
                    <span className="badge" style={{ background: 'rgba(51, 65, 85, 0.5)', color: '#94a3b8', fontSize: '0.66rem' }}>
                      <Lock size={11} /> SEALED
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginBottom: 6 }}>
                  {shard.dungeonName} • {shard.regionLabel}
                </div>
                <div style={{ fontSize: '0.8rem', color: lit ? '#f8fafc' : '#cbd5e1', fontWeight: lit ? 600 : 400 }}>
                  <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: 4, color: lit ? shard.color : '#64748b' }} />
                  {shard.blessingSummary}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
