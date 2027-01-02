export type SareeColorTone = 'blue' | 'maroon' | 'emerald';

export interface Saree360BlendState {
  normalizedDeg: number;
  displayDeg: number;
  baseIndex: 0 | 1 | 2 | 3;
  nextIndex: 0 | 1 | 2 | 3;
  blendFactor: number; // 0 = 100% base frame, 1 = 100% next frame
  nearestIndex: 0 | 1 | 2 | 3;
  nearestCardinalDeg: 0 | 90 | 180 | 270;
  /** Subtle 3D Y-axis perspective tilt (deg) relative to nearest cardinal frame */
  tiltRotateY: number;
  /** Subtle specular rim light horizontal offset (-1..1) during drag/spin */
  sheenOffset: number;
}

const CARDINALS: ReadonlyArray<0 | 90 | 180 | 270> = [0, 90, 180, 270];

export function normalizeAngle(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  return ((deg % 360) + 360) % 360;
}

/**
 * Shortest signed angular delta in [-180, 180] from `fromDeg` to `toDeg`.
 */
export function shortestAngleDelta(fromDeg: number, toDeg: number): number {
  const diff = (normalizeAngle(toDeg) - normalizeAngle(fromDeg) + 540) % 360 - 180;
  return diff;
}

/**
 * Smooth ease curve for blending between adjacent turnaround photos.
 * Holds crisp around cardinal angles (0, 90, 180, 270) and cross-fades cleanly in the middle.
 */
function smoothStep01(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * Computes continuous degree-by-degree turntable state for any float angle.
 */
export function compute360BlendState(angleDeg: number): Saree360BlendState {
  const normalizedDeg = normalizeAngle(angleDeg);
  const displayDeg = Math.round(normalizedDeg) % 360;

  const sector = normalizedDeg / 90;
  const baseIdxRaw = Math.floor(sector) % 4;
  const baseIndex = baseIdxRaw as 0 | 1 | 2 | 3;
  const nextIndex = ((baseIdxRaw + 1) % 4) as 0 | 1 | 2 | 3;
  const frac = sector - Math.floor(sector); // [0, 1)

  // Cross-fade smoothly between adjacent studio angles across the middle 72% of each 90° sweep
  const blendFactor = smoothStep01((frac - 0.14) / 0.72);

  const nearestIdx = (Math.round(normalizedDeg / 90) % 4) as 0 | 1 | 2 | 3;
  const nearestCardinalDeg = CARDINALS[nearestIdx];

  // Signed offset from the nearest cardinal angle in [-45, 45]
  const offsetFromCardinal = shortestAngleDelta(nearestCardinalDeg, normalizedDeg);

  // Subtle physical 3D turntable perspective tilt while rotating between angles
  const rawTilt = Math.max(-14, Math.min(14, -(offsetFromCardinal / 45) * 12));
  const tiltRotateY = rawTilt === 0 ? 0 : rawTilt;
  const sheenOffset = Math.sin((normalizedDeg * Math.PI) / 180);

  return {
    normalizedDeg,
    displayDeg,
    baseIndex,
    nextIndex,
    blendFactor,
    nearestIndex: nearestIdx,
    nearestCardinalDeg,
    tiltRotateY,
    sheenOffset,
  };
}

/**
 * Advances angle smoothly for continuous auto-spin mode.
 */
export function advanceSpinAngle(currentDeg: number, dtSeconds: number, degPerSecond = 52): number {
  const safeDt = Math.max(0, Math.min(0.1, dtSeconds));
  return normalizeAngle(currentDeg + safeDt * degPerSecond);
}

/**
 * Resolves the closest studio model colorway for a product or selected color swatch.
 */
export function resolveSareeColorTone(label: string): SareeColorTone {
  const n = label.toUpperCase();
  if (
    n.includes('MAROON') ||
    n.includes('RED') ||
    n.includes('ROSE') ||
    n.includes('PINK') ||
    n.includes('RUST') ||
    n.includes('GULAB') ||
    n.includes('BRIDAL') ||
    n.includes('KUM') ||
    n.includes('WINE') ||
    n.includes('CRIMSON') ||
    n.includes('CORAL') ||
    n.includes('PEACH') ||
    n.includes('BLUSH') ||
    n.includes('PASTEL')
  ) {
    return 'maroon';
  }
  if (
    n.includes('GREEN') ||
    n.includes('EMERALD') ||
    n.includes('HARIYALI') ||
    n.includes('PEACOCK') ||
    n.includes('MAYIL') ||
    n.includes('SAGE') ||
    n.includes('TEAL') ||
    n.includes('MINT') ||
    n.includes('GOLD') ||
    n.includes('MUSTARD')
  ) {
    return 'emerald';
  }
  return 'blue';
}

/**
 * Computes subtle extra hue-shift/saturation filter so secondary swatches within the
 * same tone family (e.g., Boutique Rose vs Temple Maroon, Soft Pastel vs Crimson)
 * visibly shift the model character's saree color without washing out skin tones.
 */
export function resolveVariantTintOverlay(variantName?: string, hex?: string): {
  tintHex: string | null;
  opacity: number;
} {
  if (!variantName || !hex) return { tintHex: null, opacity: 0 };
  const n = variantName.toUpperCase();
  // Exact primary studio model colors need zero overlay
  if (
    n === 'ROYAL BLUE' ||
    n === 'TEMPLE MAROON' ||
    n === 'EMERALD GREEN' ||
    n === 'BRIDAL MAROON'
  ) {
    return { tintHex: null, opacity: 0 };
  }
  if (n.includes('ROSE') || n.includes('PINK') || n.includes('BLUSH') || n.includes('PASTEL')) {
    return { tintHex: hex, opacity: 0.24 };
  }
  if (n.includes('GOLD') || n.includes('MUSTARD') || n.includes('IVORY') || n.includes('CHAMPAGNE')) {
    return { tintHex: hex, opacity: 0.2 };
  }
  return { tintHex: hex, opacity: 0.16 };
}
