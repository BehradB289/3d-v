import { ProjectCategory, ProjectItem } from '../types/project';
import { APOTHEM, ROOM_W } from './constants';

export const CATEGORY_TO_ROOM_ID: Record<ProjectCategory, string> = {
  'medical-bio': 'room-1',
  ai: 'room-2',
  coding: 'room-3',
  engineering: 'room-4',
  'science-research': 'room-5',
  'art-design': 'room-6',
};

export const ROOM_ID_TO_CATEGORY: Record<string, ProjectCategory> = {
  'room-1': 'medical-bio',
  'room-2': 'ai',
  'room-3': 'coding',
  'room-4': 'engineering',
  'room-5': 'science-research',
  'room-6': 'art-design',
};

/** Architectural hall layout constants (in meters, wing-local coordinates) */
export const HALL_LAYOUT_CONSTANTS = {
  /** VRM presenter podium center (right side of entrance when facing +Z) */
  podiumX: -3.2,
  podiumOffsetZ: 5.2,
  podiumRadius: 0.95,
  podiumColliderRadius: 1.05,

  /** Central entrance hero sculpture plinth (placed deeper than podium for wide right-hand clearance) */
  heroX: 0,
  heroOffsetZ: 7.4,
  heroPlinthRadius: 1.22,
  heroColliderRadius: 1.36,

  /** Project booth dimensions & symmetric corridor spacing */
  firstBoothOffsetZ: 11.4,
  rowSpacing: 4.5,
  endMargin: 4.4,
  boothXOffset: 3.78,
  /** Half-width along booth local X (runs parallel to hall Z axis) */
  boothHalfW: 1.08,
  /** Half-depth along booth local Z (runs perpendicular to hall wall, toward aisle) */
  boothHalfD: 0.62,

  /** Bench footprint (matching interactive bench collider in MuseumEngine) */
  benchHalfW: 1.28,
  benchHalfD: 0.44,

  /** Proximity wake / sleep radii for booth animation & glow culling */
  wakeRadius: 7.8,
  sleepRadius: 9.6,
} as const;

export interface ProjectBoothSlot {
  project: ProjectItem;
  roomId: string;
  indexInHall: number;
  row: number;
  /** -1 = right side when facing +Z (-X), +1 = left side when facing +Z (+X) */
  side: -1 | 1;
  /** Wing-local X coordinate */
  localX: number;
  /** Wing-local Z coordinate (includes APOTHEM) */
  localZ: number;
  /** Wing-local Y rotation so booth local +Z faces inward toward central walkway */
  localRotY: number;
  halfW: number;
  halfD: number;
}

export interface HallBenchSlot {
  idSuffix: string;
  label: string;
  localX: number;
  localZ: number;
  localRotY: number;
  halfW: number;
  halfD: number;
}

export interface HallLayoutPlan {
  roomId: string;
  category: ProjectCategory;
  projectCount: number;
  rows: number;
  /** Exact interior length of the wing in meters starting at APOTHEM */
  totalLength: number;
  heroLocalZ: number;
  heroColliderRadius: number;
  boothSlots: ProjectBoothSlot[];
  benchSlots: HallBenchSlot[];
}

export function getProjectsForRoom(roomId: string, allProjects: readonly ProjectItem[]): ProjectItem[] {
  const category = ROOM_ID_TO_CATEGORY[roomId];
  if (!category) return [];
  return allProjects.filter((p) => p.category === category);
}

/**
 * Pure data-driven hall layout calculator.
 * Automatically computes exact wing length, non-overlapping project booth slots,
 * hero pedestal offset, and rest bench positions strictly from the project list.
 */
