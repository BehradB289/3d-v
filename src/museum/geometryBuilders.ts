import * as THREE from 'three';
import { EYE_HEIGHT, HeroType, SEAT_EYE_HEIGHT } from './constants';

export interface AnimatedItem {
  obj: THREE.Object3D;
  type: 'spin' | 'spinY';
  speed?: number;
  speedX?: number;
  speedY?: number;
}

export interface BenchRecord {
  group: THREE.Group;
  label: string;
  getWorldSeatData: () => {
    seatWorld: THREE.Vector3;
    standWorld: THREE.Vector3;
    facingYaw: number;
  };
}

export interface LanternHandle {
  bulbMat: THREE.MeshStandardMaterial;
  pointLight?: THREE.PointLight;
}

const AUTUMN_LEAF_PALETTE = [
  0xd97706, // warm amber
  0xc2591a, // burnt sienna
  0xe3a02c, // golden honey
  0xa43f1c, // deep russet
  0xb96827, // warm copper
  0x8f5626, // bronze oak
];

export function buildAutumnPlaneTree(scale = 1.0, seed = 0): THREE.Group {
  const g = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x574233,
    roughness: 0.92,
    metalness: 0.02,
  });

  // 1. Tapered Main Trunk + Subtle Root Flare (Grounded at y = 0)
  const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.55, 10), barkMat);
  rootFlare.position.y = 0.275;
  rootFlare.castShadow = true;

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.25, 2.3, 10), barkMat);
  trunk.position.y = 1.4;
  trunk.castShadow = true;
  g.add(rootFlare, trunk);

  // 2. Three Splayed Primary Branches
  const branchAngles = [0.2 + seed * 0.6, 2.3 + seed * 0.6, 4.4 + seed * 0.6];
  branchAngles.forEach((ang, idx) => {
    const bLen = 1.35 + (idx % 2) * 0.25;
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, bLen, 8), barkMat);
    branch.position.set(Math.cos(ang) * 0.36, 2.55 + idx * 0.12, Math.sin(ang) * 0.36);
    branch.rotation.z = -Math.cos(ang) * 0.48;
    branch.rotation.x = Math.sin(ang) * 0.48;
    branch.castShadow = true;
    g.add(branch);
  });

  // 3. Layered Multi-Toned Autumn Canopy Clusters (Soft Painterly Silhouette)
  const canopyOffsets: Array<[number, number, number, number, number]> = [
    [0, 4.15, 0, 1.38, 0],
    [0.92, 3.62, 0.42, 1.05, 1],
    [-0.88, 3.55, 0.48, 1.02, 2],
    [0.32, 3.45, -0.95, 1.08, 3],
    [-0.45, 3.85, -0.58, 0.96, 4],
    [0.12, 4.72, 0.16, 0.88, 5],
  ];

  canopyOffsets.forEach(([cx, cy, cz, rad, ci]) => {
    const color = AUTUMN_LEAF_PALETTE[(seed + ci) % AUTUMN_LEAF_PALETTE.length];
    const leafMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.88,
      metalness: 0.02,
    });
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), leafMat);
    puff.scale.set(1.12, 0.78 + ((seed + ci) % 3) * 0.08, 1.08);
    puff.position.set(cx, cy, cz);
    puff.rotation.set(ci * 0.5, seed + ci * 0.8, ci * 0.3);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  });

  g.scale.setScalar(scale);
  return g;
}

export function buildAutumnCypress(scale = 1.0, seed = 0): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.19, 1.35, 10),
    new THREE.MeshStandardMaterial({ color: 0x4f3a2c, roughness: 0.92 })
  );
  trunk.position.y = 0.675;
  trunk.castShadow = true;

  // Shiraz autumn cypress: warm bronze-olive & cedar-amber layered tiers
  const palettes = [
    [0x5f6336, 0x7c6f33, 0x9c6b2d],
    [0x665e33, 0x8f662d, 0xb56926],
    [0x565c36, 0x786531, 0x9b5a25],
  ];
  const pal = palettes[seed % palettes.length];
  const mat1 = new THREE.MeshStandardMaterial({ color: pal[0], roughness: 0.88 });
  const mat2 = new THREE.MeshStandardMaterial({ color: pal[1], roughness: 0.86 });
  const mat3 = new THREE.MeshStandardMaterial({ color: pal[2], roughness: 0.85 });

  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.75, 12), mat1);
  c1.position.y = 2.38;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.76, 2.45, 12), mat2);
  c2.position.y = 3.68;
  c2.castShadow = true;
  const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.95, 12), mat3);
  c3.position.y = 4.82;
  c3.castShadow = true;

  g.add(trunk, c1, c2, c3);
  g.scale.setScalar(scale);
  return g;
}

