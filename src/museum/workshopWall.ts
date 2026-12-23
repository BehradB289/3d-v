import * as THREE from 'three';

export interface WorkshopPhotoEntry {
  file: string;
  title: string;
  caption: string;
}

export interface WorkshopWallHandle {
  group: THREE.Group;
  hitbox: THREE.Mesh;
  worldPos: THREE.Vector3;
  getEntries: () => WorkshopPhotoEntry[];
  dispose: () => void;
}

export const DEFAULT_WORKSHOP_PHOTOS: WorkshopPhotoEntry[] = [
  { file: 'photo-1.svg', title: '', caption: '' },
  { file: 'photo-2.svg', title: '', caption: '' },
  { file: 'photo-3.svg', title: '', caption: '' },
  { file: 'photo-4.svg', title: '', caption: '' },
  { file: 'photo-5.svg', title: '', caption: '' },
];

export const WORKSHOP_WALL_PLACEMENT = {
  x: -5.35,
  z: 23.1,
  rotY: 0.56,
  halfW: 2.95,
  halfD: 0.45,
} as const;

export function resolveWorkshopPhotoUrl(file: string, baseUrl: string): string {
  const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const cleanFile = file.replace(/^\/+/, '');
  return `${cleanBase}workshop-photos/${cleanFile}`;
}

export function normalizeWorkshopManifest(raw: unknown): WorkshopPhotoEntry[] {
  if (!Array.isArray(raw)) return DEFAULT_WORKSHOP_PHOTOS.slice(0, 5);
  const parsed: WorkshopPhotoEntry[] = [];
  for (let i = 0; i < Math.min(5, raw.length); i++) {
    const item = raw[i] as Partial<WorkshopPhotoEntry> | null;
    const fallback = DEFAULT_WORKSHOP_PHOTOS[i];
    const file = typeof item?.file === 'string' && item.file.trim() ? item.file.trim() : fallback.file;
    const title = typeof item?.title === 'string' ? item.title.trim() : '';
    const caption = typeof item?.caption === 'string' ? item.caption.trim() : '';
    parsed.push({ file, title, caption });
  }
  while (parsed.length < 5) {
    parsed.push(DEFAULT_WORKSHOP_PHOTOS[parsed.length]);
  }
  return parsed;
}

function drawFramedPhotoCanvas(
  canvas: HTMLCanvasElement,
  _entry: WorkshopPhotoEntry,
  slotIndex: number,
  loadedImage: HTMLImageElement | null
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Clean museum gallery mat border around full-bleed photo (no caption notes underneath)
  ctx.fillStyle = '#f5efe6';
  ctx.fillRect(0, 0, w, h);

  const pad = 16;
  const imgX = pad;
  const imgY = pad;
  const imgW = w - pad * 2;
  const imgH = h - pad * 2;

  // Inner dark shadow groove behind photo
  ctx.fillStyle = '#201b18';
  ctx.fillRect(imgX - 3, imgY - 3, imgW + 6, imgH + 6);

  if (loadedImage && loadedImage.naturalWidth > 0 && loadedImage.naturalHeight > 0) {
    // Center-crop cover fit so any uploaded photo ratio looks gallery-perfect without distortion
    const srcRatio = loadedImage.naturalWidth / loadedImage.naturalHeight;
    const dstRatio = imgW / imgH;
    let sx = 0;
    let sy = 0;
    let sw = loadedImage.naturalWidth;
    let sh = loadedImage.naturalHeight;

    if (srcRatio > dstRatio) {
      sw = loadedImage.naturalHeight * dstRatio;
      sx = (loadedImage.naturalWidth - sw) / 2;
    } else {
      sh = loadedImage.naturalWidth / dstRatio;
      sy = (loadedImage.naturalHeight - sh) / 2;
    }

    ctx.drawImage(loadedImage, sx, sy, sw, sh, imgX, imgY, imgW, imgH);
  } else {
    // Clean minimal architectural placeholder while image loads (no text notes)
    const accents = ['#d97706', '#0d9488', '#0284c7', '#c2410c', '#7c3aed'];
    const accent = accents[slotIndex % accents.length];
    const grad = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
    grad.addColorStop(0, '#231e1b');
    grad.addColorStop(1, '#312923');
    ctx.fillStyle = grad;
    ctx.fillRect(imgX, imgY, imgW, imgH);

    ctx.strokeStyle = `${accent}88`;
    ctx.lineWidth = 3;
    ctx.strokeRect(imgX + 18, imgY + 18, imgW - 36, imgH - 36);
  }
}

function createWallHeaderTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 180;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 1200, 180);
  bg.addColorStop(0, '#1b1714');
  bg.addColorStop(0.5, '#26201b');
  bg.addColorStop(1, '#1b1714');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 180);

  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, 1200, 10);
  ctx.fillRect(0, 170, 1200, 10);
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 18, 1168, 144);

  // Subtle decorative brass side accents framing the title
  ctx.fillStyle = 'rgba(245, 158, 11, 0.65)';
  ctx.fillRect(210, 88, 170, 4);
  ctx.fillRect(820, 88, 170, 4);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#faf7f2';
  ctx.font = '800 68px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText('مدرسه من', 600, 94);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(maxAnisotropy, 6));
  return tex;
}

/**
 * Builds the freestanding 3D Entrance Workshop Photo Wall ("دیوار کارگاه‌ها")
 * displaying 5 GitHub-editable school/workshop photos from `public/workshop-photos/`.
 */
export function buildEntranceWorkshopWall(maxAnisotropy: number): WorkshopWallHandle {
  const group = new THREE.Group();
  group.position.set(WORKSHOP_WALL_PLACEMENT.x, 0, WORKSHOP_WALL_PLACEMENT.z);
  group.rotation.y = WORKSHOP_WALL_PLACEMENT.rotY;

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const stoneMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.62, metalness: 0.04 })
  );
  const darkSlateMat = track(
    new THREE.MeshStandardMaterial({ color: 0x221d1a, roughness: 0.44, metalness: 0.42 })
  );
  const walnutMat = track(
    new THREE.MeshStandardMaterial({ color: 0x6b452a, roughness: 0.56, metalness: 0.06 })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc99c3e, roughness: 0.28, metalness: 0.78 })
  );
  const warmLightStripMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.22,
    })
  );

  // 1. Grounded Architectural Limestone & Bronze Base Plinth
  const lowerCurb = new THREE.Mesh(track(new THREE.BoxGeometry(5.85, 0.14, 0.78)), stoneMat);
  lowerCurb.position.y = 0.07;
  lowerCurb.receiveShadow = true;

  const upperBase = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.24, 0.6)), darkSlateMat);
  upperBase.position.y = 0.26;
  upperBase.castShadow = true;

  const brassKick = new THREE.Mesh(track(new THREE.BoxGeometry(5.64, 0.04, 0.63)), brassMat);
  brassKick.position.y = 0.39;

  // 2. Main Gallery Wall Body (Warm travertine core + deep charcoal display board)
  const wallBody = new THREE.Mesh(track(new THREE.BoxGeometry(5.45, 3.25, 0.28)), stoneMat);
  wallBody.position.set(0, 2.02, -0.04);
  wallBody.castShadow = true;
  wallBody.receiveShadow = true;

  const displayBacking = new THREE.Mesh(track(new THREE.BoxGeometry(5.04, 2.98, 0.06)), darkSlateMat);
  displayBacking.position.set(0, 2.0, 0.11);

  // Architectural walnut vertical acoustic slats framing left & right flanks
  const slatGeo = track(new THREE.BoxGeometry(0.08, 3.16, 0.12));
  for (const side of [-1, 1]) {
    for (let s = 0; s < 2; s++) {
      const slat = new THREE.Mesh(slatGeo, walnutMat);
      slat.position.set(side * (2.6 + s * 0.11), 2.02, 0.08);
      group.add(slat);
    }
  }

  // 3. Rain-Shielding Architectural Overhang Canopy + Warm Gallery Downlight Strip
  const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(5.82, 0.16, 0.88)), darkSlateMat);
  canopy.position.set(0, 3.72, 0.18);
  canopy.castShadow = true;

  const canopyBrassRim = new THREE.Mesh(track(new THREE.BoxGeometry(5.86, 0.045, 0.045)), brassMat);
  canopyBrassRim.position.set(0, 3.72, 0.62);

  const downlightStrip = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.1, 0.03, 0.08)),
    warmLightStripMat
  );
  downlightStrip.position.set(0, 3.63, 0.42);

  // 4. Header Signboard Plaque
  const headerTex = track(createWallHeaderTexture(maxAnisotropy));
  const headerPlaque = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.78, 0.56)),
    track(new THREE.MeshBasicMaterial({ map: headerTex }))
  );
  headerPlaque.position.set(0, 3.26, 0.148);

  group.add(
    lowerCurb,
    upperBase,
    brassKick,
    wallBody,
    displayBacking,
    canopy,
    canopyBrassRim,
    downlightStrip,
    headerPlaque
  );

  // 5. Five Museum Salon Photo Frames (3 top row + 2 wider featured bottom row)
  const frameSpecs: Array<{ x: number; y: number; w: number; h: number }> = [
    { x: -1.62, y: 2.34, w: 1.46, h: 1.0 },
    { x: 0, y: 2.34, w: 1.46, h: 1.0 },
    { x: 1.62, y: 2.34, w: 1.46, h: 1.0 },
    { x: -0.96, y: 1.14, w: 1.74, h: 1.08 },
    { x: 0.96, y: 1.14, w: 1.74, h: 1.08 },
  ];

  let entries: WorkshopPhotoEntry[] = DEFAULT_WORKSHOP_PHOTOS.slice(0, 5);
  const frameCanvases: HTMLCanvasElement[] = [];
  const frameTextures: THREE.CanvasTexture[] = [];

  frameSpecs.forEach((spec, idx) => {
    const outerFrame = new THREE.Mesh(
      track(new THREE.BoxGeometry(spec.w + 0.1, spec.h + 0.1, 0.06)),
      walnutMat
    );
    outerFrame.position.set(spec.x, spec.y, 0.155);

    const brassFillet = new THREE.Mesh(
      track(new THREE.BoxGeometry(spec.w + 0.04, spec.h + 0.04, 0.068)),
      brassMat
    );
    brassFillet.position.set(spec.x, spec.y, 0.157);

    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 440;
    drawFramedPhotoCanvas(canvas, entries[idx], idx, null);
    frameCanvases.push(canvas);

    const tex = track(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.max(1, Math.min(maxAnisotropy, 6));
    frameTextures.push(tex);

    const photoPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(spec.w, spec.h)),
      track(new THREE.MeshBasicMaterial({ map: tex }))
    );
    photoPlane.position.set(spec.x, spec.y, 0.194);

    group.add(outerFrame, brassFillet, photoPlane);
  });

  // Invisible raycast hitbox covering the Workshop Wall for click-to-inspect gallery view
  const hitbox = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.6, 3.6, 0.7)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  hitbox.position.set(0, 1.9, 0.1);
  hitbox.userData.workshopWallId = 'entrance-workshop-wall';
  group.add(hitbox);

  let disposed = false;
  const baseUrl = import.meta.env.BASE_URL || '/';

  const loadSlotImage = (entry: WorkshopPhotoEntry, idx: number) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (disposed) return;
      drawFramedPhotoCanvas(frameCanvases[idx], entry, idx, img);
      frameTextures[idx].needsUpdate = true;
    };
    img.onerror = () => {
      // Keep crisp fallback canvas cleanly without throwing errors
    };
    img.src = resolveWorkshopPhotoUrl(entry.file, baseUrl);
  };

  // Load customizable manifest from `public/workshop-photos/photos.json` (GitHub-editable!)
  const manifestUrl = resolveWorkshopPhotoUrl('photos.json', baseUrl);
  fetch(manifestUrl)
    .then((res) => (res.ok ? res.json() : null))
    .then((json) => {
      if (disposed) return;
      entries = normalizeWorkshopManifest(json);
      entries.forEach((entry, idx) => {
        drawFramedPhotoCanvas(frameCanvases[idx], entry, idx, null);
        frameTextures[idx].needsUpdate = true;
        loadSlotImage(entry, idx);
      });
    })
    .catch(() => {
      if (disposed) return;
      entries.forEach((entry, idx) => loadSlotImage(entry, idx));
    });

  const worldPos = new THREE.Vector3(WORKSHOP_WALL_PLACEMENT.x, 1.9, WORKSHOP_WALL_PLACEMENT.z);

  return {
    group,
    hitbox,
    worldPos,
    getEntries: () => entries,
    dispose() {
      disposed = true;
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
