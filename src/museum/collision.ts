import { APOTHEM, BAY_LEN, PLAYER_RADIUS, ROOM_W } from './constants';
import { WingGeometryInfo } from './navigation';

export interface CircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface ObbCollider {
  id: string;
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  /** Y-axis rotation in radians matching Three.js Object3D.rotation.y */
  rotY: number;
}

export interface CollisionWorld {
  circles: CircleCollider[];
  obbs: ObbCollider[];
  wings: WingGeometryInfo[];
}

/**
 * Checks whether the player's body circle lies completely within the architectural
 * walkable corridor/rotunda/entrance shell (walls, doorways, and far end-caps).
 */
export function isInsideArchitecturalBounds(
  x: number,
  z: number,
  wings: WingGeometryInfo[],
  playerRadius = PLAYER_RADIUS
): boolean {
  const wallMargin = 0.45 + playerRadius;

  // 1. Inside Central Octagonal Rotunda (leaving safe margin from all 8 walls & panoramic glass)
  const rotundaLimit = APOTHEM - wallMargin;
  const insideOctagon =
    Math.abs(x) <= rotundaLimit &&
    Math.abs(z) <= rotundaLimit &&
    (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2 <= rotundaLimit;
  if (insideOctagon) return true;

  // 2. Entrance Doorway Throat (+Z)
  if (z >= APOTHEM - 1.2 && z <= APOTHEM + 1.0 && Math.abs(x) <= 2.6 - playerRadius) {
    return true;
  }

  // 3. Exterior Ceremonial Entrance Walkway (+Z)
  if (
    z > APOTHEM + 1.0 &&
    z <= APOTHEM + 21.8 - playerRadius &&
    Math.abs(x) <= 6.1 - playerRadius
  ) {
    return true;
  }

  // 4. All 6 Infinite Gallery Wings (dynamic length = segments * BAY_LEN)
  for (const ws of wings) {
    const d = x * ws.dirX + z * ws.dirZ;
    const t = x * ws.tanX + z * ws.tanZ;
    const totalWingLen = ws.segments * BAY_LEN;

    // Archway throat between Rotunda and Wing
    if (d >= APOTHEM - 1.2 && d <= APOTHEM + 0.9 && Math.abs(t) <= 2.3 - playerRadius) {
      return true;
    }

    // Wing interior corridor up to dynamic back feature wall
    if (
      d > APOTHEM + 0.9 &&
      d <= APOTHEM + totalWingLen - wallMargin &&
      Math.abs(t) <= ROOM_W / 2 - wallMargin
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Computes push-out delta for a player circle against a CircleCollider.
 */
function pushOutCircle(
  px: number,
  pz: number,
  playerRadius: number,
  c: CircleCollider
): { x: number; z: number; collided: boolean } {
  const dx = px - c.x;
  const dz = pz - c.z;
  const minDist = playerRadius + c.radius;
  const distSq = dx * dx + dz * dz;

  if (distSq >= minDist * minDist) {
    return { x: px, z: pz, collided: false };
  }

  const dist = Math.sqrt(distSq);
  if (dist < 0.0001) {
    return { x: c.x + minDist, z: c.z, collided: true };
  }

  const push = minDist - dist + 0.002;
  return {
    x: px + (dx / dist) * push,
    z: pz + (dz / dist) * push,
    collided: true,
  };
}

/**
 * Computes exact circle-vs-OBB push-out in the OBB's local space (matching Three.js rotY).
 * In Three.js Y-rotation:
 *   localX -> (cos(rotY), 0, -sin(rotY))
 *   localZ -> (sin(rotY), 0,  cos(rotY))
 */
function pushOutObb(
  px: number,
  pz: number,
  playerRadius: number,
  b: ObbCollider
): { x: number; z: number; collided: boolean } {
  const cosY = Math.cos(b.rotY);
  const sinY = Math.sin(b.rotY);

  const relX = px - b.cx;
  const relZ = pz - b.cz;

  // Transform relative world vector into OBB local coordinates
  const localX = relX * cosY - relZ * sinY;
  const localZ = relX * sinY + relZ * cosY;

  const clampedX = Math.max(-b.halfW, Math.min(b.halfW, localX));
  const clampedZ = Math.max(-b.halfD, Math.min(b.halfD, localZ));

  const diffX = localX - clampedX;
  const diffZ = localZ - clampedZ;
  const distSq = diffX * diffX + diffZ * diffZ;

  if (distSq >= playerRadius * playerRadius) {
    return { x: px, z: pz, collided: false };
  }

  let pushLocalX = 0;
  let pushLocalZ = 0;

  if (distSq > 0.000001) {
    const dist = Math.sqrt(distSq);
    const pen = playerRadius - dist + 0.002;
    pushLocalX = (diffX / dist) * pen;
    pushLocalZ = (diffZ / dist) * pen;
  } else {
    // Player center is inside the OBB — push out along shallowest axis
    const overlapX = b.halfW - Math.abs(localX);
    const overlapZ = b.halfD - Math.abs(localZ);
    if (overlapX < overlapZ) {
      const sign = localX >= 0 ? 1 : -1;
      pushLocalX = sign * (overlapX + playerRadius + 0.002);
    } else {
      const sign = localZ >= 0 ? 1 : -1;
      pushLocalZ = sign * (overlapZ + playerRadius + 0.002);
    }
  }

  // Transform push vector back to world coordinates
  const worldPushX = pushLocalX * cosY + pushLocalZ * sinY;
  const worldPushZ = -pushLocalX * sinY + pushLocalZ * cosY;

  return {
    x: px + worldPushX,
    z: pz + worldPushZ,
    collided: true,
  };
}

/**
 * Returns true if point (x, z) does not intersect any circle or OBB obstacle.
 */
export function isFreeOfObstacles(
  x: number,
  z: number,
  world: CollisionWorld,
  playerRadius = PLAYER_RADIUS
): boolean {
  for (const c of world.circles) {
    const minDist = playerRadius + c.radius - 0.004;
    const dx = x - c.x;
    const dz = z - c.z;
    if (dx * dx + dz * dz < minDist * minDist) return false;
  }

  for (const b of world.obbs) {
    const res = pushOutObb(x, z, playerRadius - 0.004, b);
    if (res.collided) return false;
  }

  return true;
}

/**
 * Iterative push-out against all solid obstacles (benches, podiums, booths, columns, totems, pool).
 */
export function resolveObstaclePushout(
  x: number,
  z: number,
  world: CollisionWorld,
  playerRadius = PLAYER_RADIUS
): { x: number; z: number } {
  let rx = x;
  let rz = z;

  for (let iter = 0; iter < 4; iter++) {
    let anyHit = false;
    for (const c of world.circles) {
      const res = pushOutCircle(rx, rz, playerRadius, c);
      if (res.collided) {
        rx = res.x;
        rz = res.z;
        anyHit = true;
      }
    }
    for (const b of world.obbs) {
      const res = pushOutObb(rx, rz, playerRadius, b);
      if (res.collided) {
        rx = res.x;
        rz = res.z;
        anyHit = true;
      }
    }
    if (!anyHit) break;
  }

  return { x: rx, z: rz };
}

/**
 * Full smooth-sliding movement resolver:
 * Prevents passing through ANY bench, wall, column, pool, hero plinth, VRM podium, booth, or totem,
 * while sliding cleanly along angled walls and furniture edges.
 */
export function resolveMovementWithCollisions(
  fromX: number,
  fromZ: number,
  targetX: number,
  targetZ: number,
  world: CollisionWorld,
  playerRadius = PLAYER_RADIUS
): { x: number; z: number } {
  const tryCandidate = (cx: number, cz: number): { x: number; z: number } | null => {
    const pushed = resolveObstaclePushout(cx, cz, world, playerRadius);
    if (
      isInsideArchitecturalBounds(pushed.x, pushed.z, world.wings, playerRadius) &&
      isFreeOfObstacles(pushed.x, pushed.z, world, playerRadius)
    ) {
      return pushed;
    }
    return null;
  };

  // 1. Direct desired movement (with smooth obstacle slide push-out)
  const direct = tryCandidate(targetX, targetZ);
  if (direct) return direct;

  // 2. Smooth wall sliding along X, Z, and diagonal 45-degree tangents (for octagonal walls & angled wings)
  const dx = targetX - fromX;
  const dz = targetZ - fromZ;
  const stepLen = Math.hypot(dx, dz);
  if (stepLen > 0.0001) {
    const slideAxes: Array<[number, number]> = [
      [1, 0],
      [0, 1],
      [Math.SQRT1_2, Math.SQRT1_2],
      [Math.SQRT1_2, -Math.SQRT1_2],
    ];

    let bestPos: { x: number; z: number } | null = null;
    let bestProgress = 0.0005;

    for (const [ax, az] of slideAxes) {
      const proj = dx * ax + dz * az;
      if (Math.abs(proj) < 0.0005) continue;
      const cand = tryCandidate(fromX + ax * proj, fromZ + az * proj);
      if (cand) {
        const progress = ((cand.x - fromX) * dx + (cand.z - fromZ) * dz) / stepLen;
        if (progress > bestProgress) {
          bestProgress = progress;
          bestPos = cand;
        }
      }
    }

    if (bestPos) return bestPos;
  }

  // 3. Fallback: keep player cleanly at previous position
  return { x: fromX, z: fromZ };
}
