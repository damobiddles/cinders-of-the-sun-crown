import React from 'react';
import type { HeroClassId } from '@four-zones/shared';

interface Props {
  kind: HeroClassId | 'ENEMY_MELEE' | 'ENEMY_RANGED' | 'BOSS';
  size?: number;
}

export const UnitEmblem: React.FC<Props> = ({ kind, size = 22 }) => {
  if (kind === 'WARRIOR') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M12 2L4 5v6c0 5.25 3.4 9.74 8 11 4.6-1.26 8-5.75 8-11V5l-8-3z" fill="#fde68a" stroke="#d4a84b" strokeWidth="1.6" />
        <path d="M12 6v10M8 10h8" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'RANGER') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M5 19L19 5M19 5h-5M19 5v5" stroke="#6ee7b7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 12c2-4 6-6 10-6" stroke="#854d0e" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'MAGE') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z" fill="#5b21b6" stroke="#c4b5fd" strokeWidth="1.4" />
      </svg>
    );
  }
  if (kind === 'CLERIC') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" fill="#92400e" stroke="#fde047" strokeWidth="1.6" />
        <path d="M12 7v10M7 12h10" stroke="#fef9c3" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'BOSS') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M4 17l2-9 4 3 2-6 2 6 4-3 2 9H4z" fill="#991b1b" stroke="#fbbf24" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === 'ENEMY_RANGED') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="8" stroke="#f87171" strokeWidth="1.6" />
        <circle cx="12" cy="12" r="3" fill="#ef4444" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M6 18L18 6M15 6h3v3M6 6l12 12" stroke="#f87171" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};
