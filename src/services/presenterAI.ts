import { getGeminiConfig } from '../config/geminiConfig';
import { PROJECTS } from '../data/projects';
import { MUSEUM_DATA } from '../museum/constants';
import { getProjectsForRoom } from '../museum/hallLayout';
import { toPersianDigits } from '../museum/iranAtmosphere';
import { getGradeLevelPersianLabel, ProjectItem } from '../types/project';

export interface PresenterProjectSummary {
  id: string;
  title: string;
  creators: string;
  grade: string;
  summary: string;
  highlights: string[];
  tags?: string[];
}

export interface HallProjectsEntry {
  presenterName: string;
  presenterRole: string;
  greeting: string;
  projects: PresenterProjectSummary[];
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

const PRESENTER_PERSONALITIES: Record<string, { role: string; intro: string }> = {
  'room-1': {
    role: 'نگهبان سبز تالار پزشکی و زیست',
    intro: 'سلام بهاری در دل پاییز! من دکتر جوانه‌ام و با جوانه روی سرم مراقب سلامت و زیست‌فناوری این تالارم.',
  },
  'room-2': {
    role: 'مغز ابری تالار هوش مصنوعی',
    intro: 'درود هوشمندانه! من هوشنگ ابری هستم؛ کل مدل‌های یادگیری ماشین اینجا تو ابرهای کله‌ام پردازش میشه!',
  },
  'room-3': {
    role: 'گربه باگ‌گیر تالار کدنویسی',
    intro: 'میو‌کد! من پیشی‌کد هستم؛ باگ‌های نرم‌افزاری رو قبل از کامپایل شکار می‌کنم.',
  },
  'room-4': {
    role: 'مخترع خوش‌خنده تالار فنی و مهندسی',
    intro: 'به به، خوش اومدی به کارگاه! من اوستا پیچ‌مهره‌ام؛ هر چی چرخ‌دنده، ربات و سازه اینجاست زیر دست خودم ردیف شده!',
  },
  'room-5': {
    role: 'دانشمند کنجکاو تالار علمی و پژوهشی',
    intro: 'سلام کنجکاوِ عزیز! من پروفسور پشمکم؛ عاشق آزمایش‌های شیمی، اتم‌های شیطون و کهکشان‌های دور!',
  },
  'room-6': {
    role: 'استاد سبیلو و عینک‌تک تالار هنر و طراحی',
    intro: 'به به، صفا آوردی جانم! بنده اژدرخان هستم؛ با سبیل و عینک تک‌چشمم تک‌تک آثار هنری این گالری رو بهت نشون میدم!',
  },
};

export function buildExhibitionDatabaseFromProjects(
  projectsList: readonly ProjectItem[] = PROJECTS
): ExhibitionProjectsDatabase {
  const halls: Record<string, HallProjectsEntry> = {};

  for (const room of MUSEUM_DATA.rooms) {
    const hallProjects = getProjectsForRoom(room.id, projectsList);
    const persona = PRESENTER_PERSONALITIES[room.id];
    halls[room.id] = {
      presenterName: room.presenterName,
      presenterRole: persona?.role ?? `مجری تخصصی ${room.title}`,
      greeting: `${persona?.intro ?? `سلام و خوش آمدید به ${room.title}!`} در این تالار ${toPersianDigits(
        hallProjects.length
      )} پروژه دانش‌آموزی برگزیده به نمایش گذاشته شده است. درباره هر پروژه یا سازنده آن سوالی دارید بپرسید.`,
      projects: hallProjects.map((p) => ({
        id: p.id,
        title: p.title,
        creators: p.creator?.fullName || p.author,
        grade: p.creator?.gradeAndMajor
          ? `${getGradeLevelPersianLabel(p.gradeLevel)} (${p.creator.gradeAndMajor})`
          : getGradeLevelPersianLabel(p.gradeLevel),
        summary: p.detailHook || p.subtitle,
        highlights: p.highlights.map((h) => h.title),
        tags: [...p.tags, ...p.capabilities],
      })),
    };
  }

  return {
    exhibitionTitle: 'نمایشگاه مجتمع علوم پزشکی شیراز',
    season: 'نمایشگاه پاییزی سامانه ویترین',
    halls,
  };
}

export const EXHIBITION_PROJECTS_DB: ExhibitionProjectsDatabase =
  buildExhibitionDatabaseFromProjects(PROJECTS);

export async function loadProjectsDatabase(): Promise<ExhibitionProjectsDatabase> {
  return EXHIBITION_PROJECTS_DB;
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
  db: ExhibitionProjectsDatabase = EXHIBITION_PROJECTS_DB
): string {
  const hall = db.halls[roomId] ?? EXHIBITION_PROJECTS_DB.halls[roomId];
  const room = MUSEUM_DATA.rooms.find((r) => r.id === roomId);
  const query = normalizePersian(userMessage);

  if (!hall) {
    return 'خوش آمدید به نمایشگاه سه‌بعدی مجتمع علوم پزشکی شیراز! می‌توانید از ۶ تالار تخصصی و ۲ غرفه سرگرمی بازدید کنید.';
  }

  // Greeting intent
  if (/^(سلام|درود|وقت بخیر|صبح بخیر|عصر بخیر|خوبی|چطوری)/.test(query)) {
    const sample = hall.projects
      .slice(0, 3)
      .map((p) => `«${p.title}»`)
      .join('، ');
    return `${hall.greeting}${
      sample ? ` از جمله آثار این تالار می‌توان به ${sample} اشاره کرد. درباره کدام پروژه توضیح بدهم؟` : ''
    }`;
  }

  // List all projects intent
  if (/(لیست|فهرست|پروژه ها|پروژه‌ها|چه پروژه|همه|معرفی کن|چی دارید|آثار)/.test(query)) {
    if (hall.projects.length === 0) {
      return `در ${room?.title ?? 'این تالار'} آثار دانش‌آموزی ${room?.school ?? ''} به نمایش درآمده است.`;
    }
    const items = hall.projects
      .map((p, idx) => `${toPersianDigits(idx + 1)}) «${p.title}» — ${p.creators} (${p.grade})`)
      .join('\n');
    return `در ${room?.title ?? 'این تالار'} ${toPersianDigits(
      hall.projects.length
    )} پروژه ثبت شده است:\n${items}\nبرای جزئیات هر پروژه، نام آن را بپرسید یا روی غرفه آن کلیک کنید.`;
  }

  // Score each project against tokens in user query
  const tokens = query.split(' ').filter((w) => w.length >= 2);
  let bestProject: PresenterProjectSummary | null = null;
  let bestScore = 0;

  for (const project of hall.projects) {
    const haystack = normalizePersian(
      `${project.title} ${project.creators} ${project.grade} ${project.summary} ${project.highlights.join(
        ' '
      )} ${(project.tags ?? []).join(' ')}`
    );
    const normTitle = normalizePersian(project.title);
    const normCreator = normalizePersian(project.creators);
    let score = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) {
        if (normTitle.includes(token)) score += 4;
        else if (normCreator.includes(token)) score += 3;
        else score += 1;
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
        ? ` ویژگی‌های شاخص آن شامل ${bestProject.highlights.slice(0, 4).join('، ')} است.`
        : '';
    return `پروژه «${bestProject.title}» توسط ${bestProject.creators} (${bestProject.grade}) ارائه شده است. ${bestProject.summary}${highlights} برای دیدن ویدئوها، عکس‌ها و فایل‌های کامل این پروژه می‌توانید وارد سایت اصلی ویترین شوید یا روی میز این پروژه کلیک کنید.`;
  }

  // Mentioning other halls or booths
  if (/(غرفه|عکس|خاطره|مسابقه|چالش|نشان|vip)/.test(query)) {
    return 'در بخش شمالی تالار مرکزی (سمت چپ و راست نمای شیشه‌ای باغ سرو)، دو غرفه سرگرمی داریم: غرفه عکس یادگاری و دیوار خاطرات، و غرفه چالش علمی با صدور نشان افتخار VIP! از نوار پایین صفحه هم می‌توانید مستقیم به آن‌ها بروید.';
  }

  // Default informative response using the hall's featured projects
  if (hall.projects.length > 0) {
    const featured = hall.projects[0];
    return `من ${hall.presenterName}، ${hall.presenterRole} هستم. در این تالار ${toPersianDigits(
      hall.projects.length
    )} پروژه داریم؛ از جمله «${featured.title}» از ${featured.creators}. می‌توانید نام هر پروژه یا سازنده آن را بپرسید یا از کلیدهای پیشنهادی بالا استفاده کنید.`;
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
    'به زبان فارسی صمیمی، روان، کوتاه (۲ تا ۴ جمله) و دقیق در قالب گفتگوی متنی پاسخ بده.',
    'پروژه‌های ثبت‌شده در این تالار:',
    projectLines || 'پروژه‌های دانش‌آموزی منتخب این تالار.',
  ].join('\n');
}

export const AI_REQUEST_TIMEOUT_MS = 60_000;
export const AI_REQUEST_TEMPERATURE = 0.65;
export const AI_REQUEST_MAX_TOKENS = 550;

export function buildGeminiEndpoint(baseUrl: string, model: string, apiKey: string): {
  url: string;
  isOpenAICompat: boolean;
} {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const isNativeGoogle =
    cleanBase.includes('generativelanguage.googleapis.com') &&
    !cleanBase.includes('/openai') &&
    !cleanBase.includes('/chat/completions');

  if (isNativeGoogle) {
    return {
      url: `${cleanBase}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      isOpenAICompat: false,
    };
  }

  let url: string;
  if (cleanBase.includes('/chat/completions')) {
    url = cleanBase;
  } else if (cleanBase.endsWith('/v1') || cleanBase.endsWith('/openai')) {
    url = `${cleanBase}/chat/completions`;
  } else {
    url = `${cleanBase}/v1/chat/completions`;
  }

  return { url, isOpenAICompat: true };
}

export interface OpenAIChatRequestSpec {
  url: string;
  headers: Record<string, string>;
  body: {
    model: string;
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
    temperature: number;
    max_tokens: number;
  };
}

export function buildOpenAIChatRequest(
  baseUrl: string,
  model: string,
  apiKey: string,
  systemInstruction: string,
  history: ChatTurn[],
  userMessage: string
): OpenAIChatRequestSpec {
  const { url } = buildGeminiEndpoint(baseUrl, model, apiKey);
  return {
    url,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: {
      model,
      messages: [
        { role: 'system', content: systemInstruction },
        ...history.map((m) => ({ role: m.role, content: m.text })),
        { role: 'user', content: userMessage },
      ],
      temperature: AI_REQUEST_TEMPERATURE,
      max_tokens: AI_REQUEST_MAX_TOKENS,
    },
  };
}

export async function askPresenterAI(
  roomId: string,
  userMessage: string,
  history: ChatTurn[],
  db: ExhibitionProjectsDatabase = EXHIBITION_PROJECTS_DB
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
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);

  try {
    const { url, isOpenAICompat } = buildGeminiEndpoint(cfg.baseUrl, cfg.model, cfg.apiKey);

    if (isOpenAICompat) {
      const reqSpec = buildOpenAIChatRequest(
        cfg.baseUrl,
        cfg.model,
        cfg.apiKey,
        systemInstruction,
        recentHistory,
        userMessage
      );
      const res = await fetch(reqSpec.url, {
        method: 'POST',
        headers: reqSpec.headers,
        body: JSON.stringify(reqSpec.body),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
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
        signal: controller.signal,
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
    // Graceful uninterrupted fallback to single-source PROJECTS knowledge engine
  } finally {
    globalThis.clearTimeout(timeoutId);
  }

  return {
    reply: generateLocalPresenterReply(roomId, userMessage, db),
    source: 'local',
  };
}
