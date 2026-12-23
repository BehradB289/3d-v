import * as THREE from 'three';
import {
  getGradeLevelPersianLabel,
  ProjectCategory,
  ProjectItem,
} from '../types/project';
import { ProjectBoothSlot, stepProximityActivation } from './hallLayout';
import { pickShowcaseArchetype } from './showcaseArchetypes';

/**
 * Shared geometry & neutral material pool across all 50 project booths.
 * Prevents duplicate GPU buffers and keeps memory & draw overhead minimal.
 */
export class BoothAssetPool {
  // Common structural geometries
  public readonly unitBox = new THREE.BoxGeometry(1, 1, 1);
  public readonly cyl16 = new THREE.CylinderGeometry(1, 1, 1, 16);
  public readonly cyl24 = new THREE.CylinderGeometry(1, 1, 1, 24);
  public readonly taperedCyl = new THREE.CylinderGeometry(0.65, 1, 1, 20);
  public readonly sphere14 = new THREE.SphereGeometry(1, 14, 12);
  public readonly octa = new THREE.OctahedronGeometry(1, 0);
  public readonly icosa = new THREE.IcosahedronGeometry(1, 0);
  public readonly cone16 = new THREE.ConeGeometry(1, 1, 16);
  public readonly torusThin = new THREE.TorusGeometry(1, 0.045, 10, 32);
  public readonly torusMed = new THREE.TorusGeometry(1, 0.09, 10, 28);
  public readonly torusKnot = new THREE.TorusKnotGeometry(0.65, 0.16, 48, 8);
  public readonly signPlane = new THREE.PlaneGeometry(1, 1);

  // Shared neutral structural materials
  public readonly darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x171c26,
    roughness: 0.36,
    metalness: 0.72,
  });
  public readonly slateMetalMat = new THREE.MeshStandardMaterial({
    color: 0x242a35,
    roughness: 0.44,
    metalness: 0.58,
  });
  public readonly whiteCeramicMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7f6,
    roughness: 0.24,
    metalness: 0.08,
  });
  public readonly silverTrimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.26,
    metalness: 0.78,
  });
  public readonly warmWoodMat = new THREE.MeshStandardMaterial({
    color: 0x6b442a,
    roughness: 0.56,
    metalness: 0.08,
  });
  public readonly creamStoneMat = new THREE.MeshStandardMaterial({
    color: 0xeae5dd,
    roughness: 0.42,
    metalness: 0.06,
  });
  public readonly satinBrassMat = new THREE.MeshStandardMaterial({
    color: 0xc99c3e,
    roughness: 0.28,
    metalness: 0.78,
  });
  public readonly clearGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.12,
    depthWrite: false,
  });
  public readonly hitboxMat = new THREE.MeshBasicMaterial({ visible: false });

  private disposableTextures: THREE.Texture[] = [];
  private disposableMaterials: THREE.Material[] = [];

  public trackTexture(tex: THREE.Texture): THREE.Texture {
    this.disposableTextures.push(tex);
    return tex;
  }

  public trackMaterial<T extends THREE.Material>(mat: T): T {
    this.disposableMaterials.push(mat);
    return mat;
  }

  public dispose(): void {
    const geos = [
      this.unitBox,
      this.cyl16,
      this.cyl24,
      this.taperedCyl,
      this.sphere14,
      this.octa,
      this.icosa,
      this.cone16,
      this.torusThin,
      this.torusMed,
      this.torusKnot,
      this.signPlane,
    ];
    for (const g of geos) g.dispose();

    const sharedMats = [
      this.darkMetalMat,
      this.slateMetalMat,
      this.whiteCeramicMat,
      this.silverTrimMat,
      this.warmWoodMat,
      this.creamStoneMat,
      this.satinBrassMat,
      this.clearGlassMat,
      this.hitboxMat,
    ];
    for (const m of sharedMats) m.dispose();
    for (const m of this.disposableMaterials) m.dispose();
    for (const t of this.disposableTextures) t.dispose();
    this.disposableMaterials = [];
    this.disposableTextures = [];
  }
}

export interface ProjectBoothHandle {
  project: ProjectItem;
  roomId: string;
  group: THREE.Group;
  hitbox: THREE.Mesh;
  worldPos: THREE.Vector3;
  wakeFactor: number;
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    activeWingId: string | null,
    optimizedMode: boolean
  ) => void;
}

function parseHexColor(hex: string | undefined, fallback: number): THREE.Color {
  try {
    if (hex && /^#?[0-9a-fA-F]{6}$/.test(hex.trim())) {
      return new THREE.Color(hex.startsWith('#') ? hex : `#${hex}`);
    }
  } catch {
    // Fallback below
  }
  return new THREE.Color(fallback);
}

function wrapPersianText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 2 ? `${last.slice(0, -1)}…` : `${last}…`;
  }
  return lines;
}

function createProjectSignboardTexture(
  project: ProjectItem,
  pool: BoothAssetPool,
  maxAnisotropy: number,
  isPortrait = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = isPortrait ? 448 : 512;
  canvas.height = isPortrait ? 576 : 320;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  const primary = project.theme?.primaryHex || '#38bdf8';
  const secondary = project.theme?.secondaryHex || '#3b82f6';
  const isLightDesk =
    project.category === 'medical-bio' || project.category === 'art-design';

  // Rich background tailored to hall tone + project theme
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (isLightDesk) {
    bg.addColorStop(0, project.category === 'art-design' ? '#231b16' : '#0f1c1d');
    bg.addColorStop(1, project.category === 'art-design' ? '#171210' : '#0b1416');
  } else {
    bg.addColorStop(0, '#0d1320');
    bg.addColorStop(1, '#141b2c');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle corner radial glow using project's own primaryHex
  const glow = ctx.createRadialGradient(w * 0.82, h * 0.18, 12, w * 0.82, h * 0.18, w * 0.72);
  glow.addColorStop(0, `${primary}36`);
  glow.addColorStop(0.6, `${secondary}14`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Top themed accent bar
  const barGrad = ctx.createLinearGradient(0, 0, w, 0);
  barGrad.addColorStop(0, secondary);
  barGrad.addColorStop(0.5, primary);
  barGrad.addColorStop(1, secondary);
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, w, 12);

  // Crisp inner border
  ctx.strokeStyle = `${primary}88`;
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 22, w - 24, h - 34);

  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';

  // Top metadata row: badge + grade
  const gradeLabel = getGradeLevelPersianLabel(project.gradeLevel);
  ctx.font = '700 20px Vazirmatn, Tahoma, sans-serif';
  const badgeText = project.badgeLabel || project.categoryLabel;
  const badgeW = Math.min(w - 64, ctx.measureText(badgeText).width + 32);

  ctx.fillStyle = `${primary}28`;
  ctx.fillRect(w - 28 - badgeW, 38, badgeW, 34);
  ctx.strokeStyle = `${primary}99`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(w - 28 - badgeW, 38, badgeW, 34);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(badgeText, w - 28 - badgeW / 2, 56);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 18px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText(gradeLabel, 28, 56);

  // Project Title (wrapped cleanly, centered)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  const titleFontSize = isPortrait ? 34 : 31;
  ctx.font = `800 ${titleFontSize}px Vazirmatn, Tahoma, sans-serif`;
  const titleLines = wrapPersianText(ctx, project.title, w - 64, isPortrait ? 3 : 2);
  const titleStartY = isPortrait ? 168 : 124;
  const titleLineH = isPortrait ? 52 : 44;
  titleLines.forEach((line, i) => {
    ctx.fillText(line, w / 2, titleStartY + i * titleLineH);
  });

  // Subtitle snippet (portrait mode shows short subtitle too)
  if (isPortrait) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 21px Vazirmatn, Tahoma, sans-serif';
    const subLines = wrapPersianText(ctx, project.subtitle, w - 70, 2);
    subLines.forEach((line, i) => {
      ctx.fillText(line, w / 2, 336 + i * 32);
    });
  }

  // Divider accent line
  const divY = isPortrait ? 426 : 210;
  ctx.fillStyle = `${primary}99`;
  ctx.fillRect(w * 0.22, divY, w * 0.56, 3);

  // Author
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '700 23px Vazirmatn, Tahoma, sans-serif';
  const authorLine = wrapPersianText(ctx, `سازنده: ${project.author}`, w - 58, 1)[0] ?? project.author;
  ctx.fillText(authorLine, w / 2, divY + (isPortrait ? 44 : 36));

  // Bottom interaction hint strip
  const footerY = h - 42;
  ctx.fillStyle = `${primary}24`;
  ctx.fillRect(24, footerY - 18, w - 48, 34);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 17px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText('کلیک یا کلید E / F برای مشاهده کامل پروژه', w / 2, footerY);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(maxAnisotropy, 4));
  pool.trackTexture(tex);
  return tex;
}

