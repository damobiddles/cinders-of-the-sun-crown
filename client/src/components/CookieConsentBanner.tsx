import React from 'react';
import { Cookie, ShieldCheck } from 'lucide-react';
import type { CookieConsentValue } from '../config/siteConfig.ts';

interface Props {
  visible: boolean;
  currentConsent: CookieConsentValue;
  onAccept: () => void;
  onReject: () => void;
}

export const CookieConsentBanner: React.FC<Props> = ({
  visible,
  currentConsent,
  onAccept,
  onReject,
}) => {
  if (!visible) return null;

  return (
    <aside
      role="region"
      aria-label="Cookie consent"
      style={{
        position: 'fixed',
        left: 16,
        right: 16,
        bottom: 16,
        zIndex: 95,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        className="stone-panel"
        style={{
          pointerEvents: 'auto',
          maxWidth: 880,
          width: '100%',
          padding: '16px 20px',
          borderColor: 'rgba(250, 204, 21, 0.45)',
          boxShadow: '0 20px 52px rgba(0, 0, 0, 0.85)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <div style={{ flex: '1 1 380px', fontSize: 'var(--text-sm)', color: '#e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, color: 'var(--gold-bright)', fontWeight: 700 }}>
            <Cookie size={16} aria-hidden="true" />
            <span>Your Privacy & Cookie Choices (UK GDPR / PECR)</span>
            {currentConsent && (
              <span className="badge" style={{ background: 'rgba(148,163,184,0.2)', color: '#e2e8f0', fontSize: '0.68rem' }}>
                Current: {currentConsent === 'accepted' ? 'Accepted' : 'Rejected'}
              </span>
            )}
          </div>
          <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: '#cbd5e1', lineHeight: 1.5 }}>
            We use strictly necessary browser storage to keep your multiplayer room connected. Non-essential analytics
            and tracking scripts remain <strong>blocked by default</strong> unless you click Accept. Read our{' '}
            <a href="/cookie-policy" style={{ color: '#fde68a', textDecoration: 'underline' }}>
              Cookie Policy
            </a>{' '}
            and{' '}
            <a href="/privacy-policy" style={{ color: '#fde68a', textDecoration: 'underline' }}>
              Privacy Policy
            </a>
            .
          </p>
        </div>

        {/* Equally prominent Reject and Accept buttons per UK ICO / PECR guidance */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn"
            style={{
              minWidth: 118,
              minHeight: 40,
              borderColor: 'rgba(250, 204, 21, 0.45)',
              color: '#f8fafc',
            }}
            onClick={onReject}
          >
            Reject
          </button>
          <button
            type="button"
            className="btn btn-gold"
            style={{ minWidth: 118, minHeight: 40 }}
            onClick={onAccept}
          >
            <ShieldCheck size={15} aria-hidden="true" /> Accept
          </button>
        </div>
      </div>
    </aside>
  );
};
