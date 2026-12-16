import React from 'react';
import { SITE_CONFIG } from '../config/siteConfig.ts';

interface Props {
  onOpenCookieSettings: () => void;
  onOpenBugReport?: () => void;
}

export const SiteFooter: React.FC<Props> = ({ onOpenCookieSettings, onOpenBugReport }) => {
  return (
    <footer
      style={{
        marginTop: 32,
        padding: '20px 22px',
        borderRadius: 13,
        background: 'rgba(11, 14, 24, 0.86)',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        color: '#cbd5e1',
        fontSize: 'var(--text-xs)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          paddingBottom: 10,
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <strong className="font-display" style={{ color: 'var(--gold-bright)', fontSize: 'var(--text-sm)' }}>
          {SITE_CONFIG.siteName}
        </strong>
        <span style={{ fontSize: '0.75rem', color: '#e3cea3' }}>
          ☕ <a href={SITE_CONFIG.kofiUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#fde68a', textDecoration: 'underline' }}>Support on Ko-fi</a> — One dollar in every $10 donated goes to charity (TBC) after server &amp; running costs are met.
        </span>

        <nav aria-label="Legal and policies" style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <a href="/privacy-policy" style={{ color: '#fde68a', textDecoration: 'underline' }}>
            Privacy Policy
          </a>
          <a href="/cookie-policy" style={{ color: '#fde68a', textDecoration: 'underline' }}>
            Cookie Policy
          </a>
          <a href="/terms-and-conditions" style={{ color: '#fde68a', textDecoration: 'underline' }}>
            Terms &amp; Conditions
          </a>
          {onOpenBugReport ? (
            <button
              type="button"
              onClick={onOpenBugReport}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: '#c4b5fd',
                textDecoration: 'underline',
                cursor: 'pointer',
                fontSize: 'inherit',
                fontWeight: 600,
              }}
            >
              Found a bug? Let me know
            </button>
          ) : (
            <a href="/report-bug" style={{ color: '#c4b5fd', textDecoration: 'underline', fontWeight: 600 }}>
              Found a bug? Let me know
            </a>
          )}
          <button
            type="button"
            className="btn"
            style={{ padding: '4px 10px', fontSize: 'var(--text-xs)', minHeight: 32 }}
            onClick={onOpenCookieSettings}
          >
            Cookie Preferences
          </button>
        </nav>
      </div>

      {/* UK Companies Act 2006 / Companies House Registration Details */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, color: '#cbd5e1', lineHeight: 1.55 }}>
        <div>
          <strong>{SITE_CONFIG.companyName}</strong> • {SITE_CONFIG.jurisdiction} • Companies House No.{' '}
          <strong>{SITE_CONFIG.companyNumber}</strong> • Registered Office: {SITE_CONFIG.registeredOffice}
        </div>
        <div>
          Contact:{' '}
          <a href={`mailto:${SITE_CONFIG.contactEmail}`} style={{ color: '#fde68a', textDecoration: 'underline' }}>
            {SITE_CONFIG.contactEmail}
          </a>
        </div>
      </div>
    </footer>
  );
};