/**
 * Selects a hall-harmonized structural trim material so every floating 3D model
 * matches the architectural finishes of its exhibition hall.
 */
function getHallHarmonyMat(
  category: ProjectCategory,
  pool: BoothAssetPool
): THREE.MeshStandardMaterial {
  switch (category) {
    case 'medical-bio':
      return pool.whiteCeramicMat;
    case 'ai':
      return pool.silverTrimMat;
    case 'coding':
      return pool.darkMetalMat;
    case 'engineering':
      return pool.slateMetalMat;
    case 'science-research':
      return pool.satinBrassMat;
    case 'art-design':
      return pool.warmWoodMat;
  }
}

/**
 * Builds a distinctive, lightweight procedural 3D floating showcase miniature
 * matching BOTH the exact project's topic AND its hall's visual material language.
 */
function buildProjectShowcaseObject(
  project: ProjectItem,
  pool: BoothAssetPool,
  primaryMat: THREE.MeshStandardMaterial,
  secondaryMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();
  const archetype = pickShowcaseArchetype(project);
  const hallMat = getHallHarmonyMat(project.category, pool);

  if (archetype === 'ai-core') {
    const core = new THREE.Mesh(pool.octa, primaryMat);
    core.scale.setScalar(0.18);
    const r1 = new THREE.Mesh(pool.torusThin, secondaryMat);
    r1.scale.setScalar(0.32);
    r1.rotation.set(0.6, 0.3, 0);
    const r2 = new THREE.Mesh(pool.torusThin, hallMat);
    r2.scale.setScalar(0.26);
    r2.rotation.set(-0.7, 0.9, 0.4);
    group.add(core, r1, r2);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const node = new THREE.Mesh(pool.octa, i % 2 === 0 ? secondaryMat : hallMat);
      node.scale.setScalar(0.052);
      node.position.set(Math.cos(a) * 0.31, Math.sin(a * 2) * 0.1, Math.sin(a) * 0.31);
      group.add(node);
    }
  } else if (archetype === 'ai-translator-book') {
    // Floating holographic open book with hovering translation bars
    const spine = new THREE.Mesh(pool.cyl16, hallMat);
    spine.scale.set(0.028, 0.34, 0.028);
    spine.rotation.x = Math.PI / 2;
    spine.position.y = -0.06;
    const leftPage = new THREE.Mesh(pool.unitBox, pool.whiteCeramicMat);
    leftPage.scale.set(0.24, 0.024, 0.32);
    leftPage.position.set(-0.12, -0.01, 0);
    leftPage.rotation.z = -0.34;
    const rightPage = new THREE.Mesh(pool.unitBox, pool.whiteCeramicMat);
    rightPage.scale.set(0.24, 0.024, 0.32);
    rightPage.position.set(0.12, -0.01, 0);
    rightPage.rotation.z = 0.34;
    const halo = new THREE.Mesh(pool.torusThin, secondaryMat);
    halo.scale.setScalar(0.26);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.17;
    group.add(spine, leftPage, rightPage, halo);
    for (let i = 0; i < 3; i++) {
      const line = new THREE.Mesh(pool.unitBox, i === 1 ? secondaryMat : primaryMat);
      line.scale.set(0.22 - i * 0.04, 0.028, 0.028);
      line.position.set(0, 0.11 + i * 0.065, 0);
      group.add(line);
    }
  } else if (archetype === 'ai-audio-wave') {
    // Floating studio voice capsule flanked by stepped audio waveform equalizer bars
    const micBody = new THREE.Mesh(pool.cyl16, hallMat);
    micBody.scale.set(0.072, 0.24, 0.072);
    const micCap = new THREE.Mesh(pool.sphere14, primaryMat);
    micCap.scale.setScalar(0.074);
    micCap.position.y = 0.12;
    const ring = new THREE.Mesh(pool.torusThin, secondaryMat);
    ring.scale.setScalar(0.29);
    ring.rotation.x = Math.PI / 2.2;
    group.add(micBody, micCap, ring);
    const heights = [0.12, 0.24, 0.16, 0.22, 0.11];
    [-0.26, -0.17, 0.17, 0.26].forEach((bx, idx) => {
      const bar = new THREE.Mesh(pool.unitBox, idx % 2 === 0 ? primaryMat : secondaryMat);
      bar.scale.set(0.036, heights[idx], 0.036);
      bar.position.set(bx, 0.02, 0);
      group.add(bar);
    });
  } else if (archetype === 'ai-brain-scan') {
    // Dual neural hemispheres inside a glowing MRI/Cognitive scanner ring gantry
    const hemiL = new THREE.Mesh(pool.icosa, primaryMat);
    hemiL.scale.set(0.115, 0.145, 0.165);
    hemiL.position.set(-0.075, 0.02, 0);
    const hemiR = new THREE.Mesh(pool.icosa, secondaryMat);
    hemiR.scale.set(0.115, 0.145, 0.165);
    hemiR.position.set(0.075, 0.02, 0);
    const gantry = new THREE.Mesh(pool.torusMed, hallMat);
    gantry.scale.setScalar(0.31);
    const scanRing = new THREE.Mesh(pool.torusThin, primaryMat);
    scanRing.scale.setScalar(0.28);
    scanRing.rotation.x = Math.PI / 2;
    group.add(hemiL, hemiR, gantry, scanRing);
  } else if (archetype === 'periodic-crystal') {
    // Curved floating periodic element tile array + glowing highlight orbital
    const halo = new THREE.Mesh(pool.torusThin, hallMat);
    halo.scale.setScalar(0.32);
    halo.rotation.set(1.15, 0.2, 0);
    group.add(halo);
    for (let r = -1; r <= 1; r++) {
      for (let c = -1; c <= 1; c++) {
        const isCenter = r === 0 && c === 0;
        const tile = new THREE.Mesh(
          pool.unitBox,
          isCenter ? primaryMat : (r + c) % 2 === 0 ? secondaryMat : hallMat
        );
        tile.scale.set(0.1, 0.1, 0.028);
        tile.position.set(c * 0.13, r * 0.13, Math.abs(c) * -0.025 + (isCenter ? 0.04 : 0));
        group.add(tile);
      }
    }
  } else if (archetype === 'eye-tracker') {
    // Optical eye-tracking lens assembly with concentric iris rings & targeting brackets
    const outerIris = new THREE.Mesh(pool.torusMed, hallMat);
    outerIris.scale.setScalar(0.28);
    const midIris = new THREE.Mesh(pool.torusThin, secondaryMat);
    midIris.scale.setScalar(0.19);
    const pupil = new THREE.Mesh(pool.sphere14, primaryMat);
    pupil.scale.set(0.1, 0.1, 0.07);
    const lensGlass = new THREE.Mesh(pool.sphere14, pool.clearGlassMat);
    lensGlass.scale.set(0.16, 0.16, 0.06);
    lensGlass.position.z = 0.03;
    group.add(outerIris, midIris, pupil, lensGlass);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const tick = new THREE.Mesh(pool.unitBox, primaryMat);
      tick.scale.set(0.09, 0.024, 0.024);
      tick.position.set(Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0);
      tick.rotation.z = a;
      group.add(tick);
    }
  } else if (archetype === 'cipher-lock') {
    // Floating 3D cryptographic security padlock + rotating encryption ring
    const body = new THREE.Mesh(pool.unitBox, hallMat);
    body.scale.set(0.28, 0.24, 0.14);
    body.position.y = -0.06;
    const keyhole = new THREE.Mesh(pool.octa, primaryMat);
    keyhole.scale.setScalar(0.065);
    keyhole.position.set(0, -0.06, 0.075);
    const shackle = new THREE.Mesh(pool.torusMed, pool.silverTrimMat);
    shackle.scale.set(0.11, 0.13, 0.08);
    shackle.position.y = 0.12;
    const shieldRing = new THREE.Mesh(pool.torusThin, secondaryMat);
    shieldRing.scale.setScalar(0.32);
    shieldRing.rotation.x = Math.PI / 2.2;
    group.add(body, keyhole, shackle, shieldRing);
  } else if (archetype === 'magic-citadel') {
    // Floating stylized knowledge citadel with central spire & twin turrets
    const keep = new THREE.Mesh(pool.cyl16, hallMat);
    keep.scale.set(0.12, 0.28, 0.12);
    keep.position.y = -0.04;
    const spire = new THREE.Mesh(pool.cone16, primaryMat);
    spire.scale.set(0.13, 0.22, 0.13);
    spire.position.y = 0.2;
    const ring = new THREE.Mesh(pool.torusThin, secondaryMat);
    ring.scale.setScalar(0.3);
    ring.rotation.set(1.25, 0.25, 0);
    group.add(keep, spire, ring);
    for (const sx of [-0.18, 0.18]) {
      const turret = new THREE.Mesh(pool.cyl16, pool.silverTrimMat);
      turret.scale.set(0.055, 0.2, 0.055);
      turret.position.set(sx, -0.06, 0);
      const cap = new THREE.Mesh(pool.cone16, secondaryMat);
      cap.scale.set(0.065, 0.12, 0.065);
      cap.position.set(sx, 0.1, 0);
      group.add(turret, cap);
    }
  } else if (archetype === 'code-cube') {
    // Floating `< / >` coding bracket + glowing logic core cube
    const core = new THREE.Mesh(pool.octa, primaryMat);
    core.scale.setScalar(0.14);
    const frameRing = new THREE.Mesh(pool.torusThin, secondaryMat);
    frameRing.scale.setScalar(0.31);
    frameRing.rotation.x = Math.PI / 2.6;
    const slash = new THREE.Mesh(pool.unitBox, pool.satinBrassMat);
    slash.scale.set(0.032, 0.34, 0.032);
    slash.rotation.z = -0.32;
    group.add(core, frameRing, slash);
    for (const side of [-1, 1]) {
      const armTop = new THREE.Mesh(pool.unitBox, primaryMat);
      armTop.scale.set(0.16, 0.034, 0.036);
      armTop.position.set(side * 0.22, 0.06, 0);
      armTop.rotation.z = side * -0.62;
      const armBot = new THREE.Mesh(pool.unitBox, primaryMat);
      armBot.scale.set(0.16, 0.034, 0.036);
      armBot.position.set(side * 0.22, -0.06, 0);
      armBot.rotation.z = side * 0.62;
      group.add(armTop, armBot);
    }
  } else if (archetype === 'dna-helix') {
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const y = (t - 0.5) * 0.52;
      const a = t * Math.PI * 2.1;
      const x = Math.cos(a) * 0.14;
      const z = Math.sin(a) * 0.14;
      const n1 = new THREE.Mesh(pool.sphere14, primaryMat);
      n1.scale.setScalar(0.046);
      n1.position.set(x, y, z);
      const n2 = new THREE.Mesh(pool.sphere14, secondaryMat);
      n2.scale.setScalar(0.046);
      n2.position.set(-x, y, -z);
      const rung = new THREE.Mesh(pool.cyl16, hallMat);
      rung.scale.set(0.015, 0.26, 0.015);
      rung.position.set(0, y, 0);
      rung.rotation.z = Math.PI / 2;
      rung.rotation.y = -a;
      group.add(n1, n2, rung);
    }
  } else if (archetype === 'microscope-cell') {
    const membrane = new THREE.Mesh(pool.sphere14, pool.clearGlassMat);
    membrane.scale.set(0.26, 0.22, 0.26);
    const nucleus = new THREE.Mesh(pool.icosa, primaryMat);
    nucleus.scale.setScalar(0.11);
    const ring = new THREE.Mesh(pool.torusThin, hallMat);
    ring.scale.setScalar(0.31);
    ring.rotation.x = Math.PI / 2.2;
    group.add(membrane, nucleus, ring);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const org = new THREE.Mesh(pool.sphere14, secondaryMat);
      org.scale.setScalar(0.042);
      org.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.08, Math.sin(a) * 0.16);
      group.add(org);
    }
  } else if (archetype === 'nature-leaf') {
    const stem = new THREE.Mesh(pool.cyl16, pool.warmWoodMat);
    stem.scale.set(0.032, 0.34, 0.032);
    stem.position.y = -0.06;
    const leaf1 = new THREE.Mesh(pool.sphere14, primaryMat);
    leaf1.scale.set(0.18, 0.048, 0.11);
    leaf1.position.set(0.11, 0.08, 0);
    leaf1.rotation.z = 0.42;
    const leaf2 = new THREE.Mesh(pool.sphere14, secondaryMat);
    leaf2.scale.set(0.16, 0.045, 0.1);
    leaf2.position.set(-0.1, 0.14, 0.03);
    leaf2.rotation.z = -0.45;
    const crown = new THREE.Mesh(pool.icosa, primaryMat);
    crown.scale.setScalar(0.105);
    crown.position.set(0, 0.22, 0);
    const bioRing = new THREE.Mesh(pool.torusThin, hallMat);
    bioRing.scale.setScalar(0.27);
    bioRing.rotation.x = Math.PI / 2;
    bioRing.position.y = -0.15;
    group.add(stem, leaf1, leaf2, crown, bioRing);
  } else if (archetype === 'bird-wing') {
    const body = new THREE.Mesh(pool.cone16, primaryMat);
    body.scale.set(0.105, 0.32, 0.105);
    body.rotation.x = Math.PI / 2.6;
    const wingL = new THREE.Mesh(pool.unitBox, secondaryMat);
    wingL.scale.set(0.32, 0.03, 0.15);
    wingL.position.set(-0.18, 0.06, 0);
    wingL.rotation.set(0.12, 0.22, 0.36);
    const wingR = new THREE.Mesh(pool.unitBox, secondaryMat);
    wingR.scale.set(0.32, 0.03, 0.15);
    wingR.position.set(0.18, 0.06, 0);
    wingR.rotation.set(0.12, -0.22, -0.36);
    const crest = new THREE.Mesh(pool.octa, primaryMat);
    crest.scale.setScalar(0.075);
    crest.position.set(0, 0.14, 0.13);
    const windArc = new THREE.Mesh(pool.torusThin, hallMat);
    windArc.scale.setScalar(0.29);
    windArc.rotation.set(Math.PI / 2.3, 0.2, 0);
    windArc.position.y = -0.06;
    group.add(body, wingL, wingR, crest, windArc);
  } else if (archetype === 'nuclear-reactor') {
    // Glowing Cherenkov nuclear core chamber with 3 fuel rods & containment brass rings
    const vessel = new THREE.Mesh(pool.cyl24, pool.clearGlassMat);
    vessel.scale.set(0.2, 0.34, 0.2);
    const capTop = new THREE.Mesh(pool.torusThin, hallMat);
    capTop.scale.setScalar(0.24);
    capTop.rotation.x = Math.PI / 2;
    capTop.position.y = 0.16;
    const capBot = new THREE.Mesh(pool.torusThin, hallMat);
    capBot.scale.setScalar(0.24);
    capBot.rotation.x = Math.PI / 2;
    capBot.position.y = -0.16;
    const orbitRing = new THREE.Mesh(pool.torusThin, secondaryMat);
    orbitRing.scale.setScalar(0.32);
    orbitRing.rotation.set(0.95, 0.35, 0);
    group.add(vessel, capTop, capBot, orbitRing);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const rod = new THREE.Mesh(pool.cyl16, primaryMat);
      rod.scale.set(0.034, 0.38, 0.034);
      rod.position.set(Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075);
      group.add(rod);
    }
  } else if (archetype === 'solar-orrery') {
    // Precision brass astronomical orrery with glowing central sun + ringed planet + moon
    const sun = new THREE.Mesh(pool.sphere14, primaryMat);
    sun.scale.setScalar(0.145);
    const ecliptic = new THREE.Mesh(pool.torusThin, hallMat);
    ecliptic.scale.setScalar(0.32);
    ecliptic.rotation.set(1.22, 0.22, 0.18);
    const planet = new THREE.Mesh(pool.sphere14, secondaryMat);
    planet.scale.setScalar(0.072);
    planet.position.set(0.29, 0.06, 0.11);
    const planetRing = new THREE.Mesh(pool.torusThin, pool.whiteCeramicMat);
    planetRing.scale.setScalar(0.12);
    planetRing.position.copy(planet.position);
    planetRing.rotation.set(1.1, 0.3, 0);
    const moon = new THREE.Mesh(pool.sphere14, pool.silverTrimMat);
    moon.scale.setScalar(0.048);
    moon.position.set(-0.24, -0.08, -0.14);
    group.add(sun, ecliptic, planet, planetRing, moon);
  } else if (archetype === 'asteroid-probe') {
    // Faceted deep-space asteroid + golden NASA search radar dish & targeting ring
    const rock = new THREE.Mesh(pool.icosa, pool.slateMetalMat);
    rock.scale.set(0.16, 0.13, 0.15);
    rock.position.set(-0.08, 0.04, 0);
    rock.rotation.set(0.4, 0.8, 0.2);
    const dish = new THREE.Mesh(pool.cone16, hallMat);
    dish.scale.set(0.12, 0.09, 0.12);
    dish.position.set(0.16, -0.05, 0.06);
    dish.rotation.set(0, 0, 1.2);
    const scanRing = new THREE.Mesh(pool.torusThin, primaryMat);
    scanRing.scale.setScalar(0.28);
    scanRing.rotation.set(0.6, 0.9, 0);
    const beacon = new THREE.Mesh(pool.octa, secondaryMat);
    beacon.scale.setScalar(0.055);
    beacon.position.set(0.2, 0.16, 0);
    group.add(rock, dish, scanRing, beacon);
  } else if (archetype === 'rocket') {
    const hull = new THREE.Mesh(pool.cyl16, pool.whiteCeramicMat);
    hull.scale.set(0.095, 0.34, 0.095);
    const nose = new THREE.Mesh(pool.cone16, primaryMat);
    nose.scale.set(0.098, 0.18, 0.098);
    nose.position.y = 0.26;
    const flame = new THREE.Mesh(pool.cone16, secondaryMat);
    flame.scale.set(0.07, 0.13, 0.07);
    flame.rotation.x = Math.PI;
    flame.position.y = -0.22;
    group.add(hull, nose, flame);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const fin = new THREE.Mesh(pool.unitBox, primaryMat);
      fin.scale.set(0.025, 0.14, 0.11);
      fin.position.set(Math.sin(a) * 0.11, -0.1, Math.cos(a) * 0.11);
      fin.rotation.y = a;
      group.add(fin);
    }
    group.rotation.z = -0.18;
  } else if (archetype === 'atom') {
    const nucleus = new THREE.Mesh(pool.icosa, primaryMat);
    nucleus.scale.setScalar(0.115);
    group.add(nucleus);
    const tilts: Array<[number, number, number]> = [
      [0.9, 0.2, 0],
      [-0.85, 0.9, 0.4],
      [0.35, -0.95, 1.05],
    ];
    tilts.forEach(([rx, ry, rz], idx) => {
      const orbit = new THREE.Mesh(
        pool.torusThin,
        idx === 0 ? hallMat : idx === 1 ? primaryMat : secondaryMat
      );
      orbit.scale.setScalar(0.29);
      orbit.rotation.set(rx, ry, rz);
      group.add(orbit);
    });
  } else if (archetype === 'chemistry-flask') {
    const baseFlask = new THREE.Mesh(pool.cone16, pool.clearGlassMat);
    baseFlask.scale.set(0.21, 0.34, 0.21);
    baseFlask.position.y = -0.02;
    const liquid = new THREE.Mesh(pool.cone16, primaryMat);
    liquid.scale.set(0.175, 0.17, 0.175);
    liquid.position.y = -0.1;
    const neck = new THREE.Mesh(pool.cyl16, pool.clearGlassMat);
    neck.scale.set(0.055, 0.16, 0.055);
    neck.position.y = 0.2;
    const collar = new THREE.Mesh(pool.torusThin, hallMat);
    collar.scale.setScalar(0.08);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.26;
    const b1 = new THREE.Mesh(pool.sphere14, secondaryMat);
    b1.scale.setScalar(0.045);
    b1.position.set(0.04, 0.08, 0.03);
    const b2 = new THREE.Mesh(pool.sphere14, primaryMat);
    b2.scale.setScalar(0.036);
    b2.position.set(-0.04, 0.31, -0.02);
    group.add(baseFlask, liquid, neck, collar, b1, b2);
  } else if (archetype === 'crane-elevator') {
    // Articulated miniature industrial crane mast, boom arm & glowing hoist load
    const mast = new THREE.Mesh(pool.unitBox, hallMat);
    mast.scale.set(0.08, 0.44, 0.08);
    mast.position.set(-0.14, 0.0, 0);
    const boom = new THREE.Mesh(pool.unitBox, primaryMat);
    boom.scale.set(0.42, 0.055, 0.065);
    boom.position.set(0.04, 0.2, 0);
    boom.rotation.z = 0.12;
    const cable = new THREE.Mesh(pool.cyl16, pool.silverTrimMat);
    cable.scale.set(0.012, 0.22, 0.012);
    cable.position.set(0.18, 0.09, 0);
    const loadBlock = new THREE.Mesh(pool.unitBox, secondaryMat);
    loadBlock.scale.set(0.11, 0.1, 0.11);
    loadBlock.position.set(0.18, -0.04, 0);
    const basePlate = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    basePlate.scale.set(0.36, 0.045, 0.18);
    basePlate.position.set(-0.04, -0.22, 0);
    group.add(mast, boom, cable, loadBlock, basePlate);
  } else if (archetype === 'propeller-boat') {
    // Sleek 4-blade precision rotor fan / turbine craft with brass spinner hub
    const hub = new THREE.Mesh(pool.cyl16, pool.satinBrassMat);
    hub.scale.set(0.075, 0.12, 0.075);
    hub.rotation.x = Math.PI / 2;
    const shroud = new THREE.Mesh(pool.torusThin, hallMat);
    shroud.scale.setScalar(0.31);
    group.add(hub, shroud);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const blade = new THREE.Mesh(pool.unitBox, i % 2 === 0 ? primaryMat : secondaryMat);
      blade.scale.set(0.24, 0.075, 0.02);
      blade.position.set(Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0);
      blade.rotation.set(0.28, 0, a);
      group.add(blade);
    }
  } else if (archetype === 'smart-home') {
    const body = new THREE.Mesh(pool.unitBox, hallMat);
    body.scale.set(0.32, 0.24, 0.26);
    body.position.y = -0.06;
    const roof = new THREE.Mesh(pool.cone16, primaryMat);
    roof.scale.set(0.28, 0.18, 0.28);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.15;
    const winGlow = new THREE.Mesh(pool.unitBox, secondaryMat);
    winGlow.scale.set(0.18, 0.09, 0.27);
    winGlow.position.y = -0.04;
    const signalRing = new THREE.Mesh(pool.torusThin, primaryMat);
    signalRing.scale.setScalar(0.18);
    signalRing.rotation.x = Math.PI / 2;
    signalRing.position.y = 0.29;
    group.add(body, roof, winGlow, signalRing);
  } else if (archetype === 'gears-mech') {
    const g1 = new THREE.Mesh(pool.torusMed, primaryMat);
    g1.scale.setScalar(0.21);
    g1.position.set(-0.09, 0.04, 0);
    const hub1 = new THREE.Mesh(pool.cyl16, pool.satinBrassMat);
    hub1.scale.set(0.08, 0.06, 0.08);
    hub1.rotation.x = Math.PI / 2;
    hub1.position.copy(g1.position);

    const g2 = new THREE.Mesh(pool.torusMed, secondaryMat);
    g2.scale.setScalar(0.14);
    g2.position.set(0.17, -0.1, 0.02);
    const hub2 = new THREE.Mesh(pool.cyl16, hallMat);
    hub2.scale.set(0.06, 0.06, 0.06);
    hub2.rotation.x = Math.PI / 2;
    hub2.position.copy(g2.position);

    const frame = new THREE.Mesh(pool.unitBox, hallMat);
    frame.scale.set(0.42, 0.04, 0.12);
    frame.position.y = -0.22;
    group.add(g1, hub1, g2, hub2, frame);
  } else {
    // artisan-craft (Art & Design Hall): Warm walnut/brass frame + sculptural calligraphy knot + floating studio pigment orbs
    const knot = new THREE.Mesh(pool.torusKnot, primaryMat);
    knot.scale.setScalar(0.26);
    const brassRing = new THREE.Mesh(pool.torusThin, pool.satinBrassMat);
    brassRing.scale.setScalar(0.32);
    brassRing.rotation.set(0.35, 0.48, 0);
    const walnutHalo = new THREE.Mesh(pool.torusThin, pool.warmWoodMat);
    walnutHalo.scale.setScalar(0.35);
    walnutHalo.rotation.set(Math.PI / 2, 0, 0);
    walnutHalo.position.y = -0.18;
    const orb1 = new THREE.Mesh(pool.sphere14, secondaryMat);
    orb1.scale.setScalar(0.062);
    orb1.position.set(0.22, 0.16, 0.1);
    const orb2 = new THREE.Mesh(pool.sphere14, primaryMat);
    orb2.scale.setScalar(0.05);
    orb2.position.set(-0.22, -0.06, 0.12);
    group.add(knot, brassRing, walnutHalo, orb1, orb2);
  }

  return group;
}

