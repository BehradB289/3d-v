export interface QuizQuestion {
  id: string;
  hallId: string;
  hallLabel: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface VipBadgeTier {
  tier: 'gold' | 'silver' | 'bronze';
  title: string;
  subtitle: string;
  accentHex: string;
  secondaryHex: string;
}

export const QUIZ_BANK: QuizQuestion[] = [
  // Room 1: Medical & Biology
  {
    id: 'q-med-1',
    hallId: 'room-1',
    hallLabel: 'پزشکی و زیست',
    question: 'کدام اندامک در سلول‌های گیاهی وظیفه اصلی انجام فتوسنتز و تولید انرژی از نور خورشید را بر عهده دارد؟',
    options: ['کلروپلاست', 'ریبوزوم', 'لیزوزوم', 'سانتریول'],
    correctIndex: 0,
    explanation: 'کلروپلاست‌ها حاوی رنگدانه کلروفیل هستند و انرژی نور خورشید را به انرژی شیمیایی تبدیل می‌کنند.',
  },
  {
    id: 'q-med-2',
    hallId: 'room-1',
    hallLabel: 'پزشکی و زیست',
    question: 'مولکول حامل اطلاعات ژنتیکی در موجودات زنده چه نام دارد و ساختار آن شبیه چیست؟',
    options: ['پروتئین خطی', 'DNA با ساختار مارپیچ دوگانه', 'گلوکز حلقوی', 'لیپید تک‌رشته‌ای'],
    correctIndex: 1,
    explanation: 'DNA ساختار مارپیچ دوگانه دارد که رمز وراثت تمام سلول‌های زنده در آن ذخیره می‌شود.',
  },
  {
    id: 'q-med-3',
    hallId: 'room-1',
    hallLabel: 'پزشکی و زیست',
    question: 'کدام سلول‌های خونی نقش اصلی در رساندن اکسیژن از ریه‌ها به بافت‌های بدن را دارند؟',
    options: ['پلاکت‌ها', 'گلبول‌های سفید', 'گلبول‌های قرمز', 'پلاسما'],
    correctIndex: 2,
    explanation: 'گلبول‌های قرمز به کمک هموگلوبین اکسیژن را به تمام سلول‌های بدن منتقل می‌کنند.',
  },
  // Room 2: AI
  {
    id: 'q-ai-1',
    hallId: 'room-2',
    hallLabel: 'هوش مصنوعی',
    question: 'کدام شاخه از هوش مصنوعی به کامپیوترها امکان درک، تحلیل و تشخیص تصاویر و ویدیوها را می‌دهد؟',
    options: ['بینایی کامپیوتر (Computer Vision)', 'فشرده‌سازی دیسک', 'مسیریابی شبکه', 'کامپایلر اسمبلی'],
    correctIndex: 0,
    explanation: 'بینایی کامپیوتر به سیستم‌ها اجازه می‌دهد اشیا، چهره‌ها و حرکات دست را از روی تصویر تشخیص دهند.',
  },
  {
    id: 'q-ai-2',
    hallId: 'room-2',
    hallLabel: 'هوش مصنوعی',
    question: 'شبکه‌های عصبی مصنوعی در یادگیری عمیق از ساختار کدام عضو بدن انسان الهام گرفته‌اند؟',
    options: ['قلب', 'مغز و نورون‌ها', 'کلیه', 'استخوان‌بندی'],
    correctIndex: 1,
    explanation: 'شبکه‌های عصبی با الهام از اتصالات نورون‌های مغز، الگوهای پیچیده را از داده‌ها یاد می‌گیرند.',
  },
  {
    id: 'q-ai-3',
    hallId: 'room-2',
    hallLabel: 'هوش مصنوعی',
    question: 'پردازش زبان طبیعی (NLP) در هوش مصنوعی برای چه هدفی به کار می‌رود؟',
    options: ['ساخت باتری خورشیدی', 'درک و تولید زبان انسانی مانند فارسی', 'طراحی پل‌های فلزی', 'کشت بافت گیاهی'],
    correctIndex: 1,
    explanation: 'NLP به دستیارهای هوشمند کمک می‌کند متن و گفتار انسانی را درک و پاسخ طبیعی تولید کنند.',
  },
  // Room 3: Coding
  {
    id: 'q-code-1',
    hallId: 'room-3',
    hallLabel: 'کدنویسی',
    question: 'در برنامه‌نویسی، مجموعه‌ای از دستورالعمل‌های گام‌به‌گام و دقیق برای حل یک مسئله چه نام دارد؟',
    options: ['الگوریتم', 'پیکسل', 'کابل شبکه', 'باتری'],
    correctIndex: 0,
    explanation: 'الگوریتم نقشه راه دقیق حل مسئله است که پایه‌ی تمام نرم‌افزارها و بازی‌هاست.',
  },
  {
    id: 'q-code-2',
    hallId: 'room-3',
    hallLabel: 'کدنویسی',
    question: 'در طراحی وب، کدام فناوری مسئول استایل‌دهی، رنگ‌بندی و چیدمان ظاهری صفحات است؟',
    options: ['SQL', 'CSS', 'HTTP', 'DNS'],
    correctIndex: 1,
    explanation: 'CSS ظاهر، فونت‌ها، رنگ‌ها و واکنش‌گرایی صفحات وب را مشخص می‌کند.',
  },
  {
    id: 'q-code-3',
    hallId: 'room-3',
    hallLabel: 'کدنویسی',
    question: 'در امنیت سایبری، استفاده از HTTPS به جای HTTP چه مزیتی برای کاربران دارد؟',
    options: ['رنگ صفحه را عوض می‌کند', 'داده‌های ردوبدل‌شده را رمزنگاری و ایمن می‌کند', 'حجم مانیتور را کم می‌کند', 'نیاز به مرورگر را حذف می‌کند'],
    correctIndex: 1,
    explanation: 'HTTPS با رمزنگاری TLS ارتباط بین مرورگر و سرور را در برابر شنود محافظت می‌کند.',
  },
  // Room 4: Engineering
  {
    id: 'q-eng-1',
    hallId: 'room-4',
    hallLabel: 'فنی و مهندسی',
    question: 'چرا در طراحی پل‌های خرپایی و برج‌های مقاوم، از شکل هندسی مثلث بسیار استفاده می‌شود؟',
    options: ['چون فقط ظاهر زیبایی دارد', 'چون مثلث نیرو را پایدار توزیع می‌کند و تغییر شکل نمی‌دهد', 'چون وزن فلز را صفر می‌کند', 'چون نور بیشتری جذب می‌کند'],
    correctIndex: 1,
    explanation: 'مثلث تنها چندضلعی است که بدون تغییر طول اضلاعش شکل آن تغییر نمی‌کند و استحکام بالایی دارد.',
  },
  {
    id: 'q-eng-2',
    hallId: 'room-4',
    hallLabel: 'فنی و مهندسی',
    question: 'حسگر التراسونیک در ربات‌های خودران چگونه فاصله تا موانع را اندازه‌گیری می‌کند؟',
    options: ['با ارسال و دریافت بازتاب امواج فراصوت', 'با اندازه‌گیری وزن مانع', 'با تشخیص بوی محیط', 'با تغییر رنگ بدنه'],
    correctIndex: 0,
    explanation: 'حسگر التراسونیک زمان رفت‌وبرگشت پالس فراصوت را محاسبه کرده و فاصله دقیق را می‌سنجد.',
  },
  {
    id: 'q-eng-3',
    hallId: 'room-4',
    hallLabel: 'فنی و مهندسی',
    question: 'کدام منبع انرژی جزو انرژی‌های تجدیدپذیر و پاک به شمار می‌رود؟',
    options: ['انرژی خورشیدی', 'زغال‌سنگ', 'نفت خام', 'گازوئیل'],
    correctIndex: 0,
    explanation: 'انرژی خورشیدی بدون تولید آلاینده کربنی و به‌طور پایان‌ناپذیر برق تولید می‌کند.',
  },
  // Room 5: Science & Research
  {
    id: 'q-res-1',
    hallId: 'room-5',
    hallLabel: 'علمی و پژوهشی',
    question: 'وقتی نور سفید از یک منشور شیشه‌ای عبور می‌کند، چه پدیده‌ای رخ می‌دهد؟',
    options: ['کاملاً ناپدید می‌شود', 'به طیف رنگ‌های رنگین‌کمان تجزیه می‌شود', 'تبدیل به صوت می‌شود', 'منجمد می‌شود'],
    correctIndex: 1,
    explanation: 'پاشندگی نور باعث می‌شود هر طول موج با زاویه کمی متفاوت بشکند و طیف مرئی پدیدار شود.',
  },
  {
    id: 'q-res-2',
    hallId: 'room-5',
    hallLabel: 'علمی و پژوهشی',
    question: 'مزیت اصلی بیوپلاستیک‌های ساخته‌شده از پوست مرکبات نسبت به پلاستیک‌های نفتی چیست؟',
    options: ['در طبیعت به‌سرعت تجزیه می‌شوند و آلودگی پایدار ندارند', 'رسانای برق هستند', 'هرگز در آب خیس نمی‌شوند', 'از آهن سنگین‌ترند'],
    correctIndex: 0,
    explanation: 'بیوپلاستیک‌های طبیعی زیست‌تخریب‌پذیرند و پسماند ماندگار در خاک و دریا باقی نمی‌گذارند.',
  },
  {
    id: 'q-res-3',
    hallId: 'room-5',
    hallLabel: 'علمی و پژوهشی',
    question: 'کدام سیاره منظومه شمسی به دلیل وجود اکسید آهن در سطحش به «سیاره سرخ» شهرت دارد؟',
    options: ['زهره', 'مریخ', 'زحل', 'نپتون'],
    correctIndex: 1,
    explanation: 'خاک غنی از اکسید آهن سطح مریخ باعث رنگ نارنجی-سرخ معروف آن می‌شود.',
  },
  // Room 6: Art & Design
  {
    id: 'q-art-1',
    hallId: 'room-6',
    hallLabel: 'هنر و طراحی',
    question: 'کدام‌یک از هنرهای اصیل و نامدار شیراز با چیدمان دقیق مثلث‌های ظریف چوب، استخوان و فلز ساخته می‌شود؟',
    options: ['خاتم‌کاری', 'تراش یخ', 'اوریگامی', 'کلاژ پلاستیکی'],
    correctIndex: 0,
    explanation: 'خاتم‌کاری از ارزشمندترین صنایع‌دستی سنتی شیراز با هندسه فوق‌العاده دقیق است.',
  },
  {
    id: 'q-art-2',
    hallId: 'room-6',
    hallLabel: 'هنر و طراحی',
    question: 'کدام ترکیب رنگی معمولاً حس گرمای فصل پاییز را در نقاشی و طراحی القا می‌کند؟',
    options: ['کهربایی، نارنجی سوخته و طلایی', 'آبی یخی و نقره‌ای', 'سیاه و سفید خالص', 'سبز نئونی و بنفش تند'],
    correctIndex: 0,
    explanation: 'رنگ‌های گرم کهربایی، اخرایی و طلایی هویت بصری آرامش‌بخش پاییز را خلق می‌کنند.',
  },
  {
    id: 'q-art-3',
    hallId: 'room-6',
    hallLabel: 'هنر و طراحی',
    question: 'در ساخت انیمیشن استاپ‌موشن (Stop-Motion) حرکت کاراکترها چگونه ایجاد می‌شود؟',
    options: ['با عکاسی فریم‌به‌فریم و جابه‌جایی‌های بسیار کوچک مدل', 'با ضبط صدای بلند', 'با چاپ یک عکس ثابت', 'با نور لیزر'],
    correctIndex: 0,
    explanation: 'در استاپ‌موشن، مدل‌ها در هر فریم کمی جابه‌جا شده و با پخش پی‌درپی عکس‌ها، حرکت جان می‌گیرد.',
  },
];

export function drawQuizQuestions(count = 5, rng: () => number = Math.random): QuizQuestion[] {
  const pool = [...QUIZ_BANK];
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // Prefer distinct halls first so the 5-question quiz feels representative
  const selected: QuizQuestion[] = [];
  const usedHalls = new Set<string>();
  for (const q of pool) {
    if (selected.length >= count) break;
    if (!usedHalls.has(q.hallId)) {
      usedHalls.add(q.hallId);
      selected.push(q);
    }
  }
  for (const q of pool) {
    if (selected.length >= count) break;
    if (!selected.includes(q)) {
      selected.push(q);
    }
  }
  return selected;
}

export function getVipBadgeTier(score: number, total: number): VipBadgeTier {
  const ratio = total > 0 ? score / total : 0;
  if (ratio >= 0.8) {
    return {
      tier: 'gold',
      title: 'نشان افتخار VIP طلایی',
      subtitle: 'پژوهشگر برتر نمایشگاه مجتمع علوم پزشکی شیراز',
      accentHex: '#eab308',
      secondaryHex: '#f59e0b',
    };
  }
  if (ratio >= 0.4) {
    return {
      tier: 'silver',
      title: 'نشان افتخار VIP نقره‌ای',
      subtitle: 'کاوشگر خلاق نمایشگاه مجتمع علوم پزشکی شیراز',
      accentHex: '#cbd5e1',
      secondaryHex: '#94a3b8',
    };
  }
  return {
    tier: 'bronze',
    title: 'نشان افتخار VIP برنزی',
    subtitle: 'همراه کنجکاو نمایشگاه مجتمع علوم پزشکی شیراز',
    accentHex: '#d97706',
    secondaryHex: '#b45309',
  };
}
