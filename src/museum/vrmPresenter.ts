import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRM, VRMHumanBoneName, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { resolvePublicAsset } from '../config/geminiConfig';
import { APOTHEM, GalleryRoomConfig } from './constants';
import { ProceduralTextureBank } from './textures';

export const PRESENTER_PODIUM_LOCAL = {
  x: -3.2,
  z: APOTHEM + 5.2,
  rotY: Math.PI - 0.45,
  radius: 0.95,
  height: 0.18,
} as const;

const TARGET_VRM_HEIGHT = 1.65;
const GLB_MAGIC = 0x46546c67; // 'glTF' in little-endian

interface PreviewAvatarRig {
  root: THREE.Group;
  upperBody: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  mouthBar: THREE.Mesh;
  haloRing: THREE.Mesh;
}

function buildPreviewAvatar(room: GalleryRoomConfig): PreviewAvatarRig {
  const root = new THREE.Group();
  root.position.y = PRESENTER_PODIUM_LOCAL.height;

  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xf4f0ea,
    roughness: 0.42,
    metalness: 0.08,
  });
  const innerSuitMat = new THREE.MeshStandardMaterial({
    color: 0x262c38,
    roughness: 0.48,
    metalness: 0.22,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: room.accentNum,
    emissive: room.accentNum,
    emissiveIntensity: 0.42,
    roughness: 0.25,
    metalness: 0.45,
  });
  const porcelainMat = new THREE.MeshStandardMaterial({
    color: 0xf7eee5,
    roughness: 0.36,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x2d2420,
    roughness: 0.55,
    metalness: 0.1,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: room.accentNum,
    emissive: room.accentNum,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const mouthMat = new THREE.MeshStandardMaterial({
    color: room.accentNum,
    emissive: room.accentNum,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });

  // Grounded boots + legs (0 .. 0.78m)
  [-0.11, 0.11].forEach((lx) => {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.2), innerSuitMat);
    shoe.position.set(lx, 0.04, 0.03);
    shoe.castShadow = true;

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.72, 12), innerSuitMat);
    leg.position.set(lx, 0.42, 0);
    leg.castShadow = true;

    root.add(shoe, leg);
  });

  // Pelvis base
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.16, 16), innerSuitMat);
  hips.position.y = 0.82;
  root.add(hips);

  // Articulated Upper Body (breathing + subtle presenter sway)
  const upperBody = new THREE.Group();
  upperBody.position.y = 0.88;
  root.add(upperBody);

  // Tailored museum coat torso (0.88 .. 1.38m)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.145, 0.46, 18), coatMat);
  torso.position.y = 0.23;
  torso.castShadow = true;
  upperBody.add(torso);

  // Coat skirt flare
  const coatHem = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.21, 0.24, 18), coatMat);
  coatHem.position.y = -0.06;
  upperBody.add(coatHem);

  // Inner chest trim & glowing hall badge
  const chestPlastron = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.04), innerSuitMat);
  chestPlastron.position.set(0, 0.24, 0.145);
  const lapelAccent = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.32, 0.045), accentMat);
  lapelAccent.position.set(0, 0.24, 0.152);
  const chestBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), accentMat);
  chestBadge.position.set(0.08, 0.32, 0.168);
  upperBody.add(chestPlastron, lapelAccent, chestBadge);

  // Shoulders
  const shoulderBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.3, 6, 12), coatMat);
  shoulderBar.rotation.z = Math.PI / 2;
  shoulderBar.position.y = 0.42;
  upperBody.add(shoulderBar);

  // Left Arm (relaxed natural posture — NEVER T-Pose)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.22, 0.42, 0);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.28, 10), coatMat);
  lUpper.position.y = -0.14;
  const lLower = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.25, 10), coatMat);
  lLower.position.set(0, -0.37, 0.04);
  lLower.rotation.x = -0.22;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), porcelainMat);
  lHand.position.set(0, -0.49, 0.07);
  leftArm.add(lUpper, lLower, lHand);
  leftArm.rotation.z = 0.14;
  upperBody.add(leftArm);

  // Right Arm (articulated for approach waving & speaking gestures)
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.22, 0.42, 0);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.28, 10), coatMat);
  rUpper.position.y = -0.14;
  const rightForearm = new THREE.Group();
  rightForearm.position.set(0, -0.26, 0);
  const rLower = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.25, 10), coatMat);
  rLower.position.y = -0.12;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), porcelainMat);
  rHand.position.y = -0.25;
  rightForearm.add(rLower, rHand);
  rightArm.add(rUpper, rightForearm);
  rightArm.rotation.z = -0.14;
  upperBody.add(rightArm);

  // Neck & Head Group (safe-clamped gaze tracking)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.1, 12), porcelainMat);
  neck.position.y = 0.49;
  upperBody.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  upperBody.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 16), porcelainMat);
  head.position.y = 0.1;
  head.scale.set(0.95, 1.06, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Stylized academic hair / visor crown
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.position.set(0, 0.115, -0.012);
  hairCap.scale.set(0.98, 1.04, 1.02);
  headGroup.add(hairCap);

  // Subtle glowing accent collar/headset ring
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.008, 8, 28), accentMat);
  haloRing.position.set(0, 0.14, -0.02);
  haloRing.rotation.x = Math.PI / 2 - 0.18;
  headGroup.add(haloRing);

  // Blinking expressive eyes
  const eyeGeo = new THREE.BoxGeometry(0.034, 0.018, 0.012);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(0.044, 0.11, 0.116);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(-0.044, 0.11, 0.116);
  headGroup.add(leftEye, rightEye);

  // Lip-sync mouth bar
  const mouthBar = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.012), mouthMat);
  mouthBar.position.set(0, 0.056, 0.116);
  headGroup.add(mouthBar);

  return {
    root,
    upperBody,
    headGroup,
    leftArm,
    rightArm,
    rightForearm,
    leftEye,
    rightEye,
    mouthBar,
    haloRing,
  };
}

