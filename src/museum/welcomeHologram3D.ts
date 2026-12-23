import * as THREE from 'three';

export interface WelcomeHologramHandle {
  group: THREE.Group;
  hitbox: THREE.Mesh;
  worldPos: THREE.Vector3;
  isVisible: () => boolean;
  setVisible: (visible: boolean) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

function createHologramPanelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Translucent deep cyan-obsidian holographic screen backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, 'rgba(6, 20, 36, 0.90)');
  bg.addColorStop(0.5, 'rgba(10, 30, 48, 0.86)');
  bg.addColorStop(1, 'rgba(7, 22, 38, 0.90)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle holographic radial bloom behind title
  const topGlow = ctx.createRadialGradient(w * 0.5, 110, 20, w * 0.5, 110, 480);
  topGlow.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
  topGlow.addColorStop(0.6, 'rgba(245, 158, 11, 0.08)');
  topGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, w, h);

  // Fine holographic scanlines
  ctx.fillStyle = 'rgba(56, 189, 248, 0.055)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }

  // Luminous top & bottom hologram emitter rims
  const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
  rimGrad.addColorStop(0, 'rgba(34, 211, 238, 0.08)');
  rimGrad.addColorStop(0.25, '#22d3ee');
  rimGrad.addColorStop(0.5, '#fbbf24');
  rimGrad.addColorStop(0.75, '#22d3ee');
  rimGrad.addColorStop(1, 'rgba(34, 211, 238, 0.08)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);

  // Outer crisp holographic border
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.62)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 22, w - 40, h - 44);

  // Corner holographic brackets
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 7;
  const bLen = 48;
  const corners: Array<[number, number, number, number]> = [
    [32, 34, 1, 1],
    [w - 32, 34, -1, 1],
    [32, h - 34, 1, -1],
    [w - 32, h - 34, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * bLen);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * bLen, cy);
    ctx.stroke();
  }

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top label pill
  ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
  ctx.fillRect(w / 2 - 230, 56, 460, 48);
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(w / 2 - 230, 56, 460, 48);
  ctx.fillStyle = '#67e8f9';
  ctx.font = '700 25px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText('راهنمای هولوگرافیک تالار مرکزی', w / 2, 81);

  // Main Welcome Heading
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 58px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText('به نمایشگاه سه‌بعدی خوش آمدید!', w / 2, 168);

  // Divider line
  ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.fillRect(w * 0.2, 224, w * 0.6, 3);

  // Info Card 1: Performance Mode Tip
  ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
  ctx.fillRect(88, 256, w - 176, 134);
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.52)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(88, 256, w - 176, 134);

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '800 32px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText('سیستم یا گوشی شما ضعیف است؟', w / 2, 298);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 26px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText(
    'از دکمه «حالت بهینه» در بالای صفحه استفاده کنید تا نمایشگاه بسیار سبک و روان اجرا شود',
    w / 2,
    350
  );

  // Info Card 2: Main Site Link for Videos, Photos & Full Files
  ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
  ctx.fillRect(88, 412, w - 176, 144);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.58)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(88, 412, w - 176, 144);

  ctx.fillStyle = '#fcd34d';
  ctx.font = '800 32px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText('مشاهده ویدئوها، تصاویر و فایل‌های کامل پروژه‌ها', w / 2, 454);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '600 25px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText(
    'برای دیدن ویدئو و گالری عکس پروژه‌ها، روی این هولوگرام کلیک کنید و وارد سایت اصلی ویترین شوید',
    w / 2,
    504
  );

  // Interactive CTA strip at bottom
  const ctaGrad = ctx.createLinearGradient(250, 0, w - 250, 0);
  ctaGrad.addColorStop(0, '#0284c7');
  ctaGrad.addColorStop(0.5, '#0891b2');
  ctaGrad.addColorStop(1, '#d97706');
  ctx.fillStyle = ctaGrad;
  ctx.fillRect(230, 588, w - 460, 74);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(230, 588, w - 460, 74);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText('کلیک یا کلید F  •  ورود به سایت اصلی ویترین و حالت بهینه', w / 2, 626);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(maxAnisotropy, 6));
  return tex;
}

/**
 * Builds the in-world floating 3D Welcome Hologram inside the Central Rotunda.
 * Hovers gracefully in mid-air above a sleek low-profile floor emitter right inside
 * the main hall entrance sightline, and disappears completely in Performance Mode.
 */
