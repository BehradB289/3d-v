import { getGeminiConfig, resolvePublicAsset } from '../config/geminiConfig';
import { MUSEUM_DATA } from '../museum/constants';

export interface ProjectItem {
  id: string;
  title: string;
  creators: string;
  grade: string;
  summary: string;
  highlights: string[];
}

export interface HallProjectsEntry {
  presenterName: string;
  presenterRole: string;
  greeting: string;
  projects: ProjectItem[];
}

export interface ExhibitionProjectsDatabase {
  exhibitionTitle: string;
  season: string;
  halls: Record<string, HallProjectsEntry>;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

const FALLBACK_DB: ExhibitionProjectsDatabase = {
  exhibitionTitle: 'نمایشگاه مجتمع علوم پزشکی شیراز',
  season: 'نمایشگاه پاییزی سامانه ویترین',
  halls: Object.fromEntries(
    MUSEUM_DATA.rooms.map((r) => [
      r.id,
      {
        presenterName: r.presenterName,
        presenterRole: `مجری تخصصی ${r.title}`,
        greeting: `سلام و خوش آمدید به ${r.title}! درباره پروژه‌های ${r.school} هر سوالی دارید بپرسید.`,
        projects: [],
      },
    ])
  ),
};

let cachedProjectsDb: ExhibitionProjectsDatabase | null = null;

export async function loadProjectsDatabase(): Promise<ExhibitionProjectsDatabase> {
  if (cachedProjectsDb) return cachedProjectsDb;
  try {
    const url = resolvePublicAsset('data/projects.json');
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) return FALLBACK_DB;
    const data = (await res.json()) as ExhibitionProjectsDatabase;
    if (data && data.halls) {
      cachedProjectsDb = data;
      return data;
    }
    return FALLBACK_DB;
  } catch {
    return FALLBACK_DB;
  }
}

function normalizePersian(text: string): string {
  return text
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\s]+/g, ' ')
    .trim();
}

export function generateLocalPresenterReply(
  roomId: string,
  userMessage: string,
  db: ExhibitionProjectsDatabase
): string {
  const hall = db.halls[roomId] ?? FALLBACK_DB.halls[roomId];
  const room = MUSEUM_DATA.rooms.find((r) => r.id === roomId);
  const query = normalizePersian(userMessage);

  if (!hall) {
    return 'خوش آمدید به نمایشگاه سه‌بعدی مجتمع علوم پزشکی شیراز! می‌توانید از ۶ تالار تخصصی و ۲ غرفه سرگرمی بازدید کنید.';
  }

  // Greeting intent
  if (/^(سلام|درود|وقت بخیر|صبح بخیر|عصر بخیر|خوبی|چطوری)/.test(query)) {
    const listSummary = hall.projects
      .map((p, idx) => `${idx + 1}. «${p.title}» (${p.grade})`)
      .join('، ');
    return `${hall.greeting}${
      listSummary ? ` در این تالار پروژه‌های ${listSummary} به نمایش گذاشته شده‌اند. درباره کدام مورد بیشتر بدانیم؟` : ''
    }`;
  }

  // List all projects intent
  if (/(لیست|فهرست|پروژه ها|پروژه‌ها|چه پروژه|همه|معرفی کن|چی دارید|آثار)/.test(query)) {
    if (hall.projects.length === 0) {
      return `در ${room?.title ?? 'این تالار'} آثار دانش‌آموزی ${room?.school ?? ''} به نمایش درآمده است.`;
    }
    const items = hall.projects
      .map((p, idx) => `${idx + 1}) «${p.title}» از ${p.creators} (${p.grade}): ${p.summary}`)
      .join('\n');
    return `در ${room?.title ?? 'این تالار'} این پروژه‌های برگزیده ارائه شده‌اند:\n${items}`;
  }

  // Score each project against tokens in user query
  const tokens = query.split(' ').filter((w) => w.length >= 2);
  let bestProject: ProjectItem | null = null;
  let bestScore = 0;

  for (const project of hall.projects) {
    const haystack = normalizePersian(
      `${project.title} ${project.creators} ${project.grade} ${project.summary} ${project.highlights.join(' ')}`
    );
    let score = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) {
        score += normalizePersian(project.title).includes(token) ? 3 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestProject = project;
    }
  }

  if (bestProject && bestScore > 0) {
    const highlights =
      bestProject.highlights.length > 0
        ? ` ویژگی‌های شاخص آن شامل ${bestProject.highlights.join('، ')} است.`
        : '';
    return `پروژه «${bestProject.title}» توسط ${bestProject.creators} (مقطع ${bestProject.grade}) ساخته شده است. ${bestProject.summary}${highlights}`;
  }

  // Mentioning other halls or booths
  if (/(غرفه|عکس|خاطره|مسابقه|چالش|نشان|vip)/.test(query)) {
    return 'در بخش شمالی تالار مرکزی (سمت چپ و راست نمای شیشه‌ای باغ سرو)، دو غرفه سرگرمی داریم: غرفه عکس یادگاری و دیوار خاطرات، و غرفه چالش علمی با صدور نشان افتخار VIP! از نوار پایین صفحه هم می‌توانید مستقیم به آن‌ها بروید.';
  }

  // Default informative response using the hall's featured project
  if (hall.projects.length > 0) {
    const featured = hall.projects[0];
    return `من ${hall.presenterName}، ${hall.presenterRole} هستم. در این تالار ${hall.projects.length} پروژه برگزیده داریم؛ از جمله «${featured.title}» (${featured.summary}). می‌توانید نام هر پروژه را بپرسید یا روی کلیدهای پیشنهادی کلیک کنید.`;
  }

  return `${hall.greeting} می‌توانید سوالات خود را درباره موضوعات ${room?.wallTags.join('، ') ?? 'نمایشگاه'} بپرسید.`;
}

