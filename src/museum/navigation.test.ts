import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../data/projects';
import { APOTHEM, MUSEUM_DATA } from './constants';
import { computeHallLayout, getProjectsForRoom } from './hallLayout';
import { isUnderMuseumRoof, isWalkablePosition, WingGeometryInfo } from './navigation';

function createTestWings(): WingGeometryInfo[] {
  return MUSEUM_DATA.rooms.map((room) => {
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
}

test('entrance spawn, doorway throat, and rotunda walkability behave accurately', () => {
  const wings = createTestWings();
  assert.equal(isWalkablePosition(0, APOTHEM + 18.8, wings), true);
  assert.equal(isWalkablePosition(0, APOTHEM, wings), true);
  assert.equal(isWalkablePosition(0, 9.6, wings), true);
  assert.equal(isWalkablePosition(0, 0, wings), false);
  assert.equal(isWalkablePosition(4.15, APOTHEM + 8.0, wings), false);
});

test('data-driven gallery bounds allow full walkability up to the exact back wall of each hall', () => {
  const wings = createTestWings();
  const sciWing = wings.find((w) => w.id === 'room-5')!; // Science & Research (19 projects, long hall)
  const artWing = wings.find((w) => w.id === 'room-6')!; // Art & Design (2 projects, compact hall)

  const deepSciD = APOTHEM + sciWing.length - 1.8;
  assert.equal(isWalkablePosition(sciWing.dirX * deepSciD, sciWing.dirZ * deepSciD, wings), true);

  const pastSciD = APOTHEM + sciWing.length + 0.5;
  assert.equal(isWalkablePosition(sciWing.dirX * pastSciD, sciWing.dirZ * pastSciD, wings), false);

  const pastArtD = APOTHEM + artWing.length + 1.0;
  assert.equal(isWalkablePosition(artWing.dirX * pastArtD, artWing.dirZ * pastArtD, wings), false);
});

test('isUnderMuseumRoof keeps rain outdoors and dry inside rotunda, canopy, and exact-length wings', () => {
  const wings = createTestWings();
  assert.equal(isUnderMuseumRoof(0, 0, wings), true);
  assert.equal(isUnderMuseumRoof(0, APOTHEM + 3.0, wings), true);
  assert.equal(isUnderMuseumRoof(0, APOTHEM + 12.0, wings), false);

  const sciWing = wings.find((w) => w.id === 'room-5')!;
  const nearBackD = APOTHEM + sciWing.length - 2.0;
  assert.equal(isUnderMuseumRoof(sciWing.dirX * nearBackD, sciWing.dirZ * nearBackD, wings), true);
  const outsideBackD = APOTHEM + sciWing.length + 3.0;
  assert.equal(
    isUnderMuseumRoof(sciWing.dirX * outsideBackD, sciWing.dirZ * outsideBackD, wings),
    false
  );
});
