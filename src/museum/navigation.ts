import { APOTHEM, BAY_LEN, ROOM_W } from './constants';

export interface WingGeometryInfo {
  id: string;
  dirX: number;
  dirZ: number;
  tanX: number;
  tanZ: number;
  segments: number;
}

export function isWalkablePosition(
  x: number,
  z: number,
  wings: WingGeometryInfo[]
): boolean {
  const distFromCenter = Math.hypot(x, z);

  // Keep outside the central reflection pool
  if (distFromCenter < 4.15) return false;

  // Inside the Central Octagonal Rotunda
  const insideOctagon =
    Math.abs(x) <= APOTHEM - 0.85 &&
    Math.abs(z) <= APOTHEM - 0.85 &&
    (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2 <= APOTHEM - 0.85;
  if (insideOctagon) return true;

  // Exterior Ceremonial Entrance Approach & Doorway Throat (Sector 0, +Z)
  if (z >= APOTHEM - 1.2 && z <= APOTHEM + 1.0 && Math.abs(x) <= 2.35) {
    return true;
  }
  if (z > APOTHEM + 1.0 && z <= APOTHEM + 21.5 && Math.abs(x) <= 5.8) {
    // Avoid canopy columns & poster totems
    if (Math.hypot(x - 4.6, z - (APOTHEM + 4.95)) < 0.75) return false;
    if (Math.hypot(x + 4.6, z - (APOTHEM + 4.95)) < 0.75) return false;
    if (Math.hypot(x - 4.15, z - (APOTHEM + 8.0)) < 1.05) return false;
    if (Math.hypot(x + 4.15, z - (APOTHEM + 8.0)) < 1.05) return false;
    return true;
  }

  // All 6 Infinite Gallery Wings (Dynamic length = segments * BAY_LEN)
  for (const ws of wings) {
    const d = x * ws.dirX + z * ws.dirZ;
    const t = x * ws.tanX + z * ws.tanZ;
    const totalWingLen = ws.segments * BAY_LEN;

    // Archway Throat
    if (d >= APOTHEM - 1.2 && d <= APOTHEM + 0.9 && Math.abs(t) <= 2.05) {
      return true;
    }
    // Wing Interior (Up to Dynamic Infinite Length)
    if (
      d > APOTHEM + 0.9 &&
      d <= APOTHEM + totalWingLen - 1.0 &&
      Math.abs(t) <= ROOM_W / 2 - 0.65
    ) {
      // Avoid Bay 0 Hero Pedestal
      const distHero = Math.hypot(t, d - (APOTHEM + BAY_LEN / 2));
      if (distHero < 2.0) return false;
      return true;
    }
  }

  return false;
}

/**
 * Returns true if a world-space (x, z) point lies under the enclosed museum roof
 * (central rotunda dome or any gallery wing roof) so rain stays strictly outdoors.
 */
export function isUnderMuseumRoof(
  x: number,
  z: number,
  wings: WingGeometryInfo[]
): boolean {
  // Central rotunda octagonal footprint (with slight margin)
  const rotundaMargin = APOTHEM + 0.55;
  const inRotunda =
    Math.abs(x) <= rotundaMargin &&
    Math.abs(z) <= rotundaMargin &&
    (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2 <= rotundaMargin;
  if (inRotunda) return true;

  // Entrance canopy footprint
  if (z >= APOTHEM && z <= APOTHEM + 5.7 && Math.abs(x) <= 5.5) {
    return true;
  }

  // Gallery wings
  for (const ws of wings) {
    const d = x * ws.dirX + z * ws.dirZ;
    const t = x * ws.tanX + z * ws.tanZ;
    const totalWingLen = ws.segments * BAY_LEN;
    if (
      d >= APOTHEM - 0.3 &&
      d <= APOTHEM + totalWingLen + 0.6 &&
      Math.abs(t) <= ROOM_W / 2 + 0.55
    ) {
      return true;
    }
  }

  return false;
}
