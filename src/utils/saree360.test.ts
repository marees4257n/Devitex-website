import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceSpinAngle,
  compute360BlendState,
  normalizeAngle,
  resolveSareeColorTone,
  resolveVariantTintOverlay,
  shortestAngleDelta,
} from './saree360';

test('normalizeAngle wraps negative and overflow angles into [0, 360)', () => {
  assert.equal(normalizeAngle(0), 0);
  assert.equal(normalizeAngle(360), 0);
  assert.equal(normalizeAngle(450), 90);
  assert.equal(normalizeAngle(-90), 270);
  assert.equal(normalizeAngle(-1), 359);
  assert.equal(normalizeAngle(Number.NaN), 0);
});

test('shortestAngleDelta picks minimal rotation path across 0/360 seam', () => {
  assert.equal(shortestAngleDelta(350, 10), 20);
  assert.equal(shortestAngleDelta(10, 350), -20);
  assert.equal(shortestAngleDelta(0, 90), 90);
  assert.equal(shortestAngleDelta(90, 0), -90);
});

test('compute360BlendState interpolates smoothly degree-by-degree across all 4 quadrants', () => {
  const f0 = compute360BlendState(0);
  assert.equal(f0.displayDeg, 0);
  assert.equal(f0.baseIndex, 0);
  assert.equal(f0.nextIndex, 1);
  assert.equal(f0.blendFactor, 0);
  assert.equal(f0.nearestCardinalDeg, 0);
  assert.equal(f0.tiltRotateY, 0);

  const f45 = compute360BlendState(45);
  assert.equal(f45.displayDeg, 45);
  assert.equal(f45.baseIndex, 0);
  assert.equal(f45.nextIndex, 1);
  assert.ok(f45.blendFactor > 0.45 && f45.blendFactor < 0.55);

  const f180 = compute360BlendState(180);
  assert.equal(f180.displayDeg, 180);
  assert.equal(f180.baseIndex, 2);
  assert.equal(f180.nearestCardinalDeg, 180);

  const f315 = compute360BlendState(315);
  assert.equal(f315.displayDeg, 315);
  assert.equal(f315.baseIndex, 3);
  assert.equal(f315.nextIndex, 0);
  assert.ok(f315.blendFactor > 0.45 && f315.blendFactor < 0.55);
});

test('advanceSpinAngle smoothly advances continuously and clamps huge dt spikes', () => {
  const next = advanceSpinAngle(355, 0.1, 100);
  assert.equal(next, 5);
  const clamped = advanceSpinAngle(0, 5, 50);
  assert.equal(clamped, 5); // dt clamped to 0.1s
});

test('resolveSareeColorTone and variant tint overlay map saree colors accurately', () => {
  assert.equal(resolveSareeColorTone('Temple Maroon'), 'maroon');
  assert.equal(resolveSareeColorTone('Boutique Rose'), 'maroon');
  assert.equal(resolveSareeColorTone('Emerald Green'), 'emerald');
  assert.equal(resolveSareeColorTone('Peacock Teal'), 'emerald');
  assert.equal(resolveSareeColorTone('Royal Blue'), 'blue');

  assert.equal(resolveVariantTintOverlay('Royal Blue', '#1D4ED8').tintHex, null);
  assert.equal(resolveVariantTintOverlay('Temple Maroon', '#7F1D1D').tintHex, null);
  assert.equal(resolveVariantTintOverlay('Emerald Green', '#047857').tintHex, null);
  assert.ok(resolveVariantTintOverlay('Boutique Rose', '#9F2B55').opacity > 0.15);
});
