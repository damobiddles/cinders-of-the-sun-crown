import React, { useEffect, useRef } from 'react';
import type { TimeOfDay, WeatherType } from '@four-zones/shared';

interface Props {
  isDanger: boolean;
  weather?: WeatherType;
  timeOfDay?: TimeOfDay;
  banner: { id: string; title: string; subtitle?: string; tone: 'GOLD' | 'CRIMSON' | 'ARCANE' } | null;
}

export const AtmosphereLayer: React.FC<Props> = ({
  isDanger,
  weather = 'CLEAR',
  timeOfDay = 'DAY',
  banner,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const isStorm = weather === 'STORM';
    const isMist = weather === 'MIST';
    const isAsh = weather === 'ASHFALL';

    const particles = Array.from({ length: isStorm ? 65 : 36 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: isMist ? 6 + Math.random() * 14 : 1 + Math.random() * 2.2,
      vy: isStorm ? 4.5 + Math.random() * 3 : isMist ? 0.1 : 0.28 + Math.random() * 0.55,
      vx: isStorm ? -1.4 : (Math.random() - 0.5) * 0.4,
      alpha: isMist ? 0.04 + Math.random() * 0.05 : 0.18 + Math.random() * 0.45,
    }));

    let rafId = 0;
    let lastDraw = 0;
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden || now - lastDraw < 33) return;
      lastDraw = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        if (isStorm) {
          p.y += p.vy;
          p.x += p.vx;
          if (p.y > canvas.height + 10) {
            p.y = -10;
            p.x = Math.random() * canvas.width;
          }
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 3, p.y + 11);
          ctx.strokeStyle = `rgba(147, 197, 253, ${p.alpha})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else {
          p.y -= p.vy;
          p.x += p.vx + Math.sin(p.y * 0.015) * 0.18;
          if (p.y < -20) {
            p.y = canvas.height + 20;
            p.x = Math.random() * canvas.width;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isDanger
            ? `rgba(239, 68, 68, ${p.alpha})`
            : isAsh
              ? `rgba(251, 146, 60, ${p.alpha})`
              : isMist
                ? `rgba(148, 163, 184, ${p.alpha})`
                : `rgba(245, 184, 75, ${p.alpha})`;
          ctx.fill();
        }
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isDanger, weather]);

  return (
    <>
      {timeOfDay === 'NIGHT' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(8, 12, 28, 0.24)',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
      )}

      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {isDanger && (
        <div
          className="danger-vignette"
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 2,
          }}
        />
      )}

      {banner && (
        <div
          key={banner.id}
          className={`arcade-banner banner-${banner.tone.toLowerCase()}`}
          style={{
            position: 'fixed',
            top: '18%',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 'var(--z-banner, 90)' as unknown as number,
            pointerEvents: 'none',
          }}
        >
          <div className="font-display" style={{ fontSize: '1.55rem', fontWeight: 800 }}>
            {banner.title}
          </div>
          {banner.subtitle && (
            <div style={{ fontSize: '0.88rem', opacity: 0.92, marginTop: 2 }}>{banner.subtitle}</div>
          )}
        </div>
      )}
    </>
  );
};
