/**
 * Pure math helpers for the DEVITEX cinematic silk fabric simulation,
 * pointer-driven 3D parallax tilt, and scroll-to-wind mapping.
 */

export interface ParallaxResult {
  rotateX: number;
  rotateY: number;
  shiftX: number;
  shiftY: number;
}

export interface CoverUvScale {
  scaleX: number;
  scaleY: number;
}

/**
 * Clamps a numeric value to [min, max].
 */
export function clampValue(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Frame-rate independent exponential smoothing factor (matching 3D damping).
 */
export function dampingAlpha(lambda: number, dt: number): number {
  if (lambda <= 0 || dt <= 0) return 0;
  return 1 - Math.exp(-lambda * Math.min(dt, 0.1));
}

/**
 * Computes subtle 3D tilt angles and pixel parallax shifts from normalized
 * pointer coordinates in [-1, 1].
 */
export function computeParallaxTilt(
  normX: number,
  normY: number,
  maxTiltDeg = 4.5,
  maxShiftPx = 12
): ParallaxResult {
  const x = clampValue(normX, -1, 1);
  const y = clampValue(normY, -1, 1);
  return {
    rotateX: -y * maxTiltDeg,
    rotateY: x * maxTiltDeg,
    shiftX: x * maxShiftPx,
    shiftY: y * maxShiftPx,
  };
}

/**
 * Computes UV scale factors so a texture inside a shader plane mimics CSS
 * `object-fit: cover` identically without stretching or cropping distortion.
 */
export function computeCoverUvScale(
  containerAspect: number,
  imageAspect: number
): CoverUvScale {
  const safeContainer = containerAspect > 0 && Number.isFinite(containerAspect) ? containerAspect : 1;
  const safeImage = imageAspect > 0 && Number.isFinite(imageAspect) ? imageAspect : 1;

  if (safeContainer > safeImage) {
    // Container is wider than image -> crop top/bottom
    return { scaleX: 1, scaleY: safeImage / safeContainer };
  }
  // Container is taller than image -> crop left/right
  return { scaleX: safeContainer / safeImage, scaleY: 1 };
}

/**
 * Evaluates the multi-octave silk wave displacement Z at UV coordinates (u, v).
 * Mirrors the GLSL displacement used inside `SilkFabricCanvas`.
 */
export function computeSilkWaveZ(
  u: number,
  v: number,
  time: number,
  scrollWind = 0,
  pointerU = 0.5,
  pointerV = 0.5
): number {
  const clampedU = clampValue(u, 0, 1);
  const clampedV = clampValue(v, 0, 1);
  const windBoost = 1 + clampValue(scrollWind, 0, 2) * 0.65;

  // Natural pallu freedom: gentle anchor on left/bottom, freer flow on right/upper drape
  const palluFactor = 0.25 + 0.75 * Math.pow(clampedU, 0.75) * (0.65 + 0.35 * (1 - clampedV));

  const primaryWave = Math.sin(clampedU * 6.2 - time * 1.15 + clampedV * 2.8) * 0.032;
  const pleatWave = Math.sin(clampedU * 14.5 + clampedV * 4.5 - time * 1.6) * 0.012;
  const flutterWave = Math.cos(clampedV * 9.0 - time * 2.1 + clampedU * 5.0) * 0.008;

  const dx = clampedU - pointerU;
  const dy = clampedV - pointerV;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const ripple = Math.sin(dist * 18.0 - time * 4.2) * Math.exp(-dist * 5.5) * 0.028;

  return (primaryWave + pleatWave + flutterWave) * palluFactor * windBoost + ripple;
}

/**
 * Maps scroll velocity (px/s) into a calm bounded wind surge [0, 1.8].
 */
export function mapScrollVelocityToWind(velocityPxPerSec: number): number {
  const mag = Math.abs(Number.isFinite(velocityPxPerSec) ? velocityPxPerSec : 0);
  return clampValue(mag / 1800, 0, 1.8);
}

/**
 * Resolves the effective motion intensity respecting reduced-motion preference.
 */
export function resolveMotionIntensity(prefersReducedMotion: boolean, isMobile: boolean): number {
  if (prefersReducedMotion) return 0;
  return isMobile ? 0.55 : 1;
}
