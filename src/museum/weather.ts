import * as THREE from 'three';
import { createAutumnLeafGeometry } from './geometryBuilders';
import { isUnderMuseumRoof, WingGeometryInfo } from './navigation';

interface FallingLeaf {
  x: number;
  y: number;
  z: number;
  fallSpeed: number;
  swayFreq: number;
  swayAmp: number;
  phase: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
}

interface RainRipple {
  x: number;
  z: number;
  age: number;
  maxAge: number;
  maxScale: number;
}

const FALLING_LEAF_COLORS = [0xd97706, 0xc2541c, 0xe5a42e, 0xa83e1c, 0xc97328];

export class AutumnWeatherSystem {
  public readonly group = new THREE.Group();

  // Dual-density soft rain streaks (near foreground + surrounding mid-ground)
  private nearRainCount = 620;
  private farRainCount = 580;
  private rainCount = 1200;
  private rainLines: THREE.LineSegments;
  private rainMat: THREE.LineBasicMaterial;
  private rainPositions: Float32Array;
  private rainSpeeds: Float32Array;
  private rainLengths: Float32Array;

  // Delicate expanding rain ripples on exterior plaza/walkway
  private rippleCount = 64;
  private rippleMesh: THREE.InstancedMesh;
  private rippleMat: THREE.MeshBasicMaterial;
  private ripples: RainRipple[] = [];

  // Gently drifting falling autumn leaves
  private leafCount = 110;
  private leafMesh: THREE.InstancedMesh;
  private leaves: FallingLeaf[] = [];

  // Reusable math scratch (zero GC per frame)
  private dummy = new THREE.Object3D();

