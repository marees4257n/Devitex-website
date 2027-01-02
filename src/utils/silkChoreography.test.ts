import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeCurtainUnfurlProgress,
  computeMagneticOffset,
  computeSilkMaskClip,
  computeTypographyStagger,
  mapScrollToMarqueeBoost,
  silkUnfurlEase,
  silkWaveInOutEase,
} from './silkChoreography.ts';

test('silk easing curves stay bounded and monotonic', () => {
  assert.equal(silkUnfurlEase(-0.2), 0);
  assert.equal(silkUnfurlEase(0), 0);
  assert.equal(silkUnfurlEase(1), 1);
  assert.equal(silkUnfurlEase(1.4), 1);
  assert.ok(silkUnfurlEase(0.5) > silkUnfurlEase(0.2));

  assert.equal(silkWaveInOutEase(0), 0);
  assert.equal(silkWaveInOutEase(0.5), 0.5);
  assert.equal(silkWaveInOutEase(1), 1);
});

test('computeCurtainUnfurlProgress sweeps cleanly from covered to released', () => {
  const start = computeCurtainUnfurlProgress(0, 1.6);
  const mid = computeCurtainUnfurlProgress(0.85, 1.6);
  const end = computeCurtainUnfurlProgress(1.6, 1.6);

  assert.equal(start.isDone, false);
  assert.equal(start.opacity, 1);
  assert.ok(start.sweepPct < mid.sweepPct);
  assert.ok(mid.revealScale < start.revealScale);

  assert.equal(end.isDone, true);
  assert.equal(end.opacity, 0);
  assert.equal(end.revealScale, 1);
});

test('computeSilkMaskClip opens monotonically to full visibility', () => {
  const hidden = computeSilkMaskClip(0);
  const half = computeSilkMaskClip(0.5);
  const full = computeSilkMaskClip(1);

  assert.ok(hidden.bottomPct > half.bottomPct);
  assert.equal(full.topPct, 0);
  assert.equal(full.bottomPct, 0);
  assert.match(full.clipPath, /inset\(0% 0% 0% 0%/);
});

test('computeMagneticOffset clamps strictly within max pull radius', () => {
  const center = computeMagneticOffset(100, 50, 100, 50, 200, 100, 6);
  assert.equal(center.x, 0);
  assert.equal(center.y, 0);

  const far = computeMagneticOffset(999, -999, 100, 50, 200, 100, 6);
  assert.equal(far.x, 6);
  assert.equal(far.y, -6);

  const zeroSize = computeMagneticOffset(120, 60, 100, 50, 0, 0, 6);
  assert.deepEqual(zeroSize, { x: 0, y: 0 });
});

test('computeTypographyStagger and mapScrollToMarqueeBoost bound cleanly', () => {
  assert.equal(computeTypographyStagger(0, 4, 0.08, 0.36), 0.08);
  assert.equal(computeTypographyStagger(3, 4, 0.08, 0.36), 0.44);
  assert.equal(computeTypographyStagger(0, 1, 0.12, 0.4), 0.12);

  assert.equal(mapScrollToMarqueeBoost(0), 1);
  assert.ok(mapScrollToMarqueeBoost(1200) > 1.5);
  assert.equal(mapScrollToMarqueeBoost(99999), 2.8);
});
