import * as THREE from 'three';
import { BOOTH_POSITIONS, MUSEUM_DATA } from './constants';
import { ProceduralTextureBank } from './textures';

export interface EntertainmentBoothHandle {
  id: 'photo-booth' | 'quiz-booth';
  group: THREE.Group;
  hitbox: THREE.Mesh;
  worldPos: THREE.Vector3;
  update: (dt: number, elapsed: number) => void;
  triggerCelebration?: () => void;
}

interface CelebrationParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  life: number;
  maxLife: number;
}

/**
 * Booth 1 (North Rotunda, Left of Panoramic Glass):
 * 3D Souvenir Photo Arch & Digital Memory Wall
 */
export function buildPhotoMemoryBooth(
  textureBank: ProceduralTextureBank
): EntertainmentBoothHandle {
  const { x, z, rotY } = BOOTH_POSITIONS.photoBooth;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x221e1c,
    roughness: 0.38,
    metalness: 0.45,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e26,
    roughness: 0.56,
    metalness: 0.08,
  });
  const neonAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const warmCreamMat = new THREE.MeshStandardMaterial({
    color: 0xf5efe6,
    roughness: 0.45,
  });

  // Raised wooden/slate platform
  const platform = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 1.65), baseMat);
  platform.position.y = 0.08;
  platform.receiveShadow = true;
  platform.castShadow = true;
  group.add(platform);

  const platformTrim = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.035, 1.71), neonAmberMat);
  platformTrim.position.y = 0.16;
  group.add(platformTrim);

  // Back photo backdrop & warm illuminated arch
  const backdrop = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.7, 0.14), woodMat);
  backdrop.position.set(0, 1.5, -0.62);
  backdrop.castShadow = true;
  group.add(backdrop);

  const archCurve = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.055, 12, 36, Math.PI),
    neonAmberMat
  );
  archCurve.position.set(0, 1.75, -0.5);
  group.add(archCurve);

  [-1.18, 1.18].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.65, 12), neonAmberMat);
    pillar.position.set(px, 0.96, -0.5);
    group.add(pillar);
  });

  // Pinned colorful memory wall note cards on the backdrop
  const noteColors = [0xfef3c7, 0xd1fae5, 0xe0f2fe, 0xfce7f3, 0xffedd5, 0xede9fe];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const note = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.24, 0.025),
        new THREE.MeshStandardMaterial({
          color: noteColors[(row * 5 + col) % noteColors.length],
          roughness: 0.72,
        })
      );
      note.position.set(
        -0.88 + col * 0.44 + ((row % 2) * 0.04 - 0.02),
        1.15 + row * 0.42,
        -0.52
      );
      note.rotation.z = ((row * 3 + col * 7) % 5 - 2) * 0.045;
      group.add(note);
    }
  }

  // Stylized 3D Camera Stand on right side of the booth
  const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.25, 12), baseMat);
  standPost.position.set(1.05, 0.78, 0.36);
  const cameraBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.24), baseMat);
  cameraBody.position.set(1.05, 1.48, 0.36);
  cameraBody.rotation.y = -0.35;
  const cameraLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.1, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.8, roughness: 0.15 })
  );
  cameraLens.rotation.x = Math.PI / 2;
  cameraLens.position.set(0, 0, 0.14);
  cameraBody.add(cameraLens);

  const ringLight = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 10, 28), neonAmberMat);
  ringLight.position.set(1.05, 1.56, 0.42);
  ringLight.rotation.y = -0.35;
  group.add(standPost, cameraBody, ringLight);

  // Header sign board
  const headerBoard = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.64, 0.12), baseMat);
  headerBoard.position.set(0, 3.16, -0.58);
  const headerFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.72, 0.56),
    new THREE.MeshBasicMaterial({
      map: textureBank.createSignTexture(
        MUSEUM_DATA.photoBooth.shortName,
        'عکس یادگاری با مجری‌ها و دیوار خاطرات',
        MUSEUM_DATA.photoBooth.accentHex,
        true
      ),
    })
  );
  headerFace.position.set(0, 3.16, -0.51);
  group.add(headerBoard, headerFace);

  // Decorative floating frame accent
  const floatingFrame = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.02, 8, 4),
    warmCreamMat
  );
  floatingFrame.position.set(-1.05, 1.55, 0.32);
  floatingFrame.rotation.z = Math.PI / 4;
  group.add(floatingFrame);

  // Raycast Hitbox
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 3.4, 1.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.y = 1.7;
  hitbox.userData.boothId = 'photo-booth';
  group.add(hitbox);

  return {
    id: 'photo-booth',
    group,
    hitbox,
    worldPos: new THREE.Vector3(x, 0, z),
    update: (_dt, elapsed) => {
      neonAmberMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 2.4) * 0.18;
      floatingFrame.position.y = 1.55 + Math.sin(elapsed * 2.0) * 0.08;
      floatingFrame.rotation.y = elapsed * 0.65;
    },
  };
}

