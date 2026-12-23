export type ProjectCategory =
  | 'medical-bio'
  | 'ai'
  | 'coding'
  | 'engineering'
  | 'science-research'
  | 'art-design';

export type ProjectGradeLevel = 'secondary' | 'kindergarten-elementary';

export type ProjectMediaTab = 'preview' | 'video' | 'gallery' | 'presentation';

export interface ProjectHighlight {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface ProjectCreator {
  fullName: string;
  monogram: string;
  gradeAndMajor: string;
  festivalSection: string;
  role: string;
  bio: string;
}

export interface ProjectContactLink {
  id: string;
  label: string;
  subLabel: string;
  href: string;
  copyValue?: string;
}

export interface ProjectTheme {
  id: string;
  rimGradient: string;
  primaryHex: string;
  secondaryHex: string;
  modalSurfaceClass: string;
  modalHeaderClass: string;
  badgeClass: string;
  closeButtonClass: string;
  hookTextClass: string;
  highlightCardClass: string;
  highlightIconBoxClass: string;
  creatorCardClass: string;
  avatarGlowCss: string;
  avatarCircleClass: string;
  metaIconPrimaryClass: string;
  metaIconSecondaryClass: string;
  activeTabClass: string;
  videoEmptyClass: string;
  videoIconBoxClass: string;
  videoPathBadgeClass: string;
  contactCardClass: string;
  contactIconBoxClass: string;
  contactCopyBtnClass: string;
  contactCopiedBtnClass: string;
  scrollbarClass: string;
}

export interface ProjectItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: ProjectCategory;
  categoryLabel: string;
  gradeLevel: ProjectGradeLevel;
  badgeLabel: string;
  span: string;
  author: string;
  tags: string[];
  detailHeading: string;
  detailHook: string;
  overviewParagraphs: string[];
  highlights: ProjectHighlight[];
  capabilities: string[];
  creator: ProjectCreator;
  contactLinks: ProjectContactLink[];
  mediaTabs: ProjectMediaTab[];
  previewTabLabel?: string;
  presentationFormat?: 'pptx' | 'pdf';
  staticGalleryImages?: string[];
  gallerySlots?: number;
  theme: ProjectTheme;
}

export function getGradeLevelPersianLabel(gradeLevel: ProjectGradeLevel): string {
  return gradeLevel === 'kindergarten-elementary' ? 'کودکستان و ابتدایی' : 'متوسطه';
}
