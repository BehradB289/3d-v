import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildPhotoMemoryBooth,
  buildQuizVipBooth,
  EntertainmentBoothHandle,
} from './booths';
import {
  CollisionWorld,
  isInsideArchitecturalBounds,
  resolveMovementWithCollisions,
  resolveObstaclePushout,
} from './collision';
import {
  APOTHEM,
  ARCH_H,
  ARCH_W,
  BOOTH_POSITIONS,
  EYE_HEIGHT,
  GalleryRoomConfig,
  MUSEUM_DATA,
  PLAYER_RADIUS,
  ROOM_H,
  ROOM_W,
  ROTUNDA_H,
  WALL_T,
} from './constants';
import { PROJECTS } from '../data/projects';
import {
  AnimatedItem,
  BenchRecord,
  buildAutumnCypress,
  buildAutumnPlaneTree,
  buildFallenLeafCarpet,
  buildHeroSculpture,
  buildPathwayLantern,
  buildWetRainPuddles,
  createInteractiveBench,
  LanternHandle,
} from './geometryBuilders';
import {
  computeHallLayout,
  getProjectsForRoom,
  HALL_LAYOUT_CONSTANTS,
} from './hallLayout';
import {
  getAtmosphereForIranHour,
  getIranTimeParts,
  toPersianDigits,
} from './iranAtmosphere';
import { WingGeometryInfo } from './navigation';
import {
  DEFAULT_PERFORMANCE_MODE,
  getPerformanceProfile,
  resolveInitialPerformanceMode,
  shouldRenderProjectBooth,
  shouldShowWelcomeHologram3D,
} from './performanceConfig';
import {
  BoothAssetPool,
  buildProjectBooth,
  ProjectBoothHandle,
} from './projectBooths';
import { ProceduralTextureBank } from './textures';
import { PRESENTER_PODIUM_LOCAL, PresenterUnit } from './vrmPresenter';
import { AutumnWeatherSystem } from './weather';
import { buildWelcomeHologram3D, WelcomeHologramHandle } from './welcomeHologram3D';
import {
  buildEntranceWorkshopWall,
  DEFAULT_WORKSHOP_PHOTOS,
  WORKSHOP_WALL_PLACEMENT,
  WorkshopPhotoEntry,
  WorkshopWallHandle,
} from './workshopWall';

export type ViewMode = 'walk' | 'orbit';
export type MoveDirection = 'forward' | 'backward' | 'left' | 'right';

export interface InteractionTarget {
  type:
    | 'presenter'
    | 'photo-booth'
    | 'quiz-booth'
    | 'project'
    | 'welcome-hologram'
    | 'workshop-wall';
  id: string;
  label: string;
  accentHex?: string;
}

export interface MuseumHudState {
  ready: boolean;
  error: string | null;
  mode: ViewMode;
  performanceMode: boolean;
  welcomeHologramVisible: boolean;
  activeLocationId: string;
  activeTitle: string;
  activeSubtitle: string;
  activeAccentHex: string;
  activeWingId: string | null;
  activeWingProjectCount: number;
  activeWingLengthMeters: number;
  benchActionLabel: string | null;
  nearbyInteraction: InteractionTarget | null;
  isSeated: boolean;
  iranTimeText: string;
  iranPhaseLabel: string;
  toastMessage: string | null;
}

interface WingState extends WingGeometryInfo {
  room: GalleryRoomConfig;
  wing: THREE.Group;
  corridorLight: THREE.PointLight;
  projectCount: number;
  angle: number;
  isDarkRoom: boolean;
}

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const PERF_MODE_STORAGE_KEY = 'shiraz_museum_perf_mode_v2';

export class MuseumEngine {
  private container: HTMLElement;
  private onStateChange: (state: MuseumHudState) => void;
  private onInteractionTrigger?: (target: InteractionTarget) => void;
  private overrideIranHour: number | null;

  private isSoftwareGl: boolean;
  private performanceMode = DEFAULT_PERFORMANCE_MODE;
  private inputPaused = false;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private textureBank!: ProceduralTextureBank;
  private weather!: AutumnWeatherSystem;
  private envTexture: THREE.Texture | null = null;

  private lastFrameMs = 0;
  private elapsedSec = 0;
  private frameCounter = 0;
  private frameId = 0;
  private disposed = false;

