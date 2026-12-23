import type { ProjectItem } from '../types/project';

export type ShowcaseArchetype =
  | 'ai-core'
  | 'ai-translator-book'
  | 'ai-audio-wave'
  | 'ai-brain-scan'
  | 'periodic-crystal'
  | 'eye-tracker'
  | 'cipher-lock'
  | 'magic-citadel'
  | 'code-cube'
  | 'dna-helix'
  | 'microscope-cell'
  | 'bird-wing'
  | 'nature-leaf'
  | 'nuclear-reactor'
  | 'solar-orrery'
  | 'asteroid-probe'
  | 'rocket'
  | 'chemistry-flask'
  | 'atom'
  | 'crane-elevator'
  | 'propeller-boat'
  | 'smart-home'
  | 'gears-mech'
  | 'artisan-craft';

/**
 * Deterministically selects a custom 3D floating miniature archetype matched
 * to both the specific project's content and its exhibition hall aesthetic.
 */
export function pickShowcaseArchetype(project: ProjectItem): ShowcaseArchetype {
  const text = `${project.id} ${project.title} ${project.tags.join(' ')}`.toLowerCase();

  // 1. AI Hall ("تالار هوش مصنوعی")
  if (project.category === 'ai') {
    if (/(مترجم|کتاب|book|translator)/.test(text)) return 'ai-translator-book';
    if (/(پادکست|صدا|voice|podcast|audio)/.test(text)) return 'ai-audio-wave';
    if (/(جدول تناوبی|periodic|عنصر)/.test(text)) return 'periodic-crystal';
    if (/(ام‌آر‌آی|سی‌تی|مغز|mri|brain|neuro)/.test(text)) return 'ai-brain-scan';
    return 'ai-core';
  }

  // 2. Coding Hall ("تالار کدنویسی")
  if (project.category === 'coding') {
    if (/(چشم|ocupilot|eye|گیم|ردیابی چشم|ماوس)/.test(text)) return 'eye-tracker';
    if (/(cipher|رمز|امنیت|crypt)/.test(text)) return 'cipher-lock';
    if (/(ارگ|جادو|citadel|قلعه|بازی)/.test(text)) return 'magic-citadel';
    return 'code-cube';
  }

  // 3. Medical & Bio Hall ("تالار پزشکی و زیست")
  if (project.category === 'medical-bio') {
    if (/(نورو|مغز|neurospace|brain|عصب)/.test(text)) return 'ai-brain-scan';
    if (/(عقاب|بلدرچین|قناری|پرنده|پرندگان|طاووس|پر جادویی|eagle|quail|canary|peacock|bird|feather)/.test(text)) {
      return 'bird-wing';
    }
    if (/(پانگولین|گیاه|برگ|درخت|طبیعت|اکوسیستم|گل|باغ|pangolin)/.test(text)) {
      return 'nature-leaf';
    }
    if (/(مخمر|میکروبی|میکروسکوپ|کلم|آزمایشگاهی|yeast|microbial|cabbage)/.test(text)) {
      return 'microscope-cell';
    }
    return 'dna-helix';
  }

  // 4. Engineering Hall ("تالار فنی و مهندسی")
  if (project.category === 'engineering') {
    if (/(جرثقیل|آسانسور|بالابر|crane|elevator)/.test(text)) return 'crane-elevator';
    if (/(پنکه|قایق|موتوری|ماهیگیری|fan|motorboat|boat|fishing)/.test(text)) {
      return 'propeller-boat';
    }
    if (/(گیاه|plant|پزشک گیاه)/.test(text)) return 'nature-leaf';
    if (/(خانه هوشمند|انرژی خانگی|ساختمان|نکسوس|nexus|مربی|smart-home|morabbi)/.test(text)) {
      return 'smart-home';
    }
    return 'gears-mech';
  }

  // 5. Art & Design Hall ("تالار هنر و طراحی")
  if (project.category === 'art-design') {
    return 'artisan-craft';
  }

  // 6. Science & Research Hall ("تالار علمی و پژوهشی")
  if (/(هسته‌ای|راکتور|nuclear|reactor)/.test(text)) return 'nuclear-reactor';
  if (/(راکت|موشک|rocket)/.test(text)) return 'rocket';
  if (/(سیارک|ناسا|asteroid|nasa)/.test(text)) return 'asteroid-probe';
  if (/(منظومه|خورشید|شب و روز|افق‌های نو|سیاره|solar|day-and-night|new-horizons)/.test(text)) {
    return 'solar-orrery';
  }
  if (/(چگالی|حل‌شونده|فلفل|شیمی|مایعات|soluble|density|pepper)/.test(text)) {
    return 'chemistry-flask';
  }
  if (/(میوه|طبیعت|گیاه|fruit|playful-fruits)/.test(text)) return 'nature-leaf';
  if (/(شناختی|cognitive|گوش|ear|آناتومی)/.test(text)) return 'ai-brain-scan';
  if (/(بازیافتی|دست‌ساخته|recycled)/.test(text)) return 'gears-mech';
  return 'atom';
}
