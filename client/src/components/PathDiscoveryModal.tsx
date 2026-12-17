import React, { useState } from 'react';
import {
  PATH_CATALOG,
  type Hero,
  type PendingPathDiscovery,
} from '@four-zones/shared';
import { Flame, Gift, ShieldAlert, Sparkles, Star } from 'lucide-react';

interface Props {
  discovery: PendingPathDiscovery;
  heroes: Hero[];
  onResolve: (
    action: 'FOLLOW_OR_SOCKET' | 'GIFT' | 'SWITCH_AND_SHATTER' | 'DECLINE',
    targetHeroId?: string
  ) => void;
}

export const PathDiscoveryModal: React.FC<Props> = ({ discovery, heroes, onResolve }) => {
  const { item, finderHeroId, sourceLabel } = discovery;
  const def = PATH_CATALOG[item.pathId];
  const finder = heroes.find((h) => h.id === finderHeroId) ?? heroes[0];
  const allies = heroes.filter((h) => h.id !== finder?.id);
  const [giftTargetId, setGiftTargetId] = useState<string>(
    allies.find((a) => !a.activePathId || a.activePathId === item.pathId)?.id ?? allies[0]?.id ?? ''
  );
  const [confirmShatter, setConfirmShatter] = useState(false);

  if (!finder) return null;

  const finderPathId = finder.activePathId ?? null;
  const finderCount = finder.pathItems?.length ?? 0;
  const isSamePath = finderPathId === item.pathId;
  const isDifferentPath = Boolean(finderPathId && finderPathId !== item.pathId);
  const oldDef = finderPathId ? PATH_CATALOG[finderPathId] : null;
  const willMaster = isSamePath && finderCount === 5;

  const giftTarget = allies.find((a) => a.id === giftTargetId);
  const giftTargetDifferentPath = Boolean(
    giftTarget?.activePathId && giftTarget.activePathId !== item.pathId
  );

  return (
    <div className="duel-clash-backdrop" role="dialog" aria-modal="true" aria-label={`Path Relic: ${item.name}`}>
      <div
        className="stone-panel duel-clash-stage"
        style={{
          maxWidth: 660,
          width: '94vw',
          border: `2px solid ${def.accentColor}`,
          boxShadow: `0 24px 70px rgba(0,0,0,0.88), 0 0 42px ${def.accentColor}33`,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span
            className="badge"
            style={{
              background: `${def.accentColor}22`,
              border: `1px solid ${def.accentColor}77`,
              color: def.accentColor,
            }}
          >
            <Sparkles size={12} /> PATH RELIC DISCOVERED • {def.name.toUpperCase()} ({item.pieceIndex}/6)
          </span>
          <span style={{ fontSize: 'var(--text-xs)', color: '#94a3b8' }}>Found in {sourceLabel}</span>
        </div>

        <h2 className="font-display" style={{ margin: '0 0 4px', fontSize: '1.65rem', color: '#fef08a' }}>
          {item.name}
        </h2>
        <div style={{ fontSize: 'var(--text-xs)', color: def.accentColor, fontWeight: 700, marginBottom: 10 }}>
          Path of the {def.name} — {def.tagline}
        </div>

        <p
          style={{
            margin: '0 0 14px',
            fontFamily: 'var(--font-serif)',
            fontStyle: 'italic',
            fontSize: 'var(--text-base)',
            color: '#e2e8f0',
          }}
        >
          “{item.lore}”
        </p>

        {/* Mechanical Perk Card */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 10,
            background: 'rgba(15, 20, 32, 0.84)',
            border: `1px solid ${def.accentColor}66`,
            marginBottom: 16,
          }}
        >
          <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: '#f8fafc', marginBottom: 4 }}>
            <Star size={14} color={def.accentColor} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {item.description}
          </div>
          {item.grantedAbility && (
            <div style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1', marginTop: 4 }}>
              Ability: <strong>{item.grantedAbility.name}</strong> — {item.grantedAbility.description}
            </div>
          )}
          <div style={{ fontSize: 'var(--text-xs)', color: '#fde68a', marginTop: 6 }}>
            {def.masterySummary}
          </div>
        </div>

        {/* Primary Action for Finder */}
        {!isDifferentPath ? (
          <button
            type="button"
            className="btn btn-gold"
            style={{ width: '100%', padding: '12px 16px', fontSize: 'var(--text-base)', marginBottom: 12 }}
            onClick={() => onResolve('FOLLOW_OR_SOCKET')}
          >
            <Sparkles size={16} />{' '}
            {willMaster
              ? `Complete 6/6 ${def.name} Path & Claim Title "${def.title}"!`
              : isSamePath
                ? `Socket onto ${finder.name}’s ${def.name} Altar (${finderCount + 1}/6)`
                : `Begin the Path of the ${def.name} with ${finder.name} (1/6)`}
          </button>
        ) : (
          <div
            style={{
              padding: 12,
              borderRadius: 10,
              background: 'rgba(127, 29, 29, 0.28)',
              border: '1px solid rgba(248, 113, 113, 0.5)',
              marginBottom: 12,
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', color: '#fecaca', marginBottom: 8 }}>
              <ShieldAlert size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              <strong>{finder.name}</strong> currently follows the <strong>{oldDef?.name}</strong> Path ({finderCount}/6).
              Switching Paths will <strong>shatter all {finderCount} old relic(s) to ash</strong> (+{finderCount * 25} XP & +1 Hero Coin).
            </div>
            {!confirmShatter ? (
              <button
                type="button"
                className="btn btn-danger"
                style={{ width: '100%' }}
                onClick={() => setConfirmShatter(true)}
              >
                <Flame size={15} /> Forsake {oldDef?.name} & Switch to {def.name}…
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ flex: 1 }}
                  onClick={() => onResolve('SWITCH_AND_SHATTER')}
                >
                  <Flame size={15} /> Confirm: Shatter {finderCount} Relics & Begin {def.name}
                </button>
                <button type="button" className="btn" onClick={() => setConfirmShatter(false)}>
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}

        {/* Gift to Teammate */}
        {allies.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--stone-border)',
              marginBottom: 12,
            }}
          >
            <Gift size={15} color="#fde68a" />
            <span style={{ fontSize: 'var(--text-xs)', color: '#cbd5e1', fontWeight: 700 }}>
              Give Relic to Teammate:
            </span>
            <select
              value={giftTargetId}
              onChange={(e) => setGiftTargetId(e.target.value)}
              style={{
                flex: 1,
                minWidth: 160,
                background: '#11141c',
                color: '#f8fafc',
                border: '1px solid var(--stone-border)',
                borderRadius: 6,
                padding: '5px 8px',
                fontSize: 'var(--text-xs)',
              }}
            >
              {allies.map((a) => {
                const pLabel = a.activePathId
                  ? `${PATH_CATALOG[a.activePathId].name} ${a.pathItems?.length ?? 0}/6`
                  : 'No Path yet';
                return (
                  <option key={a.id} value={a.id}>
                    {a.name} ({pLabel})
                  </option>
                );
              })}
            </select>
            <button
              type="button"
              className="btn"
              disabled={!giftTargetId || giftTargetDifferentPath}
              title={
                giftTargetDifferentPath
                  ? `${giftTarget?.name} is already on another Path`
                  : `Gift ${item.name} to ${giftTarget?.name}`
              }
              onClick={() => onResolve('GIFT', giftTargetId)}
            >
              Gift →
            </button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={() => onResolve('DECLINE')}>
            Leave Undisturbed
          </button>
        </div>
      </div>
    </div>
  );
};
