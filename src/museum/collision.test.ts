import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../data/projects';
import {
  CollisionWorld,
  isFreeOfObstacles,
  isInsideArchitecturalBounds,
  resolveMovementWithCollisions,
} from './collision';
import { APOTHEM, BOOTH_POSITIONS, MUSEUM_DATA } from './constants';
import { computeHallLayout, getProjectsForRoom } from './hallLayout';
import { WingGeometryInfo } from './navigation';

function createBaseWorld(): CollisionWorld {
  const wings: WingGeometryInfo[] = MUSEUM_DATA.rooms.map((room) => {
    const angle = room.sector * (Math.PI / 4);
    const plan = computeHallLayout(room.id, room.shortName, getProjectsForRoom(room.id, PROJECTS));
    return {
      id: room.id,
      dirX: Math.sin(angle),
      dirZ: Math.cos(angle),
      tanX: Math.cos(angle),
      tanZ: -Math.sin(angle),
      length: plan.totalLength,
    };
  });

  return {
    wings,
    circles: [
      { id: 'pool', x: 0, z: 0, radius: 3.85 },
      { id: 'vrm-room-2', x: APOTHEM + 5.2, z: 3.2, radius: 1.05 },
    ],
    obbs: [
      {
        id: 'bench-entrance-left',
        cx: -4.8,
        cz: APOTHEM + 12.2,
        halfW: 1.28,
        halfD: 0.44,
        rotY: Math.PI / 2,
      },
      {
        id: 'booth-photo',
        cx: BOOTH_POSITIONS.photoBooth.x,
        cz: BOOTH_POSITIONS.photoBooth.z,
        halfW: 1.62,
        halfD: 0.92,
        rotY: BOOTH_POSITIONS.photoBooth.rotY,
      },
    ],
  };
}

test('player cannot pass through benches and slides smoothly around them', () => {
  const world = createBaseWorld();
  const startX = -3.8;
  const startZ = APOTHEM + 12.2;
  const res = resolveMovementWithCollisions(startX, startZ, -4.8, APOTHEM + 12.2, world);
  assert.ok(res.x > -4.35, `Player should be blocked outside bench edge, got x=${res.x}`);
  assert.equal(isFreeOfObstacles(res.x, res.z, world), true);
});

test('player cannot pass through central pool, VRM podium, or entertainment booth', () => {
  const world = createBaseWorld();

  const poolHit = resolveMovementWithCollisions(0, 4.5, 0, 2.0, world);
  assert.ok(Math.hypot(poolHit.x, poolHit.z) >= 4.25);

  const bx = BOOTH_POSITIONS.photoBooth.x;
  const bz = BOOTH_POSITIONS.photoBooth.z;
  const boothHit = resolveMovementWithCollisions(bx, bz + 2.4, bx, bz, world);
  assert.equal(isFreeOfObstacles(boothHit.x, boothHit.z, world), true);
  assert.ok(boothHit.z > bz + 0.9);
});

test('data-driven wing back wall and project booth OBBs accurately block player movement', () => {
  const world = createBaseWorld();
  // Room 2 (AI) is along +X axis (sector 2)
  const room2 = world.wings.find((w) => w.id === 'room-2')!;
  assert.equal(isInsideArchitecturalBounds(APOTHEM + room2.length - 1.5, 0, world.wings), true);
  assert.equal(isInsideArchitecturalBounds(APOTHEM + room2.length + 0.5, 0, world.wings), false);

  // Register a project booth OBB in Room 2 (sector 2 -> localZ maps to +X, localX maps to -Z)
  const aiPlan = computeHallLayout('room-2', 'هوش مصنوعی', getProjectsForRoom('room-2', PROJECTS));
  const firstBooth = aiPlan.boothSlots[0];
  const worldCx = room2.dirX * firstBooth.localZ + room2.tanX * firstBooth.localX;
  const worldCz = room2.dirZ * firstBooth.localZ + room2.tanZ * firstBooth.localX;
  world.obbs.push({
    id: `project-booth-${firstBooth.project.id}`,
    cx: worldCx,
    cz: worldCz,
    halfW: firstBooth.halfW,
    halfD: firstBooth.halfD,
    rotY: (2 * Math.PI) / 4 + firstBooth.localRotY,
  });

  // Walk from center walkway straight toward the booth center
  const hit = resolveMovementWithCollisions(worldCx, 0, worldCx, worldCz, world);
  assert.equal(isFreeOfObstacles(hit.x, hit.z, world), true);
  assert.ok(Math.abs(hit.z - worldCz) >= firstBooth.halfD + 0.4, 'Project booth must block player');
});
