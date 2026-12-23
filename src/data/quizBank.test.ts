import test from 'node:test';
import assert from 'node:assert/strict';
import { drawQuizQuestions, getVipBadgeTier, QUIZ_BANK } from './quizBank';

test('QUIZ_BANK contains at least 15 questions spanning all 6 halls', () => {
  assert.ok(QUIZ_BANK.length >= 15);
  const halls = new Set(QUIZ_BANK.map((q) => q.hallId));
  assert.equal(halls.size, 6);
});

test('drawQuizQuestions selects 5 unique questions across diverse halls', () => {
  const drawn = drawQuizQuestions(5, () => 0.42);
  assert.equal(drawn.length, 5);
  const uniqueIds = new Set(drawn.map((q) => q.id));
  assert.equal(uniqueIds.size, 5);
  const uniqueHalls = new Set(drawn.map((q) => q.hallId));
  assert.equal(uniqueHalls.size, 5);
});

test('getVipBadgeTier maps score to Gold, Silver, and Bronze tiers cleanly', () => {
  assert.equal(getVipBadgeTier(5, 5).tier, 'gold');
  assert.equal(getVipBadgeTier(4, 5).tier, 'gold');
  assert.equal(getVipBadgeTier(3, 5).tier, 'silver');
  assert.equal(getVipBadgeTier(2, 5).tier, 'silver');
  assert.equal(getVipBadgeTier(1, 5).tier, 'bronze');
  assert.equal(getVipBadgeTier(0, 5).tier, 'bronze');
});
