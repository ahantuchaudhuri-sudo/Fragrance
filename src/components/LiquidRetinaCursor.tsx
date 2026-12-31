import { useEffect, useRef } from 'react';
import { useStore } from '@/src/context/StoreContext';
import { computeCardTilt, computeVelocitySquish } from '@/src/utils/liquidRetina';

type CursorMode = 'default' | 'interactive' | 'retina' | 'loupe';

/**
 * Multi-layer Liquid Retina optical glass cursor with velocity-reactive droplet
 * morphing, caustic trailing wake, SVG displacement shimmer, click ripple bursts,
 * and subtle 3D optical card tilt over `[data-retina-media="true"]` surfaces.
 */
export default function LiquidRetinaCursor() {
  const { liquidVfx } = useStore();
  const outerRef = useRef<HTMLDivElement>(null);
  const wakeRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const rippleLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!liquidVfx || typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return;

    const outer = outerRef.current;
    const wake = wakeRef.current;
    const dot = dotRef.current;
    const label = labelRef.current;
    const rippleLayer = rippleLayerRef.current;
    if (!outer || !wake || !dot || !rippleLayer) return;

    let targetX = -120;
    let targetY = -120;
    let currentX = -120;
    let currentY = -120;
    let wakeX = -120;
    let wakeY = -120;
    let prevX = -120;
    let prevY = -120;
    let visible = false;
    let pressed = false;
    let mode: CursorMode = 'default';
    let rafId: number | null = null;
    let activeMediaEl: HTMLElement | null = null;

    const resetActiveMedia = () => {
      if (!activeMediaEl) return;
      activeMediaEl.style.setProperty('--tilt-x', '0deg');
      activeMediaEl.style.setProperty('--tilt-y', '0deg');
      activeMediaEl.removeAttribute('data-retina-active');
      activeMediaEl = null;
    };

    const applyModeStyles = () => {
      outer.dataset.mode = mode;
      wake.dataset.mode = mode;
      if (mode === 'loupe') {
        outer.style.opacity = '0';
        wake.style.opacity = '0';
        dot.style.opacity = '0';
        if (label) {
          label.style.opacity = '0';
        }
      } else if (mode === 'retina') {
        if (visible) {
          outer.style.opacity = '1';
          wake.style.opacity = '1';
        }
        outer.style.width = '92px';
        outer.style.height = '92px';
        outer.style.marginLeft = '-46px';
        outer.style.marginTop = '-46px';
        wake.style.width = '126px';
        wake.style.height = '126px';
        wake.style.marginLeft = '-63px';
        wake.style.marginTop = '-63px';
        dot.style.opacity = '0';
        if (label) {
          label.style.opacity = '1';
          label.style.transform = 'scale(1)';
        }
      } else if (mode === 'interactive') {
        if (visible) {
          outer.style.opacity = '1';
          wake.style.opacity = '1';
        }
        outer.style.width = '48px';
        outer.style.height = '48px';
        outer.style.marginLeft = '-24px';
        outer.style.marginTop = '-24px';
        wake.style.width = '68px';
        wake.style.height = '68px';
        wake.style.marginLeft = '-34px';
        wake.style.marginTop = '-34px';
        dot.style.opacity = '0.9';
        if (label) {
          label.style.opacity = '0';
          label.style.transform = 'scale(0.8)';
        }
      } else {
        if (visible) {
          outer.style.opacity = '1';
          wake.style.opacity = '1';
        }
        outer.style.width = '30px';
        outer.style.height = '30px';
        outer.style.marginLeft = '-15px';
        outer.style.marginTop = '-15px';
        wake.style.width = '50px';
        wake.style.height = '50px';
        wake.style.marginLeft = '-25px';
        wake.style.marginTop = '-25px';
        dot.style.opacity = '0.8';
        if (label) {
          label.style.opacity = '0';
          label.style.transform = 'scale(0.8)';
        }
      }
    };

    const tick = () => {
      const vx = targetX - prevX;
      const vy = targetY - prevY;
      prevX += vx * 0.35;
      prevY += vy * 0.35;

      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;

      wakeX += (targetX - wakeX) * 0.1;
      wakeY += (targetY - wakeY) * 0.1;

      const squish = computeVelocitySquish(targetX - currentX, targetY - currentY);
      const pressScale = pressed ? 0.86 : 1;

      // Apply elastic liquid stretch only when gliding freely (not locked in loupe mode)
      const outerTransform =
        mode === 'retina'
          ? `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0) scale(${pressScale})`
          : `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0) rotate(${squish.angleDeg}deg) scale(${(squish.scaleX * pressScale).toFixed(3)}, ${(squish.scaleY * pressScale).toFixed(3)})`;

      outer.style.transform = outerTransform;
      wake.style.transform = `translate3d(${wakeX.toFixed(1)}px, ${wakeY.toFixed(1)}px, 0) scale(${pressed ? 1.15 : 1})`;
      dot.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0)`;

      const delta =
        Math.abs(targetX - currentX) +
        Math.abs(targetY - currentY) +
        Math.abs(targetX - wakeX) +
        Math.abs(targetY - wakeY);
      if (delta > 0.2) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        // Settle cleanly without lingering stretch
        outer.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0) scale(${pressScale})`;
        wake.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0) scale(1)`;
        rafId = null;
      }
    };

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const resolveMode = (target: EventTarget | null): CursorMode => {
      if (!(target instanceof Element)) return 'default';
      if (target.closest('input, textarea, select')) return 'default';
      if (target.closest('[data-retina-loupe="true"]')) return 'loupe';
      if (target.closest('[data-retina-media="true"]')) return 'retina';
      if (target.closest('button, a, [role="button"], label')) return 'interactive';
      return 'default';
    };

    const spawnRipple = (x: number, y: number) => {
      const ripple = document.createElement('span');
      ripple.className = 'liquid-retina-ripple';
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      rippleLayer.appendChild(ripple);
      window.setTimeout(() => {
        ripple.remove();
      }, 650);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;

      document.documentElement.style.setProperty('--lr-px', `${e.clientX}px`);
      document.documentElement.style.setProperty('--lr-py', `${e.clientY}px`);

      if (!visible) {
        visible = true;
        currentX = targetX;
        currentY = targetY;
        wakeX = targetX;
        wakeY = targetY;
        prevX = targetX;
        prevY = targetY;
        outer.style.opacity = '1';
        wake.style.opacity = '1';
        dot.style.opacity = '0.8';
      }

      const nextMode = resolveMode(e.target);
      if (nextMode !== mode) {
        mode = nextMode;
        applyModeStyles();
      }

      const mediaEl =
        e.target instanceof Element
          ? (e.target.closest('[data-retina-media="true"]') as HTMLElement | null)
          : null;

      if (mediaEl !== activeMediaEl) {
        resetActiveMedia();
        activeMediaEl = mediaEl;
      }

      if (activeMediaEl) {
        const rect = activeMediaEl.getBoundingClientRect();
        const maxDeg = activeMediaEl.dataset.retinaTilt === 'none' ? 0 : 4;
        const tilt = computeCardTilt(e.clientX, e.clientY, rect, maxDeg);
        activeMediaEl.style.setProperty('--mx', `${tilt.glareX}%`);
        activeMediaEl.style.setProperty('--my', `${tilt.glareY}%`);
        activeMediaEl.style.setProperty('--tilt-x', `${tilt.rotateX}deg`);
        activeMediaEl.style.setProperty('--tilt-y', `${tilt.rotateY}deg`);
        activeMediaEl.dataset.retinaActive = 'true';
      }

      scheduleTick();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pressed = true;
      spawnRipple(e.clientX, e.clientY);
      scheduleTick();
    };

    const onPointerUp = () => {
      pressed = false;
      scheduleTick();
    };

    const onPointerLeave = () => {
      visible = false;
      outer.style.opacity = '0';
      wake.style.opacity = '0';
      dot.style.opacity = '0';
      resetActiveMedia();
    };

    applyModeStyles();
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resetActiveMedia();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [liquidVfx]);

  if (!liquidVfx) return null;

  return (
    <>
      {/* SVG refraction displacement filter used delicately inside liquid-glass borders */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        className="pointer-events-none fixed -top-96 -left-96 opacity-0"
      >
        <defs>
          <filter id="liquid-retina-refract" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.015 0.022"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="6"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Expanding liquid-glass ripple waves on click */}
      <div
        ref={rippleLayerRef}
        aria-hidden="true"
        className="liquid-retina-ripples pointer-events-none fixed inset-0 z-[98] hidden overflow-hidden md:block"
      />

      {/* Secondary caustic trailing wake */}
      <div
        ref={wakeRef}
        aria-hidden="true"
        data-retina-wake="true"
        className="liquid-retina-wake pointer-events-none fixed top-0 left-0 z-[99] hidden rounded-full opacity-0 md:block"
      />

      {/* Primary velocity-reactive Liquid Retina optical lens */}
      <div
        ref={outerRef}
        aria-hidden="true"
        data-retina-cursor="true"
        className="liquid-retina-ring pointer-events-none fixed top-0 left-0 z-[100] hidden items-center justify-center rounded-full opacity-0 md:flex"
      >
        <span
          ref={labelRef}
          className="liquid-retina-label pointer-events-none text-[10px] font-medium tracking-[0.22em] opacity-0 transition-all duration-200"
        >
          VIEW
        </span>
      </div>

      {/* Crisp center reticle dot */}
      <div
        ref={dotRef}
        aria-hidden="true"
        className="liquid-retina-dot pointer-events-none fixed top-0 left-0 z-[101] hidden h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 md:block"
      />
    </>
  );
}
