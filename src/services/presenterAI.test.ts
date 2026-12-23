import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGeminiEndpoint,
  EXHIBITION_PROJECTS_DB,
  generateLocalPresenterReply,
} from './presenterAI';

test('EXHIBITION_PROJECTS_DB derives all 50 projects directly from src/data/projects.ts', () => {
  const total = Object.values(EXHIBITION_PROJECTS_DB.halls).reduce(
    (sum, h) => sum + h.projects.length,
    0
  );
  assert.equal(total, 50);
  assert.equal(EXHIBITION_PROJECTS_DB.halls['room-2'].projects.length, 5);
  assert.equal(EXHIBITION_PROJECTS_DB.halls['room-5'].projects.length, 19);
  assert.equal(EXHIBITION_PROJECTS_DB.halls['room-6'].projects.length, 2);
});

test('generateLocalPresenterReply matches real projects from PROJECTS by title and creator', () => {
  const reply = generateLocalPresenterReply(
    'room-2',
    'درباره میتراکس توضیح بده',
    EXHIBITION_PROJECTS_DB
  );
  assert.ok(reply.includes('میتراکس'));
  assert.ok(reply.includes('بهراد بشارتی'));
});

test('generateLocalPresenterReply lists projects in the hall when asked for overview', () => {
  const reply = generateLocalPresenterReply(
    'room-6',
    'لیست پروژه‌ها چیه؟',
    EXHIBITION_PROJECTS_DB
  );
  assert.ok(reply.includes('۲ پروژه'));
});

test('buildGeminiEndpoint constructs native Gemini and OpenAI-compatible URLs properly', () => {
  const native = buildGeminiEndpoint(
    'https://generativelanguage.googleapis.com/v1beta',
    'gemini-helium',
    'secret-key'
  );
  assert.equal(native.isOpenAICompat, false);
  assert.ok(native.url.includes('/models/gemini-helium:generateContent?key=secret-key'));

  const compat = buildGeminiEndpoint('https://proxy.example.com/v1', 'gemini-helium', 'k');
  assert.equal(compat.isOpenAICompat, true);
  assert.equal(compat.url, 'https://proxy.example.com/v1/chat/completions');
});

test('all 6 halls have unique thematic VRM models and fun Persian names including اژدرخان in Art & Design', () => {
  assert.equal(EXHIBITION_PROJECTS_DB.halls['room-6'].presenterName, 'اژدرخان');
  assert.equal(EXHIBITION_PROJECTS_DB.halls['room-1'].presenterName, 'دکتر جوانه');
  assert.equal(EXHIBITION_PROJECTS_DB.halls['room-2'].presenterName, 'هوشنگ ابری');
  assert.equal(EXHIBITION_PROJECTS_DB.halls['room-3'].presenterName, 'پیشی‌کد');
  assert.equal(EXHIBITION_PROJECTS_DB.halls['room-4'].presenterName, 'اوستا پیچ‌مهره');
  assert.equal(EXHIBITION_PROJECTS_DB.halls['room-5'].presenterName, 'پروفسور پشمک');
  assert.ok(EXHIBITION_PROJECTS_DB.halls['room-6'].greeting.includes('اژدرخان'));
});

