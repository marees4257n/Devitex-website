import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampValue,
  computeCoverUvScale,
  computeParallaxTilt,
  computeSilkWaveZ,
  dampingAlpha,
  mapScrollVelocityToWind,
  resolveMotionIntensity,
} from './silkMotion';

test('clampValue bounds finite and non-finite inputs safely', () => {
  assert.equal(clampValue(5, 0, 2), 2);
  assert.equal(clampValue(-3, 0, 2), 0);
  assert.equal(clampValue(1.25, 0, 2), 1.25);
  assert.equal(clampValue(Number.NaN, 0, 2), 0);
});

test('dampingAlpha scales smoothly with delta time and handles zero', () => {
  assert.equal(dampingAlpha(0, 0.016), 0);
  assert.equal(dampingAlpha(8, 0), 0);
  const a16 = dampingAlpha(8, 0.016);
  const a32 = dampingAlpha(8, 0.032);
  assert.ok(a16 > 0 && a16 < 1);
  assert.ok(a32 > a16);
});

test('computeParallaxTilt maps pointer coordinates symmetrically', () => {
  const center = computeParallaxTilt(0, 0, 5, 10);
  assert.deepEqual(center, { rotateX: -0, rotateY: 0, shiftX: 0, shiftY: 0 });

  const corner = computeParallaxTilt(2, -2, 4, 12);
  assert.equal(corner.rotateY, 4);
  assert.equal(corner.rotateX, 4);
  assert.equal(corner.shiftX, 12);
  assert.equal(corner.shiftY, -12);
});

test('computeCoverUvScale preserves aspect ratio like CSS object-cover', () => {
  assert.deepEqual(computeCoverUvScale(1, 1), { scaleX: 1, scaleY: 1 });
  const wider = computeCoverUvScale(2, 1);
  assert.equal(wider.scaleX, 1);
  assert.equal(wider.scaleY, 0.5);

  const taller = computeCoverUvScale(0.5, 1);
  assert.equal(taller.scaleX, 0.5);
  assert.equal(taller.scaleY, 1);
});

test('computeSilkWaveZ stays bounded and amplifies with pallu edge and scroll wind', () => {
  const anchorZ = Math.abs(computeSilkWaveZ(0, 0.5, 1.2, 0, 0.9, 0.9));
  const calmZ = computeSilkWaveZ(0.85, 0.3, 1.2, 0, 0.1, 0.1);
  const windyZ = computeSilkWaveZ(0.85, 0.3, 1.2, 1.5, 0.1, 0.1);
  assert.ok(Number.isFinite(anchorZ));
  assert.ok(Math.abs(windyZ) >= Math.abs(calmZ));
});

test('mapScrollVelocityToWind clamps velocity to [0, 1.8]', () => {
  assert.equal(mapScrollVelocityToWind(0), 0);
  assert.equal(mapScrollVelocityToWind(900), 0.5);
  assert.equal(mapScrollVelocityToWind(-5000), 1.8);
});

test('resolveMotionIntensity disables motion for reduced-motion users', () => {
  assert.equal(resolveMotionIntensity(true, false), 0);
  assert.equal(resolveMotionIntensity(true, true), 0);
  assert.equal(resolveMotionIntensity(false, true), 0.55);
  assert.equal(resolveMotionIntensity(false, false), 1);
});