function buildSystemInstruction(roomId: string, db: ExhibitionProjectsDatabase): string {
  const hall = db.halls[roomId];
  const room = MUSEUM_DATA.rooms.find((r) => r.id === roomId);
  const projectLines = (hall?.projects ?? [])
    .map(
      (p, i) =>
        `${i + 1}. عنوان: ${p.title} | سازنده: ${p.creators} | مقطع: ${p.grade} | توضیح: ${p.summary} | نکات برجسته: ${p.highlights.join('، ')}`
    )
    .join('\n');

  return [
    `تو ${hall?.presenterName ?? 'مجری نمایشگاه'}، ${hall?.presenterRole ?? 'مجری هوش مصنوعی'} در «${db.exhibitionTitle}» هستی.`,
    `تالار فعلی: ${room?.title ?? roomId} (${room?.school ?? ''}).`,
    'به زبان فارسی صمیمی، روان، کوتاه (۲ تا ۴ جمله) و دقیق پاسخ بده تا برای خواندن صوتی و لب‌خوانی مجری سه‌بعدی مناسب باشد.',
    'پروژه‌های ثبت‌شده در این تالار:',
    projectLines || 'پروژه‌های دانش‌آموزی منتخب این تالار.',
  ].join('\n');
}

export function buildGeminiEndpoint(baseUrl: string, model: string, apiKey: string): {
  url: string;
  isOpenAICompat: boolean;
} {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const isOpenAICompat =
    cleanBase.endsWith('/openai') ||
    cleanBase.includes('/chat/completions') ||
    cleanBase.endsWith('/v1');

  if (isOpenAICompat) {
    const url = cleanBase.includes('/chat/completions')
      ? cleanBase
      : `${cleanBase}/chat/completions`;
    return { url, isOpenAICompat: true };
  }

  return {
    url: `${cleanBase}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    isOpenAICompat: false,
  };
}

export async function askPresenterAI(
  roomId: string,
  userMessage: string,
  history: ChatTurn[],
  db: ExhibitionProjectsDatabase
): Promise<{ reply: string; source: 'gemini' | 'local' }> {
  const cfg = getGeminiConfig();

  if (!cfg.isConfigured) {
    return {
      reply: generateLocalPresenterReply(roomId, userMessage, db),
      source: 'local',
    };
  }

  const systemInstruction = buildSystemInstruction(roomId, db);
  const recentHistory = history.slice(-6);

  try {
    const { url, isOpenAICompat } = buildGeminiEndpoint(cfg.baseUrl, cfg.model, cfg.apiKey);

    if (isOpenAICompat) {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          model: cfg.model,
          messages: [
            { role: 'system', content: systemInstruction },
            ...recentHistory.map((m) => ({ role: m.role, content: m.text })),
            { role: 'user', content: userMessage },
          ],
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = json.choices?.[0]?.message?.content?.trim();
      if (text) return { reply: text, source: 'gemini' };
    } else {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [
            ...recentHistory.map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.text }],
            })),
            { role: 'user', parts: [{ text: userMessage }] },
          ],
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = json.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('')
        .trim();
      if (text) return { reply: text, source: 'gemini' };
    }
  } catch {
    // Graceful uninterrupted fallback to local projects.json knowledge engine
  }

  return {
    reply: generateLocalPresenterReply(roomId, userMessage, db),
    source: 'local',
  };
}
