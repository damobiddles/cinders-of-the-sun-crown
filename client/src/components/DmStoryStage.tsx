import React from 'react';

export interface OutcomeSplashData {
  id: string;
  headline: string;
  subline: string;
  tone: 'HIT' | 'CRIT' | 'MISS' | 'ENEMY' | 'DISCOVERY' | 'AILMENT';
}

export const OutcomeSplashOverlay: React.FC<{ splash: OutcomeSplashData | null }> = ({ splash }) => {
  if (!splash) return null;
  return (
    <div key={splash.id} className={`outcome-splash-overlay tone-${splash.tone.toLowerCase()}`}>
      <div className="outcome-splash-card">
        <div className="outcome-splash-headline">{splash.headline}</div>
        {splash.subline && <div className="outcome-splash-subline">{splash.subline}</div>}
      </div>
    </div>
  );
};
