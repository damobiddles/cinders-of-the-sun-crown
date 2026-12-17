import React, { useMemo, useState } from 'react';
import {
  ALL_CAMP_ROLES,
  CAMP_ROLE_META,
  getDefaultCampRoleForClass,
  type CampRole,
  type Hero,
  type OverlandState,
} from '@four-zones/shared';
import { getHeroPortrait } from '../assets/artMap.ts';
import { Flame, ShieldAlert, X } from 'lucide-react';

interface Props {
  heroes: Hero[];
  overland: OverlandState;
  onConfirmCamp: (campRoles: Record<string, CampRole>) => void;
  onClose: () => void;
}

export const CampfireModal: React.FC<Props> = ({
  heroes,
  overland,
  onConfirmCamp,
  onClose,
}) => {
  const living = useMemo(() => heroes.filter((h) => !h.isDead), [heroes]);
  const [roles, setRoles] = useState<Record<string, CampRole>>(() => {
    const initial: Record<string, CampRole> = {};
    for (const h of living) {
      initial[h.id] = getDefaultCampRoleForClass(h.classId);
    }
    return initial;
  });

  const supplies = overland.supplies ?? 6;
  const hasSupplies = supplies > 0;
  const isScouted = overland.scoutedHexId === overland.currentHexId;

  const preview = useMemo(() => {
    const counts: Record<CampRole, number> = {
      WATCH: 0,
      COOK: 0,
      SHARPEN: 0,
      MEDITATE: 0,
      SCOUT: 0,
    };
    for (const h of living) {
      const r = roles[h.id] ?? getDefaultCampRoleForClass(h.classId);
      counts[r] += 1;
    }
    const baseAmbush = hasSupplies ? 25 : 45;
    const ambushPct = isScouted ? 0 : Math.max(0, baseAmbush - counts.WATCH * 15);
    const totalHeal = (hasSupplies ? 6 : 2) + counts.COOK * 3;
    const sanityToRestore = living.filter((h) => (h.sanity ?? 10) < (h.maxSanity ?? 10)).length;
    return { counts, ambushPct, totalHeal, sanityToRestore };
  }, [living, roles, hasSupplies, isScouted]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Wilderness Campfire"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(8, 7, 12, 0.86)',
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
          maxWidth: 820,
          width: '100%',
          padding: 20,
          maxHeight: '90vh',
          overflowY: 'auto',
          borderColor: '#b89348',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flame size={20} color="#e3cea3" />
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.25rem', color: '#e3cea3' }}>
              Pitch Camp for the Night
            </h2>
          </div>
          <button type="button" className="btn" style={{ padding: '4px 10px' }} onClick={onClose}>
            <X size={15} /> Cancel
          </button>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: '#cbd5e1' }}>
          Assign each character a Campfire Role before Dawn breaks. Smart defaults are pre-selected — tweak any role below or rest immediately!
        </p>

        {/* Status & Live Dawn Preview Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 14,
            padding: '10px 12px',
            borderRadius: 4,
            background: '#110f19',
            border: '1px solid rgba(184, 147, 72, 0.35)',
            fontSize: '0.78rem',
            color: '#e2e8f0',
          }}
        >
          <span>
            <strong>{hasSupplies ? `🔥 Warm Camp (-1 Supply, ${supplies} left)` : '❄️ Cold Camp (0 Supplies)'}</strong>
          </span>
          <span>•</span>
          <span style={{ color: preview.ambushPct === 0 ? '#6ee7b7' : preview.ambushPct <= 15 ? '#fde68a' : '#fca5a5' }}>
            <ShieldAlert size={13} style={{ verticalAlign: 'middle', marginRight: 3 }} />
            Ambush Risk: <strong>{preview.ambushPct}%</strong>
            {isScouted ? ' (Scouted!)' : ''}
          </span>
          <span>•</span>
          <span>
            Heal: <strong>+{preview.totalHeal} HP</strong> each
            {preview.counts.COOK > 0 ? ' + Cleanse' : ''}
          </span>
          {preview.counts.SHARPEN > 0 && (
            <>
              <span>•</span>
              <span style={{ color: '#e3cea3' }}>🔨 +1 Effort (2 Fights)</span>
            </>
          )}
          {preview.counts.SCOUT > 0 && (
            <>
              <span>•</span>
              <span style={{ color: '#c4b5fd' }}>🗺️ Map Radius 2 (+{preview.counts.SCOUT * 15} XP)</span>
            </>
          )}
          {preview.sanityToRestore > 0 && (
            <>
              <span>•</span>
              <span style={{ color: '#d8b4fe' }}>🧠 Restores Sanity Heart ({preview.sanityToRestore} hero{preview.sanityToRestore === 1 ? '' : 'es'})</span>
            </>
          )}
        </div>

        {/* Hero Campfire Role Assignment */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
          {living.map((h) => {
            const curRole = roles[h.id] ?? getDefaultCampRoleForClass(h.classId);
            return (
              <div
                key={h.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 4,
                  background: '#110f19',
                  border: '1px solid rgba(146, 104, 199, 0.3)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <img
                    src={getHeroPortrait(h.classId, h.portraitId)}
                    alt={h.name}
                    width={36}
                    height={36}
                    style={{ width: 36, height: 36, borderRadius: 3, objectFit: 'cover', border: '1px solid #b89348' }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ fontSize: '0.9rem', color: '#f8fafc' }}>{h.name}</strong>{' '}
                    <span style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>
                      Tier {h.milestonesEarned ?? 0} {h.classId} • HP {h.hp}/{h.maxHp}
                      {(h.sanity ?? 10) < 10 ? ` • 🧠 Sanity ${h.sanity}/10` : ''}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {ALL_CAMP_ROLES.map((roleId) => {
                    const meta = CAMP_ROLE_META[roleId];
                    const selected = curRole === roleId;
                    return (
                      <button
                        key={roleId}
                        type="button"
                        className={`btn ${selected ? 'btn-gold' : ''}`}
                        style={{ padding: '5px 9px', fontSize: '0.74rem', minHeight: 32 }}
                        title={meta.description}
                        onClick={() => setRoles((prev) => ({ ...prev, [h.id]: roleId }))}
                      >
                        {meta.icon} {meta.label}{' '}
                        <span style={{ opacity: 0.8, fontSize: '0.68rem' }}>({meta.shortEffect})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className="btn btn-gold"
          style={{ width: '100%', padding: '11px 16px', fontSize: '0.95rem', fontWeight: 800 }}
          onClick={() => onConfirmCamp(roles)}
        >
          <Flame size={16} /> Rest Until Dawn (Restore Spells &amp; Utility Relics)
        </button>
      </div>
    </div>
  );
};
