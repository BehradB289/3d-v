import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, FolderGit2, Images, X } from 'lucide-react';
import { resolveWorkshopPhotoUrl, WorkshopPhotoEntry } from '../museum/workshopWall';

interface WorkshopWallModalProps {
  entries: WorkshopPhotoEntry[];
  onClose: () => void;
}

export const WorkshopWallModal: React.FC<WorkshopWallModalProps> = ({ entries, onClose }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const baseUrl = import.meta.env.BASE_URL || '/';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) => (prev - 1 + entries.length) % entries.length);
      }
      if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) => (prev + 1) % entries.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entries.length, onClose]);

  const active = entries[selectedIndex] ?? entries[0];
  if (!active) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="workshop-wall-title"
      data-testid="workshop-wall-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0f0c0a]/82 p-3 sm:p-5"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-amber-400/30 bg-[#1a1613] text-stone-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-amber-200/12 bg-[#14110f] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
              <Images className="h-5 w-5" />
            </div>
            <div>
              <h2 id="workshop-wall-title" className="text-sm font-extrabold text-white sm:text-base">
                مدرسه من
              </h2>
              <p className="mt-0.5 text-[11px] text-stone-400 sm:text-xs">
                ۵ تصویر قابل ویرایش از پوشه <span dir="ltr" className="font-mono text-amber-200">public/workshop-photos/</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن گالری مدرسه من"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-stone-700 bg-stone-800/80 text-stone-200 transition-colors hover:bg-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Active Featured Photo */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="relative overflow-hidden rounded-2xl border border-amber-200/15 bg-[#120f0d]">
            <img
              src={resolveWorkshopPhotoUrl(active.file, baseUrl)}
              alt={active.title || `تصویر ${selectedIndex + 1} مدرسه من`}
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="flex items-center justify-between gap-3 border-t border-amber-200/10 bg-[#161310] px-4 py-3">
              <div>
                {active.title ? (
                  <h3 className="text-sm font-bold text-amber-100 sm:text-base">{active.title}</h3>
                ) : (
                  <span className="text-xs font-semibold text-stone-400">
                    تصویر {selectedIndex + 1} از {entries.length}
                  </span>
                )}
                {active.caption && (
                  <p className="mt-0.5 text-xs text-stone-300">{active.caption}</p>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="عکس قبلی"
                  onClick={() =>
                    setSelectedIndex((prev) => (prev - 1 + entries.length) % entries.length)
                  }
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-amber-200/15 bg-stone-800 text-stone-100 hover:bg-stone-700"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="عکس بعدی"
                  onClick={() => setSelectedIndex((prev) => (prev + 1) % entries.length)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-amber-200/15 bg-stone-800 text-stone-100 hover:bg-stone-700"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 5 Thumbnail Strip */}
          <div className="mt-4 grid grid-cols-5 gap-2">
            {entries.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={`${item.file}-${idx}`}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  aria-label={item.title || `تصویر ${idx + 1}`}
                  className={`group cursor-pointer overflow-hidden rounded-xl border text-right transition-colors ${
                    isSelected
                      ? 'border-amber-400 bg-amber-900/30'
                      : 'border-stone-700/80 bg-stone-900/70 hover:border-amber-400/50'
                  }`}
                >
                  <img
                    src={resolveWorkshopPhotoUrl(item.file, baseUrl)}
                    alt={item.title || `تصویر ${idx + 1}`}
                    className="aspect-[16/10] w-full object-cover"
                  />
                </button>
              );
            })}
          </div>

          {/* GitHub Edit Tip */}
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-amber-400/20 bg-amber-950/25 px-3.5 py-2.5 text-[11px] text-amber-100/90 sm:text-xs">
            <FolderGit2 className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              برای تغییر عکس‌ها از طریق گیت‌هاب، ۵ تصویر دلخواه را در پوشه{' '}
              <code dir="ltr" className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-amber-200">
                public/workshop-photos/
              </code>{' '}
              قرار دهید و نام فایل‌ها را در{' '}
              <code dir="ltr" className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-amber-200">
                photos.json
              </code>{' '}
              تنظیم کنید.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
