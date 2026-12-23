import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Download, MessageSquareHeart, RefreshCw, Send, X } from 'lucide-react';
import { MUSEUM_DATA } from '../museum/constants';
import { toPersianDigits } from '../museum/iranAtmosphere';

interface PhotoBoothModalProps {
  onClose: () => void;
  onCaptureBackdrop: () => string | null;
  onCapturePresenterPortrait: (roomId: string, poseId: string) => string | null;
}

interface MemoryNote {
  id: string;
  author: string;
  hall: string;
  message: string;
  createdAt: string;
}

const MEMORY_WALL_STORAGE_KEY = 'shiraz_museum_memory_wall_v1';

const INITIAL_MEMORY_NOTES: MemoryNote[] = [
  {
    id: 'mem-1',
    author: 'سارا محمدی',
    hall: 'پزشکی و زیست',
    message: 'فضای پاییزی، باران نرم و مجسمه مارپیچ DNA در تالار پزشکی و زیست فوق‌العاده آرامش‌بخش بود!',
    createdAt: 'پاییز ۱۴۰۴',
  },
  {
    id: 'mem-2',
    author: 'امیرحسین کریمی',
    hall: 'هوش مصنوعی',
    message: 'گفتگو با مجری هوشمند تالار هوش مصنوعی و دیدن پروژه‌های دانش‌آموزی خیلی انگیزه‌بخش بود.',
    createdAt: 'پاییز ۱۴۰۴',
  },
  {
    id: 'mem-3',
    author: 'فاطمه رضایی',
    hall: 'هنر و طراحی',
    message: 'نمای شیشه‌ای باغ سرو در تالار مرکزی و طرح‌های خاتم‌کاری مدرن شیراز بی‌نظیر طراحی شده.',
    createdAt: 'پاییز ۱۴۰۴',
  },
  {
    id: 'mem-4',
    author: 'پارسا زارعی',
    hall: 'فنی و مهندسی',
    message: 'چالش علمی VIP خیلی هیجان‌انگیز بود و نشان طلایی گرفتم! خسته نباشید به تیم مجتمع علوم پزشکی شیراز.',
    createdAt: 'پاییز ۱۴۰۴',
  },
];

const POSES = [
  { id: 'welcome', label: 'سلام و خوش‌آمدگویی', tagline: 'در کنار مجری رسمی نمایشگاه' },
  { id: 'discovery', label: 'ژست کشف علمی', tagline: 'همراه با پروژه‌های برگزیده دانش‌آموزی' },
  { id: 'celebration', label: 'جشن افتخار پاییزی', tagline: 'یادگاری ماندگار از فصل پاییز شیراز' },
  { id: 'gallery', label: 'قدم‌زنی در تالار', tagline: 'بازدید اختصاصی از موزه سه‌بعدی ویترین' },
] as const;

