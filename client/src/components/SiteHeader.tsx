import React, { useEffect, useState } from 'react';
import { Coffee, Download } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig.ts';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const SiteHeader: React.FC = () => {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallEvent(null);
    }
  };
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

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {installEvent && (
            <button
              type="button"
              className="btn"
              onClick={() => void handleInstallClick()}
              style={{
                padding: '6px 12px',
                fontSize: 'var(--text-xs)',
                minHeight: 36,
                borderColor: 'rgba(159, 132, 212, 0.55)',
                color: '#e9d5ff',
              }}
              title="Install Cinders of the Sun-Crown as a standalone Chrome App"
            >
              <Download size={14} aria-hidden="true" /> Install App
            </button>
          )}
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
      </div>
    </header>
  );
};
