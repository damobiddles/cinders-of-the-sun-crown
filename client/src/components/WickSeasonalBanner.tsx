import React, { useEffect, useRef, useState } from 'react';
import {
  SEASON_OVERRIDE_OPTIONS,
  loadSeasonOverride,
  resolveActiveSeason,
  saveSeasonOverride,
  type WickSeasonOverride,
} from '../utils/wickSeasons.ts';

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

export const WickSeasonalBanner: React.FC = React.memo(() => {
  const [override, setOverride] = useState<WickSeasonOverride>(() => loadSeasonOverride());
  const season = resolveActiveSeason(override);
  const [videoFailed, setVideoFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    setVideoFailed(false);
  }, [season.wickVideoSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = canvas.clientWidth || 720;
      canvas.height = canvas.clientHeight || 200;
    };
    resize();
    window.addEventListener('resize', resize);

    const kind = season.particleKind;
    const count = kind === 'SNOW' ? 44 : kind === 'PETALS' ? 28 : 26;
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: kind === 'SNOW' ? 1.4 + Math.random() * 2.2 : 1.6 + Math.random() * 2.4,
      vx: kind === 'LEAVES' ? 0.5 + Math.random() * 0.7 : -0.25 + Math.random() * 0.5,
      vy: kind === 'EMBERS' ? -(0.35 + Math.random() * 0.55) : 0.35 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.5,
    }));

    const tick = (t: number) => {
      if (document.hidden) {
        animId = requestAnimationFrame(tick);
        return;
      }
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.x += p.vx + Math.sin(t * 0.0018 + p.phase) * 0.32;
        p.y += p.vy;
        if (kind === 'EMBERS' && p.y < -8) {
          p.y = h + 6;
          p.x = Math.random() * w;
        } else if (kind !== 'EMBERS' && p.y > h + 8) {
          p.y = -6;
          p.x = Math.random() * w;
        }
        if (p.x < -8) p.x = w + 6;
        if (p.x > w + 8) p.x = -6;

        ctx.save();
        if (kind === 'SNOW') {
          ctx.fillStyle = `rgba(226, 242, 255, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === 'LEAVES') {
          ctx.fillStyle = p.phase > 3 ? `rgba(234, 88, 12, ${p.alpha})` : `rgba(192, 132, 252, ${p.alpha * 0.85})`;
          ctx.translate(p.x, p.y);
          ctx.rotate(t * 0.002 + p.phase);
          ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
        } else if (kind === 'PETALS') {
          ctx.fillStyle = `rgba(254, 240, 210, ${p.alpha})`;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.r * 1.4, p.r * 0.75, t * 0.0015 + p.phase, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(251, 191, 36, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [season.particleKind, prefersReducedMotion]);

  const handleSelectOverride = (next: WickSeasonOverride) => {
    setOverride(next);
    saveSeasonOverride(next);
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: 'clamp(155px, 23vh, 225px)',
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: 14,
        border: `1.5px solid ${season.accentColor}`,
        background: '#08070c',
      }}
    >
      {!prefersReducedMotion && !videoFailed ? (
        <video
          key={season.wickVideoSrc}
          src={season.wickVideoSrc}
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          onError={() => setVideoFailed(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center 45%',
            pointerEvents: 'none',
          }}
        />
      ) : (
        <img
          src={season.wickImageSrc}
          alt={season.title}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center 45%',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Subtle bottom scrim for crisp legibility */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(8, 7, 12, 0.35) 0%, rgba(8, 7, 12, 0.08) 45%, rgba(8, 7, 12, 0.86) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Lightweight Seasonal Weather Particle Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      />

      {/* Top-Right Compact Season Preview Selector */}
      <div
        style={{
          position: 'absolute',
          top: 8,
          right: 8,
          zIndex: 2,
          display: 'flex',
          gap: 4,
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
        }}
      >
        {SEASON_OVERRIDE_OPTIONS.map((opt) => {
          const active = override === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              className={`btn ${active ? 'btn-gold' : ''}`}
              style={{
                padding: '2px 7px',
                fontSize: '0.66rem',
                minHeight: 24,
                background: active ? undefined : 'rgba(17, 15, 25, 0.82)',
              }}
              onClick={() => handleSelectOverride(opt.id)}
              title={`Preview ${opt.label} season in Wick & The Crooked Raven`}
            >
              {opt.icon} {opt.label}
            </button>
          );
        })}
      </div>

      {/* Bottom-Left Seasonal Title & Greeting */}
      <div
        style={{
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: 10,
          zIndex: 2,
          pointerEvents: 'none',
        }}
      >
        <div
          className="font-display"
          style={{
            fontSize: '0.95rem',
            fontWeight: 700,
            color: '#e3cea3',
            letterSpacing: '0.03em',
          }}
        >
          {season.icon} {season.title}
        </div>
        <div
          style={{
            fontSize: '0.78rem',
            color: '#e2e8f0',
            fontFamily: 'var(--font-serif)',
            fontStyle: 'italic',
            marginTop: 2,
          }}
        >
          {season.greeting}
        </div>
      </div>
    </div>
  );
});
