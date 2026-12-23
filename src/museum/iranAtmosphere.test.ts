import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAtmosphereForIranHour,
  getIranTimeParts,
  toPersianDigits,
  normalizeHour,
} from './iranAtmosphere';

test('getIranTimeParts converts UTC date accurately to Asia/Tehran (UTC+3:30)', () => {
  // 2026-10-15T06:00:00Z -> 09:30:00 in Asia/Tehran
  const sampleDate = new Date('2026-10-15T06:00:00Z');
  const parts = getIranTimeParts(sampleDate);
  assert.equal(parts.hour, 9);
  assert.equal(parts.minute, 30);
  assert.equal(parts.formattedTime, '۰۹:۳۰');
});

test('getIranTimeParts supports explicit decimal hour override for deterministic scenes', () => {
  const parts = getIranTimeParts(new Date(), 17.5);
  assert.equal(parts.hour, 17);
  assert.equal(parts.minute, 30);
  assert.equal(parts.formattedTime, '۱۷:۳۰');
});

test('atmosphere produces soft non-harsh lighting and accurate Iran phase labels', () => {
  const morning = getAtmosphereForIranHour(9.0);
  const day = getAtmosphereForIranHour(13.0);
  const sunset = getAtmosphereForIranHour(17.8);
  const night = getAtmosphereForIranHour(22.5);

  assert.equal(morning.phaseKey, 'morning');
  assert.equal(day.phaseKey, 'day');
  assert.equal(sunset.phaseKey, 'sunset');
  assert.equal(night.phaseKey, 'night');

  // Soft & gentle lighting caps (never harsh blowout)
  assert.ok(day.sunIntensity <= 0.85, 'Daytime sun should stay softly diffused');
  assert.ok(day.exposure <= 1.05, 'Exposure should stay gentle');

  // Lanterns off during bright autumn morning/day and warm at sunset/night
  assert.equal(day.lanternGlow, 0);
  assert.ok(sunset.lanternGlow > 0.5, 'Lanterns warm up at autumn sunset');
  assert.ok(night.lanternGlow > 0.9, 'Lanterns glow warmly at night');

  // Interior shelter stays gently warm at night while exterior dims softly
  assert.ok(night.centralLightIntensity > day.centralLightIntensity);
  assert.ok(night.sunIntensity < day.sunIntensity);
});

test('midnight wraparound is continuous and normalizeHour handles negative values', () => {
  assert.equal(normalizeHour(-1), 23);
  assert.equal(normalizeHour(25.5), 1.5);

  const late = getAtmosphereForIranHour(23.99);
  const early = getAtmosphereForIranHour(0.01);
  assert.ok(Math.abs(late.hemiIntensity - early.hemiIntensity) < 0.02);
  assert.ok(Math.abs(late.lanternGlow - early.lanternGlow) < 0.02);
});

test('toPersianDigits converts ASCII digits cleanly', () => {
  assert.equal(toPersianDigits('14:05'), '۱۴:۰۵');
});