  // Dynamic sky & soft Iran-time lighting rig
  private skyDome!: THREE.Mesh;
  private skyUniforms!: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
  };
  private fog!: THREE.FogExp2;
  private hemiLight!: THREE.HemisphereLight;
  private ambientLight!: THREE.AmbientLight;
  private sunLight!: THREE.DirectionalLight;
  private centralLight!: THREE.PointLight;
  private lanterns: LanternHandle[] = [];

  // Scene objects, presenters, booths & full collision registries
  private infiniteGroundMesh!: THREE.Mesh;
  private animatedObjects: AnimatedItem[] = [];
  private interactiveBenches: BenchRecord[] = [];
  private benchHitboxes: THREE.Object3D[] = [];
  private interactionHitboxes: THREE.Object3D[] = [];
  private presenters = new Map<string, PresenterUnit>();
  private booths: EntertainmentBoothHandle[] = [];
  private quizBoothHandle: EntertainmentBoothHandle | null = null;
  private welcomeHologram: WelcomeHologramHandle | null = null;
  private workshopWall: WorkshopWallHandle | null = null;
  private boothAssetPool = new BoothAssetPool();
  private projectBooths: ProjectBoothHandle[] = [];
  private wingStates = new Map<string, WingState>();
  private wingGeomList: WingGeometryInfo[] = [];
  private collisionWorld: CollisionWorld = {
    circles: [],
    obbs: [],
    wings: [],
  };

  // Navigation & interaction state
  private mode: ViewMode = 'walk';
  private activeLocationId = 'entrance';
  private currentWingId: string | null = null;

  private walkPos = new THREE.Vector3(0, EYE_HEIGHT, APOTHEM + 18.8);
  private walkYaw = 0;
  private walkPitch = 0.14;
  private keysPressed: Record<string, boolean> = {};
  private touchMove: Record<MoveDirection, boolean> = {
    forward: false,
    backward: false,
    left: false,
    right: false,
  };
  private joystickInput = { x: 0, y: 0 };

  private seatedBench: BenchRecord | null = null;
  private nearbyBench: BenchRecord | null = null;
  private nearbyInteraction: InteractionTarget | null = null;
  private seatCamLerp = new THREE.Vector3();

  private orbitTarget = new THREE.Vector3(0, 2.2, 0);
  private desiredOrbitTarget = new THREE.Vector3(0, 2.2, 0);
  private orbitSpherical = { radius: 46, phi: 1.02, theta: 0.42 };
  private desiredOrbitSpherical = { radius: 46, phi: 1.02, theta: 0.42 };

  // Pointer & raycast state
  private isPointerDown = false;
  private pointerButton = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private pinchStartDist = 0;
  private pinchStartRadius = 46;
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();

  // Reusable scratch vectors (zero per-frame allocations)
  private scratchLookTarget = new THREE.Vector3();
  private scratchRight = new THREE.Vector3();
  private scratchForward = new THREE.Vector3();
  private scratchSunDir = new THREE.Vector3();
  private scratchWorldPos = new THREE.Vector3();
  private scratchQuat = new THREE.Quaternion();
  private scratchEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  // HUD state sync
  private iranTimeText = '';
  private iranPhaseLabel = '';
  private lastAtmosphereSyncMs = 0;
  private toastMessage: string | null = null;
  private toastTimer: number | null = null;

  // Bound event listeners for clean unmount
  private boundHandlers: Array<{
    target: EventTarget;
    type: string;
    listener: EventListenerOrEventListenerObject;
    options?: AddEventListenerOptions;
  }> = [];

  constructor(
    container: HTMLElement,
    onStateChange: (state: MuseumHudState) => void,
    overrideIranHour: number | null = null,
    onInteractionTrigger?: (target: InteractionTarget) => void
  ) {
    this.container = container;
    this.onStateChange = onStateChange;
    this.overrideIranHour = overrideIranHour;
    this.onInteractionTrigger = onInteractionTrigger;
    this.isSoftwareGl = detectSoftwareGl();
    this.collisionWorld.wings = this.wingGeomList;

    try {
      const savedPerf = window.localStorage.getItem(PERF_MODE_STORAGE_KEY);
      this.performanceMode = resolveInitialPerformanceMode(savedPerf);
    } catch {
      this.performanceMode = DEFAULT_PERFORMANCE_MODE;
    }

    try {
      this.init();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.emitState(false, `خطا در بارگذاری محیط سه‌بعدی: ${msg}`);
    }
  }

  private init(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.2, 1600);
    this.camera.position.copy(this.walkPos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      logarithmicDepthBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    // Subtle procedural studio environment for velvety metallic/glass reflections
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.36;
    pmremGenerator.dispose();

    this.textureBank = new ProceduralTextureBank(
      this.renderer.capabilities.getMaxAnisotropy()
    );

    this.setupSkyAndSoftLighting();
    this.buildExteriorAutumnEnvironment();
    this.buildCentralRotunda();

    MUSEUM_DATA.rooms.forEach((room) => {
      this.initCategoryGalleryWing(room);
    });

    this.weather = new AutumnWeatherSystem();
    this.scene.add(this.weather.group);

    // Apply saved performance mode ("حالت بهینه") cleanly
    this.applyPerformanceSettings(this.performanceMode);

    // Apply live Iran time atmosphere immediately before first frame
    this.syncIranAtmosphere(true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.setupInputListeners();
    this.emitState(true, null);
    this.startLoop();
  }

  private addBenchWithCollider(
    parent: THREE.Object3D,
    localPos: THREE.Vector3,
    rotY: number,
    label: string,
    colliderId: string
  ): void {
    const bench = createInteractiveBench(
      parent,
      localPos,
      rotY,
      label,
      this.interactiveBenches,
      this.benchHitboxes
    );
    this.scene.updateMatrixWorld(true);
    bench.group.getWorldPosition(this.scratchWorldPos);
    bench.group.getWorldQuaternion(this.scratchQuat);
    this.scratchEuler.setFromQuaternion(this.scratchQuat, 'YXZ');

    this.collisionWorld.obbs.push({
      id: colliderId,
      cx: this.scratchWorldPos.x,
      cz: this.scratchWorldPos.z,
      halfW: 1.28,
      halfD: 0.44,
      rotY: this.scratchEuler.y,
    });
  }

  private setupSkyAndSoftLighting(): void {
    this.fog = new THREE.FogExp2(0xd8d0c4, 0.0052);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0xd8d0c4);

    // Soft velvety gradient sky dome with diffused sun/moon glow
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x92a6b8) },
      uHorizonColor: { value: new THREE.Color(0xded5c8) },
      uSunColor: { value: new THREE.Color(0xffead1) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.6, 0.4).normalize() },
    };

    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        varying vec3 vWorldDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          float blend = pow(h, 0.58);
          vec3 col = mix(uHorizonColor, uTopColor, blend);
          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunAmt, 14.0) * 0.14;
          col += uSunColor * pow(sunAmt, 3.0) * 0.05;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(720, 24, 16), skyMat);
    this.scene.add(this.skyDome);

    // Soft atmospheric hemisphere fill (velvety sky-to-warm-autumn-earth bounce)
    this.hemiLight = new THREE.HemisphereLight(0xf2ece4, 0x82674d, 0.88);
    this.scene.add(this.hemiLight);

    // Gentle low ambient to prevent muddy shadows without washing out depth
    this.ambientLight = new THREE.AmbientLight(0xe6dfd6, 0.28);
    this.scene.add(this.ambientLight);

    // Diffused soft sunlight / moonlight
    this.sunLight = new THREE.DirectionalLight(0xffead1, 0.74);
    this.sunLight.position.set(28, 42, 26);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = 1024;
      this.sunLight.shadow.mapSize.height = 1024;
      this.sunLight.shadow.camera.near = 5;
      this.sunLight.shadow.camera.far = 140;
      const d = 46;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.025;
      this.sunLight.shadow.radius = 4;
    }
    this.scene.add(this.sunLight);

    // Warm cozy rotunda interior dome glow (strengthens softly at dusk & night)
    this.centralLight = new THREE.PointLight(0xfff0db, 0.65, 34, 1.4);
    this.centralLight.position.set(0, 7.2, 0);
    this.scene.add(this.centralLight);
  }

  private syncIranAtmosphere(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastAtmosphereSyncMs < 1000) return;
    this.lastAtmosphereSyncMs = now;

    const timeParts = getIranTimeParts(new Date(), this.overrideIranHour);
    const atm = getAtmosphereForIranHour(timeParts.decimalHour);

    this.skyUniforms.uTopColor.value.setHex(atm.skyTopHex);
    this.skyUniforms.uHorizonColor.value.setHex(atm.skyHorizonHex);
    this.skyUniforms.uSunColor.value.setHex(atm.sunHex);
    this.scratchSunDir.set(atm.sunPosition[0], atm.sunPosition[1], atm.sunPosition[2]).normalize();
    this.skyUniforms.uSunDir.value.copy(this.scratchSunDir);

    (this.scene.background as THREE.Color).setHex(atm.fogHex);
    this.fog.color.setHex(atm.fogHex);
    this.fog.density = atm.fogDensity;

    const perfProfile = getPerformanceProfile(
      this.performanceMode,
      this.isSoftwareGl,
      window.devicePixelRatio || 1
    );

    this.hemiLight.color.setHex(atm.hemiSkyHex);
    this.hemiLight.groundColor.setHex(atm.hemiGroundHex);
    this.hemiLight.intensity = atm.hemiIntensity * perfProfile.hemiLightMultiplier;

    this.ambientLight.color.setHex(atm.ambientHex);
    this.ambientLight.intensity = atm.ambientIntensity + perfProfile.ambientLightBonus;

    this.sunLight.color.setHex(atm.sunHex);
    this.sunLight.intensity = atm.sunIntensity;
    this.sunLight.position.set(atm.sunPosition[0], atm.sunPosition[1], atm.sunPosition[2]);

    this.centralLight.color.setHex(atm.centralLightHex);
    this.centralLight.intensity = atm.centralLightIntensity;

    this.renderer.toneMappingExposure = atm.exposure + perfProfile.exposureBonus;
    this.scene.environmentIntensity = atm.environmentIntensity;

    // Update exterior autumn lanterns smoothly for dusk & night
    for (const lantern of this.lanterns) {
      lantern.bulbMat.emissiveIntensity = 0.14 + atm.lanternGlow * 1.45;
      if (lantern.pointLight) {
        lantern.pointLight.intensity = this.performanceMode ? 0 : atm.lanternGlow * 1.35;
      }
    }

    if (this.weather) {
      this.weather.applyAtmosphere(atm.rainColorHex, atm.rainOpacity);
    }

    const changedText =
      this.iranTimeText !== timeParts.formattedTime ||
      this.iranPhaseLabel !== atm.phaseLabel;
    this.iranTimeText = timeParts.formattedTime;
    this.iranPhaseLabel = atm.phaseLabel;
    if (changedText && !force) {
      this.emitState(true, null);
    }
  }

  private buildCentralRotunda(): void {
    const rotundaGroup = new THREE.Group();
    const outerR = APOTHEM / Math.cos(Math.PI / 8);

    const floorGeo = new THREE.CylinderGeometry(outerR, outerR, 0.24, 8);
    floorGeo.rotateY(Math.PI / 8);
    const floor = new THREE.Mesh(
      floorGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.textureBank.getFloorTexture('rotundaMarble'),
        roughness: 0.3,
        metalness: 0.06,
      })
    );
    floor.position.y = -0.12;
    floor.receiveShadow = true;
    rotundaGroup.add(floor);

    [4.5, 9.5, 13.2].forEach((r, idx) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r, r + (idx === 1 ? 0.22 : 0.12), 48),
        new THREE.MeshStandardMaterial({
          color: 0xc89f3f,
          metalness: 0.72,
          roughness: 0.3,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.018;
      rotundaGroup.add(ring);
    });

    // Central reflection pool & kinetic monument
    const poolCurb = new THREE.Mesh(
      new THREE.CylinderGeometry(3.55, 3.8, 0.42, 36),
      new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.3 })
    );
    poolCurb.position.y = 0.21;
    poolCurb.receiveShadow = true;
    rotundaGroup.add(poolCurb);

    this.collisionWorld.circles.push({
      id: 'central-pool',
      x: 0,
      z: 0,
      radius: 3.85,
    });

    const water = new THREE.Mesh(
      new THREE.CircleGeometry(3.25, 36),
      new THREE.MeshStandardMaterial({
        color: 0x3b7a8c,
        metalness: 0.78,
        roughness: 0.12,
        emissive: 0x164e63,
        emissiveIntensity: 0.12,
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.43;
    rotundaGroup.add(water);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.35, 1.35, 24),
      new THREE.MeshStandardMaterial({ color: 0xf1ebe1, roughness: 0.3 })
    );
    plinth.position.y = 0.85;
    plinth.castShadow = true;
    rotundaGroup.add(plinth);

    const monument = new THREE.Group();
    monument.position.y = 2.9;
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4a438,
      metalness: 0.82,
      roughness: 0.22,
    });
    const amberCoreMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xd97706,
      emissiveIntensity: 0.34,
      metalness: 0.48,
      roughness: 0.24,
    });
    const outerGyro = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.06, 16, 56), goldMat);
    const innerGyro = new THREE.Mesh(
      new THREE.TorusGeometry(1.02, 0.05, 16, 48),
      new THREE.MeshStandardMaterial({ color: 0x14b8a6, metalness: 0.65, roughness: 0.24 })
    );
    innerGyro.rotation.x = Math.PI / 3;
    const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), amberCoreMat);
    monument.add(outerGyro, innerGyro, centerGem);
    rotundaGroup.add(monument);

    this.animatedObjects.push({ obj: outerGyro, type: 'spin', speedX: 0.2, speedY: 0.36 });
    this.animatedObjects.push({ obj: innerGyro, type: 'spin', speedX: -0.32, speedY: 0.26 });
    this.animatedObjects.push({ obj: monument, type: 'spinY', speed: 0.14 });

    // Eight fluted corner columns
    const colMat = new THREE.MeshStandardMaterial({
      color: 0xf0eae0,
      roughness: 0.42,
      metalness: 0.04,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xc89f3f,
      metalness: 0.68,
      roughness: 0.28,
    });
    for (let i = 0; i < 8; i++) {
      const cornerAngle = (i + 0.5) * (Math.PI / 4);
      const cx = Math.sin(cornerAngle) * outerR;
      const cz = Math.cos(cornerAngle) * outerR;

      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, ROTUNDA_H, 16), colMat);
      col.position.set(cx, ROTUNDA_H / 2, cz);
      col.castShadow = true;
      col.receiveShadow = true;

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.66, 0.52, 16), capMat);
      cap.position.set(cx, ROTUNDA_H - 0.24, cz);
      rotundaGroup.add(col, cap);

      this.collisionWorld.circles.push({
        id: `rotunda-col-${i}`,
        x: cx,
        z: cz,
        radius: 0.78,
      });
    }

    // Add rotundaGroup to scene before registering world-space bench colliders
    this.scene.add(rotundaGroup);

    // Four interactive benches facing the central pool (with exact OBB colliders)
    [0.5, 2.5, 4.5, 6.5].forEach((idx, bNum) => {
      const a = idx * (Math.PI / 4);
      this.addBenchWithCollider(
        rotundaGroup,
        new THREE.Vector3(Math.sin(a) * 6.9, 0, Math.cos(a) * 6.9),
        a + Math.PI,
        'نیمکت تالار مرکزی',
        `rotunda-bench-${bNum}`
      );
    });

    // Two 3D Entertainment & Souvenir Booths flanking the northern panoramic glass
    const photoBooth = buildPhotoMemoryBooth(this.textureBank);
    const quizBooth = buildQuizVipBooth(this.textureBank);
    rotundaGroup.add(photoBooth.group, quizBooth.group);
    this.booths.push(photoBooth, quizBooth);
    this.quizBoothHandle = quizBooth;
    this.interactionHitboxes.push(photoBooth.hitbox, quizBooth.hitbox);

    this.collisionWorld.obbs.push(
      {
        id: 'booth-photo',
        cx: BOOTH_POSITIONS.photoBooth.x,
        cz: BOOTH_POSITIONS.photoBooth.z,
        halfW: 1.62,
        halfD: 0.92,
        rotY: BOOTH_POSITIONS.photoBooth.rotY,
      },
      {
        id: 'booth-quiz',
        cx: BOOTH_POSITIONS.quizBooth.x,
        cz: BOOTH_POSITIONS.quizBooth.z,
        halfW: 1.62,
        halfD: 0.92,
        rotY: BOOTH_POSITIONS.quizBooth.rotY,
      }
    );

    // In-World Floating 3D Welcome Hologram inside the Central Hall (hidden in Performance Mode)
    this.welcomeHologram = buildWelcomeHologram3D(
      this.renderer.capabilities.getMaxAnisotropy()
    );
    rotundaGroup.add(this.welcomeHologram.group);
    this.interactionHitboxes.push(this.welcomeHologram.hitbox);

    this.buildEntrancePortal(rotundaGroup);
    this.buildPanoramicConservatory(rotundaGroup);

    // Ribbed glass dome
    const domeDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(outerR + 0.08, outerR + 0.08, 1.2, 8, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xe5ddd0, roughness: 0.45, side: THREE.DoubleSide })
    );
    domeDrum.rotation.y = Math.PI / 8;
    domeDrum.position.y = ROTUNDA_H + 0.6;
    rotundaGroup.add(domeDrum);

    const domeGlass = new THREE.Mesh(
      new THREE.SphereGeometry(outerR - 0.3, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2.25),
      new THREE.MeshStandardMaterial({
        color: 0xd6e0ea,
        transparent: true,
        opacity: 0.24,
        roughness: 0.1,
        metalness: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    domeGlass.position.y = ROTUNDA_H + 0.5;
    rotundaGroup.add(domeGlass);

    const ribMat = new THREE.MeshStandardMaterial({
      color: 0x333a45,
      metalness: 0.62,
      roughness: 0.34,
    });
    for (let i = 0; i < 8; i++) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(outerR - 0.25, 0.14, 8, 32, Math.PI / 2.25),
        ribMat
      );
      rib.position.y = ROTUNDA_H + 0.5;
      rib.rotation.y = i * (Math.PI / 4);
      rotundaGroup.add(rib);
    }

    const oculus = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.25, 12, 32), capMat);
    oculus.rotation.x = Math.PI / 2;
    oculus.position.y = ROTUNDA_H + 14.3;
    rotundaGroup.add(oculus);
  }

  private buildEntrancePortal(parent: THREE.Object3D): void {
    const g = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.62 });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x2c2826,
      metalness: 0.5,
      roughness: 0.36,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc89f3f,
      metalness: 0.72,
      roughness: 0.28,
    });
    const zWall = APOTHEM;
    const entArchW = 5.2;
    const entArchH = 5.2;

    const pierW = (11.2 - entArchW) / 2;
    const leftPier = new THREE.Mesh(new THREE.BoxGeometry(pierW, entArchH, WALL_T), wallMat);
    leftPier.position.set(-(entArchW / 2 + pierW / 2), entArchH / 2, zWall);
    const rightPier = new THREE.Mesh(new THREE.BoxGeometry(pierW, entArchH, WALL_T), wallMat);
    rightPier.position.set(entArchW / 2 + pierW / 2, entArchH / 2, zWall);

    const headerH = ROTUNDA_H - entArchH;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.2, headerH, WALL_T), wallMat);
    lintel.position.set(0, entArchH + headerH / 2, zWall);

    const threshold = new THREE.Mesh(
      new THREE.BoxGeometry(entArchW + 0.16, 0.024, WALL_T + 0.08),
      brassMat
    );
    threshold.position.set(0, 0.012, zWall);

    // Rain-dampened stone entrance approach walkway
    const walkwayLen = 22.5;
    const walkway = new THREE.Mesh(
      new THREE.BoxGeometry(12.4, 0.22, walkwayLen),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.textureBank.getFloorTexture('plazaStone'),
        roughness: 0.34, // subtly dampened by soft autumn rain
        metalness: 0.08,
      })
    );
    walkway.position.set(0, -0.11, zWall + 0.02 + walkwayLen / 2);
    walkway.receiveShadow = true;

    const canopyDepth = 5.2;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.42, canopyDepth), frameMat);
    canopy.position.set(0, entArchH + 0.21, zWall + WALL_T / 2 + canopyDepth / 2);
    canopy.castShadow = true;

    [-4.6, 4.6].forEach((cx, idx) => {
      const cz = zWall + WALL_T / 2 + canopyDepth - 0.55;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, entArchH, 16), wallMat);
      c.position.set(cx, entArchH / 2, cz);
      c.castShadow = true;
      g.add(c);
      this.collisionWorld.circles.push({
        id: `entrance-canopy-col-${idx}`,
        x: cx,
        z: cz,
        radius: 0.42,
      });
    });

    // Grand entrance exhibition billboard
    const bannerBoard = new THREE.Mesh(new THREE.BoxGeometry(9.8, 2.65, 0.24), frameMat);
    bannerBoard.position.set(0, entArchH + 1.75, zWall + WALL_T / 2 + canopyDepth - 0.1);
    bannerBoard.castShadow = true;

    const bannerFront = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 2.45),
      new THREE.MeshBasicMaterial({ map: this.textureBank.createEntranceBannerTexture() })
    );
    bannerFront.position.set(0, entArchH + 1.75, zWall + WALL_T / 2 + canopyDepth + 0.04);

    // Right-side entrance directory totem (left side is dedicated to the "مدرسه من" photo wall)
    {
      const tx = 4.15;
      const rotY = -0.22;
      const totemGroup = new THREE.Group();
      totemGroup.position.set(tx, 0, zWall + 8.0);
      totemGroup.rotation.y = rotY;

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.65), frameMat);
      base.position.y = 0.09;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.58, 2.95, 0.16), frameMat);
      body.position.y = 1.65;
      body.castShadow = true;

      const posterFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.46, 2.75),
        new THREE.MeshBasicMaterial({
          map: this.textureBank.createEntranceTotemPosterTexture(false),
        })
      );
      posterFace.position.set(0, 1.65, 0.09);

      totemGroup.add(base, body, posterFace);
      g.add(totemGroup);

      this.collisionWorld.obbs.push({
        id: 'entrance-totem-right',
        cx: tx,
        cz: zWall + 8.0,
        halfW: 0.92,
        halfD: 0.38,
        rotY,
      });
    }

    // Four warm autumn pathway lanterns flanking the approach walkway (with circle colliders)
    const lanternPositions: Array<[number, number, boolean]> = [
      [-5.6, zWall + 6.5, true],
      [5.6, zWall + 6.5, true],
      [-5.6, zWall + 18.2, false],
      [5.6, zWall + 18.2, false],
    ];
    lanternPositions.forEach(([lx, lz, hasLight], idx) => {
      const { group: lGroup, handle } = buildPathwayLantern(hasLight);
      lGroup.position.set(lx, 0, lz);
      g.add(lGroup);
      this.lanterns.push(handle);
      this.collisionWorld.circles.push({
        id: `entrance-lantern-${idx}`,
        x: lx,
        z: lz,
        radius: 0.32,
      });
    });

    // Freestanding 3D Entrance Workshop Photo Wall ("دیوار کارگاه‌ها") with 5 GitHub-editable photos
    this.workshopWall = buildEntranceWorkshopWall(
      this.renderer.capabilities.getMaxAnisotropy()
    );
    g.add(this.workshopWall.group);
    this.interactionHitboxes.push(this.workshopWall.hitbox);
    this.collisionWorld.obbs.push({
      id: 'entrance-workshop-wall',
      cx: WORKSHOP_WALL_PLACEMENT.x,
      cz: WORKSHOP_WALL_PLACEMENT.z,
      halfW: WORKSHOP_WALL_PLACEMENT.halfW,
      halfD: WORKSHOP_WALL_PLACEMENT.halfD,
      rotY: WORKSHOP_WALL_PLACEMENT.rotY,
    });

    g.add(leftPier, rightPier, lintel, threshold, walkway, canopy, bannerBoard, bannerFront);
    parent.add(g);

    // Two welcome benches on the exterior plaza (positioned cleanly clear of Workshop Wall)
    this.addBenchWithCollider(
      g,
      new THREE.Vector3(-4.8, 0, zWall + 15.8),
      Math.PI / 2,
      'نیمکت ورودی نمایشگاه',
      'entrance-bench-left'
    );
    this.addBenchWithCollider(
      g,
      new THREE.Vector3(4.8, 0, zWall + 15.8),
      -Math.PI / 2,
      'نیمکت ورودی نمایشگاه',
      'entrance-bench-right'
    );
  }

  private buildPanoramicConservatory(parent: THREE.Object3D): void {
    const g = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xefe9df, roughness: 0.48 });
    const mullionMat = new THREE.MeshStandardMaterial({
      color: 0x222731,
      metalness: 0.62,
      roughness: 0.32,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xd6e0ea,
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      depthWrite: false,
    });
    const zWall = -APOTHEM;

    const pierW = 2.0;
    const winW = 7.6;
    const pL = new THREE.Mesh(new THREE.BoxGeometry(pierW, ROTUNDA_H, WALL_T), wallMat);
    pL.position.set(-(winW / 2 + pierW / 2), ROTUNDA_H / 2, zWall);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(pierW, ROTUNDA_H, WALL_T), wallMat);
    pR.position.set(winW / 2 + pierW / 2, ROTUNDA_H / 2, zWall);

    const headerH = 1.8;
    const curbH = 0.55;
    const header = new THREE.Mesh(new THREE.BoxGeometry(winW, headerH, WALL_T), wallMat);
    header.position.set(0, ROTUNDA_H - headerH / 2, zWall);
    const baseCurb = new THREE.Mesh(new THREE.BoxGeometry(winW, curbH, WALL_T), wallMat);
    baseCurb.position.set(0, curbH / 2, zWall);

    const glassH = ROTUNDA_H - headerH - curbH;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(winW, glassH, 0.1), glassMat);
    glass.position.set(0, curbH + glassH / 2, zWall);
    g.add(pL, pR, header, baseCurb, glass);

    [-2.5, 0, 2.5].forEach((mx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, glassH, 0.18), mullionMat);
      m.position.set(mx, curbH + glassH / 2, zWall);
      g.add(m);
    });
    [3.2, 5.6].forEach((my) => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.1, 0.18), mullionMat);
      h.position.set(0, my, zWall);
      g.add(h);
    });

    const vistaSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 1.45),
      new THREE.MeshBasicMaterial({
        map: this.textureBank.createSignTexture(
          'آثار و پروژه‌های برگزیده',
          'کودکستان، ابتدایی و متوسطه • نمایشگاه پاییزی ویترین',
          '#d97706',
          true
        ),
      })
    );
    vistaSign.position.set(0, ROTUNDA_H - headerH / 2, zWall + WALL_T / 2 + 0.03);
    g.add(vistaSign);

    // Autumn Shiraz garden visible through the panoramic conservatory glass
    const planter = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.7, 0.4, 28),
      new THREE.MeshStandardMaterial({ color: 0xe3dbd0, roughness: 0.72 })
    );
    planter.position.set(0, 0.12, zWall - 6.8);
    const autumnBed = new THREE.Mesh(
      new THREE.CylinderGeometry(4.0, 4.0, 0.44, 28),
      new THREE.MeshStandardMaterial({ color: 0x62563c, roughness: 0.92 })
    );
    autumnBed.position.set(0, 0.14, zWall - 6.8);
    g.add(planter, autumnBed);

    const centerPlane = buildAutumnPlaneTree(1.28, 2);
    centerPlane.position.set(0, 0.3, zWall - 6.8);
    const cLeft = buildAutumnCypress(1.02, 0);
    cLeft.position.set(-2.3, 0.3, zWall - 5.6);
    const cRight = buildAutumnCypress(1.08, 1);
    cRight.position.set(2.3, 0.3, zWall - 5.6);
    g.add(centerPlane, cLeft, cRight);

    parent.add(g);
  }

  private initCategoryGalleryWing(room: GalleryRoomConfig): void {
    const hallProjects = getProjectsForRoom(room.id, PROJECTS);
    const layout = computeHallLayout(room.id, room.shortName, hallProjects);
    const totalWingLen = layout.totalLength;

    const wing = new THREE.Group();
    const angle = room.sector * (Math.PI / 4);
    wing.rotation.y = angle;

    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    const tanX = Math.cos(angle);
    const tanZ = -Math.sin(angle);

    const isDarkRoom = ['slate', 'graphite', 'industrial'].includes(room.floorType);
    const wallMat = new THREE.MeshStandardMaterial({ color: room.wallColor, roughness: 0.68 });
    const featureMat = new THREE.MeshStandardMaterial({
      color: room.featureWallColor,
      roughness: 0.52,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: room.accentNum,
      metalness: 0.48,
      roughness: 0.28,
      emissive: room.accentNum,
      emissiveIntensity: 0.24,
    });
    const darkFrameMat = new THREE.MeshStandardMaterial({
      color: 0x1e2530,
      roughness: 0.38,
      metalness: 0.55,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xd6e0ea,
      transparent: true,
      opacity: 0.2,
      roughness: 0.1,
      depthWrite: false,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc89f3f,
      metalness: 0.72,
      roughness: 0.28,
    });

    const zStart = APOTHEM;
    const zEnd = APOTHEM + totalWingLen;
    const halfW = ROOM_W / 2;

    // 1. Entrance Archway Portal
    const pierW = (ROOM_W + 0.4 - ARCH_W) / 2;
    const pierL = new THREE.Mesh(new THREE.BoxGeometry(pierW, ARCH_H, WALL_T), wallMat);
    pierL.position.set(-(ARCH_W / 2 + pierW / 2), ARCH_H / 2, zStart);
    const pierR = new THREE.Mesh(new THREE.BoxGeometry(pierW, ARCH_H, WALL_T), wallMat);
    pierR.position.set(ARCH_W / 2 + pierW / 2, ARCH_H / 2, zStart);

    const headerH = ROTUNDA_H - ARCH_H;
    const archHeader = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.4, headerH, WALL_T), wallMat);
    archHeader.position.set(0, ARCH_H + headerH / 2, zStart);

    const threshold = new THREE.Mesh(
      new THREE.BoxGeometry(ARCH_W + 0.14, 0.024, WALL_T + 0.08),
      brassMat
    );
    threshold.position.set(0, 0.012, zStart);

    const trimBar = new THREE.Mesh(new THREE.BoxGeometry(ARCH_W, 0.1, WALL_T + 0.06), accentMat);
    trimBar.position.set(0, ARCH_H - 0.05, zStart);

    const portalSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.42),
      new THREE.MeshBasicMaterial({
        map: this.textureBank.createSignTexture(
          room.title,
          `${room.school} • ${toPersianDigits(layout.projectCount)} پروژه`,
          room.accentHex,
          true
        ),
      })
    );
    portalSign.position.set(0, 6.55, zStart - WALL_T / 2 - 0.03);
    portalSign.rotation.y = Math.PI;

    wing.add(pierL, pierR, archHeader, threshold, trimBar, portalSign);

    // 2. Exact Data-Driven Architectural Shell (Floors, Modular Window Bays, Structural Ribs, Skylights)
    const numVisualBays = Math.max(1, Math.round(totalWingLen / 16.5));
    const baySpan = totalWingLen / numVisualBays;

    for (let k = 0; k < numVisualBays; k++) {
      const bayZStart = zStart + k * baySpan;
      const bayZEnd = k === numVisualBays - 1 ? zEnd : zStart + (k + 1) * baySpan;
      const floorStart = k === 0 ? bayZStart + 0.02 : bayZStart;
      const floorLen = bayZEnd - floorStart;
      const floorMidZ = floorStart + floorLen / 2;

      const wallStart = k === 0 ? bayZStart + WALL_T / 2 : bayZStart;
      const wallLen = bayZEnd - wallStart;
      const wallMidZ = wallStart + wallLen / 2;

      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(ROOM_W + 0.4, 0.24, floorLen),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: this.textureBank.getFloorTexture(room.floorType),
          roughness: isDarkRoom ? 0.34 : 0.28,
          metalness: isDarkRoom ? 0.14 : 0.06,
        })
      );
      floor.position.set(0, -0.12, floorMidZ);
      floor.receiveShadow = true;
      wing.add(floor);

      if (k > 0) {
        const seamStrip = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.018, 0.14), brassMat);
        seamStrip.position.set(0, 0.009, bayZStart);
        const ribL = new THREE.Mesh(new THREE.BoxGeometry(0.42, ROOM_H, 0.46), wallMat);
        ribL.position.set(-halfW + 0.21, ROOM_H / 2, bayZStart);
        const ribR = new THREE.Mesh(new THREE.BoxGeometry(0.42, ROOM_H, 0.46), wallMat);
        ribR.position.set(halfW - 0.21, ROOM_H / 2, bayZStart);
        const ribTop = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W - 0.84, 0.55, 0.46), wallMat);
        ribTop.position.set(0, ROOM_H - 0.275, bayZStart);
        const ribGlow = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W - 0.9, 0.08, 0.14), accentMat);
        ribGlow.position.set(0, ROOM_H - 0.58, bayZStart);
        wing.add(seamStrip, ribL, ribR, ribTop, ribGlow);
      }

      const winLen = Math.min(4.8, Math.max(2.6, wallLen * 0.3));
      const segLen = Math.max(0.5, (wallLen - winLen) / 2);

      [-1, 1].forEach((side) => {
        const wallX = side * (halfW + 0.225);

        const frontSeg = new THREE.Mesh(new THREE.BoxGeometry(0.45, ROOM_H, segLen), wallMat);
        frontSeg.position.set(wallX, ROOM_H / 2, wallStart + segLen / 2);

        const backSeg = new THREE.Mesh(new THREE.BoxGeometry(0.45, ROOM_H, segLen), wallMat);
        backSeg.position.set(wallX, ROOM_H / 2, bayZEnd - segLen / 2);

        const winTop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, winLen), wallMat);
        winTop.position.set(wallX, ROOM_H - 0.7, wallMidZ);

        const winBot = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, winLen), wallMat);
        winBot.position.set(wallX, 0.425, wallMidZ);

        const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, ROOM_H - 2.25, winLen), glassMat);
        winGlass.position.set(wallX, 0.85 + (ROOM_H - 2.25) / 2, wallMidZ);

        const coveStrip = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.1, wallLen - 0.16),
          accentMat
        );
        coveStrip.position.set(side * (halfW - 0.04), ROOM_H - 0.12, wallMidZ);

        wing.add(frontSeg, backSeg, winTop, winBot, winGlass, coveStrip);

        // High gallery theme posters mounted cleanly above project booth sightline (Y = 4.25)
        if (segLen >= 2.2) {
          [0, 1].forEach((idx) => {
            const pIdx = (side === -1 ? 0 : 2) + idx;
            const tagTitle = room.wallTags[(pIdx + k) % room.wallTags.length];
            const pz = idx === 0 ? wallStart + segLen / 2 : bayZEnd - segLen / 2;

            const posterTex = this.textureBank.createGalleryPosterTexture(
              tagTitle,
              room.title,
              room.accentHex,
              room.sector + pIdx + k * 3,
              isDarkRoom
            );
            const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.05, 1.65), darkFrameMat);
            frame.position.set(side * (halfW - 0.06), 4.3, pz);

            const art = new THREE.Mesh(
              new THREE.PlaneGeometry(1.48, 1.84),
              new THREE.MeshBasicMaterial({ map: posterTex })
            );
            art.position.set(side * (halfW - 0.12), 4.3, pz);
            art.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
            wing.add(frame, art);
          });
        }
      });

      const roofSlabL = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.34, wallLen), wallMat);
      roofSlabL.position.set(-(halfW - 1.45), ROOM_H + 0.17, wallMidZ);
      const roofSlabR = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.34, wallLen), wallMat);
      roofSlabR.position.set(halfW - 1.45, ROOM_H + 0.17, wallMidZ);
      const skylight = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W - 6.0, 0.1, wallLen - 0.4), glassMat);
      skylight.position.set(0, ROOM_H + 0.24, wallMidZ);
      wing.add(roofSlabL, roofSlabR, skylight);
    }

    // 3. Closed Back Feature Wall positioned exactly at the end of the project rows
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.9, ROOM_H, 0.52), featureMat);
    backWall.position.set(0, ROOM_H / 2, zEnd + 0.26);
    backWall.receiveShadow = true;

    const backTrim = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W - 0.4, 0.09, 0.08), accentMat);
    backTrim.position.set(0, ROOM_H - 0.15, zEnd - 0.04);

    const backSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 1.45),
      new THREE.MeshBasicMaterial({
        map: this.textureBank.createSignTexture(
          room.title,
          `${toPersianDigits(layout.projectCount)} پروژه برگزیده نمایشگاهی • ${room.themeName}`,
          room.accentHex,
          true
        ),
      })
    );
    backSign.position.set(0, 4.9, zEnd - 0.03);
    backSign.rotation.y = Math.PI;
    wing.add(backWall, backTrim, backSign);

    // 4. Single Lightweight Moving Corridor Fill Light (Zero per-desk PointLights)
    const corridorLight = new THREE.PointLight(
      room.lightColor,
      isDarkRoom ? 1.05 : 0.72,
      30,
      1.4
    );
    corridorLight.position.set(0, ROOM_H - 1.1, APOTHEM + Math.min(12, totalWingLen / 2));
    wing.add(corridorLight);

    // 5. Entrance Hero Sculpture Plinth (non-overlapping with VRM presenter podium & first booth row)
    const heroZ = layout.heroLocalZ;
    const heroPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(
        HALL_LAYOUT_CONSTANTS.heroPlinthRadius * 0.92,
        HALL_LAYOUT_CONSTANTS.heroPlinthRadius,
        0.96,
        28
      ),
      new THREE.MeshStandardMaterial({
        color: isDarkRoom ? 0x1e2736 : 0xf4f0e8,
        roughness: 0.3,
      })
    );
    heroPlinth.position.set(0, 0.48, heroZ);
    heroPlinth.castShadow = true;
    heroPlinth.receiveShadow = true;

    const heroRing = new THREE.Mesh(
      new THREE.TorusGeometry(HALL_LAYOUT_CONSTANTS.heroPlinthRadius * 0.96, 0.042, 12, 36),
      accentMat
    );
    heroRing.rotation.x = Math.PI / 2;
    heroRing.position.set(0, 0.96, heroZ);

    const heroSculpture = buildHeroSculpture(room.heroType, room.accentNum, this.animatedObjects);
    heroSculpture.position.set(0, 1.02, heroZ);
    heroSculpture.scale.setScalar(0.88);
    wing.add(heroPlinth, heroRing, heroSculpture);

    this.collisionWorld.circles.push({
      id: `hero-plinth-${room.id}`,
      x: dirX * heroZ,
      z: dirZ * heroZ,
      radius: layout.heroColliderRadius,
    });

    // 6. Dedicated 3D VRM AI Presenter on luminous podium at the right side of hall entrance
    const presenter = new PresenterUnit(room, this.textureBank);
    wing.add(presenter.group);
    this.presenters.set(room.id, presenter);
    this.interactionHitboxes.push(presenter.hitbox);

    // 7. Data-Driven 3D Project Desks & Booths (Hall Architecture + Personal Project Theme)
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const createdBooths: Array<{ handle: ProjectBoothHandle; localRotY: number; halfW: number; halfD: number }> = [];
    for (const slot of layout.boothSlots) {
      const boothHandle = buildProjectBooth(slot, this.boothAssetPool, maxAniso);
      wing.add(boothHandle.group);
      this.projectBooths.push(boothHandle);
      this.interactionHitboxes.push(boothHandle.hitbox);
      createdBooths.push({
        handle: boothHandle,
        localRotY: slot.localRotY,
        halfW: slot.halfW,
        halfD: slot.halfD,
      });
    }

    this.scene.add(wing);
    wing.updateMatrixWorld(true);

    // Register exact world-space circle collider for the presenter podium
    const podiumWorld = presenter.getWorldPosition(new THREE.Vector3());
    this.collisionWorld.circles.push({
      id: `presenter-podium-${room.id}`,
      x: podiumWorld.x,
      z: podiumWorld.z,
      radius: PRESENTER_PODIUM_LOCAL.radius + 0.1,
    });

    // Register exact world-space OBB colliders & world positions for every project desk
    for (const entry of createdBooths) {
      entry.handle.group.getWorldPosition(entry.handle.worldPos);
      this.collisionWorld.obbs.push({
        id: `project-booth-${entry.handle.project.id}`,
        cx: entry.handle.worldPos.x,
        cz: entry.handle.worldPos.z,
        halfW: entry.halfW,
        halfD: entry.halfD,
        rotY: angle + entry.localRotY,
      });
    }

    // 8. Non-overlapping Rest Benches (Foyer + Center-Aisle Islands for longer halls)
    for (const bench of layout.benchSlots) {
      this.addBenchWithCollider(
        wing,
        new THREE.Vector3(bench.localX, 0, bench.localZ),
        bench.localRotY,
        bench.label,
        `wing-${room.id}-${bench.idSuffix}`
      );
    }

    const ws: WingState = {
      id: room.id,
      room,
      wing,
      corridorLight,
      length: totalWingLen,
      projectCount: layout.projectCount,
      angle,
      dirX,
      dirZ,
      tanX,
      tanZ,
      isDarkRoom,
    };
    this.wingStates.set(room.id, ws);
    this.wingGeomList.push(ws);
  }

  private buildExteriorAutumnEnvironment(): void {
    // Infinite autumn earth & fallen-leaf meadow ground
    this.infiniteGroundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3200, 3200),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.textureBank.getFloorTexture('autumnGround'),
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    this.infiniteGroundMesh.rotation.x = -Math.PI / 2;
    this.infiniteGroundMesh.position.y = -0.26;
    this.infiniteGroundMesh.receiveShadow = true;
    this.scene.add(this.infiniteGroundMesh);

    // Rain-dampened circular architectural stone plaza around the Rotunda
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(36.5, 37.0, 0.12, 48),
      new THREE.MeshStandardMaterial({
        color: 0xc2b8ab,
        roughness: 0.42, // subtly rain-damp sheen
        metalness: 0.08,
      })
    );
    plaza.position.y = -0.18;
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // Subtle rain puddles along the exterior approach walkway and plaza
    const puddles = buildWetRainPuddles([
      { x: -1.9, z: APOTHEM + 9.8, rx: 1.5, rz: 1.0, rot: 0.3 },
      { x: 2.4, z: APOTHEM + 12.6, rx: 1.7, rz: 1.1, rot: -0.4 },
      { x: -0.4, z: APOTHEM + 15.2, rx: 1.3, rz: 0.85, rot: 0.15 },
      { x: -12.5, z: 22.0, rx: 2.1, rz: 1.4, rot: 0.6 },
      { x: 13.0, z: 21.5, rx: 1.9, rz: 1.2, rot: -0.5 },
    ]);
    this.scene.add(puddles);

    // Autumn Shiraz courtyard gardens in the 8 wedges around the Rotunda
    const leafZones: Array<{ x: number; z: number; minR: number; maxR: number; count: number }> = [
      // Scattered fallen leaves along the entrance approach walkway edges
      { x: -4.2, z: APOTHEM + 11.0, minR: 0.4, maxR: 4.5, count: 38 },
      { x: 4.2, z: APOTHEM + 11.0, minR: 0.4, maxR: 4.5, count: 38 },
      { x: 0, z: APOTHEM + 15.0, minR: 1.2, maxR: 5.5, count: 24 },
      // Panoramic garden fallen leaves
      { x: 0, z: -APOTHEM - 6.8, minR: 1.2, maxR: 4.6, count: 30 },
    ];

    for (let i = 0; i < 8; i++) {
      const wedgeAngle = (i + 0.5) * (Math.PI / 4);
      const dist = 24.5;
      const gx = Math.sin(wedgeAngle) * dist;
      const gz = Math.cos(wedgeAngle) * dist;

      const planter = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.4, 0.34, 20),
        new THREE.MeshStandardMaterial({ color: 0xddd4c7, roughness: 0.74 })
      );
      planter.position.set(gx, 0.0, gz);

      const soilBed = new THREE.Mesh(
        new THREE.CylinderGeometry(2.85, 2.85, 0.36, 20),
        new THREE.MeshStandardMaterial({ color: 0x5c5039, roughness: 0.92 })
      );
      soilBed.position.set(gx, 0.02, gz);
      this.scene.add(planter, soilBed);

      // Alternate rich golden autumn plane trees and warm bronze Shiraz cypresses
      const tree =
        i % 2 === 0
          ? buildAutumnPlaneTree(1.12 + (i % 3) * 0.08, i)
          : buildAutumnCypress(1.15 + (i % 2) * 0.1, i);
      tree.position.set(gx, 0.18, gz);
      this.scene.add(tree);

      leafZones.push({ x: gx, z: gz, minR: 1.8, maxR: 5.4, count: 16 });
    }

    // Golden-amber & burnt-sienna autumn trees framing the ceremonial entrance walkway
    const entranceTrees: Array<[number, number, boolean, number, number]> = [
      [-7.8, APOTHEM + 6.4, true, 1.24, 1],
      [7.8, APOTHEM + 6.4, true, 1.2, 3],
      [-9.8, APOTHEM + 12.2, true, 1.15, 0],
      [9.8, APOTHEM + 12.2, true, 1.18, 2],
      [-8.8, APOTHEM + 17.6, false, 1.12, 1],
      [8.8, APOTHEM + 17.6, false, 1.15, 2],
      [-11.8, APOTHEM + 10.6, true, 1.32, 4],
      [11.8, APOTHEM + 10.6, true, 1.28, 5],
    ];
    entranceTrees.forEach(([ex, ez, isPlane, sc, sd]) => {
      const tree = isPlane ? buildAutumnPlaneTree(sc, sd) : buildAutumnCypress(sc, sd);
      tree.position.set(ex, -0.14, ez);
      this.scene.add(tree);
    });

    // Instanced fallen autumn leaves resting gently on the damp stone plaza & walkway
    const fallenLeaves = buildFallenLeafCarpet(leafZones);
    this.scene.add(fallenLeaves);
  }

  // -------------------------------------------------------------------------
  // PUBLIC CONTROLS FOR REACT HUD
  // -------------------------------------------------------------------------
  public setViewMode(newMode: ViewMode, reTeleport = true): void {
    this.mode = newMode;
    if (this.mode === 'orbit') {
      this.seatedBench = null;
      this.nearbyBench = null;
    }
    if (reTeleport) {
      this.teleportToLocation(this.activeLocationId);
    } else {
      this.emitState(true, null);
    }
  }

  public teleportToLocation(locId: string): void {
    this.seatedBench = null;
    this.activeLocationId = locId;
    this.currentWingId = this.wingStates.has(locId) ? locId : null;

    if (locId === 'entrance') {
      if (this.mode === 'walk') {
        this.walkPos.set(0, EYE_HEIGHT, APOTHEM + 18.8);
        this.walkYaw = 0;
        this.walkPitch = 0.14;
        this.camera.position.copy(this.walkPos);
      } else {
        this.desiredOrbitTarget.set(0, 3.2, APOTHEM + 4.5);
        this.desiredOrbitSpherical = { radius: 28, phi: 1.18, theta: 0.25 };
      }
      this.emitState(true, null);
      return;
    }

    if (locId === 'rotunda') {
      if (this.mode === 'walk') {
        this.walkPos.set(0, EYE_HEIGHT, 9.6);
        this.walkYaw = 0;
        this.walkPitch = 0.04;
        this.camera.position.copy(this.walkPos);
      } else {
        this.desiredOrbitTarget.set(0, 2.2, 0);
        this.desiredOrbitSpherical = { radius: 46, phi: 1.02, theta: 0.42 };
      }
      this.emitState(true, null);
      return;
    }

    if (locId === 'photo-booth' || locId === 'quiz-booth') {
      const cfg =
        locId === 'photo-booth' ? BOOTH_POSITIONS.photoBooth : BOOTH_POSITIONS.quizBooth;
      const forwardX = Math.sin(cfg.rotY);
      const forwardZ = Math.cos(cfg.rotY);
      const standX = cfg.x + forwardX * 4.25;
      const standZ = cfg.z + forwardZ * 4.25;
      if (this.mode === 'walk') {
        this.walkPos.set(standX, EYE_HEIGHT, standZ);
        this.walkYaw = Math.atan2(-(cfg.x - standX), -(cfg.z - standZ));
        this.walkPitch = 0.02;
        this.camera.position.copy(this.walkPos);
      } else {
        this.desiredOrbitTarget.set(cfg.x, 1.8, cfg.z);
        this.desiredOrbitSpherical = { radius: 14, phi: 1.12, theta: cfg.rotY };
      }
      this.emitState(true, null);
      return;
    }

    const ws = this.wingStates.get(locId);
    if (!ws) return;

    if (this.mode === 'walk') {
      const entryDist = APOTHEM + 0.85;
      this.walkPos.set(ws.dirX * entryDist, EYE_HEIGHT, ws.dirZ * entryDist);
      this.walkYaw = ws.angle + Math.PI;
      this.walkPitch = -0.02;
      this.camera.position.copy(this.walkPos);
    } else {
      const midDist = APOTHEM + ws.length / 2;
      this.desiredOrbitTarget.set(ws.dirX * midDist, 2.5, ws.dirZ * midDist);
      this.desiredOrbitSpherical = {
        radius: Math.min(92, Math.max(24, ws.length * 0.95 + 12)),
        phi: 1.0,
        theta: ws.angle + 0.55,
      };
    }
    this.emitState(true, null);
  }

  public setPerformanceMode(enabled: boolean): void {
    this.performanceMode = enabled;
    try {
      window.localStorage.setItem(PERF_MODE_STORAGE_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignore storage access errors
    }
    this.applyPerformanceSettings(enabled);
    this.showToast(
      enabled
        ? 'حالت بهینه فعال شد • اجرای سبک‌تر و سریع‌تر'
        : 'افزایش کیفیت فعال شد • نمایش با حداکثر جزئیات گرافیکی'
    );
    this.emitState(true, null);
  }

  private applyPerformanceSettings(enabled: boolean): void {
    const profile = getPerformanceProfile(
      enabled,
      this.isSoftwareGl,
      window.devicePixelRatio || 1
    );

    this.renderer.setPixelRatio(profile.pixelRatio);
    this.renderer.shadowMap.enabled = profile.shadowsEnabled;
    if (this.sunLight) {
      this.sunLight.castShadow = profile.shadowsEnabled;
    }

    // In optimized mode, disable expensive PMREM environment sampling & dynamic point lights
    // while compensating smoothly via hemisphere/ambient fill in syncIranAtmosphere(true).
    this.scene.environment = profile.useEnvironmentMap ? this.envTexture : null;
    if (this.centralLight) {
      this.centralLight.visible = profile.enablePointLights;
    }
    for (const lantern of this.lanterns) {
      if (lantern.pointLight) {
        lantern.pointLight.visible = profile.enablePointLights;
      }
    }
    for (const ws of this.wingStates.values()) {
      ws.corridorLight.visible = profile.enablePointLights;
    }

    this.weather?.setOptimizedMode(enabled);
    for (const presenter of this.presenters.values()) {
      presenter.setOptimizedMode(enabled);
    }

    // Hide the floating 3D Welcome Hologram whenever Performance Mode is active
    this.welcomeHologram?.setVisible(shouldShowWelcomeHologram3D(enabled));

    // Immediately sync booth visibility, interaction prompts, and compensated ambient lighting
    this.updateBoothVisibilityCulling();
    this.checkNearbyInteraction();
    this.syncIranAtmosphere(true);
    this.handleResize();
  }

  public getWorkshopWallEntries(): WorkshopPhotoEntry[] {
    return this.workshopWall?.getEntries() ?? DEFAULT_WORKSHOP_PHOTOS;
  }

  private updateBoothVisibilityCulling(): void {
    const playerX = this.mode === 'walk' ? this.walkPos.x : this.orbitTarget.x;
    const playerZ = this.mode === 'walk' ? this.walkPos.z : this.orbitTarget.z;
    const activeWingId = this.mode === 'walk' ? this.currentWingId : null;

    for (const pb of this.projectBooths) {
      const dx = playerX - pb.worldPos.x;
      const dz = playerZ - pb.worldPos.z;
      const distSq = dx * dx + dz * dz;
      const shouldShow = shouldRenderProjectBooth(
        this.performanceMode,
        this.mode,
        activeWingId,
        pb.roomId,
        distSq
      );
      if (pb.group.visible !== shouldShow) {
        pb.group.visible = shouldShow;
      }
    }
  }

  public setInputPaused(paused: boolean): void {
    this.inputPaused = paused;
    if (paused) {
      this.keysPressed = {};
      this.touchMove = { forward: false, backward: false, left: false, right: false };
      this.joystickInput = { x: 0, y: 0 };
      this.isPointerDown = false;
    }
  }

  public setPresenterSpeaking(roomId: string, durationSec: number): void {
    const presenter = this.presenters.get(roomId);
    if (presenter) {
      presenter.setSpeaking(durationSec, this.elapsedSec);
    }
  }

  public triggerQuizCelebration(): void {
    this.quizBoothHandle?.triggerCelebration?.();
  }

  public triggerNearbyInteraction(): void {
    if (this.nearbyInteraction && this.onInteractionTrigger) {
      this.onInteractionTrigger(this.nearbyInteraction);
    }
  }

  public captureViewportSnapshot(): string | null {
    try {
      this.renderer.render(this.scene, this.camera);
      return this.renderer.domElement.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  /**
   * Renders a crisp, transparent-background 3D studio portrait of the ACTUAL loaded VRM presenter
   * striking the chosen pose, ready to composite onto the Souvenir Photo Card.
   */
  public capturePresenterPortrait(roomId: string, poseId: string): string | null {
    const presenter = this.presenters.get(roomId);
    const wingState = this.wingStates.get(roomId);
    if (!presenter || !wingState) return null;

    const prevBg = this.scene.background;
    const prevFog = this.scene.fog;
    const prevExposure = this.renderer.toneMappingExposure;
    const prevClearColor = new THREE.Color();
    this.renderer.getClearColor(prevClearColor);
    const prevClearAlpha = this.renderer.getClearAlpha();
    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);

    const hiddenSceneChildren: THREE.Object3D[] = [];
    const hiddenWingChildren: THREE.Object3D[] = [];
    const prevPodiumVis = presenter.podiumGroup.visible;
    const prevHitboxVis = presenter.hitbox.visible;

    try {
      // Keep only the target presenter's wing + global lights visible
      for (const child of this.scene.children) {
        if (child === wingState.wing || (child as THREE.Light).isLight) continue;
        if (child.visible) {
          child.visible = false;
          hiddenSceneChildren.push(child);
        }
      }
      for (const child of wingState.wing.children) {
        if (child === presenter.group) continue;
        if (child.visible) {
          child.visible = false;
          hiddenWingChildren.push(child);
        }
      }

      presenter.podiumGroup.visible = false;
      presenter.hitbox.visible = false;
      presenter.setPortraitLightingBoost(true);
      presenter.applyPhotoPose(poseId);

      this.scene.updateMatrixWorld(true);
      const modelRoot = presenter.getModelRoot();
      const box = new THREE.Box3().setFromObject(modelRoot);
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(size);

      // Compute presenter world forward direction (+Z in presenter local space)
      const worldQuat = new THREE.Quaternion();
      presenter.group.getWorldQuaternion(worldQuat);
      const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(worldQuat).normalize();
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(worldQuat).normalize();

      const portraitW = 540;
      const portraitH = 660;
      const portraitCam = new THREE.PerspectiveCamera(32, portraitW / portraitH, 0.1, 30);
      const maxDim = Math.max(size.y, size.x * 1.15, 0.9);
      const camDist = maxDim * 2.15;

      portraitCam.position
        .copy(center)
        .addScaledVector(forward, camDist)
        .addScaledVector(right, maxDim * 0.06);
      portraitCam.position.y = center.y + size.y * 0.04;
      portraitCam.lookAt(center.x, center.y + size.y * 0.02, center.z);

      this.scene.background = null;
      this.scene.fog = null;
      this.renderer.toneMappingExposure = Math.min(Math.max(prevExposure, 1.02), 1.06);
      this.renderer.setSize(portraitW, portraitH, false);
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.clear();
      this.renderer.render(this.scene, portraitCam);

      return this.renderer.domElement.toDataURL('image/png');
    } catch {
      return null;
    } finally {
      for (const obj of hiddenSceneChildren) obj.visible = true;
      for (const obj of hiddenWingChildren) obj.visible = true;
      presenter.podiumGroup.visible = prevPodiumVis;
      presenter.hitbox.visible = prevHitboxVis;
      presenter.setPortraitLightingBoost(false);
      this.scene.background = prevBg;
      this.scene.fog = prevFog;
      this.renderer.toneMappingExposure = prevExposure;
      this.renderer.setClearColor(prevClearColor, prevClearAlpha);
      this.renderer.setSize(prevSize.x, prevSize.y, false);
      this.renderer.render(this.scene, this.camera);
    }
  }

  public toggleBenchAction(): void {
    if (this.seatedBench) {
      this.standUpFromBench();
    } else if (this.nearbyBench) {
      this.sitOnBench(this.nearbyBench);
    }
  }

  public setTouchMove(dir: MoveDirection, active: boolean): void {
    if (this.inputPaused) return;
    if (active && this.seatedBench) {
      this.standUpFromBench();
    }
    this.touchMove[dir] = active;
  }

  public setJoystickInput(x: number, y: number): void {
    if (this.inputPaused) {
      this.joystickInput = { x: 0, y: 0 };
      return;
    }
    const mag = Math.hypot(x, y);
    if (mag > 0.15 && this.seatedBench) {
      this.standUpFromBench();
    }
    if (mag > 1) {
      this.joystickInput = { x: x / mag, y: y / mag };
    } else {
      this.joystickInput = { x, y };
    }
  }

  private sitOnBench(benchRecord: BenchRecord): void {
    if (this.mode !== 'walk') {
      this.mode = 'walk';
    }
    this.seatedBench = benchRecord;
    const { seatWorld, facingYaw } = benchRecord.getWorldSeatData();
    this.seatCamLerp.copy(this.walkPos);
    this.walkPos.copy(seatWorld);
    this.walkYaw = facingYaw;
    this.walkPitch = 0.02;
    this.showToast(`روی ${benchRecord.label} نشستید • برای بلند شدن کلید E یا حرکت را بزنید`);
    this.emitState(true, null);
  }

  private standUpFromBench(): void {
    if (!this.seatedBench) return;
    const { standWorld } = this.seatedBench.getWorldSeatData();
    const resolved = resolveObstaclePushout(
      standWorld.x,
      standWorld.z,
      this.collisionWorld,
      PLAYER_RADIUS
    );
    if (isInsideArchitecturalBounds(resolved.x, resolved.z, this.wingGeomList, PLAYER_RADIUS)) {
      this.walkPos.set(resolved.x, EYE_HEIGHT, resolved.z);
    } else {
      this.walkPos.set(standWorld.x, EYE_HEIGHT, standWorld.z);
    }
    this.seatedBench = null;
    this.emitState(true, null);
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastMessage = null;
      this.emitState(true, null);
    }, 2800);
    this.emitState(true, null);
  }

  private detectPlayerZone(): void {
    if (this.mode !== 'walk') return;

    const x = this.walkPos.x;
    const z = this.walkPos.z;
    let detectedId = 'rotunda';
    let detectedWing: WingState | null = null;

    if (z > APOTHEM + 0.6 && Math.abs(x) <= 6.5) {
      detectedId = 'entrance';
    } else if (
      Math.hypot(x - BOOTH_POSITIONS.photoBooth.x, z - BOOTH_POSITIONS.photoBooth.z) <= 5.0
    ) {
      detectedId = 'photo-booth';
    } else if (
      Math.hypot(x - BOOTH_POSITIONS.quizBooth.x, z - BOOTH_POSITIONS.quizBooth.z) <= 5.0
    ) {
      detectedId = 'quiz-booth';
    } else {
      for (const ws of this.wingStates.values()) {
        const d = x * ws.dirX + z * ws.dirZ;
        const t = x * ws.tanX + z * ws.tanZ;
        if (d >= APOTHEM + 0.35 && d <= APOTHEM + ws.length + 0.4 && Math.abs(t) <= ROOM_W / 2 + 0.5) {
          detectedId = ws.room.id;
          detectedWing = ws;
          ws.corridorLight.position.z = Math.max(
            APOTHEM + 3.0,
            Math.min(APOTHEM + ws.length - 3.0, d)
          );
          break;
        }
      }
    }

    const nextWingId = detectedWing ? detectedWing.room.id : null;
    if (detectedId !== this.activeLocationId || nextWingId !== this.currentWingId) {
      this.activeLocationId = detectedId;
      this.currentWingId = nextWingId;
      this.emitState(true, null);
    }
  }

  private checkNearbyBench(): void {
    if (this.mode !== 'walk') {
      if (this.nearbyBench) {
        this.nearbyBench = null;
        this.emitState(true, null);
      }
      return;
    }
    if (this.seatedBench) return;

    let closest: BenchRecord | null = null;
    let closestDist = 3.1;

    for (const b of this.interactiveBenches) {
      const { seatWorld } = b.getWorldSeatData();
      const dist = Math.hypot(this.walkPos.x - seatWorld.x, this.walkPos.z - seatWorld.z);
      if (dist < closestDist) {
        closestDist = dist;
        closest = b;
      }
    }

    if (closest !== this.nearbyBench) {
      this.nearbyBench = closest;
      this.emitState(true, null);
    }
  }

  private checkNearbyInteraction(): void {
    if (this.mode !== 'walk') {
      if (this.nearbyInteraction) {
        this.nearbyInteraction = null;
        this.emitState(true, null);
      }
      return;
    }

    let best: InteractionTarget | null = null;
    let bestDist = 6.0;

    for (const presenter of this.presenters.values()) {
      presenter.getWorldPosition(this.scratchWorldPos);
      const dist = Math.hypot(
        this.walkPos.x - this.scratchWorldPos.x,
        this.walkPos.z - this.scratchWorldPos.z
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = {
          type: 'presenter',
          id: presenter.room.id,
          label: `گفتگو با ${presenter.room.presenterName} (F)`,
          accentHex: presenter.room.accentHex,
        };
      }
    }

    for (const booth of this.booths) {
      const dist = Math.hypot(
        this.walkPos.x - booth.worldPos.x,
        this.walkPos.z - booth.worldPos.z
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = {
          type: booth.id,
          id: booth.id,
          label:
            booth.id === 'photo-booth'
              ? 'ورود به غرفه عکس یادگاری و دیوار خاطرات (F)'
              : 'شروع چالش علمی و نشان افتخار VIP (F)',
          accentHex: booth.id === 'photo-booth' ? '#f59e0b' : '#10b981',
        };
      }
    }

    if (this.welcomeHologram && this.welcomeHologram.isVisible()) {
      const holoDist = Math.hypot(
        this.walkPos.x - this.welcomeHologram.worldPos.x,
        this.walkPos.z - this.welcomeHologram.worldPos.z
      );
      if (holoDist < Math.min(bestDist, 5.8)) {
        bestDist = holoDist;
        best = {
          type: 'welcome-hologram',
          id: 'welcome-hologram',
          label: 'باز کردن هولوگرام راهنما و سایت اصلی ویترین (F)',
          accentHex: '#22d3ee',
        };
      }
    }

    if (this.workshopWall) {
      const wallDist = Math.hypot(
        this.walkPos.x - this.workshopWall.worldPos.x,
        this.walkPos.z - this.workshopWall.worldPos.z
      );
      if (wallDist < Math.min(bestDist, 6.4)) {
        bestDist = wallDist;
        best = {
          type: 'workshop-wall',
          id: 'entrance-workshop-wall',
          label: 'مشاهده گالری «مدرسه من» (F)',
          accentHex: '#d97706',
        };
      }
    }

    // Check nearby project booths inside the current hall
    if (this.currentWingId) {
      const maxBoothDist = Math.min(bestDist, 4.15);
      let closestProjectDist = maxBoothDist;
      for (const pb of this.projectBooths) {
        if (pb.roomId !== this.currentWingId) continue;
        const dist = Math.hypot(
          this.walkPos.x - pb.worldPos.x,
          this.walkPos.z - pb.worldPos.z
        );
        if (dist < closestProjectDist) {
          closestProjectDist = dist;
          best = {
            type: 'project',
            id: pb.project.id,
            label: `مشاهده پروژه «${pb.project.title}» (E / F)`,
            accentHex: pb.project.theme?.primaryHex,
          };
        }
      }
    }

    const changed =
      best?.id !== this.nearbyInteraction?.id || best?.type !== this.nearbyInteraction?.type;
    if (changed) {
      this.nearbyInteraction = best;
      this.emitState(true, null);
    }
  }

  private emitState(ready: boolean, error: string | null): void {
    const targetWingId =
      this.currentWingId ||
      (this.wingStates.has(this.activeLocationId) ? this.activeLocationId : null);
    const activeWing = targetWingId ? this.wingStates.get(targetWingId) ?? null : null;

    let activeTitle = MUSEUM_DATA.entrance.title;
    let activeSubtitle = MUSEUM_DATA.entrance.school;
    let activeAccentHex = MUSEUM_DATA.entrance.accentHex;

    if (this.activeLocationId === 'rotunda') {
      activeTitle = MUSEUM_DATA.rotunda.title;
      activeSubtitle = MUSEUM_DATA.rotunda.school;
      activeAccentHex = MUSEUM_DATA.rotunda.accentHex;
    } else if (this.activeLocationId === 'photo-booth') {
      activeTitle = MUSEUM_DATA.photoBooth.title;
      activeSubtitle = MUSEUM_DATA.photoBooth.school;
      activeAccentHex = MUSEUM_DATA.photoBooth.accentHex;
    } else if (this.activeLocationId === 'quiz-booth') {
      activeTitle = MUSEUM_DATA.quizBooth.title;
      activeSubtitle = MUSEUM_DATA.quizBooth.school;
      activeAccentHex = MUSEUM_DATA.quizBooth.accentHex;
    } else if (activeWing) {
      activeTitle = activeWing.room.title;
      activeSubtitle = `${toPersianDigits(activeWing.projectCount)} پروژه نمایشگاهی • طول تالار ${toPersianDigits(
        Math.round(activeWing.length)
      )} متر`;
      activeAccentHex = activeWing.room.accentHex;
    }

    let benchActionLabel: string | null = null;
    if (this.seatedBench) {
      benchActionLabel = `بلند شدن از ${this.seatedBench.label} (E)`;
    } else if (this.nearbyBench && this.mode === 'walk') {
      benchActionLabel = `نشستن روی ${this.nearbyBench.label} (E)`;
    }

    this.onStateChange({
      ready,
      error,
      mode: this.mode,
      performanceMode: this.performanceMode,
      welcomeHologramVisible: this.welcomeHologram ? this.welcomeHologram.isVisible() : false,
      activeLocationId: this.activeLocationId,
      activeTitle,
      activeSubtitle,
      activeAccentHex,
      activeWingId: activeWing ? activeWing.room.id : null,
      activeWingProjectCount: activeWing ? activeWing.projectCount : 0,
      activeWingLengthMeters: activeWing ? Math.round(activeWing.length) : 0,
      benchActionLabel,
      nearbyInteraction: this.nearbyInteraction,
      isSeated: Boolean(this.seatedBench),
      iranTimeText: this.iranTimeText,
      iranPhaseLabel: this.iranPhaseLabel,
      toastMessage: this.toastMessage,
    });
  }

  // -------------------------------------------------------------------------
  // INPUT LISTENERS
  // -------------------------------------------------------------------------
  private bindEvent(
    target: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: AddEventListenerOptions
  ): void {
    target.addEventListener(type, listener, options);
    this.boundHandlers.push({ target, type, listener, options });
  }

  private setupInputListeners(): void {
    const dom = this.renderer.domElement;

    this.bindEvent(dom, 'mousedown', (ev) => {
      const e = ev as MouseEvent;
      this.isPointerDown = true;
      this.pointerButton = e.button;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
    });

    this.bindEvent(window, 'mousemove', (ev) => {
      if (!this.isPointerDown) return;
      const e = ev as MouseEvent;
      const dx = e.clientX - this.lastPointerPos.x;
      const dy = e.clientY - this.lastPointerPos.y;
      this.lastPointerPos = { x: e.clientX, y: e.clientY };

      if (this.mode === 'orbit') {
        if (this.pointerButton === 2 || e.shiftKey) {
          const panSpeed = this.desiredOrbitSpherical.radius * 0.0016;
          this.scratchRight.set(
            Math.cos(this.orbitSpherical.theta),
            0,
            -Math.sin(this.orbitSpherical.theta)
          );
          this.scratchForward.set(
            -Math.sin(this.orbitSpherical.theta),
            0,
            -Math.cos(this.orbitSpherical.theta)
          );
          this.desiredOrbitTarget.addScaledVector(this.scratchRight, -dx * panSpeed);
          this.desiredOrbitTarget.addScaledVector(this.scratchForward, dy * panSpeed);
        } else {
          this.desiredOrbitSpherical.theta -= dx * 0.0065;
          this.desiredOrbitSpherical.phi = Math.max(
            0.18,
            Math.min(Math.PI / 2 - 0.06, this.desiredOrbitSpherical.phi - dy * 0.0065)
          );
        }
      } else {
        this.walkYaw -= dx * 0.0042;
        this.walkPitch = Math.max(-0.58, Math.min(0.68, this.walkPitch - dy * 0.0038));
      }
    });

    this.bindEvent(window, 'mouseup', (ev) => {
      const e = ev as MouseEvent;
      if (this.isPointerDown) {
        const moveDist = Math.hypot(
          e.clientX - this.pointerDownPos.x,
          e.clientY - this.pointerDownPos.y
        );
        if (moveDist < 6) {
          this.handleCanvasTap(e.clientX, e.clientY);
        }
      }
      this.isPointerDown = false;
    });

    this.bindEvent(dom, 'contextmenu', (e) => e.preventDefault());

    this.bindEvent(
      dom,
      'wheel',
      (ev) => {
        if (this.mode !== 'orbit') return;
        const e = ev as WheelEvent;
        e.preventDefault();
        this.desiredOrbitSpherical.radius = Math.max(
          9,
          Math.min(180, this.desiredOrbitSpherical.radius + e.deltaY * 0.04)
        );
      },
      { passive: false }
    );

    this.bindEvent(
      dom,
      'touchstart',
      (ev) => {
        const e = ev as TouchEvent;
        const touches = e.targetTouches.length > 0 ? e.targetTouches : e.touches;
        if (touches.length === 1) {
          this.isPointerDown = true;
          this.pointerDownPos = { x: touches[0].clientX, y: touches[0].clientY };
          this.lastPointerPos = { x: touches[0].clientX, y: touches[0].clientY };
        } else if (touches.length === 2) {
          this.isPointerDown = false;
          this.pinchStartDist = Math.hypot(
            touches[0].clientX - touches[1].clientX,
            touches[0].clientY - touches[1].clientY
          );
          this.pinchStartRadius = this.desiredOrbitSpherical.radius;
        }
      },
      { passive: false }
    );

    this.bindEvent(
      dom,
      'touchmove',
      (ev) => {
        const e = ev as TouchEvent;
        const touches = e.targetTouches.length > 0 ? e.targetTouches : e.touches;
        if (touches.length === 1 && this.isPointerDown) {
          const dx = touches[0].clientX - this.lastPointerPos.x;
          const dy = touches[0].clientY - this.lastPointerPos.y;
          this.lastPointerPos = { x: touches[0].clientX, y: touches[0].clientY };

          if (this.mode === 'orbit') {
            this.desiredOrbitSpherical.theta -= dx * 0.0075;
            this.desiredOrbitSpherical.phi = Math.max(
              0.18,
              Math.min(Math.PI / 2 - 0.06, this.desiredOrbitSpherical.phi - dy * 0.0075)
            );
          } else {
            this.walkYaw -= dx * 0.0052;
            this.walkPitch = Math.max(-0.58, Math.min(0.68, this.walkPitch - dy * 0.0045));
          }
        } else if (touches.length === 2 && this.mode === 'orbit') {
          const dist = Math.hypot(
            touches[0].clientX - touches[1].clientX,
            touches[0].clientY - touches[1].clientY
          );
          if (this.pinchStartDist > 0) {
            this.desiredOrbitSpherical.radius = Math.max(
              9,
              Math.min(180, this.pinchStartRadius * (this.pinchStartDist / dist))
            );
          }
        }
      },
      { passive: false }
    );

    this.bindEvent(dom, 'touchend', (ev) => {
      const e = ev as TouchEvent;
      if (this.isPointerDown && e.changedTouches.length === 1 && e.targetTouches.length === 0) {
        const t = e.changedTouches[0];
        const moveDist = Math.hypot(
          t.clientX - this.pointerDownPos.x,
          t.clientY - this.pointerDownPos.y
        );
        if (moveDist < 8) {
          this.handleCanvasTap(t.clientX, t.clientY);
        }
      }
      if (e.targetTouches.length === 0) {
        this.isPointerDown = false;
      }
    });

    this.bindEvent(window, 'keydown', (ev) => {
      if (this.inputPaused) return;
      const e = ev as KeyboardEvent;
      this.keysPressed[e.code] = true;

      if (e.code === 'KeyE') {
        if (this.seatedBench || this.nearbyBench) {
          this.toggleBenchAction();
        } else if (this.nearbyInteraction?.type === 'project') {
          this.triggerNearbyInteraction();
        }
      } else if (e.code === 'KeyF') {
        this.triggerNearbyInteraction();
      } else if (
        this.seatedBench &&
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Space',
          'Escape',
        ].includes(e.code)
      ) {
        this.standUpFromBench();
      }
    });

    this.bindEvent(window, 'keyup', (ev) => {
      const e = ev as KeyboardEvent;
      this.keysPressed[e.code] = false;
    });

    this.bindEvent(window, 'resize', () => this.handleResize());

    this.bindEvent(dom, 'webglcontextlost', (e) => {
      e.preventDefault();
      this.emitState(false, 'ارتباط گرافیکی WebGL موقتاً قطع شد. لطفاً صفحه را بازآوری کنید.');
    });
  }

  private handleCanvasTap(clientX: number, clientY: number): void {
    if (this.inputPaused) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    // 1. Check 3D VRM Presenters, 2 Entertainment Booths, Floating Welcome Hologram, Workshop Wall & 50 Project Desks
    const interactionHits = this.raycaster.intersectObjects(this.interactionHitboxes, false);
    for (const hit of interactionHits) {
      const data = hit.object.userData;
      if (data.hologramId === 'welcome-hologram') {
        if (!this.welcomeHologram?.isVisible()) continue;
        if (this.onInteractionTrigger) {
          this.onInteractionTrigger({
            type: 'welcome-hologram',
            id: 'welcome-hologram',
            label: 'راهنمای هولوگرافیک نمایشگاه',
            accentHex: '#22d3ee',
          });
          return;
        }
      }
      if (data.workshopWallId && this.onInteractionTrigger) {
        this.onInteractionTrigger({
          type: 'workshop-wall',
          id: String(data.workshopWallId),
          label: 'مدرسه من',
          accentHex: '#d97706',
        });
        return;
      }
      if (data.projectId && this.onInteractionTrigger) {
        this.onInteractionTrigger({
          type: 'project',
          id: String(data.projectId),
          label: `مشاهده پروژه «${String(data.projectTitle ?? '')}»`,
          accentHex: typeof data.projectAccentHex === 'string' ? data.projectAccentHex : undefined,
        });
        return;
      }
      if (data.presenterRoomId && this.onInteractionTrigger) {
        const room = MUSEUM_DATA.rooms.find((r) => r.id === data.presenterRoomId);
        if (room) {
          this.onInteractionTrigger({
            type: 'presenter',
            id: room.id,
            label: `گفتگو با ${room.presenterName}`,
            accentHex: room.accentHex,
          });
          return;
        }
      }
      if ((data.boothId === 'photo-booth' || data.boothId === 'quiz-booth') && this.onInteractionTrigger) {
        this.onInteractionTrigger({
          type: data.boothId,
          id: data.boothId,
          label:
            data.boothId === 'photo-booth'
              ? MUSEUM_DATA.photoBooth.title
              : MUSEUM_DATA.quizBooth.title,
        });
        return;
      }
    }

    // 2. Check Interactive Benches
    const hits = this.raycaster.intersectObjects(this.benchHitboxes, false);
    if (hits.length > 0 && hits[0].object.userData.benchRecord) {
      const clickedBench = hits[0].object.userData.benchRecord as BenchRecord;
      if (this.seatedBench === clickedBench) {
        this.standUpFromBench();
      } else {
        this.sitOnBench(clickedBench);
      }
    }
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.scene && this.camera && !this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  // -------------------------------------------------------------------------
  // ANIMATION LOOP (WITH SOFTWARE-WEBGL afterDraw PACING)
  // -------------------------------------------------------------------------
  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    this.lastFrameMs = performance.now();
    const tick = () => {
      if (this.disposed) return;
      this.stepFrame();
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private stepFrame(): void {
    const nowMs = performance.now();
    const dt = Math.min(Math.max((nowMs - this.lastFrameMs) / 1000, 0.001), 0.06);
    this.lastFrameMs = nowMs;
    this.elapsedSec += dt;
    this.frameCounter++;
    const elapsed = this.elapsedSec;

    // 1. Live Iran Time Atmosphere Sync
    this.syncIranAtmosphere(false);

    // 2. Kinetic Sculptures, 6 VRM Presenters, and 2 Entertainment Booths
    // In optimized mode, throttle decorative kinetic sculptures & off-zone entertainment booths
    const runDecorAnim = !this.performanceMode || this.frameCounter % 2 === 0;
    if (runDecorAnim) {
      const animDt = this.performanceMode ? dt * 2 : dt;
      for (const item of this.animatedObjects) {
        if (item.type === 'spinY' && item.speed) {
          item.obj.rotation.y += animDt * item.speed;
        } else if (item.type === 'spin') {
          item.obj.rotation.x += animDt * (item.speedX ?? 0);
          item.obj.rotation.y += animDt * (item.speedY ?? 0);
        }
      }
    }

    for (const presenter of this.presenters.values()) {
      presenter.update(dt, elapsed, this.camera.position);
    }

    if (!this.performanceMode || (this.currentWingId === null && this.frameCounter % 2 === 0)) {
      const boothDt = this.performanceMode ? dt * 2 : dt;
      for (const booth of this.booths) {
        booth.update(boothDt, elapsed);
      }
    }

    this.welcomeHologram?.update(dt, elapsed);

    // Dynamic off-hall booth visibility culling (optimized mode) + proximity wake/sleep
    const playerX = this.mode === 'walk' ? this.walkPos.x : this.orbitTarget.x;
    const playerZ = this.mode === 'walk' ? this.walkPos.z : this.orbitTarget.z;
    const activeBoothWingId = this.mode === 'walk' ? this.currentWingId : null;
    if (this.performanceMode) {
      this.updateBoothVisibilityCulling();
    }
    for (const pb of this.projectBooths) {
      pb.update(dt, elapsed, playerX, playerZ, activeBoothWingId, this.performanceMode);
    }

    // 3. Camera & Walk Kinematics (with full exact Circle + OBB collision sliding)
    if (this.mode === 'orbit') {
      const lerpFactor = 1 - Math.exp(-7 * dt);
      this.orbitTarget.lerp(this.desiredOrbitTarget, lerpFactor);
      this.orbitSpherical.radius +=
        (this.desiredOrbitSpherical.radius - this.orbitSpherical.radius) * lerpFactor;
      this.orbitSpherical.phi +=
        (this.desiredOrbitSpherical.phi - this.orbitSpherical.phi) * lerpFactor;
      this.orbitSpherical.theta +=
        (this.desiredOrbitSpherical.theta - this.orbitSpherical.theta) * lerpFactor;

      const sinPhi = Math.sin(this.orbitSpherical.phi);
      this.camera.position.set(
        this.orbitTarget.x +
          this.orbitSpherical.radius * sinPhi * Math.sin(this.orbitSpherical.theta),
        this.orbitTarget.y + this.orbitSpherical.radius * Math.cos(this.orbitSpherical.phi),
        this.orbitTarget.z +
          this.orbitSpherical.radius * sinPhi * Math.cos(this.orbitSpherical.theta)
      );
      this.camera.lookAt(this.orbitTarget);
    } else {
      if (!this.seatedBench && !this.inputPaused) {
        const speed = 7.4 * dt;
        let moveFwd = 0;
        let moveSide = 0;

        if (this.keysPressed['KeyW'] || this.keysPressed['ArrowUp'] || this.touchMove.forward) {
          moveFwd += 1;
        }
        if (this.keysPressed['KeyS'] || this.keysPressed['ArrowDown'] || this.touchMove.backward) {
          moveFwd -= 1;
        }
        if (this.keysPressed['KeyD'] || this.keysPressed['ArrowRight'] || this.touchMove.right) {
          moveSide += 1;
        }
        if (this.keysPressed['KeyA'] || this.keysPressed['ArrowLeft'] || this.touchMove.left) {
          moveSide -= 1;
        }

        // Blend smooth analog mobile joystick input
        moveFwd += this.joystickInput.y;
        moveSide += this.joystickInput.x;

        const inputLen = Math.hypot(moveFwd, moveSide);
        if (inputLen > 0.001) {
          const fwdX = -Math.sin(this.walkYaw);
          const fwdZ = -Math.cos(this.walkYaw);
          const rightX = Math.cos(this.walkYaw);
          const rightZ = -Math.sin(this.walkYaw);

          const scaledSpeed = speed * Math.min(1, inputLen);
          const normFwd = moveFwd / inputLen;
          const normSide = moveSide / inputLen;

          const dx = (fwdX * normFwd + rightX * normSide) * scaledSpeed;
          const dz = (fwdZ * normFwd + rightZ * normSide) * scaledSpeed;

          const resolved = resolveMovementWithCollisions(
            this.walkPos.x,
            this.walkPos.z,
            this.walkPos.x + dx,
            this.walkPos.z + dz,
            this.collisionWorld,
            PLAYER_RADIUS
          );
          this.walkPos.x = resolved.x;
          this.walkPos.z = resolved.z;
        }

        this.camera.position.lerp(this.walkPos, 1 - Math.exp(-14 * dt));
      } else if (this.seatedBench) {
        this.seatCamLerp.lerp(this.walkPos, 1 - Math.exp(-9 * dt));
        this.camera.position.copy(this.seatCamLerp);
      }

      this.scratchLookTarget.set(
        this.camera.position.x - Math.sin(this.walkYaw) * Math.cos(this.walkPitch),
        this.camera.position.y + Math.sin(this.walkPitch),
        this.camera.position.z - Math.cos(this.walkYaw) * Math.cos(this.walkPitch)
      );
      this.camera.lookAt(this.scratchLookTarget);

      this.detectPlayerZone();
      this.checkNearbyBench();
      this.checkNearbyInteraction();
    }

    // 4. Keep sky dome & infinite autumn ground centered beneath camera
    if (this.skyDome) {
      this.skyDome.position.copy(this.camera.position);
    }
    if (this.infiniteGroundMesh) {
      this.infiniteGroundMesh.position.x = this.camera.position.x;
      this.infiniteGroundMesh.position.z = this.camera.position.z;
    }

    // 5. Update soft rain, exterior ripples, and fluttering autumn leaves
    if (this.weather) {
      const anchorX = this.mode === 'orbit' ? this.orbitTarget.x : this.camera.position.x;
      const anchorZ = this.mode === 'orbit' ? this.orbitTarget.z : this.camera.position.z;
      this.weather.update(
        dt,
        elapsed,
        anchorX,
        anchorZ,
        this.wingGeomList,
        this.mode === 'walk' && this.currentWingId !== null
      );
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }

    for (const h of this.boundHandlers) {
      h.target.removeEventListener(h.type, h.listener, h.options);
    }
    this.boundHandlers = [];

    for (const presenter of this.presenters.values()) {
      presenter.dispose();
    }
    this.presenters.clear();
    this.projectBooths = [];
    this.boothAssetPool.dispose();

    this.welcomeHologram?.dispose();
    this.welcomeHologram = null;
    this.workshopWall?.dispose();
    this.workshopWall = null;

    this.weather?.dispose();
    this.textureBank?.dispose();
    this.envTexture?.dispose();

    this.scene?.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });

    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentElement === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
    }
  }
}
