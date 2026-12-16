import React, { useEffect, useState } from 'react';
import type { HeroClassId } from '@four-zones/shared';
import { getHeroPortrait } from '../assets/artMap.ts';

export interface ActiveBark {
  id: string;
  heroName: string;
  classId: HeroClassId;
  portraitId?: string;
  text: string;
  reply?: {
    heroName: string;
    classId: HeroClassId;
    portraitId?: string;
    text: string;
  };
}

interface Props {
  bark: ActiveBark | null;
}

export const CharacterBarkToast: React.FC<Props> = React.memo(({ bark }) => {
  const [showReply, setShowReply] = useState(false);

  useEffect(() => {
    setShowReply(false);
    if (!bark?.reply) return;
    const t = setTimeout(() => setShowReply(true), 1050);
    return () => clearTimeout(t);
  }, [bark?.id, bark?.reply]);

  if (!bark) return null;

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
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 11,
          padding: '10px 14px',
          borderRadius: 4,
          background: 'rgba(17, 15, 25, 0.96)',
          border: '1px solid #b89348',
          boxShadow: '0 12px 28px rgba(0, 0, 0, 0.72)',
          animation: 'barkSlideUp 0.26s cubic-bezier(0.22, 1, 0.36, 1) both',
        }}
      >
        <img
          src={getHeroPortrait(bark.classId, bark.portraitId)}
          alt={bark.heroName}
          width={42}
          height={42}
          style={{
            width: 42,
            height: 42,
            borderRadius: 3,
            objectFit: 'cover',
            border: '1.5px solid #b89348',
            flexShrink: 0,
          }}
        />
        <div style={{ minWidth: 0 }}>
          <div
            className="font-display"
            style={{
              fontSize: '0.76rem',
              fontWeight: 700,
              color: '#e3cea3',
              letterSpacing: '0.03em',
              marginBottom: 2,
            }}
          >
            {bark.heroName}
          </div>
          <div
            style={{
              fontFamily: 'var(--font-serif, Georgia, serif)',
              fontStyle: 'italic',
              fontSize: '0.88rem',
              lineHeight: 1.32,
              color: '#f8fafc',
            }}
          >
            “{bark.text}”
          </div>
        </div>
      </div>

      {bark.reply && showReply && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginLeft: 18,
            padding: '9px 13px',
            borderRadius: 4,
            background: 'rgba(25, 19, 36, 0.96)',
            border: '1px solid #9268c7',
            boxShadow: '0 10px 24px rgba(0, 0, 0, 0.68)',
            animation: 'barkSlideUp 0.24s cubic-bezier(0.22, 1, 0.36, 1) both',
          }}
        >
          <img
            src={getHeroPortrait(bark.reply.classId, bark.reply.portraitId)}
            alt={bark.reply.heroName}
            width={38}
            height={38}
            style={{
              width: 38,
              height: 38,
              borderRadius: 3,
              objectFit: 'cover',
              border: '1.5px solid #9268c7',
              flexShrink: 0,
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div
              className="font-display"
              style={{
                fontSize: '0.74rem',
                fontWeight: 700,
                color: '#d8b4fe',
                letterSpacing: '0.03em',
                marginBottom: 2,
              }}
            >
              {bark.reply.heroName}
            </div>
            <div
              style={{
                fontFamily: 'var(--font-serif, Georgia, serif)',
                fontStyle: 'italic',
                fontSize: '0.86rem',
                lineHeight: 1.3,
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
