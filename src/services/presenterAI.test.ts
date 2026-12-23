import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGeminiEndpoint,
  ExhibitionProjectsDatabase,
  generateLocalPresenterReply,
} from './presenterAI';

const SAMPLE_DB: ExhibitionProjectsDatabase = {
  exhibitionTitle: 'نمایشگاه مجتمع علوم پزشکی شیراز',
  season: 'پاییز',
  halls: {
    'room-1': {
      presenterName: 'دکتر سارا شیرازی',
      presenterRole: 'مجری تخصصی تالار پزشکی و زیست',
      greeting: 'سلام و خوش آمدید!',
      projects: [
        {
          id: 'med-1',
          title: 'میکروسکوپ هوشمند تشخیص سلول‌های گیاهی',
          creators: 'تیم زیست‌فناوری',
          grade: 'متوسطه دوم',
          summary: 'سامانه نوری برای بررسی کلروپلاست‌ها.',
          highlights: ['بزرگ‌نمایی ۴۰۰ برابر'],
        },
        {
          id: 'med-2',
          title: 'دستبند یادآور هوشمند مصرف دارو',
          creators: 'آرمان کریمی',
          grade: 'متوسطه اول',
          summary: 'هشدار دقیق مصرف دارو برای سالمندان.',
          highlights: ['باتری ۷ روزه'],
        },
      ],
    },
  },
};

test('generateLocalPresenterReply matches specific project questions in Persian', () => {
  const reply = generateLocalPresenterReply('room-1', 'درباره دستبند دارو توضیح بده', SAMPLE_DB);
  assert.ok(reply.includes('دستبند یادآور هوشمند مصرف دارو'));
  assert.ok(reply.includes('آرمان کریمی'));
});

test('generateLocalPresenterReply lists projects when asked for overview', () => {
  const reply = generateLocalPresenterReply('room-1', 'لیست پروژه‌ها چیه؟', SAMPLE_DB);
  assert.ok(reply.includes('میکروسکوپ هوشمند'));
  assert.ok(reply.includes('دستبند یادآور'));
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
