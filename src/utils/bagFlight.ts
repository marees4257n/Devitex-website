export interface BagFlightInput {
  viewportWidth: number;
  viewportHeight: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface BagFlightTrajectory {
  stageX: number;
  stageY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  peakScale: number;
}

function clamp(value: number, min: number, max: number): number {
  if (min > max) return (min + max) / 2;
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes a smooth cart-pack-into-bag trajectory:
 * 1) Pops a compact courier bag near the viewport center-low stage so the user
 *    clearly sees the item drop INTO the bag and seal itself.
 * 2) Swoops smoothly along a curved arc directly into the navbar bag icon (#header-bag-btn).
 */
export function computeBagFlightTrajectory({
  viewportWidth,
  viewportHeight,
  startX,
  startY,
  endX,
  endY,
}: BagFlightInput): BagFlightTrajectory {
  const vw = Math.max(320, viewportWidth);
  const vh = Math.max(480, viewportHeight);
  const isMobile = vw < 640;

  // Stage slightly biased toward the clicked card while staying comfortably inside viewport bounds
  const padX = isMobile ? 86 : 112;
  const stageX = clamp(startX * 0.35 + (vw / 2) * 0.65, padX, vw - padX);

  const minStageY = isMobile ? 190 : 210;
  const maxStageY = Math.max(minStageY, vh - (isMobile ? 160 : 185));
  const stageY = clamp(startY * 0.28 + vh * 0.52 * 0.72, minStageY, maxStageY);

  // Target the real navbar shopping bag icon (clamped safely inside viewport)
  const targetX = clamp(endX, 28, vw - 28);
  const targetY = clamp(endY, 24, vh - 24);

  // Smooth lifted arc mid-point curving cleanly toward the navbar bag
  const ctrlX = clamp((stageX + targetX) * 0.5, 48, vw - 48);
  const ctrlY = clamp(Math.min(stageY, targetY) - (isMobile ? 42 : 70), 36, vh - 120);

  return {
    stageX,
    stageY,
    ctrlX,
    ctrlY,
    endX: targetX,
    endY: targetY,
    peakScale: isMobile ? 0.84 : 0.98,
  };
}