export function buildPathwayLantern(withLight = false): {
  group: THREE.Group;
  handle: LanternHandle;
} {
  const group = new THREE.Group();

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x2c2623,
    roughness: 0.42,
    metalness: 0.72,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x6b6259,
    roughness: 0.78,
    metalness: 0.06,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.2,
    roughness: 0.25,
    metalness: 0.05,
  });

  // Base stone plinth (grounded at y = 0)
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.42), plinthMat);
  base.position.y = 0.12;

  // Slender bronze post
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.75, 12), bronzeMat);
  post.position.y = 1.1;
  post.castShadow = true;

  // Lantern housing collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.12, 8), bronzeMat);
  collar.position.y = 2.02;

  // Warm frosted lantern glass core
  const glassCore = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 8), bulbMat);
  glassCore.position.y = 2.24;

  // Sloped rain-shielding bronze cap
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.18, 8), bronzeMat);
  cap.position.y = 2.49;

  group.add(base, post, collar, glassCore, cap);

  let pointLight: THREE.PointLight | undefined;
  if (withLight) {
    pointLight = new THREE.PointLight(0xffcf8b, 0.0, 14, 1.7);
    pointLight.position.set(0, 2.25, 0);
    group.add(pointLight);
  }

  return { group, handle: { bulbMat, pointLight } };
}

export function createAutumnLeafGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.14);
  shape.bezierCurveTo(0.09, -0.07, 0.13, 0.02, 0.06, 0.09);
  shape.bezierCurveTo(0.03, 0.12, 0.01, 0.15, 0, 0.17);
  shape.bezierCurveTo(-0.01, 0.15, -0.03, 0.12, -0.06, 0.09);
  shape.bezierCurveTo(-0.13, 0.02, -0.09, -0.07, 0, -0.14);
  return new THREE.ShapeGeometry(shape, 5);
}

export function buildFallenLeafCarpet(
  centerZones: Array<{ x: number; z: number; minR: number; maxR: number; count: number }>
): THREE.InstancedMesh {
  const totalCount = centerZones.reduce((acc, z) => acc + z.count, 0);

  // Organic curved autumn leaf silhouette lying gently on the damp stone
  const leafGeo = createAutumnLeafGeometry();
  leafGeo.rotateX(-Math.PI / 2);

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const mesh = new THREE.InstancedMesh(leafGeo, leafMat, totalCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  let idx = 0;
  let rng = 1337;
  const nextRand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng - 1) / 2147483646;
  };

  for (const zone of centerZones) {
    for (let i = 0; i < zone.count; i++) {
      const a = nextRand() * Math.PI * 2;
      const r = zone.minR + Math.sqrt(nextRand()) * (zone.maxR - zone.minR);
      const lx = zone.x + Math.cos(a) * r;
      const lz = zone.z + Math.sin(a) * r;

      dummy.position.set(lx, 0.018 + nextRand() * 0.008, lz);
      dummy.rotation.set(
        (nextRand() - 0.5) * 0.18,
        nextRand() * Math.PI * 2,
        (nextRand() - 0.5) * 0.18
      );
      const s = 0.72 + nextRand() * 0.7;
      dummy.scale.set(s, 1, s * (0.85 + nextRand() * 0.3));
      dummy.updateMatrix();

      mesh.setMatrixAt(idx, dummy.matrix);
      color.setHex(AUTUMN_LEAF_PALETTE[idx % AUTUMN_LEAF_PALETTE.length]);
      color.offsetHSL((nextRand() - 0.5) * 0.03, (nextRand() - 0.5) * 0.08, (nextRand() - 0.5) * 0.06);
      mesh.setColorAt(idx, color);
      idx++;
    }
  }

  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

export function buildWetRainPuddles(
  puddles: Array<{ x: number; z: number; rx: number; rz: number; rot: number }>
): THREE.Group {
  const g = new THREE.Group();
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x7a8592,
    roughness: 0.07,
    metalness: 0.55,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const baseGeo = new THREE.CircleGeometry(1, 20);
  baseGeo.rotateX(-Math.PI / 2);

  for (const p of puddles) {
    const m = new THREE.Mesh(baseGeo, puddleMat);
    m.position.set(p.x, 0.012, p.z);
    m.scale.set(p.rx, 1, p.rz);
    m.rotation.y = p.rot;
    g.add(m);
  }
  return g;
}

