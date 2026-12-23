import test from 'node:test';
import assert from 'node:assert/strict';
import { APOTHEM, BAY_LEN, MUSEUM_DATA } from './constants';
import { isUnderMuseumRoof, isWalkablePosition, WingGeometryInfo } from './navigation';

function createTestWings(segments = 1): WingGeometryInfo[] {
  return MUSEUM_DATA.rooms.map((room) => {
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
}

test('entrance spawn, doorway throat, and rotunda walkability behave accurately', () => {
  const wings = createTestWings(1);
  // Spawn point outside entrance facing full poster & autumn trees
  assert.equal(isWalkablePosition(0, APOTHEM + 18.8, wings), true);
  // Entrance doorway throat
  assert.equal(isWalkablePosition(0, APOTHEM, wings), true);
  // Central rotunda walkway
  assert.equal(isWalkablePosition(0, 9.6, wings), true);
  // Central reflection pool blocked
  assert.equal(isWalkablePosition(0, 0, wings), false);
  // Totem obstacle blocked
  assert.equal(isWalkablePosition(4.15, APOTHEM + 8.0, wings), false);
});

test('infinite gallery extension opens walkability into newly added bays', () => {
  const singleBay = createTestWings(1);
  const extendedBay = createTestWings(2);
  const room2 = singleBay[1]; // sector 2 -> +X axis

  const deepD = APOTHEM + BAY_LEN + 6.0;
  const x = room2.dirX * deepD;
  const z = room2.dirZ * deepD;

  assert.equal(isWalkablePosition(x, z, singleBay), false);
  assert.equal(isWalkablePosition(x, z, extendedBay), true);
});

test('isUnderMuseumRoof keeps rain outdoors and dry inside rotunda, canopy, and wings', () => {
  const wings = createTestWings(2);
  // Inside rotunda
  assert.equal(isUnderMuseumRoof(0, 0, wings), true);
  // Under entrance canopy
  assert.equal(isUnderMuseumRoof(0, APOTHEM + 3.0, wings), true);
  // Out in open entrance plaza
  assert.equal(isUnderMuseumRoof(0, APOTHEM + 12.0, wings), false);
  // Inside extended wing 2
  const w = wings[1];
  assert.equal(
    isUnderMuseumRoof(w.dirX * (APOTHEM + BAY_LEN + 5), w.dirZ * (APOTHEM + BAY_LEN + 5), wings),
    true
  );
});
