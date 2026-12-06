import test from 'node:test';
import assert from 'node:assert/strict';
import { proximityIntensity, frameSmoothing, dotGridConfig } from '../src/app/config/backgroundEffects.ts';

test('proximity is smooth, bounded, monotonic and local', () => {
  assert.equal(proximityIntensity(0, 180), 1);
  assert.equal(proximityIntensity(90, 180), 0.5);
  assert.equal(proximityIntensity(180, 180), 0);
  assert.equal(proximityIntensity(999, 180), 0);
  let previous = 1;
  for (let d = 0; d <= 200; d++) {
    const intensity = proximityIntensity(d, 180);
    assert.ok(intensity >= 0 && intensity <= previous);
    previous = intensity;
  }
  assert.ok(proximityIntensity(179, 180) < 0.0001);
  assert.ok(dotGridConfig.baseSize * dotGridConfig.maxScale < 3);
});

test('position easing is independent of display refresh rate', () => {
  const step60 = frameSmoothing(0.16, 1000 / 60);
  const step120 = frameSmoothing(0.16, 1000 / 120);
  assert.ok(Math.abs((1 - step120) ** 2 - (1 - step60)) < 1e-12);
  assert.equal(frameSmoothing(0.16, 0), 0);
});