export function computeHallLayout(
  roomId: string,
  shortName: string,
  hallProjects: readonly ProjectItem[]
): HallLayoutPlan {
  const category = ROOM_ID_TO_CATEGORY[roomId] ?? 'science-research';
  const count = hallProjects.length;
  const rows = Math.max(1, Math.ceil(count / 2));

  const {
    firstBoothOffsetZ,
    rowSpacing,
    endMargin,
    boothXOffset,
    boothHalfW,
    boothHalfD,
    heroOffsetZ,
    heroColliderRadius,
    benchHalfW,
    benchHalfD,
  } = HALL_LAYOUT_CONSTANTS;

  const totalLength =
    count === 0
      ? 14.8
      : Number((firstBoothOffsetZ + (rows - 1) * rowSpacing + endMargin).toFixed(2));

  const boothSlots: ProjectBoothSlot[] = hallProjects.map((project, idx) => {
    const row = Math.floor(idx / 2);
    // Alternate left and right sides symmetrically so every pair frames the central walkway
    const side: -1 | 1 = idx % 2 === 0 ? -1 : 1;
    const localX = side * boothXOffset;
    const localZ = APOTHEM + firstBoothOffsetZ + row * rowSpacing;
    // When side === -1 (at -X), booth faces +X => rotY = +PI/2; when side === +1 (+X), faces -X => rotY = -PI/2
    const localRotY = side === -1 ? Math.PI / 2 : -Math.PI / 2;

    return {
      project,
      roomId,
      indexInHall: idx,
      row,
      side,
      localX,
      localZ,
      localRotY,
      halfW: boothHalfW,
      halfD: boothHalfD,
    };
  });

  const benchSlots: HallBenchSlot[] = [];

  // 1. Entry foyer bench opposite the VRM presenter podium (+X side)
  benchSlots.push({
    idSuffix: 'foyer-bench',
    label: `نیمکت ورودی ${shortName}`,
    localX: ROOM_W / 2 - 0.85,
    localZ: APOTHEM + 4.8,
    localRotY: -Math.PI / 2,
    halfW: benchHalfW,
    halfD: benchHalfD,
  });

  // 2. Center-aisle island rest benches spaced neatly between booth rows for longer halls
  if (rows >= 3) {
    let islandIdx = 1;
    for (let r = 1; r < rows - 1; r += 3) {
      const midOffsetZ = firstBoothOffsetZ + r * rowSpacing + rowSpacing / 2;
      benchSlots.push({
        idSuffix: `island-bench-${islandIdx}`,
        label: `نیمکت میانی ${shortName}`,
        localX: 0,
        localZ: APOTHEM + midOffsetZ,
        // Oriented parallel to the corridor so only 0.88m wide across X, leaving >2.7m clear aisle on both sides
        localRotY: Math.PI / 2,
        halfW: benchHalfW,
        halfD: benchHalfD,
      });
      islandIdx++;
    }
  }

  return {
    roomId,
    category,
    projectCount: count,
    rows,
    totalLength,
    heroLocalZ: APOTHEM + heroOffsetZ,
    heroColliderRadius,
    boothSlots,
    benchSlots,
  };
}

/**
 * Pure proximity activation helper with smooth wake/sleep hysteresis and strict animation culling.
 */
export interface ProximityStepResult {
  factor: number;
  shouldAnimate: boolean;
  isWithinWakeRadius: boolean;
}

export function stepProximityActivation(
  distSq: number,
  inSameHall: boolean,
  currentFactor: number,
  dt: number,
  wakeRadius = HALL_LAYOUT_CONSTANTS.wakeRadius,
  sleepRadius = HALL_LAYOUT_CONSTANTS.sleepRadius
): ProximityStepResult {
  const wakeSq = wakeRadius * wakeRadius;
  const sleepSq = sleepRadius * sleepRadius;

  // Fast-path cull when player is in another hall or well beyond sleep radius
  if (!inSameHall || distSq > sleepSq) {
    if (currentFactor <= 0.001) {
      return { factor: 0, shouldAnimate: false, isWithinWakeRadius: false };
    }
    const next = Math.max(0, currentFactor - dt * 2.4);
    const snapped = next < 0.005 ? 0 : next;
    return { factor: snapped, shouldAnimate: snapped > 0.005, isWithinWakeRadius: false };
  }

  const isWithinWakeRadius = distSq <= wakeSq;
  const target = isWithinWakeRadius
    ? 1
    : currentFactor > 0.25
      ? 1 - (Math.sqrt(distSq) - wakeRadius) / Math.max(0.001, sleepRadius - wakeRadius)
      : 0;

  const speed = target > currentFactor ? 4.2 : 2.6;
  const alpha = 1 - Math.exp(-speed * Math.min(dt, 0.1));
  let next = currentFactor + (target - currentFactor) * alpha;
  if (next < 0.005 && target <= 0.005) next = 0;
  if (next > 0.995 && target >= 0.995) next = 1;

  return {
    factor: next,
    shouldAnimate: next > 0.005,
    isWithinWakeRadius,
  };
}
