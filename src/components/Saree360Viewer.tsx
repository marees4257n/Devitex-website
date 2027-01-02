import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Rotate3d } from 'lucide-react';
import { SAREE_360_IMAGES } from '../data/pdfCatalog';
import type { Product, ProductColorVariant } from '../types';
import {
  advanceSpinAngle,
  compute360BlendState,
  normalizeAngle,
  resolveSareeColorTone,
  resolveVariantTintOverlay,
  shortestAngleDelta,
} from '../utils/saree360';

interface Saree360ViewerProps {
  product: Product;
  selectedVariant?: ProductColorVariant;
  className?: string;
}

interface TurnaroundFrame {
  angle: 0 | 90 | 180 | 270;
  label: string;
  shortLabel: string;
  imageUrl: string;
}

export function Saree360Viewer({
  product,
  selectedVariant,
  className = '',
}: Saree360ViewerProps) {
  const [angleDeg, setAngleDeg] = useState(0);
  const [autoSpin, setAutoSpin] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const angleRef = useRef(0);
  const targetAngleRef = useRef<number | null>(null);
  const tweenRafRef = useRef<number | null>(null);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartAngleRef = useRef(0);
  const lastDragXRef = useRef(0);
  const lastDragTimeRef = useRef(0);
  const velocityRef = useRef(0); // deg/sec for silky inertia release

  angleRef.current = angleDeg;

  const colorLabel = selectedVariant?.name || product.name;
  const tone = useMemo(
    () => resolveSareeColorTone(`${selectedVariant?.name || ''} ${product.name}`),
    [selectedVariant?.name, product.name]
  );

  const tintOverlay = useMemo(
    () => resolveVariantTintOverlay(selectedVariant?.name, selectedVariant?.hex),
    [selectedVariant?.name, selectedVariant?.hex]
  );

  const angleSet = useMemo(() => {
    if (tone === 'maroon') {
      return {
        front: SAREE_360_IMAGES.maroonFront,
        right: SAREE_360_IMAGES.maroonRight,
        back: SAREE_360_IMAGES.maroonBack,
        left: SAREE_360_IMAGES.maroonLeft,
      };
    }
    if (tone === 'emerald') {
      return {
        front: SAREE_360_IMAGES.emeraldFront,
        right: SAREE_360_IMAGES.emeraldRight,
        back: SAREE_360_IMAGES.emeraldBack,
        left: SAREE_360_IMAGES.emeraldLeft,
      };
    }
    return {
      front: SAREE_360_IMAGES.blueFront,
      right: SAREE_360_IMAGES.blueRight,
      back: SAREE_360_IMAGES.blueBack,
      left: SAREE_360_IMAGES.blueLeft,
    };
  }, [tone]);

  const frames: TurnaroundFrame[] = useMemo(
    () => [
      { angle: 0, label: 'Front', shortLabel: 'Front', imageUrl: angleSet.front },
      { angle: 90, label: 'Right Side', shortLabel: 'Right', imageUrl: angleSet.right },
      { angle: 180, label: 'Back Pallu', shortLabel: 'Back', imageUrl: angleSet.back },
      { angle: 270, label: 'Left Drape', shortLabel: 'Left', imageUrl: angleSet.left },
    ],
    [angleSet]
  );

  const stopMotionLoops = useCallback(() => {
    if (tweenRafRef.current !== null) {
      window.cancelAnimationFrame(tweenRafRef.current);
      tweenRafRef.current = null;
    }
    targetAngleRef.current = null;
    velocityRef.current = 0;
  }, []);

  // Preload all 4 turnaround frames whenever colorway changes
  useEffect(() => {
    for (const f of frames) {
      const img = new Image();
      img.src = f.imageUrl;
    }
  }, [frames]);

  // Keep user's angle when changing color variant so they immediately see the same view in the new saree color!
  useEffect(() => {
    stopMotionLoops();
    return () => stopMotionLoops();
  }, [product.id, stopMotionLoops]);

  // Smooth continuous auto-spin through every single degree (0..359)
  useEffect(() => {
    if (!autoSpin) return;
    stopMotionLoops();
    let rafId = 0;
    let lastTs = performance.now();
    let disposed = false;

    const tick = (now: number) => {
      if (disposed) return;
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      const next = advanceSpinAngle(angleRef.current, dt, 58);
      angleRef.current = next;
      setAngleDeg(next);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [autoSpin, stopMotionLoops]);

  // Smoothly animate to a target degree (used by 0°/90°/180°/270° & chevron buttons)
  const animateToAngle = useCallback(
    (goalDeg: number) => {
      setAutoSpin(false);
      stopMotionLoops();
      const target = normalizeAngle(goalDeg);
      targetAngleRef.current = target;
      let lastTs = performance.now();

      const step = (now: number) => {
        if (targetAngleRef.current === null) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        const diff = shortestAngleDelta(angleRef.current, targetAngleRef.current);
        if (Math.abs(diff) <= 0.4) {
          angleRef.current = targetAngleRef.current;
          setAngleDeg(targetAngleRef.current);
          targetAngleRef.current = null;
          tweenRafRef.current = null;
          return;
        }
        const next = normalizeAngle(angleRef.current + diff * (1 - Math.exp(-9 * dt)));
        angleRef.current = next;
        setAngleDeg(next);
        tweenRafRef.current = window.requestAnimationFrame(step);
      };

      tweenRafRef.current = window.requestAnimationFrame(step);
    },
    [stopMotionLoops]
  );

  // Smooth inertia coast after mouse/touch swipe release
  const startInertiaCoast = useCallback(() => {
    if (Math.abs(velocityRef.current) < 18) {
      velocityRef.current = 0;
      return;
    }
    let lastTs = performance.now();
    const coast = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      velocityRef.current *= Math.exp(-4.8 * dt);
      if (Math.abs(velocityRef.current) < 8) {
        velocityRef.current = 0;
        tweenRafRef.current = null;
        return;
      }
      const next = normalizeAngle(angleRef.current + velocityRef.current * dt);
      angleRef.current = next;
      setAngleDeg(next);
      tweenRafRef.current = window.requestAnimationFrame(coast);
    };
    tweenRafRef.current = window.requestAnimationFrame(coast);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    e.preventDefault();
    try {
      window.getSelection()?.removeAllRanges();
    } catch {
      // ignore
    }
    setAutoSpin(false);
    stopMotionLoops();
    setIsDragging(true);
    dragStartXRef.current = e.clientX;
    dragStartAngleRef.current = angleRef.current;
    lastDragXRef.current = e.clientX;
    lastDragTimeRef.current = performance.now();
    velocityRef.current = 0;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const now = performance.now();
    const deltaX = e.clientX - dragStartXRef.current;
    const stepDt = Math.max(0.008, (now - lastDragTimeRef.current) / 1000);
    const stepDx = e.clientX - lastDragXRef.current;
    // 1.35 deg per px dragged for crisp, natural degree-by-degree rotation on mouse & touch
    const degPerPx = 360 / Math.max(220, e.currentTarget.clientWidth * 0.78);
    const instantVel = (stepDx * degPerPx) / stepDt;
    velocityRef.current = velocityRef.current * 0.45 + instantVel * 0.55;
    lastDragXRef.current = e.clientX;
    lastDragTimeRef.current = now;

    const next = normalizeAngle(dragStartAngleRef.current + deltaX * degPerPx);
    angleRef.current = next;
    setAngleDeg(next);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragStartXRef.current = null;
    setIsDragging(false);
    startInertiaCoast();
  };

  const blend = compute360BlendState(angleDeg);
  const baseFrame = frames[blend.baseIndex];
  const nextFrame = frames[blend.nextIndex];
  const activeCardinalFrame = frames[blend.nearestIndex];

  return (
    <div
      data-testid="saree-360-viewer"
      className={`rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F4F5F7] dark:bg-[#0B1220] overflow-hidden select-none ${className}`}
    >
      {/* Interactive Degree-by-Degree 3D Turntable Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ perspective: '1100px' }}
        className={`relative aspect-[3/4] max-h-[420px] w-full mx-auto flex items-center justify-center bg-[#F4F3F0] dark:bg-[#0F172A] touch-pan-y overflow-hidden ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* 3D turntable rotating inner container */}
        <div
          style={{
            transform: `rotateY(${blend.tiltRotateY.toFixed(2)}deg) scale(${
              isDragging || autoSpin ? '1.015' : '1'
            })`,
            transformStyle: 'preserve-3d',
            transition: isDragging || autoSpin ? 'none' : 'transform 160ms ease-out',
          }}
          className="relative w-full h-full will-change-transform"
        >
          {/* Base angle frame */}
          <img
            src={baseFrame.imageUrl}
            alt={`${product.name} - ${baseFrame.label} ${blend.displayDeg}° model view`}
            draggable={false}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-top pointer-events-none"
          />

          {/* Seamless cross-faded adjacent angle frame for smooth degree-by-degree feel */}
          {blend.blendFactor > 0.005 && (
            <img
              src={nextFrame.imageUrl}
              alt=""
              aria-hidden="true"
              draggable={false}
              referrerPolicy="no-referrer"
              style={{ opacity: blend.blendFactor }}
              className="absolute inset-0 h-full w-full object-cover object-top pointer-events-none will-change-opacity"
            />
          )}

          {/* Subtle color tint layer for secondary shades (e.g., Boutique Rose, Soft Pastel) */}
          {tintOverlay.tintHex && (
            <div
              aria-hidden="true"
              style={{
                backgroundColor: tintOverlay.tintHex,
                opacity: tintOverlay.opacity,
              }}
              className="pointer-events-none absolute inset-0 mix-blend-color transition-all duration-300"
            />
          )}

          {/* Dynamic silk rim lighting gliding smoothly as the model rotates */}
          <div
            aria-hidden="true"
            style={{
              background: `linear-gradient(${
                90 + blend.sheenOffset * 32
              }deg, transparent 22%, rgba(254,243,199,0.22) 50%, transparent 78%)`,
              opacity: isDragging || autoSpin ? 0.9 : 0.4,
            }}
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          />
        </div>

        {/* Live elliptical 360° turntable base arc */}
        <svg
          aria-hidden="true"
          viewBox="0 0 240 44"
          className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 w-[78%] max-w-[240px] opacity-65"
          fill="none"
        >
          <ellipse
            cx="120"
            cy="22"
            rx="110"
            ry="14"
            stroke="#6E1020"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <circle
            cx={120 + Math.sin((blend.normalizedDeg * Math.PI) / 180) * 110}
            cy={22 + Math.cos((blend.normalizedDeg * Math.PI) / 180) * 14}
            r="4.5"
            fill="#6E1020"
          />
        </svg>

        {/* Top-left live degree badge */}
        <div
          data-testid="saree-360-degree-readout"
          className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0F172A]/84 text-white text-[11px] font-semibold backdrop-blur-sm shadow-sm"
        >
          <Rotate3d className={`w-3.5 h-3.5 text-sky-300 ${autoSpin ? 'animate-spin' : ''}`} />
          <span className="font-mono-num min-w-[30px] text-center">{blend.displayDeg}°</span>
          <span className="text-slate-300">· {activeCardinalFrame.label}</span>
        </div>

        {/* Top-right continuous Auto-Spin toggle */}
        <button
          type="button"
          data-testid="saree-360-spin-btn"
          aria-pressed={autoSpin}
          onClick={() => setAutoSpin((v) => !v)}
          aria-label={autoSpin ? 'Pause 360 spin' : 'Auto spin 360 view'}
          className={`absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold shadow-sm transition-colors cursor-pointer ${
            autoSpin
              ? 'bg-[#6E1020] border-[#6E1020] text-white'
              : 'bg-white/92 dark:bg-[#0F172A]/92 border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#6E1020]'
          }`}
        >
          {autoSpin ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>{autoSpin ? 'Pause' : 'Spin 360°'}</span>
        </button>

        {/* Selected color swatch chip */}
        {selectedVariant && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/92 dark:bg-[#0F172A]/92 border border-[#E2E8F0] dark:border-[#334155] text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC] shadow-sm max-w-[78%] truncate">
              <span
                className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                style={{ backgroundColor: selectedVariant.hex }}
              />
              <span className="truncate">{colorLabel}</span>
            </span>
          </div>
        )}

        {/* Left / Right smooth rotate buttons */}
        <button
          type="button"
          onClick={() => animateToAngle(Math.round(angleRef.current / 90) * 90 - 90)}
          aria-label="Rotate saree model left"
          className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 dark:bg-[#0F172A]/90 border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center shadow-sm hover:border-[#6E1020] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => animateToAngle(Math.round(angleRef.current / 90) * 90 + 90)}
          aria-label="Rotate saree model right"
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 dark:bg-[#0F172A]/90 border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center shadow-sm hover:border-[#6E1020] cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Smooth Degree-by-Degree Scrubber & Cardinal Jump Buttons */}
      <div className="p-3 bg-white dark:bg-[#0F172A] border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2.5">
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-mono-num text-[#64748B] shrink-0">0°</span>
          <input
            type="range"
            min={0}
            max={359}
            step={1}
            value={blend.displayDeg}
            aria-label="Rotate saree 360 degree view"
            onChange={(e) => {
              setAutoSpin(false);
              stopMotionLoops();
              const v = Number(e.target.value);
              angleRef.current = v;
              setAngleDeg(v);
            }}
            className="w-full h-1.5 accent-[#6E1020] cursor-pointer"
          />
          <span className="text-[10px] font-mono-num text-[#64748B] shrink-0">359°</span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {frames.map((frame) => {
            const active = activeCardinalFrame.angle === frame.angle;
            return (
              <button
                key={frame.angle}
                type="button"
                aria-pressed={active}
                onClick={() => animateToAngle(frame.angle)}
                className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#6E1020] text-white'
                    : 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F5EEE6] dark:hover:bg-[#334155]'
                }`}
              >
                {frame.angle}° {frame.shortLabel}
              </button>
            );
          })}
        </div>
        <p className="text-[10px] text-center text-[#64748B] dark:text-[#94A3B8]">
          Drag smoothly by mouse or touch to rotate every degree · Tap Spin 360° for auto-turn
        </p>
      </div>
    </div>
  );
}
