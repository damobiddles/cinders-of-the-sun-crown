import React, { useEffect, useState } from 'react';
import { Bug, CheckCircle2, Mail, Send, X } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig.ts';

interface Props {
  roomCode?: string | null;
  phase?: string | null;
  onClose: () => void;
}

const AREAS = [
  'Combat & Actions',
  'Overland Map & Events',
  'The Crooked Raven',
  'Lobby, Tables & Characters',
  'Loot, Shop & Potions',
  'Audio & Music',
  'Other',
] as const;

export const BugReportModal: React.FC<Props> = ({ roomCode, phase, onClose }) => {
  const [area, setArea] = useState<string>(AREAS[0]);
  const [playerName, setPlayerName] = useState('');
  const [email, setEmail] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'ok' | 'error'>('idle');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const contextSummary = [
    roomCode ? `Room: ${roomCode}` : 'Room: Home/Lobby',
    phase ? `Phase: ${phase}` : 'Phase: LOBBY',
    `Viewport: ${window.innerWidth}x${window.innerHeight}`,
    `UA: ${navigator.userAgent}`,
  ].join(' | ');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!description.trim() || submitting) return;
    setSubmitting(true);
    setStatus('idle');
    try {
      const formData = new FormData(e.currentTarget);
      const body = new URLSearchParams();
      formData.forEach((value, key) => {
        body.append(key, typeof value === 'string' ? value : value.name);
      });
      const res = await fetch('/__forms.html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      setStatus(res.ok ? 'ok' : 'error');
    } catch {
      setStatus('error');
    } finally {
      setSubmitting(false);
    }
  };

  const mailtoHref = `mailto:${SITE_CONFIG.contactEmail}?subject=${encodeURIComponent(
    `[Bug Report] ${area} — Cinders of the Sun-Crown`
  )}&body=${encodeURIComponent(`${description}\n\n---\n${contextSummary}`)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bug-report-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        background: 'rgba(6, 8, 12, 0.84)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="stone-panel"
        style={{
          maxWidth: 520,
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: 22,
          borderColor: 'rgba(159, 132, 212, 0.5)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <h2
            id="bug-report-title"
            className="font-display"
            style={{ margin: 0, fontSize: '1.25rem', color: 'var(--gold-bright)', display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <Bug size={19} /> Found a Bug? Let Me Know
          </h2>
          <button type="button" className="btn" style={{ padding: '5px 8px', minHeight: 32 }} onClick={onClose} aria-label="Close bug report">
            <X size={15} />
          </button>
        </div>

        <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: '#cbd5e1', lineHeight: 1.45 }}>
          Spotted something broken, stuck, or weird? Drop a quick note below — your current screen context is attached automatically so I can track it down fast.
        </p>

        {status === 'ok' ? (
          <div
            style={{
              padding: 16,
              borderRadius: 10,
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(52, 211, 153, 0.45)',
              color: '#d1fae5',
              textAlign: 'center',
            }}
          >
            <CheckCircle2 size={28} style={{ color: '#34d399', marginBottom: 6 }} />
            <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 4 }}>Report Sent — Thank You!</div>
            <p style={{ margin: '0 0 14px', fontSize: '0.82rem', color: '#a7f3d0' }}>
              I’ll look into it as soon as I can. Back to the adventure!
            </p>
            <button type="button" className="btn btn-gold" onClick={onClose}>
              Return to Game
            </button>
          </div>
        ) : (
          <form name="bug-report" method="POST" onSubmit={(e) => void handleSubmit(e)}>
            <input type="hidden" name="form-name" value="bug-report" />
            <input type="hidden" name="subject" value="Bug Report — Cinders of the Sun-Crown (%{submissionId})" />
            <input type="hidden" name="context" value={contextSummary} />
            <p hidden>
              <label>
                Don’t fill this out: <input name="bot-field" />
              </label>
            </p>

            <label style={{ display: 'block', marginBottom: 10 }}>
              <span style={{ display: 'block', fontSize: '0.78rem', color: '#fde68a', fontWeight: 700, marginBottom: 4 }}>
                Where did it happen?
              </span>
              <select
                name="area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--stone-border)',
                  background: '#11141c',
                  color: '#f8fafc',
                  fontSize: '0.88rem',
                }}
              >
                {AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'block', marginBottom: 10 }}>
              <span style={{ display: 'block', fontSize: '0.78rem', color: '#fde68a', fontWeight: 700, marginBottom: 4 }}>
                What happened? *
              </span>
              <textarea
                name="description"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell me what you clicked and what went wrong…"
                style={{
                  width: '100%',
                  padding: '9px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--stone-border)',
                  background: '#11141c',
                  color: '#f8fafc',
                  fontSize: '0.88rem',
                  resize: 'vertical',
                  fontFamily: 'inherit',
                }}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 14 }}>
              <label style={{ display: 'block' }}>
                <span style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', marginBottom: 4 }}>
                  Your Name (optional)
                </span>
                <input
                  name="playerName"
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Player name"
                  maxLength={40}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--stone-border)',
                    background: '#11141c',
                    color: '#f8fafc',
                    fontSize: '0.84rem',
                  }}
                />
              </label>
              <label style={{ display: 'block' }}>
                <span style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', marginBottom: 4 }}>
                  Email for reply (optional)
                </span>
                <input
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--stone-border)',
                    background: '#11141c',
                    color: '#f8fafc',
                    fontSize: '0.84rem',
                  }}
                />
              </label>
            </div>

            {status === 'error' && (
              <div
                style={{
                  marginBottom: 12,
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'rgba(185, 28, 28, 0.25)',
                  border: '1px solid rgba(248, 113, 113, 0.5)',
                  color: '#fecaca',
                  fontSize: '0.8rem',
                }}
              >
                Could not submit directly right now — you can send it straight via email below.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <a
                href={mailtoHref}
                style={{ fontSize: '0.78rem', color: '#fde68a', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Mail size={13} /> Or email {SITE_CONFIG.contactEmail}
              </a>
              <button type="submit" className="btn btn-gold" disabled={submitting || !description.trim()}>
                <Send size={14} /> {submitting ? 'Sending…' : 'Send Bug Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