/**
 * Builds one complete Project Booth combining:
 * 1) Hall architectural desk style (`category`)
 * 2) Per-project personal color palette (`primaryHex` & `secondaryHex`)
 * 3) Topic-matched procedural 3D showcase miniature
 * 4) Readable Persian CanvasTexture signboard
 * 5) Zero-PointLight proximity wake/sleep animation culling
 */
export function buildProjectBooth(
  slot: ProjectBoothSlot,
  pool: BoothAssetPool,
  maxAnisotropy: number
): ProjectBoothHandle {
  const { project } = slot;
  const category: ProjectCategory = project.category;

  const group = new THREE.Group();
  group.position.set(slot.localX, 0, slot.localZ);
  group.rotation.y = slot.localRotY;

  const primaryColor = parseHexColor(project.theme?.primaryHex, 0x38bdf8);
  const secondaryColor = parseHexColor(project.theme?.secondaryHex, 0x3b82f6);

  // Per-project emissive accent materials (lightweight, zero dynamic lights)
  const primaryAccentMat = pool.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: primaryColor,
      emissive: primaryColor,
      emissiveIntensity: 0.18,
      roughness: 0.24,
      metalness: 0.42,
    })
  );

  const secondaryAccentMat = pool.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: secondaryColor,
      emissive: secondaryColor,
      emissiveIntensity: 0.14,
      roughness: 0.28,
      metalness: 0.46,
    })
  );

  const auraMat = pool.trackMaterial(
    new THREE.MeshBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0,
      wireframe: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  // Showcase stage placement coordinates (varied subtly per hall architecture)
  let stageX = -0.34;
  let stageY = 1.44;
  let stageZ = 0.04;
  let glowRing: THREE.Mesh;
  let auraShell: THREE.Mesh;

  // =========================================================================
  // 6 DISTINCT ARCHITECTURAL DESK STYLES (Hall Style + Personal Project Theme)
  // =========================================================================
  if (category === 'ai') {
    // AI Hall: Futuristic glass console + holographic tapered pedestal + floating ring + vertical digital display
    const baseFoot = new THREE.Mesh(pool.cyl24, pool.darkMetalMat);
    baseFoot.scale.set(0.62, 0.1, 0.46);
    baseFoot.position.set(-0.24, 0.05, 0);

    const holoPedestal = new THREE.Mesh(pool.taperedCyl, pool.slateMetalMat);
    holoPedestal.scale.set(0.36, 0.86, 0.36);
    holoPedestal.position.set(-0.34, 0.48, 0.04);

    const glassDeskTop = new THREE.Mesh(pool.unitBox, pool.clearGlassMat);
    glassDeskTop.scale.set(1.92, 0.07, 0.96);
    glassDeskTop.position.set(0, 0.94, 0);

    const frontEdgeLight = new THREE.Mesh(pool.unitBox, primaryAccentMat);
    frontEdgeLight.scale.set(1.94, 0.036, 0.04);
    frontEdgeLight.position.set(0, 0.94, 0.48);

    const sidePillar = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    sidePillar.scale.set(0.18, 0.92, 0.56);
    sidePillar.position.set(0.68, 0.46, -0.06);

    // Tall vertical holographic digital screen on the right side
    const screenFrame = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    screenFrame.scale.set(0.84, 1.12, 0.07);
    screenFrame.position.set(0.5, 1.54, -0.22);
    screenFrame.rotation.y = -0.18;

    const screenBorder = new THREE.Mesh(pool.unitBox, secondaryAccentMat);
    screenBorder.scale.set(0.88, 1.16, 0.04);
    screenBorder.position.set(0.5, 1.54, -0.24);
    screenBorder.rotation.y = -0.18;

    const screenFoot = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    screenFoot.scale.set(0.28, 0.08, 0.08);
    screenFoot.position.set(0.5, 0.98, -0.23);
    screenFoot.rotation.y = -0.18;

    const signTex = createProjectSignboardTexture(project, pool, maxAnisotropy, true);
    const signMat = pool.trackMaterial(new THREE.MeshBasicMaterial({ map: signTex }));
    const signMesh = new THREE.Mesh(pool.signPlane, signMat);
    signMesh.scale.set(0.78, 1.04, 1);
    signMesh.position.set(0.5 - Math.sin(0.18) * 0.042, 1.54, -0.22 + Math.cos(0.18) * 0.042);
    signMesh.rotation.y = -0.18;

    // Floating holographic ring around showcase object
    glowRing = new THREE.Mesh(pool.torusThin, primaryAccentMat);
    glowRing.scale.setScalar(0.42);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(-0.36, 1.06, 0.04);

    auraShell = new THREE.Mesh(pool.cyl24, auraMat);
    auraShell.scale.set(0.38, 0.72, 0.38);
    auraShell.position.set(-0.36, 1.4, 0.04);

    stageX = -0.36;
    stageY = 1.46;
    stageZ = 0.04;

    group.add(
      baseFoot,
      holoPedestal,
      glassDeskTop,
      frontEdgeLight,
      sidePillar,
      screenFrame,
      screenBorder,
      screenFoot,
      signMesh,
      glowRing,
      auraShell
    );
  } else if (category === 'coding') {
    // Coding Hall: Modern dark metallic developer desk + crisp neon trim + wide code/matrix screen
    const topSlab = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    topSlab.scale.set(2.02, 0.09, 1.04);
    topSlab.position.set(0, 0.9, 0);

    const legL = new THREE.Mesh(pool.unitBox, pool.slateMetalMat);
    legL.scale.set(0.1, 0.88, 0.86);
    legL.position.set(-0.88, 0.44, 0);

    const legR = new THREE.Mesh(pool.unitBox, pool.slateMetalMat);
    legR.scale.set(0.1, 0.88, 0.86);
    legR.position.set(0.88, 0.44, 0);

    const modestyPanel = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    modestyPanel.scale.set(1.66, 0.54, 0.06);
    modestyPanel.position.set(0, 0.56, -0.36);

    const neonBarFront = new THREE.Mesh(pool.unitBox, primaryAccentMat);
    neonBarFront.scale.set(2.04, 0.036, 0.035);
    neonBarFront.position.set(0, 0.9, 0.525);

    const neonLegL = new THREE.Mesh(pool.unitBox, secondaryAccentMat);
    neonLegL.scale.set(0.035, 0.74, 0.035);
    neonLegL.position.set(-0.88, 0.45, 0.44);

    const neonLegR = new THREE.Mesh(pool.unitBox, secondaryAccentMat);
    neonLegR.scale.set(0.035, 0.74, 0.035);
    neonLegR.position.set(0.88, 0.45, 0.44);

    // Wide widescreen developer display mounted on clean rear riser (never intersects screen)
    const standBase = new THREE.Mesh(pool.unitBox, pool.silverTrimMat);
    standBase.scale.set(0.32, 0.026, 0.2);
    standBase.position.set(0.28, 0.958, -0.35);

    const standPost = new THREE.Mesh(pool.unitBox, pool.silverTrimMat);
    standPost.scale.set(0.11, 0.24, 0.048);
    standPost.position.set(0.28, 1.07, -0.355);

    const monitorHousing = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    monitorHousing.scale.set(1.24, 0.78, 0.07);
    monitorHousing.position.set(0.28, 1.56, -0.32);

    const monitorGlow = new THREE.Mesh(pool.unitBox, primaryAccentMat);
    monitorGlow.scale.set(1.28, 0.82, 0.03);
    monitorGlow.position.set(0.28, 1.56, -0.35);

    const signTex = createProjectSignboardTexture(project, pool, maxAnisotropy, false);
    const signMat = pool.trackMaterial(new THREE.MeshBasicMaterial({ map: signTex }));
    const signMesh = new THREE.Mesh(pool.signPlane, signMat);
    signMesh.scale.set(1.16, 0.72, 1);
    signMesh.position.set(0.28, 1.56, -0.28);

    glowRing = new THREE.Mesh(pool.torusThin, primaryAccentMat);
    glowRing.scale.setScalar(0.36);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(-0.56, 0.99, 0.08);

    auraShell = new THREE.Mesh(pool.cyl24, auraMat);
    auraShell.scale.set(0.32, 0.62, 0.32);
    auraShell.position.set(-0.56, 1.32, 0.08);

    stageX = -0.56;
    stageY = 1.38;
    stageZ = 0.08;

    group.add(
      topSlab,
      legL,
      legR,
      modestyPanel,
      neonBarFront,
      neonLegL,
      neonLegR,
      standBase,
      standPost,
      monitorHousing,
      monitorGlow,
      signMesh,
      glowRing,
      auraShell
    );
  } else if (category === 'medical-bio') {
    // Medical & Bio Hall: Clean white-glass lab vitrine desk + transparent specimen chamber
    const cabinet = new THREE.Mesh(pool.unitBox, pool.whiteCeramicMat);
    cabinet.scale.set(1.94, 0.88, 0.96);
    cabinet.position.set(0, 0.44, 0);

    const plinthBase = new THREE.Mesh(pool.unitBox, pool.silverTrimMat);
    plinthBase.scale.set(2.0, 0.1, 1.02);
    plinthBase.position.set(0, 0.05, 0);

    const accentStripe = new THREE.Mesh(pool.unitBox, primaryAccentMat);
    accentStripe.scale.set(1.96, 0.05, 0.04);
    accentStripe.position.set(0, 0.84, 0.48);

    // Transparent medical bio-vitrine glass cylinder enclosing the 3D specimen
    const vitrineCap = new THREE.Mesh(pool.cyl24, pool.whiteCeramicMat);
    vitrineCap.scale.set(0.42, 0.06, 0.42);
    vitrineCap.position.set(-0.46, 0.91, 0.04);

    const vitrineGlass = new THREE.Mesh(pool.cyl24, pool.clearGlassMat);
    vitrineGlass.scale.set(0.38, 0.84, 0.38);
    vitrineGlass.position.set(-0.46, 1.34, 0.04);

    const vitrineTopRing = new THREE.Mesh(pool.torusThin, secondaryAccentMat);
    vitrineTopRing.scale.setScalar(0.39);
    vitrineTopRing.rotation.x = Math.PI / 2;
    vitrineTopRing.position.set(-0.46, 1.76, 0.04);

    // Clean clinical signboard panel on right side (pillar terminates cleanly under frame)
    const boardCollar = new THREE.Mesh(pool.cyl16, pool.silverTrimMat);
    boardCollar.scale.set(0.11, 0.028, 0.11);
    boardCollar.position.set(0.38, 0.894, -0.22);

    const boardStand = new THREE.Mesh(pool.cyl16, pool.silverTrimMat);
    boardStand.scale.set(0.036, 0.23, 0.036);
    boardStand.position.set(0.38, 0.995, -0.22);

    const boardFrame = new THREE.Mesh(pool.unitBox, pool.whiteCeramicMat);
    boardFrame.scale.set(1.16, 0.76, 0.06);
    boardFrame.position.set(0.38, 1.48, -0.2);

    const signTex = createProjectSignboardTexture(project, pool, maxAnisotropy, false);
    const signMat = pool.trackMaterial(new THREE.MeshBasicMaterial({ map: signTex }));
    const signMesh = new THREE.Mesh(pool.signPlane, signMat);
    signMesh.scale.set(1.08, 0.68, 1);
    signMesh.position.set(0.38, 1.48, -0.166);

    glowRing = new THREE.Mesh(pool.torusThin, primaryAccentMat);
    glowRing.scale.setScalar(0.41);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(-0.46, 0.95, 0.04);

    auraShell = new THREE.Mesh(pool.cyl24, auraMat);
    auraShell.scale.set(0.34, 0.74, 0.34);
    auraShell.position.set(-0.46, 1.34, 0.04);

    stageX = -0.46;
    stageY = 1.36;
    stageZ = 0.04;

    group.add(
      cabinet,
      plinthBase,
      accentStripe,
      vitrineCap,
      vitrineGlass,
      vitrineTopRing,
      boardCollar,
      boardStand,
      boardFrame,
      signMesh,
      glowRing,
      auraShell
    );
  } else if (category === 'engineering') {
    // Engineering Hall: Industrial heavy steel workbench + linear workshop bar + rugged display mast
    const benchTop = new THREE.Mesh(pool.unitBox, pool.slateMetalMat);
    benchTop.scale.set(2.04, 0.12, 1.06);
    benchTop.position.set(0, 0.88, 0);

    const lowerShelf = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    lowerShelf.scale.set(1.86, 0.06, 0.86);
    lowerShelf.position.set(0, 0.26, 0);

    // 4 heavy industrial corner posts
    for (const sx of [-0.92, 0.92]) {
      for (const sz of [-0.44, 0.44]) {
        const post = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
        post.scale.set(0.11, 0.86, 0.11);
        post.position.set(sx, 0.43, sz);
        group.add(post);
      }
    }

    // Crisp linear accent light bar along bench edge & overhead gantry beam
    const frontAccent = new THREE.Mesh(pool.unitBox, primaryAccentMat);
    frontAccent.scale.set(1.94, 0.048, 0.04);
    frontAccent.position.set(0, 0.88, 0.54);

    const mastL = new THREE.Mesh(pool.unitBox, pool.silverTrimMat);
    mastL.scale.set(0.06, 1.02, 0.06);
    mastL.position.set(-0.88, 1.42, -0.42);
    const mastR = new THREE.Mesh(pool.unitBox, pool.silverTrimMat);
    mastR.scale.set(0.06, 1.02, 0.06);
    mastR.position.set(0.88, 1.42, -0.42);
    const topBeam = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    topBeam.scale.set(1.88, 0.08, 0.1);
    topBeam.position.set(0, 1.94, -0.42);
    const topLightStrip = new THREE.Mesh(pool.unitBox, secondaryAccentMat);
    topLightStrip.scale.set(1.74, 0.032, 0.04);
    topLightStrip.position.set(0, 1.89, -0.37);

    // Industrial specification signboard mounted on rear gantry strut
    const gantryCrossbar = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    gantryCrossbar.scale.set(1.76, 0.05, 0.05);
    gantryCrossbar.position.set(0, 1.46, -0.41);

    const signBacking = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    signBacking.scale.set(1.18, 0.74, 0.06);
    signBacking.position.set(0.28, 1.46, -0.34);

    const signTex = createProjectSignboardTexture(project, pool, maxAnisotropy, false);
    const signMat = pool.trackMaterial(new THREE.MeshBasicMaterial({ map: signTex }));
    const signMesh = new THREE.Mesh(pool.signPlane, signMat);
    signMesh.scale.set(1.12, 0.68, 1);
    signMesh.position.set(0.28, 1.46, -0.305);

    const stagePlate = new THREE.Mesh(pool.cyl16, pool.darkMetalMat);
    stagePlate.scale.set(0.4, 0.07, 0.4);
    stagePlate.position.set(-0.52, 0.97, 0.06);

    glowRing = new THREE.Mesh(pool.torusThin, primaryAccentMat);
    glowRing.scale.setScalar(0.39);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(-0.52, 1.02, 0.06);

    auraShell = new THREE.Mesh(pool.cyl24, auraMat);
    auraShell.scale.set(0.34, 0.65, 0.34);
    auraShell.position.set(-0.52, 1.36, 0.06);

    stageX = -0.52;
    stageY = 1.4;
    stageZ = 0.06;

    group.add(
      benchTop,
      lowerShelf,
      frontAccent,
      mastL,
      mastR,
      topBeam,
      topLightStrip,
      gantryCrossbar,
      signBacking,
      signMesh,
      stagePlate,
      glowRing,
      auraShell
    );
  } else if (category === 'science-research') {
    // Science & Research Hall: Museum/astronomical stepped stone plinth + brass rings + scientific data board
    const lowerStep = new THREE.Mesh(pool.unitBox, pool.creamStoneMat);
    lowerStep.scale.set(2.0, 0.16, 1.02);
    lowerStep.position.set(0, 0.08, 0);

    const mainPlinth = new THREE.Mesh(pool.unitBox, pool.creamStoneMat);
    mainPlinth.scale.set(1.86, 0.78, 0.9);
    mainPlinth.position.set(0, 0.54, 0);

    const brassBelt = new THREE.Mesh(pool.unitBox, pool.satinBrassMat);
    brassBelt.scale.set(1.9, 0.04, 0.94);
    brassBelt.position.set(0, 0.93, 0);

    const themeInlay = new THREE.Mesh(pool.unitBox, primaryAccentMat);
    themeInlay.scale.set(1.88, 0.036, 0.04);
    themeInlay.position.set(0, 0.56, 0.455);

    // Circular astronomical/lab turntable deck on left
    const astroDeck = new THREE.Mesh(pool.cyl24, pool.darkMetalMat);
    astroDeck.scale.set(0.42, 0.08, 0.42);
    astroDeck.position.set(-0.46, 0.98, 0.04);

    // Scientific display panel on right (brass pillar sockets cleanly beneath frame, never clips text)
    const panelCollar = new THREE.Mesh(pool.cyl16, pool.satinBrassMat);
    panelCollar.scale.set(0.11, 0.028, 0.11);
    panelCollar.position.set(0.36, 0.964, -0.22);

    const panelPillar = new THREE.Mesh(pool.cyl16, pool.satinBrassMat);
    panelPillar.scale.set(0.036, 0.19, 0.036);
    panelPillar.position.set(0.36, 1.045, -0.22);

    const panelFrame = new THREE.Mesh(pool.unitBox, pool.darkMetalMat);
    panelFrame.scale.set(1.18, 0.76, 0.06);
    panelFrame.position.set(0.36, 1.5, -0.2);

    const panelTrim = new THREE.Mesh(pool.unitBox, secondaryAccentMat);
    panelTrim.scale.set(1.22, 0.8, 0.03);
    panelTrim.position.set(0.36, 1.5, -0.225);

    const signTex = createProjectSignboardTexture(project, pool, maxAnisotropy, false);
    const signMat = pool.trackMaterial(new THREE.MeshBasicMaterial({ map: signTex }));
    const signMesh = new THREE.Mesh(pool.signPlane, signMat);
    signMesh.scale.set(1.1, 0.68, 1);
    signMesh.position.set(0.36, 1.5, -0.166);

    glowRing = new THREE.Mesh(pool.torusThin, primaryAccentMat);
    glowRing.scale.setScalar(0.41);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(-0.46, 1.04, 0.04);

    auraShell = new THREE.Mesh(pool.cyl24, auraMat);
    auraShell.scale.set(0.35, 0.68, 0.35);
    auraShell.position.set(-0.46, 1.38, 0.04);

    stageX = -0.46;
    stageY = 1.42;
    stageZ = 0.04;

    group.add(
      lowerStep,
      mainPlinth,
      brassBelt,
      themeInlay,
      astroDeck,
      panelCollar,
      panelPillar,
      panelFrame,
      panelTrim,
      signMesh,
      glowRing,
      auraShell
    );
  } else {
    // Art & Design Hall: Warm walnut & satin brass gallery console + artistic showcase frame
    const woodTop = new THREE.Mesh(pool.unitBox, pool.warmWoodMat);
    woodTop.scale.set(2.02, 0.1, 1.0);
    woodTop.position.set(0, 0.88, 0);

    const galleryPedestal = new THREE.Mesh(pool.unitBox, pool.creamStoneMat);
    galleryPedestal.scale.set(0.76, 0.84, 0.76);
    galleryPedestal.position.set(-0.46, 0.42, 0.02);

    const brassFrameR = new THREE.Mesh(pool.unitBox, pool.satinBrassMat);
    brassFrameR.scale.set(0.06, 0.84, 0.78);
    brassFrameR.position.set(0.88, 0.42, 0);

    const brassCross = new THREE.Mesh(pool.unitBox, pool.satinBrassMat);
    brassCross.scale.set(0.95, 0.045, 0.045);
    brassCross.position.set(0.4, 0.24, 0);

    const warmTrim = new THREE.Mesh(pool.unitBox, primaryAccentMat);
    warmTrim.scale.set(2.04, 0.036, 0.04);
    warmTrim.position.set(0, 0.88, 0.51);

    // Gallery easel display frame for the artwork signboard (post sits neatly underneath frame)
    const artFrameOuter = new THREE.Mesh(pool.unitBox, pool.satinBrassMat);
    artFrameOuter.scale.set(1.18, 0.8, 0.06);
    artFrameOuter.position.set(0.38, 1.48, -0.2);

    const artFrameInner = new THREE.Mesh(pool.unitBox, pool.warmWoodMat);
    artFrameInner.scale.set(1.12, 0.74, 0.07);
    artFrameInner.position.set(0.38, 1.48, -0.2);

    const easelCollar = new THREE.Mesh(pool.cyl16, pool.satinBrassMat);
    easelCollar.scale.set(0.1, 0.026, 0.1);
    easelCollar.position.set(0.38, 0.943, -0.22);

    const easelPost = new THREE.Mesh(pool.cyl16, pool.satinBrassMat);
    easelPost.scale.set(0.034, 0.18, 0.034);
    easelPost.position.set(0.38, 1.015, -0.22);

    const signTex = createProjectSignboardTexture(project, pool, maxAnisotropy, false);
    const signMat = pool.trackMaterial(new THREE.MeshBasicMaterial({ map: signTex }));
    const signMesh = new THREE.Mesh(pool.signPlane, signMat);
    signMesh.scale.set(1.06, 0.68, 1);
    signMesh.position.set(0.38, 1.48, -0.16);

    glowRing = new THREE.Mesh(pool.torusThin, primaryAccentMat);
    glowRing.scale.setScalar(0.39);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(-0.46, 0.96, 0.02);

    auraShell = new THREE.Mesh(pool.cyl24, auraMat);
    auraShell.scale.set(0.34, 0.66, 0.34);
    auraShell.position.set(-0.46, 1.32, 0.02);

    stageX = -0.46;
    stageY = 1.38;
    stageZ = 0.02;

    group.add(
      woodTop,
      galleryPedestal,
      brassFrameR,
      brassCross,
      warmTrim,
      artFrameOuter,
      artFrameInner,
      easelCollar,
      easelPost,
      signMesh,
      glowRing,
      auraShell
    );
  }

  auraShell.visible = false;

  // Procedural 3D Showcase Miniature
  const showcaseObj = buildProjectShowcaseObject(
    project,
    pool,
    primaryAccentMat,
    secondaryAccentMat
  );
  showcaseObj.position.set(stageX, stageY, stageZ);
  group.add(showcaseObj);

  // Invisible raycast hitbox covering entire booth for effortless clicking
  const hitbox = new THREE.Mesh(pool.unitBox, pool.hitboxMat);
  hitbox.scale.set(2.14, 2.05, 1.24);
  hitbox.position.set(0, 1.02, 0);
  hitbox.userData.projectId = project.id;
  hitbox.userData.projectTitle = project.title;
  hitbox.userData.projectAccentHex = project.theme?.primaryHex || '#38bdf8';
  group.add(hitbox);

  const worldPos = new THREE.Vector3();
  const phase = (slot.indexInHall * 1.17) % (Math.PI * 2);
  const baseRingScale = glowRing.scale.x;

  const handle: ProjectBoothHandle = {
    project,
    roomId: slot.roomId,
    group,
    hitbox,
    worldPos,
    wakeFactor: 0,
    update(dt, elapsed, playerX, playerZ, activeWingId, optimizedMode) {
      if (!group.visible) {
        if (handle.wakeFactor > 0) {
          handle.wakeFactor = 0;
          auraShell.visible = false;
        }
        return;
      }

      const inSameHall = activeWingId === slot.roomId;
      const dx = playerX - handle.worldPos.x;
      const dz = playerZ - handle.worldPos.z;
      const distSq = dx * dx + dz * dz;

      if (optimizedMode && distSq > 6.5 * 6.5) {
        if (handle.wakeFactor > 0) {
          handle.wakeFactor = 0;
          showcaseObj.position.y = stageY;
          showcaseObj.scale.setScalar(0.95);
          primaryAccentMat.emissiveIntensity = 0.16;
          secondaryAccentMat.emissiveIntensity = 0.12;
          glowRing.scale.setScalar(baseRingScale * 0.95);
          auraShell.visible = false;
          auraMat.opacity = 0;
        }
        return;
      }

      const step = stepProximityActivation(distSq, inSameHall, handle.wakeFactor, dt);

      // Strict animation culling: completely paused when sleeping
      if (!step.shouldAnimate && handle.wakeFactor === 0) {
        return;
      }

      handle.wakeFactor = step.factor;
      const f = step.factor;

      // Smooth float + gentle spin only while awake
      if (f > 0.005) {
        const hoverAmp = optimizedMode ? 0.03 : 0.065;
        const spinRate = optimizedMode ? 0.45 : 0.92;
        showcaseObj.position.y =
          stageY + f * 0.07 + Math.sin(elapsed * 2.1 + phase) * hoverAmp * f;
        showcaseObj.rotation.y += dt * spinRate * f;
        showcaseObj.scale.setScalar(0.95 + f * 0.08);
      } else {
        showcaseObj.position.y = stageY;
        showcaseObj.scale.setScalar(0.95);
      }

      // Emissive illumination & holographic ring wake transition (zero dynamic lights!)
      primaryAccentMat.emissiveIntensity = 0.16 + f * 1.15;
      secondaryAccentMat.emissiveIntensity = 0.12 + f * 0.85;

      const ringPulse = f > 0.01 ? 1 + Math.sin(elapsed * 3.0 + phase) * 0.03 * f : 1;
      glowRing.scale.setScalar(baseRingScale * (0.95 + f * 0.1 * ringPulse));

      if (f > 0.02 && !optimizedMode) {
        auraShell.visible = true;
        auraMat.opacity = f * 0.14;
      } else {
        auraShell.visible = false;
        auraMat.opacity = 0;
      }
    },
  };

  return handle;
}
