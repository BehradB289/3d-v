import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Eye,
  Footprints,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { MUSEUM_DATA } from '../museum/constants';
import { MoveDirection, MuseumHudState, ViewMode } from '../museum/MuseumEngine';
import { MobileJoystick } from './MobileJoystick';

interface MuseumHUDProps {
  state: MuseumHudState;
  onTeleport: (locId: string) => void;
  onToggleMode: (nextMode: ViewMode) => void;
  onTogglePerformance: () => void;
  onBenchAction: () => void;
  onInteractAction: () => void;
  onTouchMove: (dir: MoveDirection, active: boolean) => void;
  onJoystickMove: (x: number, y: number) => void;
}

const TELEPORT_ITEMS = [
  { id: 'entrance', label: MUSEUM_DATA.entrance.shortName },
  { id: 'rotunda', label: MUSEUM_DATA.rotunda.shortName },
  { id: 'photo-booth', label: MUSEUM_DATA.photoBooth.shortName },
  { id: 'quiz-booth', label: MUSEUM_DATA.quizBooth.shortName },
  ...MUSEUM_DATA.rooms.map((room) => ({
    id: room.id,
    label: room.shortName,
  })),
];

export const MuseumHUD: React.FC<MuseumHUDProps> = ({
  state,
  onTeleport,
  onToggleMode,
  onTogglePerformance,
  onBenchAction,
  onInteractAction,
  onTouchMove,
  onJoystickMove,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const handlePadDown = (dir: MoveDirection) => (e: React.SyntheticEvent) => {
    e.preventDefault();
    onTouchMove(dir, true);
  };

  const handlePadUp = (dir: MoveDirection) => (e: React.SyntheticEvent) => {
    e.preventDefault();
    onTouchMove(dir, false);
  };

  return (
    <>
      {/* Loading / Error Overlay */}
      {(!state.ready || state.error) && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#141211] px-6 text-center transition-opacity duration-500"
        >
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-900/20 text-amber-300">
            <CloudRain className="h-8 w-8" />
          </div>
          <h1 className="mb-2 text-xl font-extrabold tracking-tight text-stone-100 md:text-2xl">
            نمایشگاه سه‌بعدی مجتمع علوم پزشکی شیراز
          </h1>
          <p className={`text-xs sm:text-sm ${state.error ? 'text-rose-300' : 'text-stone-400'}`}>
            {state.error || 'در حال آماده‌سازی فضای پاییزی، باران نرم، ۶ مجری هوشمند و ۵۰ غرفه پروژه...'}
          </p>
        </div>
      )}

      {/* Minimal Top HUD Bar */}
      <header className="pointer-events-none fixed inset-x-3 top-3 z-20 flex flex-wrap items-start justify-between gap-2">
        {/* Active Location & Live Iran Time Info */}
        <div className="pointer-events-auto max-w-[92vw] rounded-2xl border border-amber-100/15 bg-[#181513]/88 px-3.5 py-2.5 shadow-lg sm:max-w-lg sm:px-4">
          <h2 className="truncate text-xs font-bold text-stone-100 sm:text-sm">
            {state.activeTitle}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-stone-300/90 sm:text-xs">
            <span className="truncate">{state.activeSubtitle}</span>
            {state.iranTimeText && (
              <div
                data-testid="iran-time-display"
                className="flex items-center gap-1.5 font-medium text-amber-200/95 tabular-nums"
              >
                <span aria-hidden="true" className="hidden text-stone-500 sm:inline">
                  ·
                </span>
                <span>تهران {state.iranTimeText}</span>
                <span aria-hidden="true" className="text-stone-500">
                  ·
                </span>
                <span className="text-stone-200">{state.iranPhaseLabel}</span>
              </div>
            )}
          </div>
        </div>

        {/* Functional Actions (High Quality Toggle + Walk/Overview Mode) */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePerformance}
            aria-pressed={!state.performanceMode}
            data-testid="quality-mode-btn"
            className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
              !state.performanceMode
                ? 'border-cyan-400/50 bg-cyan-700 text-cyan-50 hover:bg-cyan-600'
                : 'border-amber-100/15 bg-[#181513]/88 text-stone-100 hover:bg-[#26211d]'
            }`}
            title={
              !state.performanceMode
                ? 'بازگشت به حالت بهینه و سبک‌تر'
                : 'افزایش کیفیت گرافیکی، سایه‌ها و نورپردازی کامل'
            }
          >
            <Sparkles
              className={`h-4 w-4 shrink-0 ${
                !state.performanceMode ? 'text-cyan-100' : 'text-cyan-300'
              }`}
            />
            <span>افزایش کیفیت</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleMode(state.mode === 'walk' ? 'orbit' : 'walk')}
            className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
              state.mode === 'orbit'
                ? 'border-amber-400/40 bg-amber-700 text-amber-50 hover:bg-amber-600'
                : 'border-amber-100/15 bg-[#181513]/88 text-stone-100 hover:bg-[#26211d]'
            }`}
            title="تغییر بین حالت قدم‌زنی و نمای کلی بالا"
          >
            {state.mode === 'walk' ? (
              <>
                <Eye className="h-4 w-4 shrink-0 text-amber-300" />
                <span>نمای کلی</span>
              </>
            ) : (
              <>
                <Footprints className="h-4 w-4 shrink-0 text-amber-100" />
                <span>حالت قدم‌زنی</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Toast Banner */}
      {state.toastMessage && (
        <div
          role="status"
          aria-live="polite"
          data-testid="toast-banner"
          className="pointer-events-none fixed left-1/2 top-20 z-30 -translate-x-1/2 rounded-xl border border-amber-300/25 bg-[#1b1714]/92 px-4 py-2 text-xs font-semibold text-amber-200 shadow-lg"
        >
          {state.toastMessage}
        </div>
      )}

      {/* Interactive Action Prompts (Nearby Project Desk / Presenter / Booth + Bench Sit/Stand) */}
      {(state.nearbyInteraction || state.benchActionLabel) && (
        <div className="pointer-events-auto fixed bottom-36 left-1/2 z-30 flex max-w-[92vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2 md:bottom-24">
          {state.nearbyInteraction && (
            <button
              type="button"
              onClick={onInteractAction}
              data-testid="interaction-prompt-btn"
              className="flex max-w-full cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold text-white shadow-xl transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 sm:px-4 sm:text-sm"
              style={
                state.nearbyInteraction.type === 'project' && state.nearbyInteraction.accentHex
                  ? {
                      borderColor: `${state.nearbyInteraction.accentHex}99`,
                      backgroundColor: '#111827',
                      boxShadow: `0 12px 32px rgba(0,0,0,0.6), 0 0 18px ${state.nearbyInteraction.accentHex}40`,
                    }
                  : {
                      borderColor: 'rgba(52, 211, 153, 0.45)',
                      backgroundColor: '#047857',
                    }
              }
            >
              {state.nearbyInteraction.type === 'project' ? (
                <Sparkles
                  className="h-4 w-4 shrink-0"
                  style={{ color: state.nearbyInteraction.accentHex || '#38bdf8' }}
                />
              ) : (
                <MessageCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{state.nearbyInteraction.label}</span>
            </button>
          )}

          {state.benchActionLabel && (
            <button
              type="button"
              onClick={onBenchAction}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-amber-400/40 bg-amber-700 px-4 py-2.5 text-xs font-bold text-amber-50 shadow-xl transition-colors hover:bg-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 sm:text-sm"
            >
              <span>{state.benchActionLabel}</span>
            </button>
          )}
        </div>
      )}

      {/* Mobile 360-Degree Virtual Analog Joystick (Mobile Only, Walk Mode) */}
      {state.mode === 'walk' && (
        <div className="pointer-events-none fixed bottom-6 left-5 z-20 md:hidden">
          <MobileJoystick onMove={onJoystickMove} />
        </div>
      )}

      {/* Desktop On-Screen Movement D-Pad (Hidden on Mobile where Analog Joystick is used) */}
      {state.mode === 'walk' && !dockCollapsed && (
        <div
          aria-label="کنترل‌های حرکت"
          className="fixed bottom-24 right-4 z-20 hidden flex-col items-center gap-1.5 md:flex"
        >
          <button
            type="button"
            aria-label="حرکت به جلو"
            onMouseDown={handlePadDown('forward')}
            onMouseUp={handlePadUp('forward')}
            onMouseLeave={handlePadUp('forward')}
            onTouchStart={handlePadDown('forward')}
            onTouchEnd={handlePadUp('forward')}
            onTouchCancel={handlePadUp('forward')}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-amber-100/15 bg-[#181513]/85 text-stone-100 transition-colors hover:bg-[#2a2420] active:scale-95 sm:h-11 sm:w-11"
          >
            <ArrowUp className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="حرکت به راست"
              onMouseDown={handlePadDown('right')}
              onMouseUp={handlePadUp('right')}
              onMouseLeave={handlePadUp('right')}
              onTouchStart={handlePadDown('right')}
              onTouchEnd={handlePadUp('right')}
              onTouchCancel={handlePadUp('right')}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-amber-100/15 bg-[#181513]/85 text-stone-100 transition-colors hover:bg-[#2a2420] active:scale-95 sm:h-11 sm:w-11"
            >
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              aria-label="حرکت به عقب"
              onMouseDown={handlePadDown('backward')}
              onMouseUp={handlePadUp('backward')}
              onMouseLeave={handlePadUp('backward')}
              onTouchStart={handlePadDown('backward')}
              onTouchEnd={handlePadUp('backward')}
              onTouchCancel={handlePadUp('backward')}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-amber-100/15 bg-[#181513]/85 text-stone-100 transition-colors hover:bg-[#2a2420] active:scale-95 sm:h-11 sm:w-11"
            >
              <ArrowDown className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              aria-label="حرکت به چپ"
              onMouseDown={handlePadDown('left')}
              onMouseUp={handlePadUp('left')}
              onMouseLeave={handlePadUp('left')}
              onTouchStart={handlePadDown('left')}
              onTouchEnd={handlePadUp('left')}
              onTouchCancel={handlePadUp('left')}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-amber-100/15 bg-[#181513]/85 text-stone-100 transition-colors hover:bg-[#2a2420] active:scale-95 sm:h-11 sm:w-11"
            >
              <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </div>
        </div>
      )}

      {/* Bottom Collapsible Navigation Dock (Desktop & Tablet Only — Hidden on Mobile Phones) */}
      <footer
        data-testid="desktop-teleport-dock"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-20 hidden flex-col items-center gap-1.5 md:flex"
      >
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          aria-expanded={!dockCollapsed}
          aria-label={dockCollapsed ? 'نمایش نوار تالارها' : 'پنهان کردن نوار تالارها'}
          className="pointer-events-auto flex cursor-pointer items-center gap-1 rounded-lg border border-amber-100/12 bg-[#181513]/84 px-2.5 py-1 text-[11px] font-medium text-stone-300 transition-colors hover:bg-[#26211d] hover:text-stone-100"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>تالارها</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>پنهان کردن منو</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <>
            <div className="hidden items-center gap-3 rounded-lg border border-amber-100/10 bg-[#141210]/80 px-3.5 py-1 text-[11px] text-stone-300 sm:flex">
              {state.mode === 'walk' ? (
                <>
                  <span>WASD / جهت‌ها: حرکت</span>
                  <span aria-hidden="true" className="text-stone-500">
                    ·
                  </span>
                  <span>درگ ماوس: نگاه به اطراف</span>
                  <span aria-hidden="true" className="text-stone-500">
                    ·
                  </span>
                  <span>کلیک یا E / F: مشاهده غرفه / گفتگو با مجری</span>
                  <span aria-hidden="true" className="text-stone-500">
                    ·
                  </span>
                  <span>کلیک روی نیمکت یا E: نشستن</span>
                </>
              ) : (
                <>
                  <span>درگ ماوس: چرخش دوربین</span>
                  <span aria-hidden="true" className="text-stone-500">
                    ·
                  </span>
                  <span>اسکرول: زوم</span>
                  <span aria-hidden="true" className="text-stone-500">
                    ·
                  </span>
                  <span>کلیک راست + درگ: جابه‌جایی</span>
                </>
              )}
            </div>

            <nav
              aria-label="جابه‌جایی سریع بین تالارها و غرفه‌ها"
              className="no-scrollbar pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-amber-100/15 bg-[#181513]/90 p-1.5 shadow-xl"
            >
              {TELEPORT_ITEMS.map((item) => {
                const isActive = state.activeLocationId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTeleport(item.id)}
                    aria-current={isActive ? 'location' : undefined}
                    className={`shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                      isActive
                        ? 'bg-amber-700 text-amber-50 shadow-sm'
                        : 'bg-stone-800/75 text-stone-200 hover:bg-stone-700/85 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </>
        )}
      </footer>
    </>
  );
};
