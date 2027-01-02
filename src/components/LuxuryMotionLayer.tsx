import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  speed: number;
}

/**
 * Ultra-subtle ambient floating gold zari dust layer.
 * Uses a single lightweight 2D canvas, respects reduced-motion, and pauses when hidden.
 */
export function GoldDustCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const isMobile = width < 768;
    const count = isMobile ? 16 : 30;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 7 + 131) % 233280) / 233280;
      const r3 = ((seed * 13 + 73) % 233280) / 233280;
      return {
        x: r1 * width,
        y: r2 * height,
        vx: (r3 - 0.5) * 9,
        vy: -5 - r1 * 9,
        radius: 0.9 + r2 * 1.9,
        alpha: 0.14 + r3 * 0.22,
        phase: r1 * Math.PI * 2,
        speed: 0.9 + r2 * 1.4,
      };
    });

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let disposed = false;

    const draw = (now: number) => {
      if (disposed) return;
      if (document.hidden) {
        rafId = window.setTimeout(() => {
          lastTs = performance.now();
          rafId = window.requestAnimationFrame(draw);
        }, 300) as unknown as number;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const isDark = document.documentElement.classList.contains('dark');
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += (p.vx + Math.sin(elapsed * 0.5 + p.phase) * 6) * dt;
        p.y += p.vy * dt;

        if (p.y < -12) {
          p.y = height + 12;
          p.x = (p.x + width * 0.37) % width;
        }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const twinkle = 0.55 + 0.45 * Math.sin(elapsed * p.speed + p.phase);
        const a = p.alpha * twinkle * (isDark ? 1.15 : 0.78);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(251, 191, 36, ${a.toFixed(3)})`
          : `rgba(217, 155, 38, ${a.toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize, { passive: true });
    rafId = window.requestAnimationFrame(draw);

    return () => {
      disposed = true;
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="gold-dust-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2] w-full h-full"
    />
  );
}

interface FloralLineArtProps {
  variant?: 'hero' | 'section' | 'corner';
  className?: string;
}

/**
 * Delicate animated decorative floral & paisley line-art watermark.
 * Strictly pointer-events-none and ultra-low opacity so existing UI stays 100% dominant.
 */
export function FloralLineArt({ variant = 'hero', className = '' }: FloralLineArtProps) {
  if (variant === 'corner') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 180"
        fill="none"
        className={`pointer-events-none select-none text-[#6E1020]/15 dark:text-amber-300/20 ${className}`}
      >
        <path
          data-floral-stroke
          d="M170 10C125 22 92 56 80 102C68 148 34 166 8 172"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          data-floral-stroke
          d="M148 16C134 38 118 46 98 48C108 30 124 18 148 16Z"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path
          data-floral-stroke
          d="M114 64C102 82 88 92 68 96C76 74 92 62 114 64Z"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path
          data-floral-stroke
          d="M78 106C84 128 80 144 66 158C56 140 58 122 78 106Z"
          stroke="currentColor"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <circle data-floral-stroke cx="144" cy="48" r="3" stroke="currentColor" strokeWidth="1" />
        <circle data-floral-stroke cx="98" cy="116" r="2.2" stroke="currentColor" strokeWidth="1" />
      </svg>
    );
  }

  if (variant === 'section') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 260 120"
        fill="none"
        className={`pointer-events-none select-none text-[#6E1020]/12 dark:text-amber-300/18 ${className}`}
      >
        <path
          data-floral-stroke
          d="M10 108C58 92 98 52 132 18C164 52 204 88 250 102"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          data-floral-stroke
          d="M132 18C118 36 116 54 132 68C148 54 146 36 132 18Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          data-floral-stroke
          d="M132 68C112 52 94 48 80 54C92 70 112 76 132 68Z"
          stroke="currentColor"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <path
          data-floral-stroke
          d="M132 68C152 52 170 48 184 54C172 70 152 76 132 68Z"
          stroke="currentColor"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Hero subtle lotus & flowing vine motif
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 260"
      fill="none"
      className={`pointer-events-none select-none text-[#6E1020]/12 dark:text-amber-300/16 ${className}`}
    >
      <path
        data-floral-stroke
        d="M20 245C78 212 128 158 164 98C188 58 228 32 292 18"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Lotus blossom */}
      <path
        data-floral-stroke
        d="M210 108C194 82 194 58 210 42C226 58 226 82 210 108Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        data-floral-stroke
        d="M210 108C182 96 168 78 164 56C188 64 202 82 210 108Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        data-floral-stroke
        d="M210 108C238 96 252 78 256 56C232 64 218 82 210 108Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        data-floral-stroke
        d="M118 176C106 154 88 144 68 142C78 164 96 176 118 176Z"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <path
        data-floral-stroke
        d="M148 152C168 144 186 146 202 158C184 168 164 166 148 152Z"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
    </svg>
  );
}