function loadMemoryNotes(): MemoryNote[] {
  try {
    const raw = window.localStorage.getItem(MEMORY_WALL_STORAGE_KEY);
    if (!raw) return INITIAL_MEMORY_NOTES;
    const parsed = JSON.parse(raw) as MemoryNote[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_MEMORY_NOTES;
  } catch {
    return INITIAL_MEMORY_NOTES;
  }
}

export const PhotoBoothModal: React.FC<PhotoBoothModalProps> = ({
  onClose,
  onCaptureBackdrop,
  onCapturePresenterPortrait,
}) => {
  const [activeTab, setActiveTab] = useState<'photo' | 'wall'>('photo');
  const [visitorName, setVisitorName] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState(MUSEUM_DATA.rooms[0].id);
  const [selectedPoseId, setSelectedPoseId] = useState<string>(POSES[0].id);
  const [backdropDataUrl, setBackdropDataUrl] = useState<string | null>(null);
  const [presenterPortraitUrl, setPresenterPortraitUrl] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  // Digital Memory Wall state
  const [notes, setNotes] = useState<MemoryNote[]>(() => loadMemoryNotes());
  const [noteAuthor, setNoteAuthor] = useState('');
  const [noteHall, setNoteHall] = useState(MUSEUM_DATA.rooms[0].shortName);
  const [noteText, setNoteText] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const selectedRoom =
    MUSEUM_DATA.rooms.find((r) => r.id === selectedRoomId) ?? MUSEUM_DATA.rooms[0];
  const selectedPose = POSES.find((p) => p.id === selectedPoseId) ?? POSES[0];

  const refreshBackdrop = useCallback(() => {
    const snap = onCaptureBackdrop();
    if (snap) setBackdropDataUrl(snap);
    const portrait = onCapturePresenterPortrait(selectedRoomId, selectedPoseId);
    if (portrait) setPresenterPortraitUrl(portrait);
  }, [onCaptureBackdrop, onCapturePresenterPortrait, selectedPoseId, selectedRoomId]);

  useEffect(() => {
    const snap = onCaptureBackdrop();
    if (snap) setBackdropDataUrl(snap);
  }, [onCaptureBackdrop]);

  useEffect(() => {
    const portrait = onCapturePresenterPortrait(selectedRoomId, selectedPoseId);
    setPresenterPortraitUrl(portrait);
  }, [onCapturePresenterPortrait, selectedRoomId, selectedPoseId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const drawSouvenirCard = useCallback(
    (bgImg: HTMLImageElement | null, portraitImg: HTMLImageElement | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      // 1. Live 3D Museum Backdrop or warm Shiraz autumn gradient
      if (bgImg) {
        const scale = Math.max(W / bgImg.width, H / bgImg.height);
        const dw = bgImg.width * scale;
        const dh = bgImg.height * scale;
        ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      } else {
        const bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, '#2a211b');
        bgGrad.addColorStop(0.5, '#3b2c20');
        bgGrad.addColorStop(1, '#1a1716');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
      }

      // Soft dark vignette for readable typography
      const vignette = ctx.createLinearGradient(0, 0, 0, H);
      vignette.addColorStop(0, 'rgba(20, 16, 13, 0.72)');
      vignette.addColorStop(0.45, 'rgba(20, 16, 13, 0.24)');
      vignette.addColorStop(1, 'rgba(18, 14, 12, 0.88)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, W, H);

      // 2. Decorative Golden Exhibition Frame
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 10;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      ctx.strokeStyle = selectedRoom.accentHex;
      ctx.lineWidth = 3;
      ctx.strokeRect(40, 40, W - 80, H - 80);

      // 3. Top Header Banner
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 34px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText('کارت عکس یادگاری نمایشگاه مجتمع علوم پزشکی شیراز', W / 2, 102);

      ctx.fillStyle = '#fbbf24';
      ctx.font = '600 20px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText(`${selectedRoom.title} • ${selectedPose.label}`, W / 2, 138);

      // 4. Real 3D VRM Presenter Portrait Arch (Right side)
      const px = W - 265;
      const py = 410;

      // Glowing aura behind presenter
      const aura = ctx.createRadialGradient(px, py - 10, 24, px, py - 10, 215);
      aura.addColorStop(0, `${selectedRoom.accentHex}75`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(px, py - 10, 215, 0, Math.PI * 2);
      ctx.fill();

      // Presenter arch card backdrop
      ctx.fillStyle = 'rgba(24, 20, 18, 0.78)';
      ctx.strokeStyle = selectedRoom.accentHex;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(px - 170, py - 215, 340, 415, 165);
      ctx.fill();
      ctx.stroke();

      // Draw actual live-captured 3D VRM model inside the arch!
      if (portraitImg) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(px - 164, py - 209, 328, 403, 159);
        ctx.clip();

        const targetW = 320;
        const targetH = 380;
        const pScale = Math.min(targetW / portraitImg.width, targetH / portraitImg.height) * 0.98;
        const pw = portraitImg.width * pScale;
        const ph = portraitImg.height * pScale;
        ctx.drawImage(portraitImg, px - pw / 2, py - ph / 2 - 20, pw, ph);
        ctx.restore();
      }

      // Name ribbon along bottom of presenter arch
      ctx.fillStyle = 'rgba(18, 15, 13, 0.9)';
      ctx.strokeStyle = `${selectedRoom.accentHex}aa`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px - 140, py + 152, 280, 44, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef3c7';
      ctx.font = '700 22px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText(selectedRoom.presenterName, px, py + 182);

      // Visitor commemorative plaque (Left/Center)
      ctx.fillStyle = 'rgba(23, 20, 18, 0.84)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(78, 226, 610, 315, 28);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fbbf24';
      ctx.font = '600 22px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText('بازدیدکننده گرامی:', 648, 290);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 40px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText(visitorName.trim() || 'مهمان افتخاری نمایشگاه', 648, 354);

      ctx.fillStyle = '#e7e5e4';
      ctx.font = '500 22px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText(selectedPose.tagline, 648, 412);
      ctx.fillText(`همراهی اختصاصی در ${selectedRoom.title}`, 648, 452);

      const now = new Date();
      const dateStr = toPersianDigits(
        new Intl.DateTimeFormat('fa-IR', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }).format(now)
      );
      ctx.fillStyle = '#a8a29e';
      ctx.font = '500 19px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText(`تاریخ ثبت یادگاری: ${dateStr}`, 648, 504);

      // 5. Official Circular Exhibition Seal (Bottom-Left)
      const sx = 185;
      const sy = H - 135;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.14);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 15px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText('مُهر رسمی', 0, -14);
      ctx.font = '700 13px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText('نمایشگاه مجتمع', 0, 8);
      ctx.fillText('علوم پزشکی شیراز', 0, 28);
      ctx.restore();

      // Footer caption
      ctx.textAlign = 'right';
      ctx.fillStyle = '#d6d3d1';
      ctx.font = '600 18px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText('نمایشگاه سه‌بعدی پاییزی سامانه ویترین • شیراز', W - 76, H - 72);
    },
    [selectedPose.label, selectedPose.tagline, selectedRoom, visitorName]
  );

  useEffect(() => {
    if (activeTab !== 'photo') return;
    let cancelled = false;

    const loadImg = (src: string | null): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        if (!src) return resolve(null);
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    void Promise.all([loadImg(backdropDataUrl), loadImg(presenterPortraitUrl)]).then(
      ([bgImg, portraitImg]) => {
        if (!cancelled) {
          drawSouvenirCard(bgImg, portraitImg);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [activeTab, backdropDataUrl, presenterPortraitUrl, drawSouvenirCard]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `shiraz-exhibition-souvenir-${selectedRoom.id}.png`;
    a.click();
    setDownloadNotice('کارت عکس یادگاری با کیفیت بالا ذخیره شد!');
    window.setTimeout(() => setDownloadNotice(null), 2600);
  };

  const handleAddMemoryNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMsg = noteText.trim();
    if (!trimmedMsg) return;

    const newNote: MemoryNote = {
      id: `mem-${Date.now()}`,
      author: noteAuthor.trim() || 'بازدیدکننده مهمان',
      hall: noteHall,
      message: trimmedMsg,
      createdAt: toPersianDigits(
        new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(new Date())
      ),
    };

    const updated = [newNote, ...notes];
    setNotes(updated);
    setNoteText('');
    try {
      window.localStorage.setItem(MEMORY_WALL_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-booth-title"
      data-testid="photo-booth-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-3 sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-amber-300/25 bg-[#171412]/96 text-stone-100 shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-900/30 text-amber-300">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h2 id="photo-booth-title" className="text-base font-extrabold text-stone-50">
                غرفه عکس یادگاری سه‌بعدی و دیوار خاطرات
              </h2>
              <p className="text-xs text-stone-400">
                ثبت کارت یادگاری رسمی با مجری‌های ۶ تالار و یادداشت روی دیوار خاطرات دیجیتال
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن غرفه عکس یادگاری"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-stone-700 bg-stone-800 text-stone-200 hover:bg-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-stone-800 bg-stone-950/40 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('photo')}
            className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              activeTab === 'photo'
                ? 'bg-amber-700 text-amber-50'
                : 'bg-stone-800/80 text-stone-300 hover:bg-stone-700'
            }`}
          >
            <Camera className="h-4 w-4" />
            <span>کارت عکس یادگاری (PNG)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('wall')}
            className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              activeTab === 'wall'
                ? 'bg-amber-700 text-amber-50'
                : 'bg-stone-800/80 text-stone-300 hover:bg-stone-700'
            }`}
          >
            <MessageSquareHeart className="h-4 w-4" />
            <span>دیوار خاطرات دیجیتال ({toPersianDigits(notes.length)})</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'photo' ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Controls */}
              <div className="space-y-4 lg:col-span-5">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                    نام شما روی کارت یادگاری
                  </label>
                  <input
                    type="text"
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="مثلاً: علی رضایی"
                    className="w-full rounded-xl border border-stone-700 bg-stone-900 px-3.5 py-2.5 text-xs text-stone-100 placeholder-stone-500 focus:border-amber-500 focus:outline-none sm:text-sm"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-stone-300">
                    انتخاب مجری همراه در عکس
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {MUSEUM_DATA.rooms.map((room) => {
                      const active = room.id === selectedRoomId;
                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => setSelectedRoomId(room.id)}
                          className={`cursor-pointer rounded-xl border px-3 py-2 text-right text-xs transition-colors ${
                            active
                              ? 'border-amber-400 bg-amber-900/35 text-amber-100'
                              : 'border-stone-700/80 bg-stone-800/70 text-stone-300 hover:bg-stone-700/80'
                          }`}
                        >
                          <div className="truncate font-bold">{room.presenterName}</div>
                          <div className="truncate text-[10px] text-stone-400">{room.shortName}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-stone-300">
                    انتخاب ژست و عنوان کارت
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {POSES.map((pose) => (
                      <button
                        key={pose.id}
                        type="button"
                        onClick={() => setSelectedPoseId(pose.id)}
                        className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                          selectedPoseId === pose.id
                            ? 'border-amber-400 bg-amber-700 text-amber-50'
                            : 'border-stone-700/80 bg-stone-800/70 text-stone-300 hover:bg-stone-700'
                        }`}
                      >
                        {pose.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-extrabold text-amber-50 shadow-md transition-colors hover:bg-amber-500 sm:text-sm"
                  >
                    <Download className="h-4 w-4" />
                    <span>دانلود کارت PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={refreshBackdrop}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3.5 py-2.5 text-xs font-semibold text-stone-200 transition-colors hover:bg-stone-700"
                    title="به‌روزرسانی پس‌زمینه زنده از نمای فعلی موزه"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>نمای زنده</span>
                  </button>
                </div>

                {downloadNotice && (
                  <p className="text-xs font-semibold text-emerald-300">{downloadNotice}</p>
                )}
              </div>

              {/* Live High-Res Canvas Preview */}
              <div className="flex flex-col items-center justify-center rounded-2xl border border-stone-800 bg-stone-950/70 p-3 lg:col-span-7">
                <canvas
                  ref={canvasRef}
                  width={1200}
                  height={800}
                  className="h-auto w-full rounded-xl border border-amber-400/25 shadow-xl"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* New Memory Form */}
              <form
                onSubmit={handleAddMemoryNote}
                className="space-y-3 rounded-2xl border border-stone-800 bg-stone-900/75 p-4 lg:col-span-5"
              >
                <h3 className="text-sm font-bold text-amber-200">ثبت یادگاری جدید روی دیوار</h3>
                <div>
                  <label className="mb-1 block text-xs text-stone-300">نام شما</label>
                  <input
                    type="text"
                    value={noteAuthor}
                    onChange={(e) => setNoteAuthor(e.target.value)}
                    placeholder="نام و نام خانوادگی"
                    className="w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs text-stone-100 placeholder-stone-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-stone-300">تالار موردعلاقه شما</label>
                  <select
                    value={noteHall}
                    onChange={(e) => setNoteHall(e.target.value)}
                    className="w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs text-stone-100 focus:border-amber-500 focus:outline-none"
                  >
                    {MUSEUM_DATA.rooms.map((r) => (
                      <option key={r.id} value={r.shortName}>
                        {r.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-stone-300">متن خاطره یا پیام</label>
                  <textarea
                    rows={4}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="تجربه بازدیدتان از نمایشگاه پاییزی شیراز را بنویسید..."
                    className="w-full resize-none rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs leading-6 text-stone-100 placeholder-stone-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!noteText.trim()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-bold text-amber-50 transition-colors hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span>نصب یادداشت روی دیوار خاطرات</span>
                </button>
              </form>

              {/* Memory Cards Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
                {notes.map((note) => (
                  <article
                    key={note.id}
                    className="flex flex-col justify-between rounded-2xl border border-amber-200/15 bg-[#211c18] p-4 shadow-md"
                  >
                    <p className="text-xs leading-6 text-stone-200">{note.message}</p>
                    <div className="mt-3 flex items-center justify-between border-t border-stone-800 pt-2.5 text-[11px]">
                      <span className="font-bold text-amber-300">{note.author}</span>
                      <span className="text-stone-400">
                        {note.hall} · {note.createdAt}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
