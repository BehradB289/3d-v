export type FloorType =
  | 'rotundaMarble'
  | 'marble'
  | 'slate'
  | 'graphite'
  | 'industrial'
  | 'terrazzo'
  | 'herringbone'
  | 'plazaStone'
  | 'autumnGround';

export type HeroType =
  | 'medicalBio'
  | 'ai'
  | 'coding'
  | 'engineering'
  | 'research'
  | 'artDesign';

export interface GalleryRoomConfig {
  id: string;
  sector: number;
  shortName: string;
  title: string;
  school: string;
  themeName: string;
  accentHex: string;
  accentNum: number;
  wallColor: number;
  featureWallColor: number;
  floorType: FloorType;
  lightColor: number;
  heroType: HeroType;
  wallTags: string[];
  vrmFile: string;
  presenterName: string;
}

export interface MuseumLocationMeta {
  id: string;
  shortName: string;
  title: string;
  school: string;
  accentHex: string;
}

export interface MuseumData {
  entrance: MuseumLocationMeta;
  rotunda: MuseumLocationMeta;
  photoBooth: MuseumLocationMeta;
  quizBooth: MuseumLocationMeta;
  rooms: GalleryRoomConfig[];
}

export const APOTHEM = 14.5;
export const BAY_LEN = 18.0;
export const ROOM_W = 10.8;
export const ROOM_H = 7.4;
export const ROTUNDA_H = 9.2;
export const ARCH_W = 4.6;
export const ARCH_H = 5.1;
export const WALL_T = 0.64;
export const EYE_HEIGHT = 1.72;
export const SEAT_EYE_HEIGHT = 1.16;
export const PLAYER_RADIUS = 0.44;

export const BOOTH_POSITIONS = {
  photoBooth: { x: -5.45, z: -11.45, rotY: 0.32 },
  quizBooth: { x: 5.45, z: -11.45, rotY: -0.32 },
} as const;