/**
 * Booth 2 (North Rotunda, Right of Panoramic Glass):
 * 3D Science Challenge Arcade Kiosk + Rotating Holographic Trophy + 3D Celebration Particles
 */
export function buildQuizVipBooth(
  textureBank: ProceduralTextureBank
): EntertainmentBoothHandle {
  const { x, z, rotY } = BOOTH_POSITIONS.quizBooth;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x18212b,
    roughness: 0.34,
    metalness: 0.58,
  });
  const emeraldNeonMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.85,
    roughness: 0.22,
  });
  const goldHoloMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.55,
    metalness: 0.78,
    roughness: 0.18,
  });

  // Raised hexagonal-feel arcade stage
  const stage = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 1.65), chassisMat);
  stage.position.y = 0.08;
  stage.receiveShadow = true;
  stage.castShadow = true;
  group.add(stage);

  const stageTrim = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.035, 1.71), emeraldNeonMat);
  stageTrim.position.y = 0.16;
  group.add(stageTrim);

  // Sleek Quiz Arcade Console Kiosk (left side)
  const kioskBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.12, 0.68), chassisMat);
  kioskBase.position.set(-0.68, 0.72, -0.05);
  kioskBase.castShadow = true;

  const screenPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.82, 0.12),
    chassisMat
  );
  screenPanel.position.set(-0.68, 1.62, -0.18);
  screenPanel.rotation.x = -0.22;

  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 512;
  screenCanvas.height = 360;
  const sCtx = screenCanvas.getContext('2d');
  if (sCtx) {
    sCtx.fillStyle = '#0b141a';
    sCtx.fillRect(0, 0, 512, 360);
    sCtx.strokeStyle = '#10b981';
    sCtx.lineWidth = 8;
    sCtx.strokeRect(12, 12, 488, 336);
    sCtx.fillStyle = '#10b981';
    sCtx.fillRect(24, 24, 464, 10);
    sCtx.direction = 'rtl';
    sCtx.textAlign = 'center';
    sCtx.fillStyle = '#f8fafc';
    sCtx.font = '800 40px Vazirmatn, Tahoma, sans-serif';
    sCtx.fillText('چالش ۵ سواله علمی', 256, 152);
    sCtx.fillStyle = '#34d399';
    sCtx.font = '600 26px Vazirmatn, Tahoma, sans-serif';
    sCtx.fillText('دریافت نشان افتخار VIP', 256, 212);
    sCtx.fillStyle = '#94a3b8';
    sCtx.font = '500 22px Vazirmatn, Tahoma, sans-serif';
    sCtx.fillText('کلیک یا کلید F برای شروع', 256, 286);
  }
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;

  const screenGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.68),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screenGlow.position.set(-0.68, 1.63, -0.11);
  screenGlow.rotation.x = -0.22;
  group.add(kioskBase, screenPanel, screenGlow);

  // Holographic Trophy Pedestal (right side)
  const trophyPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.92, 24), chassisMat);
  trophyPedestal.position.set(0.78, 0.62, -0.05);
  const holoRingBase = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 10, 32), emeraldNeonMat);
  holoRingBase.rotation.x = Math.PI / 2;
  holoRingBase.position.set(0.78, 1.09, -0.05);
  group.add(trophyPedestal, holoRingBase);

  // Rotating 3D Holographic Trophy Chalice
  const trophyGroup = new THREE.Group();
  trophyGroup.position.set(0.78, 1.62, -0.05);

  const cupFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.1, 16), goldHoloMat);
  cupFoot.position.y = -0.26;
  const cupStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 12), goldHoloMat);
  cupStem.position.y = -0.12;
  const cupBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.11, 0.34, 20), goldHoloMat);
  cupBowl.position.y = 0.14;
  const handleL = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 16, Math.PI), goldHoloMat);
  handleL.position.set(-0.22, 0.15, 0);
  handleL.rotation.z = Math.PI / 2;
  const handleR = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 16, Math.PI), goldHoloMat);
  handleR.position.set(0.22, 0.15, 0);
  handleR.rotation.z = -Math.PI / 2;
  const crownStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), emeraldNeonMat);
  crownStar.position.y = 0.44;
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.018, 8, 32), emeraldNeonMat);
  orbitRing.rotation.x = Math.PI / 3;

  trophyGroup.add(cupFoot, cupStem, cupBowl, handleL, handleR, crownStar, orbitRing);
  group.add(trophyGroup);

  // Header sign frame
  const headerPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.95, 0.12), chassisMat);
  headerPillarL.position.set(-1.38, 1.62, -0.62);
  const headerPillarR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.95, 0.12), chassisMat);
  headerPillarR.position.set(1.38, 1.62, -0.62);
  const headerBoard = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.64, 0.12), chassisMat);
  headerBoard.position.set(0, 3.16, -0.6);
  const headerFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.76, 0.56),
    new THREE.MeshBasicMaterial({
      map: textureBank.createSignTexture(
        MUSEUM_DATA.quizBooth.shortName,
        'چالش علمی ۶ تالار • صدور نشان افتخار VIP',
        MUSEUM_DATA.quizBooth.accentHex,
        true
      ),
    })
  );
  headerFace.position.set(0, 3.16, -0.53);
  group.add(headerPillarL, headerPillarR, headerBoard, headerFace);

  // 3D Celebration Particle Burst (InstancedMesh, zero GC per frame)
  const particleCount = 48;
  const pGeo = new THREE.OctahedronGeometry(0.055, 0);
  const pMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfacc15,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.5,
  });
  const particleMesh = new THREE.InstancedMesh(pGeo, pMat, particleCount);
  particleMesh.visible = false;
  particleMesh.frustumCulled = false;

  const pColors = [0xfacc15, 0x10b981, 0x38bdf8, 0xf59e0b, 0xa855f7];
  const colorScratch = new THREE.Color();
  for (let i = 0; i < particleCount; i++) {
    colorScratch.setHex(pColors[i % pColors.length]);
    particleMesh.setColorAt(i, colorScratch);
  }
  if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
  group.add(particleMesh);

  const particles: CelebrationParticle[] = Array.from({ length: particleCount }, () => ({
    x: 0,
    y: -10,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    rotX: 0,
    rotY: 0,
    life: 0,
    maxLife: 1,
  }));
  const dummy = new THREE.Object3D();
  let celebrationActive = false;

  const triggerCelebration = () => {
    celebrationActive = true;
    particleMesh.visible = true;
    for (const p of particles) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.4;
      p.x = 0.78;
      p.y = 1.78;
      p.z = -0.05;
      p.vx = Math.cos(a) * spd;
      p.vy = 2.6 + Math.random() * 2.8;
      p.vz = Math.sin(a) * spd;
      p.rotX = Math.random() * Math.PI;
      p.rotY = Math.random() * Math.PI;
      p.life = 0;
      p.maxLife = 1.4 + Math.random() * 0.9;
    }
  };

  // Raycast Hitbox
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 3.4, 1.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.y = 1.7;
  hitbox.userData.boothId = 'quiz-booth';
  group.add(hitbox);

  return {
    id: 'quiz-booth',
    group,
    hitbox,
    worldPos: new THREE.Vector3(x, 0, z),
    triggerCelebration,
    update: (dt, elapsed) => {
      trophyGroup.rotation.y = elapsed * 0.85;
      trophyGroup.position.y = 1.62 + Math.sin(elapsed * 2.2) * 0.07;
      orbitRing.rotation.z = elapsed * 1.4;
      crownStar.rotation.y = -elapsed * 1.8;

      if (celebrationActive) {
        let aliveCount = 0;
        for (let i = 0; i < particleCount; i++) {
          const p = particles[i];
          p.life += dt;
          if (p.life < p.maxLife) {
            aliveCount++;
            p.vy -= 5.2 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            p.rotX += dt * 4;
            p.rotY += dt * 5;
            const fade = Math.max(0.01, 1 - p.life / p.maxLife);
            dummy.position.set(p.x, Math.max(0.2, p.y), p.z);
            dummy.rotation.set(p.rotX, p.rotY, 0);
            dummy.scale.setScalar(fade * 1.15);
          } else {
            dummy.position.set(0, -10, 0);
            dummy.scale.setScalar(0.0001);
          }
          dummy.updateMatrix();
          particleMesh.setMatrixAt(i, dummy.matrix);
        }
        particleMesh.instanceMatrix.needsUpdate = true;
        if (aliveCount === 0) {
          celebrationActive = false;
          particleMesh.visible = false;
        }
      }
    },
  };
}
