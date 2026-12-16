import React, { useEffect, useState } from 'react';
import type { HeroClassId } from '@four-zones/shared';
import { getHeroPortrait } from '../assets/artMap.ts';
import { soundEngine } from '../audio/soundEngine.ts';

export interface ActiveBark {
  id: string;
  heroName: string;
  classId: HeroClassId;
  portraitId?: string;
  text: string;
  durationMs?: number;
  reply?: {
    heroName: string;
    classId: HeroClassId;
    portraitId?: string;
    text: string;
  };
}

interface Props {
  bark: ActiveBark | null;
  onDismiss?: () => void;
}

export const CharacterBarkToast: React.FC<Props> = React.memo(({ bark, onDismiss }) => {
  const [showReply, setShowReply] = useState(false);

  useEffect(() => {
    setShowReply(false);
    if (!bark) return;
    soundEngine.playBarkCue();
    if (!bark.reply) return;
    const t = setTimeout(() => setShowReply(true), 1100);
    return () => clearTimeout(t);
  }, [bark?.id, bark?.reply]);

  if (!bark) return null;

  const durationMs = bark.durationMs ?? (bark.reply ? 8500 : 6500);

  return (
    <div
      key={bark.id}
      role="status"
      aria-live="polite"
      className="character-bark-toast"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      {/* Primary Character Dialogue Plaque */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          gap: 13,
          padding: '11px 34px 13px 13px',
          borderRadius: 4,
          backgroundColor: '#110f19',
          border: '1.5px solid #b89348',
          borderLeft: '4px solid #b89348',
          boxShadow: '0 14px 32px rgba(0, 0, 0, 0.82)',
          overflow: 'hidden',
          animation: 'barkDropIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) both',
        }}
      >
        <img
          src={getHeroPortrait(bark.classId, bark.portraitId)}
          alt={bark.heroName}
          width={52}
          height={52}
          style={{
            width: 52,
            height: 52,
            borderRadius: 2,
            objectFit: 'cover',
            border: '2px solid #b89348',
            flexShrink: 0,
          }}
        />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            className="font-display"
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              color: '#e3cea3',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              marginBottom: 3,
            }}
          >
            {bark.heroName}
          </div>
          <div
            style={{
              fontFamily: 'var(--font-serif, Georgia, serif)',
              fontStyle: 'italic',
              fontSize: '0.95rem',
              lineHeight: 1.35,
              color: '#f8fafc',
            }}
          >
            “{bark.text}”
          </div>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss party banter"
            title="Dismiss"
            style={{
              position: 'absolute',
              top: 6,
              right: 6,
              width: 24,
              height: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0,
              borderRadius: 2,
              border: '1px solid #3a3047',
              backgroundColor: '#1b1626',
              color: '#cbd5e1',
              fontSize: '0.85rem',
              lineHeight: 1,
              cursor: 'pointer',
              pointerEvents: 'auto',
            }}
          >
            ×
          </button>
        )}

        {/* Auto-shrinking Tarnished Gold Timer Bar */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 2,
            backgroundColor: '#b89348',
            transformOrigin: 'left center',
            animation: `barkTimerShrink ${durationMs}ms linear forwards`,
          }}
        />
      </div>

      {/* 2-Line Banter Reply Plaque */}
      {bark.reply && showReply && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 11,
            marginLeft: 26,
            padding: '10px 14px 10px 12px',
            borderRadius: 4,
            backgroundColor: '#181324',
            border: '1.5px solid #9268c7',
            borderLeft: '4px solid #9268c7',
            boxShadow: '0 12px 26px rgba(0, 0, 0, 0.76)',
            animation: 'barkDropIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) both',
          }}
        >
          <img
            src={getHeroPortrait(bark.reply.classId, bark.reply.portraitId)}
            alt={bark.reply.heroName}
            width={44}
            height={44}
            style={{
              width: 44,
              height: 44,
              borderRadius: 2,
              objectFit: 'cover',
              border: '2px solid #9268c7',
              flexShrink: 0,
            }}
          />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              className="font-display"
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#d8b4fe',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginBottom: 2,
              }}
            >
              {bark.reply.heroName}
            </div>
            <div
              style={{
                fontFamily: 'var(--font-serif, Georgia, serif)',
                fontStyle: 'italic',
                fontSize: '0.91rem',
                lineHeight: 1.32,
                color: '#f1f5f9',
              }}
            >
              “{bark.reply.text}”
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
