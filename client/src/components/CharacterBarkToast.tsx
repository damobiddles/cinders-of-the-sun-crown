import React from 'react';
import type { HeroClassId } from '@four-zones/shared';
import { getHeroPortrait } from '../assets/artMap.ts';

export interface ActiveBark {
  id: string;
  heroName: string;
  classId: HeroClassId;
  portraitId?: string;
  text: string;
}

interface Props {
  bark: ActiveBark | null;
}

export const CharacterBarkToast: React.FC<Props> = React.memo(({ bark }) => {
  if (!bark) return null;

  return (
    <div
      key={bark.id}
      role="status"
      aria-live="polite"
      className="character-bark-toast"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 11,
        padding: '10px 14px',
        borderRadius: 12,
        background: 'linear-gradient(135deg, rgba(14, 17, 26, 0.96), rgba(26, 20, 16, 0.96))',
        border: '1px solid rgba(250, 204, 21, 0.52)',
        boxShadow: '0 14px 34px rgba(0, 0, 0, 0.68), 0 0 18px rgba(250, 204, 21, 0.14)',
        backdropFilter: 'blur(8px)',
        animation: 'barkSlideUp 0.28s cubic-bezier(0.22, 1, 0.36, 1) both',
      }}
    >
      <img
        src={getHeroPortrait(bark.classId, bark.portraitId)}
        alt={bark.heroName}
        width={44}
        height={44}
        style={{
          width: 44,
          height: 44,
          borderRadius: 9,
          objectFit: 'cover',
          border: '1.5px solid rgba(250, 204, 21, 0.65)',
          flexShrink: 0,
        }}
      />
      <div style={{ minWidth: 0 }}>
        <div
          className="font-display"
          style={{
            fontSize: '0.78rem',
            fontWeight: 700,
            color: '#fef08a',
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
            fontSize: '0.9rem',
            lineHeight: 1.34,
            color: '#f8fafc',
          }}
        >
          “{bark.text}”
        </div>
      </div>
    </div>
  );
});