export function createInteractiveBench(
  parent: THREE.Object3D,
  localPos: THREE.Vector3,
  localRotY: number,
  label: string,
  interactiveBenches: BenchRecord[],
  benchHitboxes: THREE.Object3D[]
): BenchRecord {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5438, roughness: 0.5, metalness: 0.05 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x333942, roughness: 0.78, metalness: 0.04 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.35, metalness: 0.68 });

  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 0.78), woodMat);
  seatBase.position.y = 0.44;
  seatBase.castShadow = true;
  seatBase.receiveShadow = true;

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.09, 0.68), cushionMat);
  cushion.position.y = 0.54;
  cushion.castShadow = true;

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.62), legMat);
  legL.position.set(-0.96, 0.21, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.62), legMat);
  legR.position.set(0.96, 0.21, 0);

  const brassTrim = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.03, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xc9a342, metalness: 0.75, roughness: 0.28 })
  );
  brassTrim.position.set(0, 0.44, 0.4);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.9, 1.05),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.y = 0.48;

  g.add(seatBase, cushion, legL, legR, brassTrim, hitbox);
  g.position.copy(localPos);
  g.rotation.y = localRotY;
  parent.add(g);

  const benchRecord: BenchRecord = {
    group: g,
    label: label || 'نیمکت موزه',
    getWorldSeatData: () => {
      g.updateWorldMatrix(true, false);
      const seatWorld = g.localToWorld(new THREE.Vector3(0, SEAT_EYE_HEIGHT, 0.05));
      const frontWorld = g.localToWorld(new THREE.Vector3(0, 0, 1.25));
      const standWorld = g.localToWorld(new THREE.Vector3(0, EYE_HEIGHT, 1.25));
      const fx = frontWorld.x - seatWorld.x;
      const fz = frontWorld.z - seatWorld.z;
      const facingYaw = Math.atan2(-fx, -fz);
      return { seatWorld, standWorld, facingYaw };
    },
  };

  hitbox.userData.benchRecord = benchRecord;
  interactiveBenches.push(benchRecord);
  benchHitboxes.push(hitbox);
  return benchRecord;
}