export function buildWelcomeHologram3D(maxAnisotropy: number): WelcomeHologramHandle {
  const group = new THREE.Group();
  // Positioned cleanly in the southern rotunda greeting zone (facing the main entrance +Z)
  const posX = 0;
  const posZ = 4.45;
  group.position.set(posX, 0, posZ);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // 1. Sleek low-profile architectural floor projector disc (flush on marble floor)
  const emitterBaseMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      metalness: 0.78,
      roughness: 0.3,
    })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4a438,
      metalness: 0.82,
      roughness: 0.24,
    })
  );
  const cyanGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.3,
    })
  );
  const amberGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.35,
    })
  );

  const emitterPad = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.56, 0.66, 0.07, 8)),
    emitterBaseMat
  );
  emitterPad.position.y = 0.035;

  const emitterTrim = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.58, 0.025, 10, 32)),
    brassMat
  );
  emitterTrim.rotation.x = Math.PI / 2;
  emitterTrim.position.y = 0.075;

  const emitterLens = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.36, 0.4, 0.03, 24)),
    cyanGlowMat
  );
  emitterLens.position.y = 0.08;

  // 2. Translucent upward projection cone connecting emitter to floating hologram
  const coneMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const projectionCone = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.55, 0.36, 1.38, 24, 1, true)),
    coneMat
  );
  projectionCone.position.y = 0.78;

  // 3. Counter-rotating holographic energy rings beneath the floating panel
  const lowerRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.76, 0.016, 8, 40)),
    cyanGlowMat
  );
  lowerRing.rotation.x = Math.PI / 2;
  lowerRing.position.y = 0.48;

  const upperRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.06, 0.014, 8, 48)),
    amberGlowMat
  );
  upperRing.rotation.x = Math.PI / 2;
  upperRing.position.y = 0.98;

  // 4. Floating 3D Hologram Screen Assembly (levitates gently in mid-air)
  const floatGroup = new THREE.Group();
  const baseFloatY = 2.48;
  floatGroup.position.y = baseFloatY;

  const panelW = 3.56;
  const panelH = 2.0;

  const panelTex = track(createHologramPanelTexture(maxAnisotropy));
  const panelMat = track(
    new THREE.MeshBasicMaterial({
      map: panelTex,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const panelMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(panelW, panelH)),
    panelMat
  );
  panelMesh.renderOrder = 4;

  // Subtle floating 3D holographic halo rails above & below screen
  const railGeo = track(new THREE.BoxGeometry(panelW + 0.14, 0.032, 0.032));
  const topRail = new THREE.Mesh(railGeo, cyanGlowMat);
  topRail.position.set(0, panelH / 2 + 0.055, 0);
  const botRail = new THREE.Mesh(railGeo, amberGlowMat);
  botRail.position.set(0, -(panelH / 2 + 0.055), 0);

  // Side vertical holographic light pillars flanking the floating panel
  const sideBarGeo = track(new THREE.BoxGeometry(0.028, panelH * 0.72, 0.028));
  const leftBar = new THREE.Mesh(sideBarGeo, cyanGlowMat);
  leftBar.position.set(-(panelW / 2 + 0.08), 0, 0);
  const rightBar = new THREE.Mesh(sideBarGeo, cyanGlowMat);
  rightBar.position.set(panelW / 2 + 0.08, 0, 0);

  floatGroup.add(panelMesh, topRail, botRail, leftBar, rightBar);

  // Invisible raycast hitbox covering the floating hologram panel
  const hitbox = new THREE.Mesh(
    track(new THREE.BoxGeometry(panelW + 0.3, panelH + 0.3, 0.45)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  hitbox.position.set(0, baseFloatY, 0);
  hitbox.userData.hologramId = 'welcome-hologram';

  group.add(
    emitterPad,
    emitterTrim,
    emitterLens,
    projectionCone,
    lowerRing,
    upperRing,
    floatGroup,
    hitbox
  );

  let visible = true;
  const worldPos = new THREE.Vector3(posX, baseFloatY, posZ);

  return {
    group,
    hitbox,
    worldPos,
    isVisible: () => visible,
    setVisible(nextVisible: boolean) {
      visible = nextVisible;
      group.visible = nextVisible;
    },
    update(dt: number, elapsed: number) {
      if (!visible) return;
      const hoverOffset = Math.sin(elapsed * 1.75) * 0.085;
      floatGroup.position.y = baseFloatY + hoverOffset;
      hitbox.position.y = baseFloatY + hoverOffset;
      floatGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.035;

      lowerRing.rotation.z += dt * 0.75;
      upperRing.rotation.z -= dt * 0.52;
      coneMat.opacity = 0.095 + Math.sin(elapsed * 2.6) * 0.02;
    },
    dispose() {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
