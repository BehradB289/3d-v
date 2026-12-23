import test from 'node:test';
import assert from 'node:assert/strict';
import { getGeminiConfig } from '../config/geminiConfig';
import {
  AI_REQUEST_MAX_TOKENS,
  AI_REQUEST_TEMPERATURE,
  AI_REQUEST_TIMEOUT_MS,
  buildGeminiEndpoint,
  buildOpenAIChatRequest,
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

test('getGeminiConfig defaults cleanly to the dedicated OpenAI-compatible Shiraz gateway', () => {
  const cfg = getGeminiConfig();
  assert.equal(cfg.baseUrl, 'https://16-192-220-89.sslip.io/ai');
  assert.equal(cfg.model, 'shiraz-exhibition-ai');
  assert.equal(cfg.apiKey, 'shz-vitrine-2026-x9K4mP7qR2');
  assert.equal(cfg.isConfigured, true);
});

test('buildGeminiEndpoint and buildOpenAIChatRequest construct exact OpenAI-compatible calls with 60s timeout', () => {
  const dedicated = buildGeminiEndpoint(
    'https://16-192-220-89.sslip.io/ai',
    'shiraz-exhibition-ai',
    'shz-vitrine-2026-x9K4mP7qR2'
  );
  assert.equal(dedicated.isOpenAICompat, true);
  assert.equal(dedicated.url, 'https://16-192-220-89.sslip.io/ai/v1/chat/completions');

  const req = buildOpenAIChatRequest(
    'https://16-192-220-89.sslip.io/ai',
    'shiraz-exhibition-ai',
    'shz-vitrine-2026-x9K4mP7qR2',
    'sys prompt',
    [{ role: 'assistant', text: 'سلام!' }],
    'پروژه میتراکس چیه؟'
  );
  assert.equal(req.url, 'https://16-192-220-89.sslip.io/ai/v1/chat/completions');
  assert.equal(req.headers['Content-Type'], 'application/json');
  assert.equal(req.headers.Authorization, 'Bearer shz-vitrine-2026-x9K4mP7qR2');
  assert.equal(req.body.model, 'shiraz-exhibition-ai');
  assert.equal(req.body.temperature, 0.65);
  assert.equal(req.body.max_tokens, 550);
  assert.equal(req.body.messages.length, 3);
  assert.equal(req.body.messages[0].role, 'system');
  assert.equal(req.body.messages[2].role, 'user');

  assert.equal(AI_REQUEST_TIMEOUT_MS, 60_000);
  assert.equal(AI_REQUEST_TEMPERATURE, 0.65);
  assert.equal(AI_REQUEST_MAX_TOKENS, 550);

  const native = buildGeminiEndpoint(
    'https://generativelanguage.googleapis.com/v1beta',
    'gemini-helium',
    'secret-key'
  );
  assert.equal(native.isOpenAICompat, false);
  assert.ok(native.url.includes('/models/gemini-helium:generateContent?key=secret-key'));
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

