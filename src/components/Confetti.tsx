import React, { useEffect, useRef } from 'react';

/**
 * Confeti ligero en <canvas>, sin dependencias.
 * - Pantalla completa, `pointer-events: none`: no bloquea la interacción.
 * - Dura `duration` ms y se limpia solo; usa requestAnimationFrame y limita
 *   el devicePixelRatio a 2 para no gastar batería en móviles.
 * - El componente padre decide cuándo montarlo (ver useWinnerCelebration).
 */
const COLORS = ['#4CDBB0', '#41C0A6', '#207685', '#063B6D', '#FD956F', '#FFFFFF'];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  color: string;
  shape: 'rect' | 'circle';
}

export const Confetti: React.FC<{ duration?: number; count?: number; onDone?: () => void }> = ({
  duration = 2600,
  count = 140,
  onDone,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const w = window.innerWidth;
    const h = window.innerHeight;
    // Dos ráfagas desde los costados inferiores, apuntando al centro.
    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const fromLeft = i % 2 === 0;
      const angle = (fromLeft ? -60 : -120) + (Math.random() * 30 - 15);
      const speed = 9 + Math.random() * 7;
      const rad = (angle * Math.PI) / 180;
      return {
        x: fromLeft ? w * 0.1 : w * 0.9,
        y: h * 0.85,
        vx: Math.cos(rad) * speed,
        vy: Math.sin(rad) * speed,
        size: 6 + Math.random() * 6,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.3,
        color: COLORS[i % COLORS.length],
        shape: Math.random() < 0.7 ? 'rect' : 'circle',
      };
    });

    const start = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const elapsed = now - start;
      const fade = Math.max(0, 1 - Math.max(0, elapsed - duration * 0.7) / (duration * 0.3));
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = fade;
      for (const p of particles) {
        p.vy += 0.28; // gravedad
        p.vx *= 0.985; // resistencia del aire
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.spin;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (elapsed < duration) {
        frame = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, w, h);
        onDone?.();
      }
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
    // Se lanza una sola vez por montaje.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
      aria-hidden="true"
    />
  );
};
