import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WORKSHOP_PHOTOS,
  normalizeWorkshopManifest,
  resolveWorkshopPhotoUrl,
} from './workshopWall';

test('resolveWorkshopPhotoUrl preserves GitHub Pages base path cleanly', () => {
  assert.equal(
    resolveWorkshopPhotoUrl('school-1.jpg', '/3d-v/'),
    '/3d-v/workshop-photos/school-1.jpg'
  );
  assert.equal(
    resolveWorkshopPhotoUrl('/photo-2.png', '/'),
    '/workshop-photos/photo-2.png'
  );
});

test('normalizeWorkshopManifest always returns 5 valid slots and preserves custom GitHub entries', () => {
  const normalized = normalizeWorkshopManifest([
    { file: 'my-school.jpg', title: 'کارگاه من', caption: 'عکس مدرسه' },
  ]);
  assert.equal(normalized.length, 5);
  assert.equal(normalized[0].file, 'my-school.jpg');
  assert.equal(normalized[0].title, 'کارگاه من');
  assert.equal(normalized[4].file, DEFAULT_WORKSHOP_PHOTOS[4].file);

  const fallback = normalizeWorkshopManifest(null);
  assert.equal(fallback.length, 5);
});