export const MUSEUM_DATA: MuseumData = {
  entrance: {
    id: 'entrance',
    shortName: 'ورودی نمایشگاه',
    title: 'ورودی نمایشگاه مجتمع علوم پزشکی شیراز',
    school: 'محوطه ورودی پاییزی • روبه‌روی پوستر اصلی نمایشگاه',
    accentHex: '#d97706',
  },
  rotunda: {
    id: 'rotunda',
    shortName: 'تالار مرکزی',
    title: 'تالار مرکزی و گنبد شیشه‌ای موزه',
    school: 'میدانگاه مشترک ۶ تالار تخصصی و غرفه‌های سرگرمی',
    accentHex: '#d97706',
  },
  photoBooth: {
    id: 'photo-booth',
    shortName: 'عکس یادگاری',
    title: 'غرفه عکس یادگاری و دیوار خاطرات',
    school: 'بخش شمالی تالار مرکزی • ثبت عکس با مجری‌های سه‌بعدی و دفتر یادبود',
    accentHex: '#f59e0b',
  },
  quizBooth: {
    id: 'quiz-booth',
    shortName: 'چالش علمی VIP',
    title: 'غرفه چالش علمی و نشان افتخار VIP',
    school: 'بخش شمالی تالار مرکزی • مسابقه ۵ سواله و صدور نشان افتخار',
    accentHex: '#10b981',
  },
  rooms: [
    {
      id: 'room-1',
      sector: 1,
      shortName: 'پزشکی و زیست',
      title: 'تالار پزشکی و زیست',
      school: 'گالری حیات، سلامت و علوم زیستی',
      themeName: 'گالری مروارید و زمرد',
      accentHex: '#10b981',
      accentNum: 0x10b981,
      wallColor: 0xf4f2ee,
      featureWallColor: 0x133c33,
      floorType: 'marble',
      lightColor: 0xdff7ec,
      heroType: 'medicalBio',
      wallTags: [
        'زیست‌شناسی و ژنتیک',
        'علوم پزشکی و سلامت',
        'اکوسیستم و طبیعت',
        'زیست‌فناوری نوین',
      ],
      vrmFile: 'models/medical-bio.vrm',
      presenterName: 'دکتر سارا شیرازی',
    },
    {
      id: 'room-2',
      sector: 2,
      shortName: 'هوش مصنوعی',
      title: 'تالار هوش مصنوعی',
      school: 'گالری شبکه‌های عصبی و دستیاران هوشمند',
      themeName: 'پاویون آینده و سایان',
      accentHex: '#06b6d4',
      accentNum: 0x06b6d4,
      wallColor: 0x1a2333,
      featureWallColor: 0x0d1422,
      floorType: 'slate',
      lightColor: 0xd9f5fa,
      heroType: 'ai',
      wallTags: [
        'یادگیری ماشین',
        'بینایی کامپیوتر',
        'دستیارهای هوشمند',
        'پردازش زبان طبیعی',
      ],
      vrmFile: 'models/ai.vrm',
      presenterName: 'آوا هوشمند',
    },
    {
      id: 'room-3',
      sector: 3,
      shortName: 'کدنویسی',
      title: 'تالار کدنویسی',
      school: 'گالری نرم‌افزار، وب و الگوریتم',
      themeName: 'گالری مینیمال گرافیتی',
      accentHex: '#6366f1',
      accentNum: 0x6366f1,
      wallColor: 0x222738,
      featureWallColor: 0x141828,
      floorType: 'graphite',
      lightColor: 0xe6eaff,
      heroType: 'coding',
      wallTags: [
        'توسعه وب و اپ',
        'الگوریتم و منطق',
        'بازی‌سازی و گرافیک',
        'امنیت و رمزنگاری',
      ],
      vrmFile: 'models/coding.vrm',
      presenterName: 'آرش الگوریتم',
    },
    {
      id: 'room-4',
      sector: 5,
      shortName: 'فنی و مهندسی',
      title: 'تالار فنی و مهندسی',
      school: 'گالری مکانیک، الکترونیک و سازه',
      themeName: 'موزه طراحی صنعتی',
      accentHex: '#ea580c',
      accentNum: 0xea580c,
      wallColor: 0x292b32,
      featureWallColor: 0x1b1b1f,
      floorType: 'industrial',
      lightColor: 0xffedd8,
      heroType: 'engineering',
      wallTags: [
        'الکترونیک و سخت‌افزار',
        'مکانیک و رباتیک',
        'معماری و سازه',
        'انرژی‌های نو',
      ],
      vrmFile: 'models/engineering.vrm',
      presenterName: 'مهندس رادین سازه',
    },
    {
      id: 'room-5',
      sector: 6,
      shortName: 'علمی و پژوهشی',
      title: 'تالار علمی و پژوهشی',
      school: 'گالری فیزیک، شیمی و اکتشافات علمی',
      themeName: 'پاویون علوم پایه و نجوم',
      accentHex: '#a855f7',
      accentNum: 0xa855f7,
      wallColor: 0xf3f0f6,
      featureWallColor: 0x311859,
      floorType: 'terrazzo',
      lightColor: 0xf5ecff,
      heroType: 'research',
      wallTags: [
        'فیزیک و نجوم',
        'شیمی و مواد',
        'پژوهش و آزمایشگاه',
        'ریاضیات کاربردی',
      ],
      vrmFile: 'models/research.vrm',
      presenterName: 'پروفسور مهرنوش کیهان',
    },
    {
      id: 'room-6',
      sector: 7,
      shortName: 'هنر و طراحی',
      title: 'تالار هنر و طراحی',
      school: 'گالری هنرهای تجسمی، صنایع‌دستی و خلاقیت',
      themeName: 'گالری هنر مدرن شیراز',
      accentHex: '#d97706',
      accentNum: 0xd97706,
      wallColor: 0xf7f2ea,
      featureWallColor: 0x3f312c,
      floorType: 'herringbone',
      lightColor: 0xfef4dc,
      heroType: 'artDesign',
      wallTags: [
        'نقاشی و تصویرسازی',
        'طراحی و گرافیک',
        'حجم و صنایع‌دستی',
        'عکاسی و هنر دیجیتال',
      ],
      vrmFile: 'models/art-design.vrm',
      presenterName: 'نگار هنرپژوه',
    },
  ],
};
