import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpDown,
  Atom,
  AtSign,
  Award,
  BatteryCharging,
  Bell,
  BookMarked,
  BookOpen,
  Box,
  BrainCircuit,
  Car,
  Check,
  Clapperboard,
  Cloud,
  Cog,
  Compass,
  Copy,
  Cpu,
  Crosshair,
  Droplet,
  Ear,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Flame,
  GitBranch,
  Globe,
  GraduationCap,
  History,
  Hourglass,
  Image as ImageIcon,
  Landmark,
  Languages,
  Layers,
  Leaf,
  Lightbulb,
  ListChecks,
  MessageCircle,
  Microscope,
  Orbit,
  Palette,
  PenTool,
  Phone,
  Pill,
  Play,
  Presentation,
  Radio,
  Rocket,
  Scale,
  ScanEye,
  ScanLine,
  Send,
  Server,
  Shield,
  Sliders,
  Smartphone,
  Sparkles,
  Sprout,
  Telescope,
  Thermometer,
  Trophy,
  Video,
  Volume2,
  Waves,
  Wind,
  Workflow,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { resolvePublicAsset } from '../config/geminiConfig';
import {
  getGradeLevelPersianLabel,
  ProjectItem,
  ProjectMediaTab,
} from '../types/project';

interface ProjectDetailModalProps {
  project: ProjectItem;
  onClose: () => void;
}

const HIGHLIGHT_ICONS: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  eye: Eye,
  workflow: Workflow,
  audio: Volume2,
  shield: Shield,
  scanEye: ScanEye,
  crosshair: Crosshair,
  history: History,
  cpu: Cpu,
  activity: Activity,
  penTool: PenTool,
  box: Box,
  sliders: Sliders,
  languages: Languages,
  brainCircuit: BrainCircuit,
  bookMarked: BookMarked,
  cloud: Cloud,
  layers: Layers,
  scanLine: ScanLine,
  server: Server,
  gitBranch: GitBranch,
  orbit: Orbit,
  planet: Globe,
  moons: Orbit,
  telescope: Telescope,
  microscope: Microscope,
  flask: Atom,
  wind: Wind,
  sparkles: Sparkles,
  leaf: Leaf,
  droplet: Droplet,
  flame: Flame,
  palette: Palette,
  arrowUpDown: ArrowUpDown,
  rocket: Rocket,
  wrench: Wrench,
  lightbulb: Lightbulb,
  fileText: FileText,
  trophy: Trophy,
  radio: Radio,
  atom: Atom,
  bookOpen: BookOpen,
  listChecks: ListChecks,
  scale: Scale,
  landmark: Landmark,
  hourglass: Hourglass,
  compass: Compass,
  sprout: Sprout,
  film: Film,
  cog: Cog,
  zap: Zap,
  car: Car,
  clapperboard: Clapperboard,
  pill: Pill,
  ear: Ear,
  waves: Waves,
  smartphone: Smartphone,
  messageCircle: MessageCircle,
  video: Video,
  thermometer: Thermometer,
  bell: Bell,
  batteryCharging: BatteryCharging,
};

function getMediaTabLabel(tab: ProjectMediaTab, previewTabLabel?: string): string {
  switch (tab) {
    case 'preview':
      return previewTabLabel || 'پیش‌نمایش پروژه';
    case 'video':
      return 'ویدئو معرفی';
    case 'gallery':
      return 'گالری تصاویر';
    case 'presentation':
      return 'فایل ارائه';
  }
}

