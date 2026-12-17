import React, { useEffect, useState } from 'react';

interface Props {
  label: string;
  onCancel?: () => void;
}

export const TableLoadingOverlay: React.FC<Props> = ({ label, onCancel }) => {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [label]);

  const subtext =
    elapsedSec >= 3
      ? 'Waking the realm server — hang tight, this only takes a few seconds…'
      : 'Syncing party state, map hexes & inventory…';

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 'var(--z-toast, 110)' as unknown as number,
        background: 'radial-gradient(circle at 50% 42%, rgba(28, 22, 48, 0.92), rgba(7, 9, 15, 0.96))',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="stone-panel"
        style={{
          maxWidth: 420,
          width: '100%',
          padding: '28px 24px',
          textAlign: 'center',
          borderColor: 'rgba(159, 132, 212, 0.55)',
          boxShadow: '0 0 48px rgba(109, 40, 217, 0.25), 0 24px 60px rgba(0, 0, 0, 0.8)',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 72,
            height: 72,
            margin: '0 auto 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span className="table-load-ring" aria-hidden="true" />
          <svg width="36" height="30" viewBox="0 0 64 52" aria-hidden="true">
            <path
              d="M10 38 L15 16 L25 27 L32 8 L39 27 L49 16 L54 38 Z"
              fill="rgba(250, 204, 21, 0.14)"
              stroke="#facc15"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <polygon points="32,20 36.5,28 32,35 27.5,28" fill="#dc2626" stroke="#fde047" strokeWidth="1.2" />
          </svg>
        </div>

        <h2
          className="font-display"
          style={{ margin: '0 0 6px', fontSize: '1.22rem', color: '#fef08a' }}
        >
          {label}
        </h2>
        <p style={{ margin: 0, fontSize: '0.86rem', color: '#cbd5e1', lineHeight: 1.45 }}>
          {subtext}
        </p>

        {elapsedSec >= 5 && onCancel && (
          <button
            type="button"
            className="btn"
            style={{ marginTop: 18, padding: '6px 14px', fontSize: '0.78rem' }}
            onClick={onCancel}
          >
            Cancel &amp; Return to Lobby
          </button>
        )}
      </div>
    </div>
  );
};