export function buildHeroSculpture(
  type: HeroType,
  accentNum: number,
  animatedObjects: AnimatedItem[]
): THREE.Group {
  const g = new THREE.Group();
  const matAccent = new THREE.MeshStandardMaterial({
    color: accentNum,
    metalness: 0.48,
    roughness: 0.24,
    emissive: accentNum,
    emissiveIntensity: 0.28,
  });
  const matGold = new THREE.MeshStandardMaterial({
    color: 0xd4a438,
    metalness: 0.84,
    roughness: 0.2,
  });
  const matWhite = new THREE.MeshStandardMaterial({
    color: 0xf6f3ee,
    metalness: 0.16,
    roughness: 0.26,
  });
  const matSteel = new THREE.MeshStandardMaterial({
    color: 0x3b4759,
    metalness: 0.78,
    roughness: 0.26,
  });
  const matGlass = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.12,
    depthWrite: false,
  });

  if (type === 'medicalBio') {
    // Pearl & Emerald Bio-Gallery: Twin DNA Helix + Translucent Bio-Chamber + Floating Emerald Medical Cross Crown
    const helixGroup = new THREE.Group();
    const emeraldGlow = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.36,
      roughness: 0.22,
      metalness: 0.35,
    });

    for (let i = 0; i < 16; i++) {
      const y = 0.24 + i * 0.16;
      const a = i * 0.54;
      const r = 0.54;
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), matAccent);
      s1.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), matGold);
      s2.position.set(-Math.cos(a) * r, y, -Math.sin(a) * r);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, r * 2, 8), matWhite);
      bar.position.set(0, y, 0);
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = -a;
      helixGroup.add(s1, s2, bar);
    }

    // Translucent specimen halo rings & orbiting bio-cells
    const bioHaloLow = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.03, 12, 48), matGold);
    bioHaloLow.rotation.x = Math.PI / 2;
    bioHaloLow.position.y = 0.72;
    const bioHaloHigh = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.03, 12, 48), emeraldGlow);
    bioHaloHigh.rotation.x = Math.PI / 2;
    bioHaloHigh.position.y = 2.38;

    const bioChamber = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 2.25, 24, 1, true), matGlass);
    bioChamber.position.y = 1.54;

    // Floating 3D Medical Emblem Cross at apex
    const crossGroup = new THREE.Group();
    crossGroup.position.y = 3.12;
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.14), emeraldGlow);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.14), emeraldGlow);
    const crossHalo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.024, 10, 32), matGold);
    crossGroup.add(crossV, crossH, crossHalo);

    g.add(helixGroup, bioHaloLow, bioHaloHigh, bioChamber, crossGroup);
    animatedObjects.push({ obj: helixGroup, type: 'spinY', speed: 0.42 });
    animatedObjects.push({ obj: crossGroup, type: 'spinY', speed: -0.65 });
  } else if (type === 'ai') {
    // AI Future Cyan Pavilion: Floating Quantum Neural Cortex + 6 Synaptic Satellites + Telemetry Gimbals
    const cyanCoreMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.55,
      roughness: 0.16,
      metalness: 0.45,
    });
    const latticeMat = new THREE.MeshStandardMaterial({
      color: accentNum,
      wireframe: true,
      emissive: accentNum,
      emissiveIntensity: 0.5,
    });

    const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), cyanCoreMat);
    innerCore.position.y = 1.68;
    const cortex = new THREE.Mesh(new THREE.IcosahedronGeometry(0.82, 1), latticeMat);
    cortex.position.y = 1.68;

    const synapseGroup = new THREE.Group();
    synapseGroup.position.y = 1.68;
    const dirs: Array<[number, number, number]> = [
      [1.18, 0.32, 0],
      [-1.18, -0.32, 0],
      [0, 0.35, 1.18],
      [0, -0.35, -1.18],
      [0.72, 0.92, 0.65],
      [-0.72, -0.88, -0.65],
    ];
    dirs.forEach(([nx, ny, nz], idx) => {
      const node = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        idx % 2 === 0 ? cyanCoreMat : matWhite
      );
      node.position.set(nx, ny, nz);
      const len = Math.hypot(nx, ny, nz);
      const link = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, len, 6), matSteel);
      link.position.set(nx / 2, ny / 2, nz / 2);
      link.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(nx, ny, nz).normalize()
      );
      synapseGroup.add(node, link);
    });

    const orbit1 = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.032, 12, 48), matWhite);
    orbit1.position.y = 1.68;
    orbit1.rotation.set(Math.PI / 3, 0.2, 0);
    const orbit2 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.028, 12, 48), cyanCoreMat);
    orbit2.position.y = 1.68;
    orbit2.rotation.set(-Math.PI / 4, Math.PI / 3, 0);

    g.add(innerCore, cortex, synapseGroup, orbit1, orbit2);
    animatedObjects.push({ obj: cortex, type: 'spin', speedX: 0.25, speedY: 0.48 });
    animatedObjects.push({ obj: synapseGroup, type: 'spinY', speed: -0.34 });
    animatedObjects.push({ obj: orbit1, type: 'spin', speedX: -0.32, speedY: 0.22 });
    animatedObjects.push({ obj: orbit2, type: 'spin', speedX: 0.28, speedY: -0.35 });
  } else if (type === 'coding') {
    // Coding Minimalist Graphite Gallery: Floating 3D `< / >` Code Syntax Monolith + Orbiting Binary Voxels
    const indigoGlow = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      emissive: accentNum,
      emissiveIntensity: 0.52,
      roughness: 0.2,
      metalness: 0.5,
    });
    const syntaxGroup = new THREE.Group();
    syntaxGroup.position.y = 1.68;

    // Left `<` bracket (two beveled metallic-indigo arms)
    const armGeo = new THREE.BoxGeometry(0.68, 0.13, 0.16);
    const leftTop = new THREE.Mesh(armGeo, indigoGlow);
    leftTop.position.set(-0.96, 0.24, 0);
    leftTop.rotation.z = 0.62;
    const leftBot = new THREE.Mesh(armGeo, indigoGlow);
    leftBot.position.set(-0.96, -0.24, 0);
    leftBot.rotation.z = -0.62;

    // Right `>` bracket
    const rightTop = new THREE.Mesh(armGeo, indigoGlow);
    rightTop.position.set(0.96, 0.24, 0);
    rightTop.rotation.z = -0.62;
    const rightBot = new THREE.Mesh(armGeo, indigoGlow);
    rightBot.position.set(0.96, -0.24, 0);
    rightBot.rotation.z = 0.62;

    // Center `/` slash prism
    const slash = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.32, 0.14), matGold);
    slash.rotation.z = -0.34;

    // Rotating central logic cube cage
    const logicCage = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.76, 0.76),
      new THREE.MeshStandardMaterial({
        color: accentNum,
        wireframe: true,
        emissive: accentNum,
        emissiveIntensity: 0.45,
      })
    );
    const logicCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), matWhite);

    syntaxGroup.add(leftTop, leftBot, rightTop, rightBot, slash, logicCage, logicCore);

    // Floating binary data voxels orbiting in a sleek ring
    const voxelOrbit = new THREE.Group();
    voxelOrbit.position.y = 1.68;
    const hexFrame = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.026, 8, 6), matSteel);
    hexFrame.rotation.x = Math.PI / 2;
    voxelOrbit.add(hexFrame);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const voxel = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.16, 0.16),
        i % 2 === 0 ? indigoGlow : matWhite
      );
      voxel.position.set(Math.cos(a) * 1.32, Math.sin(a * 2) * 0.26, Math.sin(a) * 1.32);
      voxel.rotation.set(a, a * 0.5, 0);
      voxelOrbit.add(voxel);
    }

    g.add(syntaxGroup, voxelOrbit);
    animatedObjects.push({ obj: logicCage, type: 'spin', speedX: 0.45, speedY: 0.55 });
    animatedObjects.push({ obj: voxelOrbit, type: 'spinY', speed: -0.42 });
  } else if (type === 'engineering') {
    // Industrial Engineering Design Hall: Heavy Steel Drive Shaft + 3 Meshing Spur Gears + Dual Robotic Gimbal Crown
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 2.5, 16), matSteel);
    shaft.position.y = 1.3;
    const baseFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.66, 0.16, 16), matSteel);
    baseFlange.position.y = 0.08;
    g.add(shaft, baseFlange);

    [0.64, 1.34, 2.02].forEach((gy, idx) => {
      const rad = [0.94, 0.7, 0.48][idx];
      const gearGroup = new THREE.Group();
      gearGroup.position.y = gy;
      const wheel = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 0.082, 12, 32),
        idx === 1 ? matAccent : matGold
      );
      wheel.rotation.x = Math.PI / 2;
      gearGroup.add(wheel);

      // Inner structural spokes
      for (let sp = 0; sp < 4; sp++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(rad * 1.88, 0.06, 0.08), matSteel);
        spoke.rotation.y = (sp * Math.PI) / 4;
        gearGroup.add(spoke);
      }

      const teethCount = 12 - idx * 2;
      for (let t = 0; t < teethCount; t++) {
        const ta = (t / teethCount) * Math.PI * 2;
        const tooth = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.14, 0.22),
          idx === 1 ? matWhite : matSteel
        );
        tooth.position.set(Math.cos(ta) * (rad + 0.085), 0, Math.sin(ta) * (rad + 0.085));
        tooth.rotation.y = -ta;
        gearGroup.add(tooth);
      }
      g.add(gearGroup);
      animatedObjects.push({ obj: gearGroup, type: 'spinY', speed: idx % 2 === 0 ? 0.55 : -0.78 });
    });

    // Overhead robotic gyroscope stabilizer crown
    const gimbalOuter = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.036, 12, 36), matAccent);
    gimbalOuter.position.y = 2.86;
    const gimbalCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), matGold);
    gimbalCore.position.y = 2.86;
    g.add(gimbalOuter, gimbalCore);
    animatedObjects.push({ obj: gimbalOuter, type: 'spin', speedX: 0.48, speedY: 0.32 });
  } else if (type === 'research') {
    // Science & Astronomy Pavilion: Shiraz Brass Celestial Armillary Sphere + Multi-Planet Atomic Orrery
    const armillaryBase = new THREE.Group();
    armillaryBase.position.y = 1.66;

    // Precision satin-brass meridian & horizon armillary arcs
    const meridianA = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.036, 12, 48), matGold);
    const meridianB = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.032, 12, 48), matGold);
    meridianB.rotation.y = Math.PI / 2;
    const eclipticBand = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.045, 10, 48), matAccent);
    eclipticBand.rotation.set(Math.PI / 2 - 0.38, 0, 0.22);
    armillaryBase.add(meridianA, meridianB, eclipticBand);

    // Luminous amethyst-solar core
    const nucleus = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), matAccent);
    nucleus.position.y = 1.66;
    g.add(armillaryBase, nucleus);

    // 3 tilted orbital rings with distinct celestial / subatomic bodies (one ringed Saturn!)
    [
      { r: 0.74, rotX: 0.85, rotZ: 0.25, speed: 1.05, color: 0x38bdf8, ringed: false },
      { r: 1.04, rotX: -0.72, rotZ: 0.65, speed: -0.72, color: 0xf59e0b, ringed: true },
      { r: 1.24, rotX: 0.35, rotZ: -0.82, speed: 0.54, color: 0xe11d48, ringed: false },
    ].forEach((o) => {
      const ringPivot = new THREE.Group();
      ringPivot.position.y = 1.66;
      ringPivot.rotation.set(o.rotX, 0, o.rotZ);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(o.r, 0.02, 10, 48), matGold);
      ring.rotation.x = Math.PI / 2;
      const orbMat = new THREE.MeshStandardMaterial({
        color: o.color,
        emissive: o.color,
        emissiveIntensity: 0.32,
        roughness: 0.25,
      });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), orbMat);
      orb.position.x = o.r;
      ringPivot.add(ring, orb);

      if (o.ringed) {
        const saturnRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 24), matWhite);
        saturnRing.position.copy(orb.position);
        saturnRing.rotation.set(1.15, 0.3, 0);
        ringPivot.add(saturnRing);
      }

      g.add(ringPivot);
      animatedObjects.push({ obj: ringPivot, type: 'spinY', speed: o.speed });
    });

    animatedObjects.push({ obj: armillaryBase, type: 'spinY', speed: -0.18 });
  } else if (type === 'artDesign') {
    // Shiraz Modern Art & Design Gallery: Sweeping Sculptural Calligraphy Ribbon + Walnut/Brass Arch + Floating Pigment Palette Spheres
    const walnutMat = new THREE.MeshStandardMaterial({
      color: 0x6b442a,
      roughness: 0.5,
      metalness: 0.08,
    });
    const turquoiseMat = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x0d9488,
      emissiveIntensity: 0.24,
      roughness: 0.24,
      metalness: 0.42,
    });

    // Central sweeping gilded calligraphy torus-knot ribbon
    const ribbonKnot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.56, 0.115, 72, 12, 2, 3), matAccent);
    ribbonKnot.position.y = 1.66;

    // Architectural walnut & satin-brass gallery frame rings
    const walnutFrame = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.068, 14, 48), walnutMat);
    walnutFrame.position.y = 1.66;
    walnutFrame.rotation.y = 0.3;

    const brassInnerArch = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.026, 12, 48), matGold);
    brassInnerArch.position.y = 1.66;
    brassInnerArch.rotation.set(0.35, -0.45, 0);

    // Floating Shiraz artist pigment droplets orbiting around the sculpture
    const paletteOrbit = new THREE.Group();
    paletteOrbit.position.y = 1.66;
    const pigments = [0x14b8a6, 0xd97706, 0xe11d48, 0x3b82f6, 0xf59e0b];
    pigments.forEach((hex, idx) => {
      const a = (idx / pigments.length) * Math.PI * 2;
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 16, 16),
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.24,
          roughness: 0.2,
          metalness: 0.25,
        })
      );
      drop.position.set(Math.cos(a) * 0.96, Math.sin(a * 2) * 0.36, Math.sin(a) * 0.96);
      paletteOrbit.add(drop);
    });

    // Golden-ratio faceted turquoise & brass gem floating at apex
    const apexPrism = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), turquoiseMat);
    apexPrism.position.y = 2.96;

    g.add(ribbonKnot, walnutFrame, brassInnerArch, paletteOrbit, apexPrism);
    animatedObjects.push({ obj: ribbonKnot, type: 'spin', speedX: 0.22, speedY: 0.45 });
    animatedObjects.push({ obj: brassInnerArch, type: 'spin', speedX: -0.3, speedY: 0.26 });
    animatedObjects.push({ obj: paletteOrbit, type: 'spinY', speed: -0.42 });
    animatedObjects.push({ obj: apexPrism, type: 'spin', speedX: 0.35, speedY: 0.6 });
  }

  animatedObjects.push({ obj: g, type: 'spinY', speed: 0.18 });
  return g;
}
