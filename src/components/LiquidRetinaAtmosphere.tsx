import { useEffect, useRef } from 'react';
import { useStore } from '@/src/context/StoreContext';

interface VaporMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

/**
 * Ambient Liquid Retina scent-vapor caustics & micro-particle canvas.
 * Runs gently on compositor opacity, DPR-capped, pauses when tab is hidden
 * or when prefers-reduced-motion / liquidVfx toggle disables VFX.
 */
export default function LiquidRetinaAtmosphere() {
  const { liquidVfx, theme } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    if (!liquidVfx || typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId: number | null = null;
    let pointerX = -999;
    let pointerY = -999;
    const motes: VaporMote[] = [];

    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const initMotes = () => {
      motes.length = 0;
      const count = width < 768 ? 18 : 34;
      for (let i = 0; i < count; i += 1) {
        motes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.7 + Math.random() * 1.6,
          vx: (Math.random() - 0.5) * 0.22,
          vy: -0.08 - Math.random() * 0.24,
          alpha: 0.14 + Math.random() * 0.32,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    let frame = 0;
    const render = () => {
      frame += 1;
      ctx.clearRect(0, 0, width, height);
      const isDark = themeRef.current === 'dark';

      // Soft cursor-reactive caustic halo
      if (pointerX >= 0 && pointerY >= 0) {
        const radius = isDark ? 260 : 210;
        const grad = ctx.createRadialGradient(pointerX, pointerY, 0, pointerX, pointerY, radius);
        if (isDark) {
          grad.addColorStop(0, 'rgba(212, 179, 128, 0.085)');
          grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.025)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          grad.addColorStop(0, 'rgba(138, 109, 70, 0.055)');
          grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(pointerX - radius, pointerY - radius, radius * 2, radius * 2);
      }

      // Drifting botanical vapor motes
      for (let i = 0; i < motes.length; i += 1) {
        const m = motes[i];
        m.x += m.vx + Math.sin(frame * 0.008 + m.phase) * 0.12;
        m.y += m.vy;

        // Subtle liquid repulsion around pointer
        const dx = m.x - pointerX;
        const dy = m.y - pointerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 130) {
          const force = (1 - dist / 130) * 0.6;
          m.x += (dx / dist) * force;
          m.y += (dy / dist) * force;
        }

        if (m.y < -10) {
          m.y = height + 10;
          m.x = Math.random() * width;
        }
        if (m.x < -10) m.x = width + 10;
        if (m.x > width + 10) m.x = -10;

        const twinkle = 0.72 + Math.sin(frame * 0.02 + m.phase) * 0.28;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(229, 207, 168, ${(m.alpha * twinkle).toFixed(3)})`
          : `rgba(138, 109, 70, ${(m.alpha * twinkle * 0.55).toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    const onPointerLeave = () => {
      pointerX = -999;
      pointerY = -999;
    };

    const onVisibility = () => {
      if (document.hidden && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && rafId === null) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    resize();
    initMotes();
    rafId = window.requestAnimationFrame(render);

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [liquidVfx]);

  if (!liquidVfx) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="liquid-atmosphere-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] opacity-90"
    />
  );
}
