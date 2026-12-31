import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp,
  computeCardTilt,
  computeMagnifierCoords,
  computeVelocitySquish,
  PRODUCT_GALLERY_PRESETS,
} from './liquidRetina';

test('clamp constrains values and handles non-finite inputs', () => {
  assert.equal(clamp(12, 0, 10), 10);
  assert.equal(clamp(-3, 0, 10), 0);
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(Number.NaN, 0, 10), 0);
});

test('computeCardTilt centers at zero and respects max degrees', () => {
  const rect = { left: 100, top: 100, width: 400, height: 400 };
  const center = computeCardTilt(300, 300, rect, 4.5);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.glareX, 50);
  assert.equal(center.glareY, 50);

  const corner = computeCardTilt(500, 100, rect, 4.5);
  assert.equal(corner.rotateY, 4.5);
  assert.equal(corner.rotateX, 4.5);
  assert.equal(corner.glareX, 100);
  assert.equal(corner.glareY, 0);
});

test('computeVelocitySquish stretches along motion direction and clamps speed', () => {
  const still = computeVelocitySquish(0, 0);
  assert.equal(still.scaleX, 1);
  assert.equal(still.scaleY, 1);
  assert.equal(still.angleDeg, 0);

  const fastRight = computeVelocitySquish(120, 0);
  assert.ok(fastRight.scaleX > 1.2 && fastRight.scaleX <= 1.25);
  assert.ok(fastRight.scaleY < 0.9);
  assert.equal(fastRight.angleDeg, 0);

  const down = computeVelocitySquish(0, 20);
  assert.equal(down.angleDeg, 90);
});

test('computeMagnifierCoords clamps edges and reports inside status', () => {
  const rect = { left: 50, top: 50, width: 200, height: 200 };
  const inside = computeMagnifierCoords(150, 100, rect);
  assert.equal(inside.inside, true);
  assert.equal(inside.bgXPercent, 50);
  assert.equal(inside.bgYPercent, 25);

  const outside = computeMagnifierCoords(400, 0, rect);
  assert.equal(outside.inside, false);
  assert.equal(outside.bgXPercent, 100);
  assert.equal(outside.bgYPercent, 0);
});

test('PRODUCT_GALLERY_PRESETS provides 4 distinct gallery views', () => {
  assert.equal(PRODUCT_GALLERY_PRESETS.length, 4);
  const ids = new Set(PRODUCT_GALLERY_PRESETS.map((p) => p.id));
  assert.equal(ids.size, 4);
});