function getContactIcon(id: string) {
  switch (id) {
    case 'phone':
      return Phone;
    case 'telegram':
    case 'channel':
      return Send;
    case 'website':
      return Globe;
    case 'handle':
      return AtSign;
    default:
      return ExternalLink;
  }
}

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({
  project,
  onClose,
}) => {
  const tabs: ProjectMediaTab[] = project.mediaTabs.length > 0 ? project.mediaTabs : ['preview'];
  const [activeTab, setActiveTab] = useState<ProjectMediaTab>(tabs[0]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const primaryHex = project.theme?.primaryHex || '#38bdf8';
  const secondaryHex = project.theme?.secondaryHex || '#3b82f6';
  const rimGradient =
    project.theme?.rimGradient ||
    `linear-gradient(90deg, transparent 4%, ${primaryHex} 35%, ${secondaryHex} 65%, transparent 96%)`;

  useEffect(() => {
    setActiveTab(tabs[0]);
    setVideoFailed(false);
    setFailedImages({});
  }, [project.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const galleryCandidates = useMemo(() => {
    const items: string[] = [];
    if (project.staticGalleryImages && project.staticGalleryImages.length > 0) {
      for (const imgPath of project.staticGalleryImages) {
        items.push(resolvePublicAsset(imgPath));
      }
    }
    const slotCount = project.gallerySlots ?? 3;
    for (let i = 1; i <= slotCount; i++) {
      items.push(resolvePublicAsset(`projects/${project.slug}/${i}.png`));
    }
    return items;
  }, [project.slug, project.staticGalleryImages, project.gallerySlots]);

  const visibleGalleryImages = galleryCandidates.filter((src) => !failedImages[src]);

  const videoSrc = resolvePublicAsset(`projects/${project.slug}/demo.mp4`);
  const presExt = project.presentationFormat || 'pdf';
  const presSrc = resolvePublicAsset(`projects/${project.slug}/presentation.${presExt}`);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard unavailable in restricted iframe
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-detail-title"
      data-testid="project-detail-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-3 sm:p-5"
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border bg-[#0b1019] text-stone-100 shadow-2xl"
        style={{
          borderColor: `${primaryHex}38`,
          boxShadow: `0 28px 80px rgba(0, 0, 0, 0.85), 0 0 48px ${primaryHex}1f`,
        }}
      >
        {/* Top Project Theme Rim */}
        <div className="h-1 w-full shrink-0" style={{ background: rimGradient }} />

        {/* Header */}
        <div
          className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6"
          style={{
            background: `linear-gradient(125deg, ${primaryHex}1c 0%, rgba(11,16,25,0.98) 65%)`,
          }}
        >
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span
                className="rounded-lg border px-2.5 py-0.5"
                style={{
                  borderColor: `${primaryHex}55`,
                  backgroundColor: `${primaryHex}1f`,
                  color: primaryHex,
                }}
              >
                {project.categoryLabel}
              </span>
              {project.badgeLabel && (
                <span className="rounded-lg border border-white/12 bg-white/6 px-2.5 py-0.5 text-stone-200">
                  {project.badgeLabel}
                </span>
              )}
              <span className="rounded-lg border border-white/10 bg-stone-900/90 px-2.5 py-0.5 text-stone-300">
                {getGradeLevelPersianLabel(project.gradeLevel)}
              </span>
            </div>

            <h2
              id="project-detail-title"
              className="text-base font-extrabold leading-snug text-white sm:text-xl"
            >
              {project.detailHeading || project.title}
            </h2>
            <p className="text-xs font-medium leading-6 sm:text-sm" style={{ color: primaryHex }}>
              {project.detailHook || project.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره پروژه"
            data-testid="close-project-modal-btn"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/12 bg-white/5 text-stone-200 transition-colors hover:bg-white/12"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_0.95fr]">
            {/* Primary Column: Overview, Highlights, Capabilities, Media */}
            <div className="space-y-6">
              {/* Overview Paragraphs */}
              <section className="space-y-3">
                <h3 className="flex items-center gap-2 text-xs font-bold tracking-wide text-stone-300 sm:text-sm">
                  <Sparkles className="h-4 w-4" style={{ color: primaryHex }} />
                  <span>معرفی پروژه</span>
                </h3>
                <div className="space-y-3 rounded-2xl border border-white/8 bg-[#101624] p-4 text-xs leading-7 text-stone-200 sm:text-sm">
                  {project.overviewParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </section>

              {/* Highlights Grid */}
              {project.highlights.length > 0 && (
                <section className="space-y-3">
                  <h3 className="text-xs font-bold text-stone-300 sm:text-sm">
                    ویژگی‌ها و دستاوردهای کلیدی
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {project.highlights.map((hl) => {
                      const IconComp = HIGHLIGHT_ICONS[hl.icon] || Sparkles;
                      return (
                        <div
                          key={hl.id}
                          className="rounded-2xl border border-white/8 bg-[#101624] p-3.5 transition-colors"
                          style={{ borderColor: `${primaryHex}22` }}
                        >
                          <div className="mb-2 flex items-center gap-2.5">
                            <div
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
                              style={{
                                borderColor: `${primaryHex}40`,
                                backgroundColor: `${primaryHex}16`,
                              }}
                            >
                              <IconComp className="h-4 w-4" style={{ color: primaryHex }} />
                            </div>
                            <h4 className="text-xs font-bold text-stone-100 sm:text-sm">
                              {hl.title}
                            </h4>
                          </div>
                          <p className="text-xs leading-6 text-stone-300/95">{hl.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Capabilities */}
              {project.capabilities.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold text-stone-300 sm:text-sm">
                    قابلیت‌ها و محورهای فنی
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {project.capabilities.map((cap, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-white/10 bg-[#121a2a] px-3 py-1.5 text-xs font-medium text-stone-200"
                      >
                        {cap}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Media Tabs (Preview / Video / Gallery / Presentation) */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-2.5">
                  {tabs.map((tab) => {
                    const isActive = activeTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors"
                        style={
                          isActive
                            ? {
                                borderColor: `${primaryHex}80`,
                                backgroundColor: `${primaryHex}26`,
                                color: '#ffffff',
                              }
                            : {
                                borderColor: 'rgba(255,255,255,0.08)',
                                backgroundColor: '#101624',
                                color: '#cbd5e1',
                              }
                        }
                      >
                        {tab === 'video' && <Play className="h-3.5 w-3.5" />}
                        {tab === 'gallery' && <ImageIcon className="h-3.5 w-3.5" />}
                        {tab === 'presentation' && <Presentation className="h-3.5 w-3.5" />}
                        {tab === 'preview' && <Sparkles className="h-3.5 w-3.5" />}
                        <span>{getMediaTabLabel(tab, project.previewTabLabel)}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Tab Panel Content */}
                {activeTab === 'preview' && (
                  <div
                    className="rounded-2xl border p-5"
                    style={{
                      borderColor: `${primaryHex}35`,
                      background: `linear-gradient(140deg, ${primaryHex}16 0%, #0d1321 55%, ${secondaryHex}14 100%)`,
                    }}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-bold" style={{ color: primaryHex }}>
                          {project.previewTabLabel || 'نمای معرفی پروژه'}
                        </p>
                        <h4 className="mt-1 text-base font-extrabold text-white">
                          {project.title}
                        </h4>
                        <p className="mt-1 text-xs leading-6 text-stone-300">{project.subtitle}</p>
                      </div>
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border text-lg font-black text-white"
                        style={{
                          borderColor: `${primaryHex}60`,
                          background: `linear-gradient(135deg, ${primaryHex}33, ${secondaryHex}33)`,
                        }}
                      >
                        {project.creator.monogram}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'video' && (
                  <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1321]">
                    {!videoFailed ? (
                      <video
                        key={videoSrc}
                        src={videoSrc}
                        controls
                        playsInline
                        preload="metadata"
                        onError={() => setVideoFailed(true)}
                        className="max-h-80 w-full bg-black object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center px-5 py-8 text-center">
                        <div
                          className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border"
                          style={{
                            borderColor: `${primaryHex}45`,
                            backgroundColor: `${primaryHex}18`,
                          }}
                        >
                          <Video className="h-5 w-5" style={{ color: primaryHex }} />
                        </div>
                        <p className="text-sm font-bold text-stone-100">
                          ویدئوی معرفی پروژه آماده بارگذاری است
                        </p>
                        <p className="mt-1.5 text-xs text-stone-400">
                          برای نمایش ویدئو در نسخه منتشرشده، فایل را در مسیر{' '}
                          <span dir="ltr" className="font-mono text-stone-200">
                            public/projects/{project.slug}/demo.mp4
                          </span>{' '}
                          قرار دهید.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'gallery' && (
                  <div className="space-y-3">
                    {visibleGalleryImages.length > 0 ? (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {visibleGalleryImages.map((src, idx) => (
                          <div
                            key={src}
                            className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1321]"
                          >
                            <img
                              src={src}
                              alt={`${project.title} — تصویر ${idx + 1}`}
                              loading="lazy"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [src]: true }))
                              }
                              className="h-52 w-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0d1321] px-5 py-8 text-center">
                        <ImageIcon className="mb-2.5 h-6 w-6" style={{ color: primaryHex }} />
                        <p className="text-sm font-bold text-stone-100">
                          گالری تصاویر این پروژه هنوز فایل تصویری ندارد
                        </p>
                        <p className="mt-1 text-xs text-stone-400">
                          تصاویر خود را در مسیر{' '}
                          <span dir="ltr" className="font-mono text-stone-200">
                            public/projects/{project.slug}/1.png
                          </span>{' '}
                          قرار دهید تا خودکار نمایش داده شوند.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'presentation' && (
                  <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#0d1321] p-5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                        style={{
                          borderColor: `${primaryHex}45`,
                          backgroundColor: `${primaryHex}1a`,
                        }}
                      >
                        <Presentation className="h-5 w-5" style={{ color: primaryHex }} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-stone-100">
                          فایل ارائه پروژه ({presExt.toUpperCase()})
                        </p>
                        <p dir="ltr" className="mt-0.5 text-left font-mono text-[11px] text-stone-400">
                          public/projects/{project.slug}/presentation.{presExt}
                        </p>
                      </div>
                    </div>
                    <a
                      href={presSrc}
                      download
                      className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
                      style={{ backgroundColor: primaryHex }}
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>دریافت فایل ارائه</span>
                    </a>
                  </div>
                )}
              </section>
            </div>

            {/* Sidebar Column: Creator Profile & Contact Links */}
            <aside className="space-y-4">
              {/* Creator Card */}
              <div
                className="relative overflow-hidden rounded-2xl border bg-[#0f1625] p-5"
                style={{ borderColor: `${primaryHex}30` }}
              >
                <div className="flex flex-col items-center text-center">
                  <div className="relative mb-3 flex h-20 w-20 items-center justify-center">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full opacity-75"
                      style={{ background: project.theme.avatarGlowCss }}
                    />
                    <div
                      className="relative flex h-16 w-16 items-center justify-center rounded-full border-2 bg-[#101827] text-2xl font-black text-white"
                      style={{ borderColor: `${primaryHex}88` }}
                    >
                      {project.creator.monogram}
                    </div>
                  </div>

                  <h3 className="text-base font-extrabold text-white">
                    {project.creator.fullName}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold" style={{ color: primaryHex }}>
                    {project.creator.role}
                  </p>

                  <div className="mt-4 w-full space-y-2 rounded-xl border border-white/8 bg-[#0b101b] p-3 text-right text-xs">
                    <div className="flex items-center gap-2 text-stone-200">
                      <GraduationCap className="h-4 w-4 shrink-0" style={{ color: primaryHex }} />
                      <span className="text-stone-400">پایه و رشته:</span>
                      <span className="font-semibold text-stone-100">
                        {project.creator.gradeAndMajor}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-stone-200">
                      <Award className="h-4 w-4 shrink-0" style={{ color: secondaryHex }} />
                      <span className="text-stone-400">بخش جشنواره:</span>
                      <span className="font-semibold text-stone-100">
                        {project.creator.festivalSection}
                      </span>
                    </div>
                  </div>

                  {project.creator.bio && (
                    <p className="mt-3.5 text-xs leading-6 text-stone-300">
                      {project.creator.bio}
                    </p>
                  )}
                </div>
              </div>

              {/* Contact Links */}
              {project.contactLinks.length > 0 && (
                <div className="rounded-2xl border border-white/10 bg-[#0f1625] p-4">
                  <h4 className="mb-3 text-xs font-bold text-stone-300">راه‌های ارتباطی</h4>
                  <div className="space-y-2">
                    {project.contactLinks.map((link) => {
                      const LinkIcon = getContactIcon(link.id);
                      const isCopied = copiedId === link.id;
                      const isExternal = link.href.startsWith('http');
                      return (
                        <div
                          key={`${link.id}-${link.subLabel}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#0b101b] px-3 py-2.5"
                        >
                          <a
                            href={link.href}
                            target={isExternal ? '_blank' : undefined}
                            rel={isExternal ? 'noopener noreferrer' : undefined}
                            className="flex min-w-0 flex-1 items-center gap-2.5 hover:opacity-90"
                          >
                            <div
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                              style={{
                                borderColor: `${primaryHex}35`,
                                backgroundColor: `${primaryHex}14`,
                              }}
                            >
                              <LinkIcon className="h-4 w-4" style={{ color: primaryHex }} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-stone-100">
                                {link.label}
                              </p>
                              <p
                                dir="ltr"
                                className="truncate text-left text-[11px] text-stone-400"
                              >
                                {link.subLabel}
                              </p>
                            </div>
                          </a>

                          {link.copyValue && (
                            <button
                              type="button"
                              onClick={() => void handleCopy(link.id, link.copyValue!)}
                              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-stone-200 transition-colors hover:bg-white/12"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  <span className="text-emerald-300">کپی شد</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>کپی</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
};
