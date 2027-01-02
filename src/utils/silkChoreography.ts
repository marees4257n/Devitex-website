import { clampValue } from './silkMotion.ts';

export interface OpeningWaveState {
  /** Normalized progress in [0, 1] */
  progress: number;
  /** Horizontal drape sweep in percent [-20, 125] */
  sweepPct: number;
  /** Subtle diagonal wave billow tilt in degrees */
  billowDeg: number;
  /** Curtain opacity fading seamlessly into the existing hero */
  opacity: number;
  /** Subtle scale settle on the revealed homepage behind the wave */
  revealScale: number;
  /** True once the opening animation has completed */
  isDone: boolean;
}

export interface MagneticOffset {
  x: number;
  y: number;
}

/**
 * Luxury cubic ease-out tuned for silk fabric inertia (gentle lift, long velvet settle).
 */
export function silkUnfurlEase(t: number): number {
  const x = clampValue(t, 0, 1);
  return 1 - Math.pow(1 - x, 3.6);
}

/**
 * Smooth S-curve ease for diagonal silk wave sweeping across the viewport.
 */
export function silkWaveInOutEase(t: number): number {
  const x = clampValue(t, 0, 1);
  return x < 0.5
    ? 4 * x * x * x
    : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Evaluates the full-screen opening silk saree wave state at `elapsedSec`.
 * Choreography:
 *   0.00 -> 0.24: Silk drape softly settles across frame with golden crest gleam
 *   0.24 -> 0.84: Flowing diagonal pallu wave sweeps across to reveal the hero
 *   0.84 -> 1.00: Translucent veil dissipates smoothly into live homepage
 */
export function computeCurtainUnfurlProgress(
  elapsedSec: number,
  totalDurationSec = 1.68
): OpeningWaveState {
  const safeTotal = totalDurationSec > 0.2 ? totalDurationSec : 1.68;
  const p = clampValue(elapsedSec / safeTotal, 0, 1);

  if (p >= 1) {
    return {
      progress: 1,
      sweepPct: 125,
      billowDeg: -4,
      opacity: 0,
      revealScale: 1,
      isDone: true,
    };
  }

  const sweepT = clampValue((p - 0.16) / 0.72, 0, 1);
  const easedSweep = silkWaveInOutEase(sweepT);
  const sweepPct = -6 + easedSweep * 131;

  const billowDeg = Math.sin(p * Math.PI) * -5.2;

  // Hold lush silk opacity during early sweep, dissolve gently over the tail
  const fadeT = clampValue((p - 0.68) / 0.32, 0, 1);
  const opacity = 1 - silkUnfurlEase(fadeT);

  const revealScale = 1.032 - silkUnfurlEase(p) * 0.032;

  return {
    progress: p,
    sweepPct,
    billowDeg,
    opacity,
    revealScale,
    isDone: false,
  };
}

/**
 * Produces a silk-drape clip-path inset percentage for smooth scroll-revealed imagery.
 */
export function computeSilkMaskClip(revealProgress: number): {
  topPct: number;
  bottomPct: number;
  clipPath: string;
} {
  const eased = silkUnfurlEase(clampValue(revealProgress, 0, 1));
  const bottomPct = Number(((1 - eased) * 18).toFixed(2));
  const topPct = Number(((1 - eased) * 6).toFixed(2));
  return {
    topPct,
    bottomPct,
    clipPath: `inset(${topPct}% 0% ${bottomPct}% 0% round 16px)`,
  };
}

/**
 * Computes subtle magnetic cursor pull for luxury action buttons on fine pointers.
 */
export function computeMagneticOffset(
  cursorX: number,
  cursorY: number,
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  maxPullPx = 6
): MagneticOffset {
  if (width <= 0 || height <= 0 || maxPullPx <= 0) {
    return { x: 0, y: 0 };
  }
  const dx = (cursorX - centerX) / (width * 0.5);
  const dy = (cursorY - centerY) / (height * 0.5);
  return {
    x: clampValue(dx * maxPullPx, -maxPullPx, maxPullPx),
    y: clampValue(dy * maxPullPx, -maxPullPx, maxPullPx),
  };
}

/**
 * Balanced editorial typography stagger schedule tuned for Cormorant Garamond cadence.
 */
export function computeTypographyStagger(
  index: number,
  total: number,
  baseDelaySec = 0.08,
  spreadSec = 0.34
): number {
  const safeTotal = Math.max(1, total);
  const clampedIndex = clampValue(index, 0, safeTotal - 1);
  if (safeTotal === 1) return baseDelaySec;
  return Number((baseDelaySec + (clampedIndex / (safeTotal - 1)) * spreadSec).toFixed(4));
}

/**
 * Maps scroll velocity (px/s) into a smooth playback-rate boost for the silk ribbon marquee.
 */
export function mapScrollToMarqueeBoost(velocityPxPerSec: number): number {
  const mag = Math.abs(Number.isFinite(velocityPxPerSec) ? velocityPxPerSec : 0);
  return Number(clampValue(1 + mag / 1200, 1, 2.8).toFixed(3));
}
