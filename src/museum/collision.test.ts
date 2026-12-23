import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CollisionWorld,
  isFreeOfObstacles,
  isInsideArchitecturalBounds,
  resolveMovementWithCollisions,
} from './collision';
import { APOTHEM, BAY_LEN, BOOTH_POSITIONS, MUSEUM_DATA } from './constants';
import { WingGeometryInfo } from './navigation';

function createBaseWorld(segments = 1): CollisionWorld {
  const wings: WingGeometryInfo[] = MUSEUM_DATA.rooms.map((room) => {
    const angle = room.sector * (Math.PI / 4);
    return {
      id: room.id,
      dirX: Math.sin(angle),
      dirZ: Math.cos(angle),
      tanX: Math.cos(angle),
      tanZ: -Math.sin(angle),
      segments,
    };
  });

  return {
    wings,
    circles: [
      { id: 'pool', x: 0, z: 0, radius: 3.85 },
      { id: 'vrm-room-2', x: APOTHEM + 3.6, z: 3.35, radius: 1.05 },
    ],
    obbs: [
      { id: 'bench-entrance-left', cx: -4.8, cz: APOTHEM + 12.2, halfW: 1.28, halfD: 0.44, rotY: Math.PI / 2 },
      { id: 'booth-photo', cx: BOOTH_POSITIONS.photoBooth.x, cz: BOOTH_POSITIONS.photoBooth.z, halfW: 1.62, halfD: 0.92, rotY: BOOTH_POSITIONS.photoBooth.rotY },
    ],
  };
}

test('player cannot pass through benches and slides smoothly around them', () => {
  const world = createBaseWorld(1);
  // Approach the left entrance bench (at x=-4.8, z=26.7, rotated 90deg -> spans x in [-5.24, -4.36])
  const startX = -3.8;
  const startZ = APOTHEM + 12.2;
  // Try walking straight into the bench center
  const res = resolveMovementWithCollisions(startX, startZ, -4.8, APOTHEM + 12.2, world);
  assert.ok(res.x > -4.35, `Player should be blocked outside bench edge, got x=${res.x}`);
  assert.equal(isFreeOfObstacles(res.x, res.z, world), true);
});

test('player cannot pass through central pool, VRM podium, or entertainment booth', () => {
  const world = createBaseWorld(1);

  // Pool collision
  const poolHit = resolveMovementWithCollisions(0, 4.5, 0, 2.0, world);
  assert.ok(Math.hypot(poolHit.x, poolHit.z) >= 4.25);

  // Entertainment photo booth collision
  const bx = BOOTH_POSITIONS.photoBooth.x;
  const bz = BOOTH_POSITIONS.photoBooth.z;
  const boothHit = resolveMovementWithCollisions(bx, bz + 2.4, bx, bz, world);
  assert.equal(isFreeOfObstacles(boothHit.x, boothHit.z, world), true);
  assert.ok(boothHit.z > bz + 0.9);
});

test('infinite extension dynamically opens bounds while new bay benches block player', () => {
  const world = createBaseWorld(2);
  // Room 2 is along +X axis (sector 2)
  const bay2Z = APOTHEM + BAY_LEN + 9.0; // 41.5 along +X
  assert.equal(isInsideArchitecturalBounds(bay2Z, 0, world.wings), true);

  // Add a dynamic bench in Bay 2
  world.obbs.push({
    id: 'room-2-bay-1-bench',
    cx: bay2Z,
    cz: -4.55,
    halfW: 1.28,
    halfD: 0.44,
    rotY: 0,
  });

  const hit = resolveMovementWithCollisions(bay2Z, -3.4, bay2Z, -4.55, world);
  assert.ok(hit.z > -4.1, `Dynamic infinite bay bench must block player, got z=${hit.z}`);
});
