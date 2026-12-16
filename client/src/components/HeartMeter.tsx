import React, { useId } from 'react';

interface Props {
  hp: number;
  maxHp: number;
  /** 'HERO' uses warm crimson-gold hearts; 'ENEMY' uses dark blood-crimson hearts */
  variant?: 'HERO' | 'ENEMY';
  size?: number;
  showNumbers?: boolean;
}

/**
 * ICRPG Master Edition Heart Meter (1 Heart = 10 HP).
 * Renders crisp SVG Hearts that fill proportionally from bottom to top,
 * capped visually at 8 Hearts (for massive bosses, displays a compact xN Heart badge).
 */
export const HeartMeter: React.FC<Props> = React.memo(({
  hp,
  maxHp,
  variant = 'HERO',
  size = 14,
  showNumbers = true,
}) => {
  const uid = useId();
  const safeMax = Math.max(1, maxHp);
  const safeHp = Math.max(0, Math.min(safeMax, hp));
  const totalHearts = Math.max(1, Math.ceil(safeMax / 10));
  const fillColor = variant === 'HERO' ? '#dc2626' : '#b91c1c';
  const strokeColor = variant === 'HERO' ? '#e3cea3' : '#fca5a5';
  const emptyFill = '#1b1626';

  const heartsDisplay = Math.min(8, totalHearts);
  const hpPerHeart = totalHearts > 8 ? safeMax / heartsDisplay : 10;

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        flexWrap: 'wrap',
      }}
      title={`${safeHp}/${safeMax} HP (${(safeHp / 10).toFixed(1)} / ${(safeMax / 10).toFixed(1)} ICRPG Hearts — 1 Heart = 10 HP)`}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }} aria-hidden="true">
        {Array.from({ length: heartsDisplay }, (_, i) => {
          const heartStart = i * hpPerHeart;
          const heartCap = Math.min(hpPerHeart, safeMax - heartStart);
          const filled = Math.max(0, Math.min(heartCap, safeHp - heartStart));
          const pct = heartCap > 0 ? filled / heartCap : 0;
          const clipId = `${uid}-h-${i}`;
          const clipY = (1 - pct) * 24;
          return (
            <svg
              key={i}
              width={size}
              height={size}
              viewBox="0 0 24 24"
              style={{ display: 'block', flexShrink: 0 }}
            >
              <defs>
                <clipPath id={clipId}>
                  <rect x="0" y={clipY} width="24" height={24 - clipY} />
                </clipPath>
              </defs>
              {/* Empty Heart Outline */}
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill={emptyFill}
                stroke={strokeColor}
                strokeOpacity={0.55}
                strokeWidth="1.8"
              />
              {/* Proportionally Filled Heart */}
              {pct > 0 && (
                <path
                  d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                  fill={fillColor}
                  clipPath={`url(#${clipId})`}
                />
              )}
            </svg>
          );
        })}
      </span>
      {showNumbers && (
        <span
          style={{
            fontSize: '0.68rem',
            fontWeight: 700,
            color: safeHp <= Math.ceil(safeMax * 0.35) ? '#fca5a5' : '#e3cea3',
            marginLeft: 2,
            whiteSpace: 'nowrap',
          }}
        >
          {safeHp}/{safeMax}
        </span>
      )}
    </div>
  );
});