  constructor() {
    this.rainCount = this.nearRainCount + this.farRainCount;
    this.rainPositions = new Float32Array(this.rainCount * 2 * 3);
    this.rainSpeeds = new Float32Array(this.rainCount);
    this.rainLengths = new Float32Array(this.rainCount);

    for (let i = 0; i < this.rainCount; i++) {
      const isNear = i < this.nearRainCount;
      const spread = isNear ? 34 : 84;
      this.rainSpeeds[i] = 13.0 + Math.random() * 4.5;
      this.rainLengths[i] = isNear ? 0.82 + Math.random() * 0.45 : 0.95 + Math.random() * 0.55;
      const rx = (Math.random() - 0.5) * spread;
      const ry = Math.random() * 32;
      const rz = (Math.random() - 0.5) * spread + (isNear ? 24 : 10);
      this.writeRainStreak(i, rx, ry, rz);
    }

    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));

    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xe6edf4,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });

    this.rainLines = new THREE.LineSegments(rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.group.add(this.rainLines);

    // 2. Soft Exterior Rain Ripples
    const rippleGeo = new THREE.RingGeometry(0.11, 0.165, 18);
    rippleGeo.rotateX(-Math.PI / 2);
    this.rippleMat = new THREE.MeshBasicMaterial({
      color: 0xeef3f8,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.rippleMesh = new THREE.InstancedMesh(rippleGeo, this.rippleMat, this.rippleCount);
    this.rippleMesh.frustumCulled = false;

    for (let i = 0; i < this.rippleCount; i++) {
      const rp = this.spawnRipplePoint();
      rp.age = Math.random() * rp.maxAge;
      this.ripples.push(rp);
    }
    this.group.add(this.rippleMesh);

    // 3. Fluttering Organic Falling Autumn Leaves
    const leafGeo = createAutumnLeafGeometry();
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    this.leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, this.leafCount);
    this.leafMesh.frustumCulled = false;

    const color = new THREE.Color();
    for (let i = 0; i < this.leafCount; i++) {
      const leaf = this.createLeaf(0, 22, true);
      this.leaves.push(leaf);
      color.setHex(FALLING_LEAF_COLORS[i % FALLING_LEAF_COLORS.length]);
      this.leafMesh.setColorAt(i, color);
    }
    if (this.leafMesh.instanceColor) this.leafMesh.instanceColor.needsUpdate = true;
    this.group.add(this.leafMesh);
  }

  private writeRainStreak(i: number, x: number, y: number, z: number): void {
    const idx = i * 6;
    const len = this.rainLengths[i];
    this.rainPositions[idx] = x;
    this.rainPositions[idx + 1] = y;
    this.rainPositions[idx + 2] = z;

    this.rainPositions[idx + 3] = x + len * 0.12;
    this.rainPositions[idx + 4] = y + len;
    this.rainPositions[idx + 5] = z + len * 0.06;
  }

  private spawnRipplePoint(): RainRipple {
    const useWalkway = Math.random() < 0.65;
    let x: number;
    let z: number;
    if (useWalkway) {
      x = (Math.random() - 0.5) * 10.6;
      z = 21.0 + Math.random() * 14.5;
    } else {
      const angle = Math.random() * Math.PI * 2;
      const radius = 17.5 + Math.random() * 17.5;
      x = Math.sin(angle) * radius;
      z = Math.cos(angle) * radius;
    }
    return {
      x,
      z,
      age: 0,
      maxAge: 0.85 + Math.random() * 0.75,
      maxScale: 1.5 + Math.random() * 1.4,
    };
  }

  private createLeaf(centerX: number, centerZ: number, randomHeight: boolean): FallingLeaf {
    const angle = Math.random() * Math.PI * 2;
    const radius = 3.5 + Math.random() * 28;
    return {
      x: centerX + Math.cos(angle) * radius,
      y: randomHeight ? 0.5 + Math.random() * 15 : 12 + Math.random() * 8,
      z: centerZ + Math.sin(angle) * radius,
      fallSpeed: 0.72 + Math.random() * 0.58,
      swayFreq: 1.1 + Math.random() * 1.0,
      swayAmp: 0.42 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      rotX: Math.random() * Math.PI,
      rotY: Math.random() * Math.PI,
      rotZ: Math.random() * Math.PI,
      scale: 0.75 + Math.random() * 0.5,
    };
  }

  // Performance mode flag ("حالت بهینه")
  private optimizedMode = false;
  private activeRainCount = 1200;
  private activeLeafCount = 110;
  private optFrameCounter = 0;
  private optAccumDt = 0;

  public setOptimizedMode(enabled: boolean): void {
    this.optimizedMode = enabled;
    this.activeRainCount = enabled ? Math.max(120, Math.floor(this.rainCount * 0.12)) : this.rainCount;
    this.activeLeafCount = enabled ? Math.max(18, Math.floor(this.leafCount * 0.18)) : this.leafCount;
    this.rainLines.geometry.setDrawRange(0, this.activeRainCount * 2);
    this.rippleMesh.visible = !enabled;
    this.leafMesh.count = this.activeLeafCount;
    this.optFrameCounter = 0;
    this.optAccumDt = 0;
  }

  public applyAtmosphere(rainColorHex: number, rainOpacity: number): void {
    this.rainMat.color.setHex(rainColorHex);
    this.rainMat.opacity = rainOpacity;
    this.rippleMat.color.setHex(rainColorHex);
    this.rippleMat.opacity = Math.min(0.45, rainOpacity * 0.88);
  }

  public update(
    dt: number,
    elapsed: number,
    anchorX: number,
    anchorZ: number,
    wings: WingGeometryInfo[],
    playerInsideWing = false
  ): void {
    if (this.optimizedMode) {
      this.optFrameCounter++;
      this.optAccumDt += dt;
      // Inside a hall with small windows or every odd frame: throttle particle uploads aggressively
      const interval = playerInsideWing ? 4 : 2;
      if (this.optFrameCounter % interval !== 0) {
        return;
      }
      dt = Math.min(this.optAccumDt, 0.16);
      this.optAccumDt = 0;
    }

    // 1. Update Dual-Density Soft Rain Streaks (strictly keeping museum interior dry)
    const windX = -1.55 * dt;
    const windZ = -0.8 * dt;

    for (let i = 0; i < this.activeRainCount; i++) {
      const isNear = i < this.nearRainCount;
      const span = isNear ? 34 : 84;
      const halfSpan = span / 2;
      const idx = i * 6;
      let x = this.rainPositions[idx] + windX;
      let y = this.rainPositions[idx + 1] - this.rainSpeeds[i] * dt;
      let z = this.rainPositions[idx + 2] + windZ;

      if (x - anchorX > halfSpan) x -= span;
      else if (x - anchorX < -halfSpan) x += span;
      if (z - anchorZ > halfSpan) z -= span;
      else if (z - anchorZ < -halfSpan) z += span;

      const insideRoof = isUnderMuseumRoof(x, z, wings);
      const minY = insideRoof ? 14.8 : 0.05;

      if (y < minY) {
        y = insideRoof ? 20 + Math.random() * 12 : (isNear ? 16 : 22) + Math.random() * 12;
        x = anchorX + (Math.random() - 0.5) * span;
        z = anchorZ + (Math.random() - 0.5) * span;
      }

      this.writeRainStreak(i, x, y, z);
    }
    this.rainLines.geometry.attributes.position.needsUpdate = true;

    // 2. Update Exterior Rain Ripples (skipped when optimized mode is enabled)
    if (!this.optimizedMode) {
      for (let i = 0; i < this.rippleCount; i++) {
        const r = this.ripples[i];
        r.age += dt;
        if (r.age >= r.maxAge) {
          const fresh = this.spawnRipplePoint();
          r.x = fresh.x;
          r.z = fresh.z;
          r.age = 0;
          r.maxAge = fresh.maxAge;
          r.maxScale = fresh.maxScale;
        }

        if (isUnderMuseumRoof(r.x, r.z, wings)) {
          this.dummy.scale.setScalar(0.0001);
        } else {
          const progress = r.age / r.maxAge;
          const scale = 0.25 + progress * r.maxScale;
          const fadeOut = progress > 0.88 ? Math.max(0.001, (1 - progress) / 0.12) : 1;
          this.dummy.position.set(r.x, 0.024, r.z);
          this.dummy.rotation.set(0, 0, 0);
          this.dummy.scale.set(scale * fadeOut, 1, scale * fadeOut);
        }
        this.dummy.updateMatrix();
        this.rippleMesh.setMatrixAt(i, this.dummy.matrix);
      }
      this.rippleMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Update Fluttering Autumn Leaves (strictly outside enclosed roofs)
    for (let i = 0; i < this.activeLeafCount; i++) {
      const lf = this.leaves[i];
      lf.y -= lf.fallSpeed * dt;
      const sway = Math.sin(elapsed * lf.swayFreq + lf.phase) * lf.swayAmp;
      lf.x += (sway * 0.45 - 0.55) * dt;
      lf.z += (Math.cos(elapsed * lf.swayFreq * 0.8 + lf.phase) * 0.35 - 0.25) * dt;
      lf.rotX += dt * 1.1;
      lf.rotY += dt * 0.9;
      lf.rotZ += dt * 0.7;

      const underRoof = isUnderMuseumRoof(lf.x, lf.z, wings);
      if (lf.y < 0.08 || (underRoof && lf.y < 14.5)) {
        const respawned = this.createLeaf(anchorX, anchorZ, false);
        lf.x = respawned.x;
        lf.y = respawned.y;
        lf.z = respawned.z;
      }

      this.dummy.position.set(lf.x, lf.y, lf.z);
      this.dummy.rotation.set(lf.rotX, lf.rotY, lf.rotZ);
      this.dummy.scale.setScalar(lf.scale);
      this.dummy.updateMatrix();
      this.leafMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.leafMesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.rainLines.geometry.dispose();
    this.rainMat.dispose();
    this.rippleMesh.geometry.dispose();
    this.rippleMat.dispose();
    this.leafMesh.geometry.dispose();
    (this.leafMesh.material as THREE.Material).dispose();
  }
}
