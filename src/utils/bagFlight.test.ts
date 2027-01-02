import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBagFlightTrajectory } from './bagFlight';

test('desktop bag pack animation stages cleanly and swoops into the navbar bag icon', () => {
  const path = computeBagFlightTrajectory({
    viewportWidth: 1440,
    viewportHeight: 900,
    startX: 320,
    startY: 560,
    endX: 1280,
    endY: 36,
  });

  assert.ok(path.stageX >= 112 && path.stageX <= 1328);
  assert.ok(path.stageY >= 210 && path.stageY <= 715);
  assert.equal(path.endX, 1280);
  assert.equal(path.endY, 36);
  assert.ok(path.ctrlY < path.stageY, 'arc should lift cleanly toward the navbar bag');
  assert.equal(path.peakScale, 0.98);
});

test('mobile bag pack animation scales cleanly and clamps target inside 360px viewport', () => {
  const path = computeBagFlightTrajectory({
    viewportWidth: 360,
    viewportHeight: 780,
    startX: 180,
    startY: 520,
    endX: 310,
    endY: 32,
  });

  assert.ok(path.stageX >= 86 && path.stageX <= 274);
  assert.ok(path.stageY >= 190 && path.stageY <= 620);
  assert.equal(path.endX, 310);
  assert.equal(path.endY, 32);
  assert.ok(path.ctrlX >= 48 && path.ctrlX <= 312);
  assert.equal(path.peakScale, 0.84);
});