export class PresenterUnit {
  public readonly room: GalleryRoomConfig;
  public readonly group = new THREE.Group();
  public readonly podiumGroup = new THREE.Group();
  public readonly hitbox: THREE.Mesh;

  private previewRig: PreviewAvatarRig;
  private vrm: VRM | null = null;
  private studioKeyLight: THREE.PointLight;
  private lockedVrmPos = new THREE.Vector3(0, PRESENTER_PODIUM_LOCAL.height, 0);
  private lockedHipsXZ: { x: number; z: number } | null = null;

  private podiumRingMat: THREE.MeshStandardMaterial;
  private optimizedMode = false;
  private frameCounter = 0;

  // Animation states
  private blinkTimer = 2.4 + Math.random() * 2.5;
  private blinkDuration = 0;
  private speakingUntil = 0;
  private waveAmount = 0;
  private hasGreetedApproach = false;
  private waveCooldownUntil = 0;
  private currentHeadYaw = 0;
  private currentHeadPitch = 0;

  // Scratch vectors (zero per-frame allocations)
  private scratchWorldPos = new THREE.Vector3();
  private scratchLocalTarget = new THREE.Vector3();

  constructor(room: GalleryRoomConfig, textureBank: ProceduralTextureBank) {
    this.room = room;
    this.group.position.set(PRESENTER_PODIUM_LOCAL.x, 0, PRESENTER_PODIUM_LOCAL.z);
    this.group.rotation.y = PRESENTER_PODIUM_LOCAL.rotY;

    // 1. Luminous Circular Podium
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x1e222b,
      roughness: 0.36,
      metalness: 0.52,
    });
    const topMat = new THREE.MeshStandardMaterial({
      color: 0xf0ece5,
      roughness: 0.28,
      metalness: 0.12,
    });
    this.podiumRingMat = new THREE.MeshStandardMaterial({
      color: room.accentNum,
      emissive: room.accentNum,
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.45,
    });

    const podiumBase = new THREE.Mesh(
      new THREE.CylinderGeometry(
        PRESENTER_PODIUM_LOCAL.radius,
        PRESENTER_PODIUM_LOCAL.radius + 0.1,
        PRESENTER_PODIUM_LOCAL.height,
        32
      ),
      baseMat
    );
    podiumBase.position.y = PRESENTER_PODIUM_LOCAL.height / 2;
    podiumBase.receiveShadow = true;
    podiumBase.castShadow = true;

    const podiumTop = new THREE.Mesh(
      new THREE.CylinderGeometry(PRESENTER_PODIUM_LOCAL.radius - 0.08, PRESENTER_PODIUM_LOCAL.radius - 0.08, 0.02, 32),
      topMat
    );
    podiumTop.position.y = PRESENTER_PODIUM_LOCAL.height;
    podiumTop.receiveShadow = true;

    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(PRESENTER_PODIUM_LOCAL.radius - 0.02, 0.032, 12, 40),
      this.podiumRingMat
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = PRESENTER_PODIUM_LOCAL.height + 0.012;

    // Front presenter nameplate plaque on the podium rim
    const plaqueStand = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.06), baseMat);
    plaqueStand.position.set(0, 0.14, PRESENTER_PODIUM_LOCAL.radius + 0.05);
    plaqueStand.rotation.x = -0.35;

    const plaqueFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.2),
      new THREE.MeshBasicMaterial({
        map: textureBank.createSignTexture(
          room.presenterName,
          `مجری هوشمند • ${room.shortName}`,
          room.accentHex,
          true
        ),
      })
    );
    plaqueFace.position.set(0, 0.148, PRESENTER_PODIUM_LOCAL.radius + 0.085);
    plaqueFace.rotation.x = -0.35;

    this.podiumGroup.add(podiumBase, podiumTop, glowRing, plaqueStand, plaqueFace);
    this.group.add(this.podiumGroup);

    // Dedicated warm front studio key light so VRM faces & outfits are always brightly lit
    this.studioKeyLight = new THREE.PointLight(0xfff9f0, 2.9, 7.2, 1.2);
    this.studioKeyLight.position.set(0, 2.2, 1.7);
    this.group.add(this.studioKeyLight);

    // 2. Stylish Animated 3D Preview Presenter (zero-error default until .vrm is uploaded)
    this.previewRig = buildPreviewAvatar(room);
    this.group.add(this.previewRig.root);

    // 3. Invisible Raycast Hitbox for click interaction
    this.hitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.88, 2.15, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.hitbox.position.y = 1.1;
    this.hitbox.userData.presenterRoomId = room.id;
    this.group.add(this.hitbox);

    // 4. Permanently check & auto-load real VRM from public/models/<file>.vrm
    void this.tryLoadRealVrm();
  }

  public getWorldPosition(target: THREE.Vector3): THREE.Vector3 {
    this.group.updateWorldMatrix(true, false);
    return target.setFromMatrixPosition(this.group.matrixWorld);
  }

  public getModelRoot(): THREE.Object3D {
    return this.vrm ? this.vrm.scene : this.previewRig.root;
  }

  public setPortraitLightingBoost(active: boolean): void {
    this.studioKeyLight.intensity = active ? 3.2 : this.optimizedMode ? 2.2 : 2.9;
  }

  public setSpeaking(durationSec: number, currentElapsed: number): void {
    this.speakingUntil = Math.max(this.speakingUntil, currentElapsed + Math.max(1.2, durationSec));
  }

  public setOptimizedMode(enabled: boolean): void {
    this.optimizedMode = enabled;
    this.studioKeyLight.intensity = enabled ? 2.2 : 2.9;
  }

  private async tryLoadRealVrm(): Promise<void> {
    const url = resolvePublicAsset(this.room.vrmFile);
    try {
      const response = await fetch(url);
      if (!response.ok) return;

      const buffer = await response.arrayBuffer();
      // Guard against Vite / GitHub Pages SPA HTML fallback returning 200 OK
      if (buffer.byteLength < 12) return;
      const magic = new DataView(buffer).getUint32(0, true);
      if (magic !== GLB_MAGIC) return;

      const loader = new GLTFLoader();
      loader.register((parser) => new VRMLoaderPlugin(parser));

      loader.parse(
        buffer,
        '',
        (gltf) => {
          const loadedVrm = gltf.userData.vrm as VRM | undefined;
          if (!loadedVrm) return;

          try {
            VRMUtils.removeUnnecessaryVertices(gltf.scene);
            VRMUtils.combineSkeletons(gltf.scene);
          } catch {
            // Safe ignore if model geometry is already optimized
          }

          // Full VRM 0.x & 1.0 compatibility (prevents backwards orientation on VRM 0.x)
          VRMUtils.rotateVRM0(loadedVrm);

          // Eliminate T-Pose immediately on Frame 1 before bounding box measurement
          this.applyRelaxedPose(loadedVrm, 0, 0, 0, 0, false);
          loadedVrm.scene.updateMatrixWorld(true);

          // Normalize height to ~1.65m and snap feet flush onto podium top surface
          const rawBox = new THREE.Box3().setFromObject(loadedVrm.scene);
          const rawHeight = rawBox.max.y - rawBox.min.y;
          if (rawHeight > 0.25 && Number.isFinite(rawHeight)) {
            const scale = TARGET_VRM_HEIGHT / rawHeight;
            loadedVrm.scene.scale.setScalar(scale);
          }
          loadedVrm.scene.updateMatrixWorld(true);

          const scaledBox = new THREE.Box3().setFromObject(loadedVrm.scene);
          const centerX = (scaledBox.min.x + scaledBox.max.x) / 2;
          const centerZ = (scaledBox.min.z + scaledBox.max.z) / 2;
          const footOffsetY = PRESENTER_PODIUM_LOCAL.height - scaledBox.min.y;

          this.lockedVrmPos.set(-centerX, footOffsetY, -centerZ);
          loadedVrm.scene.position.copy(this.lockedVrmPos);

          const hipsNode = loadedVrm.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.Hips);
          if (hipsNode) {
            this.lockedHipsXZ = { x: hipsNode.position.x, z: hipsNode.position.z };
          }

          loadedVrm.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.frustumCulled = false;
              obj.castShadow = !this.optimizedMode;

              // Gently brighten VRM MToon & standard materials so faces/outfits look vibrant indoors
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const rawMat of mats) {
                if (!rawMat) continue;
                const m = rawMat as THREE.Material & {
                  isMToonMaterial?: boolean;
                  isOutline?: boolean;
                  color?: THREE.Color;
                  shadeColorFactor?: THREE.Color;
                  giEqualizationFactor?: number;
                  shadingShiftFactor?: number;
                  emissive?: THREE.Color;
                  emissiveIntensity?: number;
                  map?: THREE.Texture | null;
                };
                if (m.isMToonMaterial) {
                  if (m.isOutline) continue;
                  if (typeof m.giEqualizationFactor === 'number') {
                    m.giEqualizationFactor = Math.max(m.giEqualizationFactor, 0.65);
                  }
                  if (typeof m.shadingShiftFactor === 'number') {
                    m.shadingShiftFactor = Math.min(m.shadingShiftFactor, -0.14);
                  }
                  if (m.color && m.shadeColorFactor) {
                    m.shadeColorFactor.lerp(m.color, 0.34);
                  }
                  if (m.emissive) {
                    m.emissive.setRGB(0.025, 0.024, 0.022);
                    m.emissiveIntensity = 1.0;
                  }
                  rawMat.needsUpdate = true;
                } else if (m instanceof THREE.MeshStandardMaterial) {
                  m.emissive.setRGB(0.03, 0.028, 0.026);
                  m.emissiveIntensity = 1.0;
                  m.envMapIntensity = Math.max(m.envMapIntensity, 1.15);
                  m.needsUpdate = true;
                }
              }
            }
          });

          // Replace preview avatar seamlessly with the real VRM model
          this.previewRig.root.visible = false;
          this.vrm = loadedVrm;
          this.group.add(loadedVrm.scene);
        },
        () => {
          // Invalid VRM file — silently preserve the 3D preview presenter
        }
      );
    } catch {
      // Network or missing file — silently preserve the 3D preview presenter
    }
  }

  private applyRelaxedPose(
    vrm: VRM,
    elapsed: number,
    wave: number,
    headYaw: number,
    headPitch: number,
    isSpeaking: boolean
  ): void {
    const h = vrm.humanoid;
    if (!h) return;

    const spine = h.getNormalizedBoneNode(VRMHumanBoneName.Spine);
    const chest = h.getNormalizedBoneNode(VRMHumanBoneName.Chest);
    const neck = h.getNormalizedBoneNode(VRMHumanBoneName.Neck);
    const head = h.getNormalizedBoneNode(VRMHumanBoneName.Head);
    const lUpper = h.getNormalizedBoneNode(VRMHumanBoneName.LeftUpperArm);
    const lLower = h.getNormalizedBoneNode(VRMHumanBoneName.LeftLowerArm);
    const rUpper = h.getNormalizedBoneNode(VRMHumanBoneName.RightUpperArm);
    const rLower = h.getNormalizedBoneNode(VRMHumanBoneName.RightLowerArm);

    const breath = Math.sin(elapsed * 2.1);

    if (spine) {
      spine.rotation.x = breath * 0.022;
      spine.rotation.y = Math.sin(elapsed * 0.7) * 0.025;
    }
    if (chest) {
      chest.rotation.x = breath * 0.018;
    }

    // Safe clamped neck + head gaze split
    if (neck) {
      neck.rotation.y = headYaw * 0.42;
      neck.rotation.x = headPitch * 0.42;
    }
    if (head) {
      head.rotation.y = headYaw * 0.58;
      head.rotation.x = headPitch * 0.58 + (isSpeaking ? Math.sin(elapsed * 4.5) * 0.03 : 0);
    }

    // Left arm: natural relaxed posture + explaining presenter gesture when speaking
    const speakGestL = isSpeaking ? Math.sin(elapsed * 3.1) * 0.16 : 0;
    if (lUpper) {
      lUpper.rotation.z = 1.22 - (isSpeaking ? 0.28 : 0) + breath * 0.02;
      lUpper.rotation.x = isSpeaking ? -0.32 + speakGestL : 0.06;
    }
    if (lLower) {
      lLower.rotation.y = isSpeaking ? 0.55 + speakGestL * 0.5 : 0.18;
      lLower.rotation.x = isSpeaking ? -0.35 : -0.1;
    }

    // Right arm: relaxed by default, friendly wave on visitor approach, explaining gesture while speaking
    const speakGestR = isSpeaking ? Math.cos(elapsed * 3.4) * 0.18 : 0;
    if (rUpper) {
      const baseZ = -1.22 + (isSpeaking ? 0.3 : 0) - breath * 0.02;
      const waveZ = -0.18;
      rUpper.rotation.z = THREE.MathUtils.lerp(baseZ, waveZ, wave);
      rUpper.rotation.x = THREE.MathUtils.lerp(isSpeaking ? -0.36 + speakGestR : 0.06, -0.35, wave);
    }
    if (rLower) {
      const waveOsc = Math.sin(elapsed * 7.8) * 0.34;
      rLower.rotation.z = THREE.MathUtils.lerp(0, 1.05 + waveOsc, wave);
      rLower.rotation.y = THREE.MathUtils.lerp(isSpeaking ? -0.52 : -0.18, -0.25, wave);
      rLower.rotation.x = THREE.MathUtils.lerp(isSpeaking ? -0.3 : -0.1, -0.4, wave);
    }
  }

  /**
   * Poses the real 3D VRM presenter (or preview rig) cleanly for Souvenir Photo Booth portraits.
   */
  public applyPhotoPose(poseId: string): void {
    if (this.vrm) {
      this.vrm.scene.position.copy(this.lockedVrmPos);
      const h = this.vrm.humanoid;
      const em = this.vrm.expressionManager;

      // Reset base neutral pose first
      this.applyRelaxedPose(this.vrm, 0, 0, 0, 0, false);

      if (h) {
        const spine = h.getNormalizedBoneNode(VRMHumanBoneName.Spine);
        const head = h.getNormalizedBoneNode(VRMHumanBoneName.Head);
        const lUpper = h.getNormalizedBoneNode(VRMHumanBoneName.LeftUpperArm);
        const lLower = h.getNormalizedBoneNode(VRMHumanBoneName.LeftLowerArm);
        const rUpper = h.getNormalizedBoneNode(VRMHumanBoneName.RightUpperArm);
        const rLower = h.getNormalizedBoneNode(VRMHumanBoneName.RightLowerArm);

        if (poseId === 'welcome') {
          if (head) {
            head.rotation.z = -0.08;
            head.rotation.y = 0.06;
          }
          if (rUpper) {
            rUpper.rotation.z = -0.22;
            rUpper.rotation.x = -0.35;
          }
          if (rLower) {
            rLower.rotation.z = 1.1;
            rLower.rotation.x = -0.35;
          }
        } else if (poseId === 'discovery') {
          if (spine) spine.rotation.y = 0.08;
          if (head) head.rotation.z = 0.07;
          if (lUpper) {
            lUpper.rotation.z = 0.72;
            lUpper.rotation.x = -0.42;
          }
          if (lLower) lLower.rotation.y = 0.55;
          if (rUpper) {
            rUpper.rotation.z = -0.78;
            rUpper.rotation.x = -0.36;
          }
          if (rLower) rLower.rotation.y = -0.45;
        } else if (poseId === 'celebration') {
          if (head) head.rotation.x = -0.06;
          if (lUpper) {
            lUpper.rotation.z = 0.15;
            lUpper.rotation.x = -0.25;
          }
          if (lLower) lLower.rotation.z = -0.75;
          if (rUpper) {
            rUpper.rotation.z = -0.15;
            rUpper.rotation.x = -0.25;
          }
          if (rLower) rLower.rotation.z = 0.75;
        } else {
          // gallery poise
          if (spine) spine.rotation.y = -0.08;
          if (head) head.rotation.y = 0.1;
          if (lUpper) {
            lUpper.rotation.z = 0.95;
            lUpper.rotation.x = -0.24;
          }
        }
      }

      if (em) {
        em.setValue('blink', 0);
        em.setValue('aa', poseId === 'celebration' ? 0.25 : 0);
        em.setValue('ih', 0);
        em.setValue('ou', 0);
        try {
          em.setValue('happy', poseId === 'celebration' ? 0.85 : 0.45);
        } catch {
          // Expression optional on custom VRM
        }
      }

      this.vrm.update(0.016);
      this.vrm.scene.updateMatrixWorld(true);
    } else {
      const rig = this.previewRig;
      rig.headGroup.rotation.set(0, 0, poseId === 'discovery' ? 0.08 : -0.05);
      rig.leftEye.scale.y = 1;
      rig.rightEye.scale.y = 1;
      rig.leftArm.rotation.set(
        poseId === 'celebration' ? -0.4 : poseId === 'discovery' ? -0.45 : 0,
        0,
        poseId === 'celebration' ? 2.2 : 0.18
      );
      rig.rightArm.rotation.set(
        poseId === 'welcome' || poseId === 'celebration' ? -0.35 : -0.2,
        0,
        poseId === 'welcome' || poseId === 'celebration' ? -2.25 : -0.2
      );
      rig.root.updateMatrixWorld(true);
    }
  }

  public update(
    dt: number,
    elapsed: number,
    visitorWorldPos: THREE.Vector3
  ): number {
    this.frameCounter++;
    this.getWorldPosition(this.scratchWorldPos);
    const distToVisitor = Math.hypot(
      visitorWorldPos.x - this.scratchWorldPos.x,
      visitorWorldPos.z - this.scratchWorldPos.z
    );

    // Subtle podium glow pulse when visitor is near or presenter is speaking
    const isSpeaking = elapsed < this.speakingUntil;
    if (this.optimizedMode && !isSpeaking && distToVisitor > 16.5) {
      return distToVisitor;
    }
    if (this.optimizedMode && !isSpeaking && this.frameCounter % 2 !== 0) {
      return distToVisitor;
    }
    const isClose = distToVisitor < 6.5;
    this.podiumRingMat.emissiveIntensity = isSpeaking
      ? 0.72 + Math.sin(elapsed * 8) * 0.22
      : isClose
        ? 0.78
        : 0.48;

    // Trigger friendly wave once when visitor approaches within 6.2m
    if (distToVisitor < 6.2 && !this.hasGreetedApproach && elapsed > this.waveCooldownUntil) {
      this.hasGreetedApproach = true;
      this.waveCooldownUntil = elapsed + 2.4;
    } else if (distToVisitor > 8.5) {
      this.hasGreetedApproach = false;
    }

    const wantWave = elapsed < this.waveCooldownUntil && !isSpeaking;
    const waveLerp = 1 - Math.exp(-6.5 * dt);
    this.waveAmount += ((wantWave ? 1 : 0) - this.waveAmount) * waveLerp;

    // Compute visitor position in presenter's local space for safe clamped gaze tracking
    let targetYaw = 0;
    let targetPitch = 0;
    if (distToVisitor < 10.5) {
      this.scratchLocalTarget.copy(visitorWorldPos);
      this.group.worldToLocal(this.scratchLocalTarget);
      const localX = this.scratchLocalTarget.x;
      const localZ = this.scratchLocalTarget.z;
      const localY = this.scratchLocalTarget.y - 1.58;
      if (localZ > 0.25) {
        const rawYaw = Math.atan2(localX, localZ);
        const rawPitch = -Math.atan2(localY, Math.hypot(localX, localZ));
        targetYaw = THREE.MathUtils.clamp(rawYaw, -0.52, 0.52);
        targetPitch = THREE.MathUtils.clamp(rawPitch, -0.22, 0.22);
      }
    }
    const gazeLerp = 1 - Math.exp(-5.5 * dt);
    this.currentHeadYaw += (targetYaw - this.currentHeadYaw) * gazeLerp;
    this.currentHeadPitch += (targetPitch - this.currentHeadPitch) * gazeLerp;

    // Automatic natural blinking
    this.blinkTimer -= dt;
    let blinkWeight = 0;
    if (this.blinkTimer <= 0) {
      this.blinkDuration += dt;
      const half = 0.075;
      if (this.blinkDuration < half) {
        blinkWeight = this.blinkDuration / half;
      } else if (this.blinkDuration < half * 2) {
        blinkWeight = 1 - (this.blinkDuration - half) / half;
      } else {
        this.blinkDuration = 0;
        this.blinkTimer = 2.6 + Math.random() * 3.4;
      }
    }

    // Smooth Lip-Sync vowel envelope when speaking
    const lipAmp = isSpeaking
      ? Math.max(0, 0.42 + Math.sin(elapsed * 16.5) * 0.34 + Math.cos(elapsed * 10.2) * 0.2)
      : 0;

    if (this.vrm) {
      // Absolute root & hips XZ position lock (zero drift guaranteed)
      this.vrm.scene.position.copy(this.lockedVrmPos);
      const hips = this.vrm.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.Hips);
      if (hips && this.lockedHipsXZ) {
        hips.position.x = this.lockedHipsXZ.x;
        hips.position.z = this.lockedHipsXZ.z;
      }

      this.applyRelaxedPose(
        this.vrm,
        elapsed,
        this.waveAmount,
        this.currentHeadYaw,
        this.currentHeadPitch,
        isSpeaking
      );

      // Expressions: blink + multi-vowel lip-sync
      const em = this.vrm.expressionManager;
      if (em) {
        em.setValue('blink', blinkWeight);
        em.setValue('aa', isSpeaking ? lipAmp * 0.85 : 0);
        em.setValue('ih', isSpeaking ? Math.max(0, Math.sin(elapsed * 12.1)) * 0.32 : 0);
        em.setValue('ou', isSpeaking ? Math.max(0, Math.cos(elapsed * 9.3)) * 0.28 : 0);
      }

      if (!this.optimizedMode || this.frameCounter % 2 === 0) {
        this.vrm.update(dt);
      }
    } else {
      // Animate stylish 3D preview presenter
      const rig = this.previewRig;
      const breath = Math.sin(elapsed * 2.1);
      rig.upperBody.position.y = 0.88 + breath * 0.008;
      rig.upperBody.rotation.y = Math.sin(elapsed * 0.75) * 0.035;

      rig.headGroup.rotation.y = this.currentHeadYaw;
      rig.headGroup.rotation.x = this.currentHeadPitch + (isSpeaking ? Math.sin(elapsed * 4.5) * 0.03 : 0);

      // Blinking eyes
      const eyeScaleY = Math.max(0.08, 1 - blinkWeight * 0.92);
      rig.leftEye.scale.y = eyeScaleY;
      rig.rightEye.scale.y = eyeScaleY;

      // Lip-sync mouth bar
      rig.mouthBar.scale.y = isSpeaking ? 1 + lipAmp * 2.4 : 0.75;
      rig.mouthBar.scale.x = isSpeaking ? 0.9 + Math.abs(Math.sin(elapsed * 11)) * 0.35 : 0.85;

      // Halo subtle float
      rig.haloRing.rotation.z = elapsed * 0.6;

      // Left arm gentle presenter gesture
      rig.leftArm.rotation.x = isSpeaking ? -0.45 + Math.sin(elapsed * 3.2) * 0.18 : breath * 0.03;
      rig.leftArm.rotation.z = isSpeaking ? 0.28 : 0.14;

      // Right arm wave on approach or explain when speaking
      const waveOsc = Math.sin(elapsed * 7.8) * 0.35;
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(
        isSpeaking ? -0.28 : -0.14,
        -2.35 + waveOsc * 0.25,
        this.waveAmount
      );
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(
        isSpeaking ? -0.5 + Math.cos(elapsed * 3.6) * 0.2 : -breath * 0.03,
        -0.28,
        this.waveAmount
      );
      rig.rightForearm.rotation.z = THREE.MathUtils.lerp(0, waveOsc * 0.6, this.waveAmount);
      rig.rightForearm.rotation.x = THREE.MathUtils.lerp(isSpeaking ? -0.45 : -0.18, -0.35, this.waveAmount);
    }

    return distToVisitor;
  }

  public dispose(): void {
    if (this.vrm) {
      VRMUtils.deepDispose(this.vrm.scene);
      this.vrm = null;
    }
  }
}
