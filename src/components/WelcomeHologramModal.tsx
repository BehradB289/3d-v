import React, { useEffect } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Footprints,
  Gauge,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import { MAIN_SITE_URL } from '../museum/performanceConfig';

interface WelcomeHologramModalProps {
  performanceMode: boolean;
  onEnablePerformance: () => void;
  onClose: () => void;
}

export const WelcomeHologramModal: React.FC<WelcomeHologramModalProps> = ({
  performanceMode,
  onEnablePerformance,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-hologram-title"
      data-testid="welcome-hologram-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#040a12]/72 p-3 sm:p-5"
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-cyan-400/45 bg-[#071422]/94 text-stone-100"
        style={{
          boxShadow:
            '0 0 42px rgba(34, 211, 238, 0.24), inset 0 0 28px rgba(34, 211, 238, 0.12)',
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(56, 189, 248, 0.055) 0px, rgba(56, 189, 248, 0.055) 1px, transparent 1px, transparent 4px)',
        }}
      >
        {/* Top Holographic Emitter Rim */}
        <div
          aria-hidden="true"
          className="h-1 w-full"
          style={{
            background:
              'linear-gradient(90deg, transparent 5%, #22d3ee 32%, #f59e0b 68%, transparent 95%)',
          }}
        />

        {/* Holographic Corner Accents */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 h-4 w-4 rounded-tr-lg border-r-2 border-t-2 border-cyan-300/70"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-3 h-4 w-4 rounded-tl-lg border-l-2 border-t-2 border-cyan-300/70"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 rounded-br-lg border-b-2 border-r-2 border-amber-300/65"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 rounded-bl-lg border-b-2 border-l-2 border-amber-300/65"
        />

        <div className="relative p-5 sm:p-6">
          {/* Header */}
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/45 bg-cyan-500/15 text-cyan-300">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold tracking-wide text-cyan-300">
                  راهنمای هولوگرافیک ورود به سالن
                </span>
                <h2
                  id="welcome-hologram-title"
                  className="mt-0.5 text-base font-extrabold leading-snug text-white sm:text-lg"
                >
                  به نمایشگاه سه‌بعدی خوش آمدید!
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="بستن پنجره خوش‌آمدگویی"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-950/60 text-cyan-100 transition-colors hover:bg-cyan-900/70"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Info Cards */}
          <div className="space-y-3">
            {/* Weak Device / Performance Mode Card */}
            <div className="rounded-2xl border border-emerald-400/30 bg-[#0b1f2a]/90 p-3.5 sm:p-4">
              <div className="flex items-start gap-2.5">
                <Gauge className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-emerald-200 sm:text-sm">
                    سیستم یا گوشی شما ضعیف است؟
                  </p>
                  <p className="mt-1 text-xs leading-6 text-stone-200">
                    برای اجرای بسیار روان‌تر و بدون لگ، همین الان از{' '}
                    <strong className="text-emerald-300">حالت بهینه</strong> استفاده کنید تا بدون
                    آسیب به زیبایی سالن، فشار گرافیکی به حداقل برسد.
                  </p>
                  <button
                    type="button"
                    onClick={onEnablePerformance}
                    disabled={performanceMode}
                    data-testid="welcome-enable-perf-btn"
                    className={`mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                      performanceMode
                        ? 'cursor-default border-emerald-400/45 bg-emerald-700/80 text-emerald-50'
                        : 'border-emerald-400/50 bg-emerald-600/25 text-emerald-100 hover:bg-emerald-600/45'
                    }`}
                  >
                    {performanceMode ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>حالت بهینه فعال شد</span>
                      </>
                    ) : (
                      <>
                        <Gauge className="h-4 w-4" />
                        <span>فعال‌سازی حالت بهینه</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Main Site Link Card (Videos, Photos & Full Files) */}
            <div className="rounded-2xl border border-cyan-400/35 bg-[#0a1a2d]/92 p-3.5 sm:p-4">
              <div className="flex items-start gap-2.5">
                <Tv className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-amber-200 sm:text-sm">
                    مشاهده ویدئوها، تصاویر و جزئیات کامل پروژه‌ها
                  </p>
                  <p className="mt-1 text-xs leading-6 text-stone-200">
                    برای سبک ماندن محیط سه‌بعدی، تمامی ویدئوها، عکس‌ها و فایل‌های کامل پروژه‌ها در{' '}
                    <strong className="text-cyan-200">سایت اصلی ویترین</strong> قرار دارند. با زدن
                    روی دکمه زیر مستقیم وارد سایت اصلی شوید:
                  </p>
                  <a
                    href={MAIN_SITE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="welcome-main-site-link"
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300/55 bg-amber-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg transition-colors hover:bg-amber-500 sm:text-sm"
                  >
                    <ExternalLink className="h-4 w-4 shrink-0" />
                    <span>ورود به سایت اصلی ویترین (ویدئو و تصاویر)</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Primary Enter Hall Button */}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              data-testid="welcome-enter-btn"
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-cyan-300/55 bg-cyan-600/85 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg transition-colors hover:bg-cyan-500 sm:text-sm"
            >
              <Footprints className="h-4 w-4" />
              <span>ورود به سالن نمایشگاه</span>
            </button>
          </div>
        </div>

        {/* Bottom Holographic Emitter Rim */}
        <div
          aria-hidden="true"
          className="h-0.5 w-full"
          style={{
            background:
              'linear-gradient(90deg, transparent 10%, rgba(34, 211, 238, 0.7) 50%, transparent 90%)',
          }}
        />
      </div>
    </div>
  );
};
