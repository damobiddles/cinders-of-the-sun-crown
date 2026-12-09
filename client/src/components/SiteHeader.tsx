import React from 'react';
import { Coffee } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig.ts';

export const SiteHeader: React.FC = () => {
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        background: 'rgba(11, 14, 24, 0.86)',
        backdropFilter: 'blur(14px) saturate(140%)',
        WebkitBackdropFilter: 'blur(14px) saturate(140%)',
        borderBottom: '1px solid rgba(250, 204, 21, 0.2)',
      }}
    >
      <div
        style={{
          maxWidth: 1120,
          margin: '0 auto',
          padding: '10px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <a
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 9,
            textDecoration: 'none',
            color: 'var(--gold-bright)',
          }}
        >
          <svg width="26" height="22" viewBox="0 0 64 52" aria-hidden="true">
            <path
              d="M10 38 L15 16 L25 27 L32 8 L39 27 L49 16 L54 38 Z"
              fill="rgba(250, 204, 21, 0.08)"
              stroke="#facc15"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <polygon points="32,20 36.5,28 32,35 27.5,28" fill="#dc2626" stroke="#fde047" strokeWidth="1.2" />
          </svg>
          <span className="font-display" style={{ fontSize: '0.96rem', fontWeight: 700, letterSpacing: '0.02em' }}>
            {SITE_CONFIG.siteName}
          </span>
        </a>

        <nav aria-label="Primary navigation" style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap', fontSize: 'var(--text-sm)' }}>
          <a href="/" style={{ color: '#fde68a', fontWeight: 700, textDecoration: 'none' }}>
            Play
          </a>
          <a href="/how-to-play" style={{ color: '#e2e8f0', textDecoration: 'none' }}>
            How to Play
          </a>
          <a href="/lore-and-world" style={{ color: '#e2e8f0', textDecoration: 'none' }}>
            Lore &amp; World
          </a>
          <a href="/updates" style={{ color: '#e2e8f0', textDecoration: 'none' }}>
            Updates
          </a>
          <a href="/about" style={{ color: '#e2e8f0', textDecoration: 'none' }}>
            About
          </a>
        </nav>

        <a
          href={SITE_CONFIG.kofiUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-gold"
          style={{
            padding: '6px 14px',
            fontSize: 'var(--text-xs)',
            textDecoration: 'none',
            minHeight: 36,
          }}
        >
          <Coffee size={14} aria-hidden="true" /> Support on Ko-fi
        </a>
      </div>
    </header>
  );
};
