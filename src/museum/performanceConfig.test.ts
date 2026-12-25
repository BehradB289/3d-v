import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PERFORMANCE_MODE,
  getPerformanceProfile,
  MAIN_SITE_URL,
  resolveInitialPerformanceMode,
  shouldRenderProjectBooth,
  shouldShowWelcomeHologram3D,
} from './performanceConfig';

test('default entry mode starts in optimized mode unless explicitly switched to high quality', () => {
  assert.equal(DEFAULT_PERFORMANCE_MODE, true);
  assert.equal(resolveInitialPerformanceMode(null), true);
  assert.equal(resolveInitialPerformanceMode(undefined), true);
  assert.equal(resolveInitialPerformanceMode('true'), true);
  assert.equal(resolveInitialPerformanceMode('false'), false);
});

test('standard mode keeps full visual fidelity untouched including 3D floating hologram', () => {
  const std = getPerformanceProfile(false, false, 2);
  assert.equal(std.pixelRatio, 2);
  assert.equal(std.shadowsEnabled, true);
  assert.equal(std.useEnvironmentMap, true);
  assert.equal(std.enablePointLights, true);
  assert.equal(std.rainRatio, 1.0);
  assert.equal(std.leafRatio, 1.0);
  assert.equal(std.showRainRipples, true);
  assert.equal(std.cullOffHallBooths, false);
  assert.equal(std.showWelcomeHologram3D, true);
  assert.equal(shouldShowWelcomeHologram3D(false), true);
});

test('optimized mode aggressively cuts GPU/CPU load and hides the 3D floating hologram', () => {
  const opt = getPerformanceProfile(true, false, 2);
  assert.ok(opt.pixelRatio <= 0.8);
  assert.equal(opt.shadowsEnabled, false);
  assert.equal(opt.useEnvironmentMap, false);
  assert.equal(opt.enablePointLights, false);
  assert.ok(opt.hemiLightMultiplier > 1.1);
  assert.ok(opt.ambientLightBonus > 0.15);
  assert.ok(opt.rainRatio <= 0.15);
  assert.ok(opt.leafRatio <= 0.2);
  assert.equal(opt.showRainRipples, false);
  assert.equal(opt.cullOffHallBooths, true);
  assert.ok(opt.weatherFrameInterval >= 2);
  assert.equal(opt.showWelcomeHologram3D, false);
  assert.equal(shouldShowWelcomeHologram3D(true), false);
});

test('shouldRenderProjectBooth culls invisible off-hall booths only in optimized walk mode', () => {
  assert.equal(shouldRenderProjectBooth(false, 'walk', 'room-1', 'room-5', 900), true);
  assert.equal(shouldRenderProjectBooth(true, 'walk', 'room-1', 'room-1', 900), true);
  assert.equal(shouldRenderProjectBooth(true, 'walk', 'room-1', 'room-5', 400), false);
  assert.equal(shouldRenderProjectBooth(true, 'walk', null, 'room-2', 20 * 20), true);
  assert.equal(shouldRenderProjectBooth(true, 'walk', null, 'room-2', 30 * 30), false);
  assert.equal(shouldRenderProjectBooth(true, 'orbit', null, 'room-5', 1600), true);
});

test('MAIN_SITE_URL points to the exact requested Vetren website', () => {
  assert.equal(MAIN_SITE_URL, 'https://behradb289.github.io/vetren/');
});
