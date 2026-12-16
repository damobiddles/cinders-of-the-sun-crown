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

export const CharacterBarkToast: React.FC<Props> = ({ bark }) => {
  if (!bark) return null;

  return (
    <div
      key={bark.id}
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        left: 18,
        bottom: 24,
        zIndex: 85,
        maxWidth: 360,
        pointerEvents: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: 11,
        padding: '10px 14px',
        borderRadius: 12,
        background: 'linear-gradient(135deg, rgba(16, 19, 28, 0.95), rgba(28, 22, 18, 0.94))',
        border: '1px solid rgba(212, 168, 75, 0.55)',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.65), 0 0 18px rgba(212, 168, 75, 0.14)',
        animation: 'fadeIn 0.28s ease-out',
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
          border: '1.5px solid rgba(250, 204, 21, 0.6)',
          flexShrink: 0,
        }}
      />
      <div style={{ minWidth: 0 }}>
        <div
          className="font-display"
          style={{
            fontSize: '0.76rem',
            fontWeight: 700,
            color: '#fde68a',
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
            color: '#f1f5f9',
          }}
        >
          “{bark.text}”
        </div>
      </div>
    </div>
  );
};
