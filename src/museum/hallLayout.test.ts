import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../data/projects';
import { APOTHEM, MUSEUM_DATA, ROOM_W } from './constants';
import {
  computeHallLayout,
  getProjectsForRoom,
  HALL_LAYOUT_CONSTANTS,
  stepProximityActivation,
} from './hallLayout';

interface Rect2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function obbToAxisAlignedBounds(
  id: string,
  cx: number,
  cz: number,
  halfW: number,
  halfD: number,
  rotY: number
): Rect2D {
  const cos = Math.abs(Math.cos(rotY));
  const sin = Math.abs(Math.sin(rotY));
  const extX = halfW * cos + halfD * sin;
  const extZ = halfW * sin + halfD * cos;
  return {
    id,
    minX: cx - extX,
    maxX: cx + extX,
    minZ: cz - extZ,
    maxZ: cz + extZ,
  };
}

function rectsOverlap(a: Rect2D, b: Rect2D, margin = 0.05): boolean {
  return !(
    a.maxX + margin <= b.minX ||
    b.maxX + margin <= a.minX ||
    a.maxZ + margin <= b.minZ ||
    b.maxZ + margin <= a.minZ
  );
}

test('all 50 projects map cleanly into the 6 halls with zero missing or duplicate IDs', () => {
  assert.equal(PROJECTS.length, 50);
  const seen = new Set<string>();
  let totalPlaced = 0;

  for (const room of MUSEUM_DATA.rooms) {
    const hallProjects = getProjectsForRoom(room.id, PROJECTS);
    const plan = computeHallLayout(room.id, room.shortName, hallProjects);
    assert.equal(plan.boothSlots.length, hallProjects.length);
    for (const slot of plan.boothSlots) {
      assert.equal(seen.has(slot.project.id), false, `Duplicate project ${slot.project.id}`);
      seen.add(slot.project.id);
      totalPlaced++;
    }
  }

  assert.equal(totalPlaced, 50);
});

test('hall lengths scale proportionally to project counts (Art & Design compact, Science & Research long)', () => {
  const lengths = new Map<string, number>();
  for (const room of MUSEUM_DATA.rooms) {
    const plan = computeHallLayout(room.id, room.shortName, getProjectsForRoom(room.id, PROJECTS));
    lengths.set(room.id, plan.totalLength);
  }

  const artLen = lengths.get('room-6')!;
  const codingLen = lengths.get('room-3')!;
  const aiLen = lengths.get('room-2')!;
  const engLen = lengths.get('room-4')!;
  const medLen = lengths.get('room-1')!;
  const sciLen = lengths.get('room-5')!;

  assert.ok(artLen < codingLen, `Art (${artLen}) should be shorter than Coding (${codingLen})`);
  assert.ok(codingLen < aiLen, `Coding (${codingLen}) should be shorter than AI (${aiLen})`);
  assert.ok(aiLen < engLen, `AI (${aiLen}) should be shorter than Engineering (${engLen})`);
  assert.ok(engLen < medLen, `Engineering (${engLen}) should be shorter than Medical (${medLen})`);
  assert.ok(medLen < sciLen, `Medical (${medLen}) should be shorter than Science (${sciLen})`);
});

test('zero geometric overlap across all booths, benches, hero plinth, VRM podium, and hall walls', () => {
  const halfW = ROOM_W / 2;

  for (const room of MUSEUM_DATA.rooms) {
    const plan = computeHallLayout(room.id, room.shortName, getProjectsForRoom(room.id, PROJECTS));
    const solids: Rect2D[] = [];

    // VRM Presenter Podium
    const pR = HALL_LAYOUT_CONSTANTS.podiumColliderRadius;
    solids.push({
      id: `podium-${room.id}`,
      minX: HALL_LAYOUT_CONSTANTS.podiumX - pR,
      maxX: HALL_LAYOUT_CONSTANTS.podiumX + pR,
      minZ: APOTHEM + HALL_LAYOUT_CONSTANTS.podiumOffsetZ - pR,
      maxZ: APOTHEM + HALL_LAYOUT_CONSTANTS.podiumOffsetZ + pR,
    });

    // Hero Sculpture Plinth
    const hR = plan.heroColliderRadius;
    solids.push({
      id: `hero-${room.id}`,
      minX: HALL_LAYOUT_CONSTANTS.heroX - hR,
      maxX: HALL_LAYOUT_CONSTANTS.heroX + hR,
      minZ: plan.heroLocalZ - hR,
      maxZ: plan.heroLocalZ + hR,
    });

    // Project Booths
    for (const slot of plan.boothSlots) {
      const rect = obbToAxisAlignedBounds(
        `booth-${slot.project.id}`,
        slot.localX,
        slot.localZ,
        slot.halfW,
        slot.halfD,
        slot.localRotY
      );
      // Must stay strictly inside side walls and before back wall with generous margin
      assert.ok(rect.minX > -halfW + 0.5, `${rect.id} too close to -X wall`);
      assert.ok(rect.maxX < halfW - 0.5, `${rect.id} too close to +X wall`);
      assert.ok(rect.maxZ < APOTHEM + plan.totalLength - 2.0, `${rect.id} too close to back wall`);
      // Central walkway clearance (>= 6.0m wide between left and right booths)
      assert.ok(
        Math.abs(slot.localX) - slot.halfD >= 3.0,
        `${rect.id} narrows central walkway too much`
      );
      solids.push(rect);
    }

    // Rest Benches
    for (const bench of plan.benchSlots) {
      const rect = obbToAxisAlignedBounds(
        `bench-${room.id}-${bench.idSuffix}`,
        bench.localX,
        bench.localZ,
        bench.halfW,
        bench.halfD,
        bench.localRotY
      );
      assert.ok(rect.minX > -halfW + 0.25, `${rect.id} clips -X wall`);
      assert.ok(rect.maxX < halfW - 0.25, `${rect.id} clips +X wall`);
      assert.ok(rect.maxZ < APOTHEM + plan.totalLength - 1.5, `${rect.id} clips back wall`);
      solids.push(rect);
    }

    // Pairwise non-overlap check (requiring >= 0.45m clearance between every pair of objects)
    for (let i = 0; i < solids.length; i++) {
      for (let j = i + 1; j < solids.length; j++) {
        assert.equal(
          rectsOverlap(solids[i], solids[j], 0.45),
          false,
          `Overlap detected in ${room.id} between ${solids[i].id} and ${solids[j].id}`
        );
      }
    }
  }
});

test('proximity wake/sleep system pauses distant booths and smoothly wakes nearby booths', () => {
  // Distant booth in another hall stays completely asleep
  const remote = stepProximityActivation(225, false, 0, 0.016);
  assert.equal(remote.factor, 0);
  assert.equal(remote.shouldAnimate, false);

  // Approaching within wake radius smoothly increases factor
  let f = 0;
  for (let i = 0; i < 60; i++) {
    const res = stepProximityActivation(16, true, f, 0.03);
    f = res.factor;
    assert.equal(res.shouldAnimate, true);
    assert.equal(res.isWithinWakeRadius, true);
  }
  assert.ok(f > 0.95, `Expected factor near 1 after waking, got ${f}`);

  // Walking far away smoothly returns to 0 and pauses animation
  for (let i = 0; i < 100; i++) {
    const res = stepProximityActivation(200, true, f, 0.05);
    f = res.factor;
  }
  assert.equal(f, 0);
  const settled = stepProximityActivation(200, true, f, 0.016);
  assert.equal(settled.shouldAnimate, false);
});
