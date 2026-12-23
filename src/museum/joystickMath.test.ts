import test from 'node:test';
import assert from 'node:assert/strict';
import { computeJoystickVector } from './joystickMath';

test('computeJoystickVector returns zero within deadzone while moving visual knob smoothly', () => {
  const res = computeJoystickVector(3, -3, 44, 0.15);
  assert.equal(res.x, 0);
  assert.equal(res.y, 0);
  assert.ok(Math.abs(res.knobX - 3) < 1e-6);
  assert.ok(Math.abs(res.knobY + 3) < 1e-6);
});

test('computeJoystickVector maps upward drag to +1 forward and clamps beyond maxRadius', () => {
  const res = computeJoystickVector(0, -120, 44, 0.12);
  assert.equal(res.x, 0);
  assert.ok(Math.abs(res.y - 1) < 1e-6);
  assert.equal(res.knobX, 0);
  assert.ok(Math.abs(res.knobY + 44) < 1e-6);
});

test('computeJoystickVector maps diagonal drag with unit circular clamp', () => {
  const res = computeJoystickVector(80, 80, 44, 0.12);
  const mag = Math.hypot(res.x, res.y);
  const knobDist = Math.hypot(res.knobX, res.knobY);
  assert.ok(Math.abs(mag - 1) < 1e-6);
  assert.ok(res.x > 0 && res.y < 0);
  assert.ok(Math.abs(knobDist - 44) < 1e-6);
});

test('computeJoystickVector gives proportional intermediate speed for partial tilt', () => {
  const res = computeJoystickVector(22, 0, 44, 0.1);
  assert.ok(res.x > 0.4 && res.x < 0.5);
  assert.equal(res.y, 0);
});
