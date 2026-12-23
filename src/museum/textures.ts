import * as THREE from 'three';
import { FloorType } from './constants';

export class ProceduralTextureBank {
  private floorCache = new Map<FloorType, THREE.CanvasTexture>();
  private disposableTextures: THREE.Texture[] = [];
  private maxAnisotropy: number;

  constructor(maxAnisotropy: number) {
    this.maxAnisotropy = Math.max(1, Math.min(maxAnisotropy, 8));
  }

  private configureColorTexture(tex: THREE.CanvasTexture, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    this.disposableTextures.push(tex);
    return tex;
  }

  getFloorTexture(type: FloorType): THREE.CanvasTexture {
    const cached = this.floorCache.get(type);
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    if (type === 'rotundaMarble') {
      ctx.fillStyle = '#ede6db';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(168, 148, 122, 0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 22; i++) {
        ctx.beginPath();
        ctx.moveTo(((i * 73) % 512), 0);
        ctx.bezierCurveTo(
          ((i * 131 + 80) % 512),
          170,
          ((i * 197 + 40) % 512),
          340,
          ((i * 89 + 120) % 512),
          512
        );
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(155, 138, 115, 0.18)';
      ctx.lineWidth = 2;
      for (let x = 0; x <= 512; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, x);
        ctx.lineTo(512, x);
        ctx.stroke();
      }
    } else if (type === 'marble') {
      ctx.fillStyle = '#f2f4f2';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.12)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (i * 37) % 512);
        ctx.bezierCurveTo(180, (i * 83 + 40) % 512, 340, (i * 59 + 90) % 512, 512, (i * 47) % 512);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 512; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
    } else if (type === 'slate') {
      ctx.fillStyle = '#141c2b';
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 128) {
        for (let x = 0; x < 512; x += 128) {
          ctx.fillStyle = ((x + y) / 128) % 2 === 0 ? '#182336' : '#131c2c';
          ctx.fillRect(x + 2, y + 2, 124, 124);
        }
      }
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 512; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
    } else if (type === 'graphite') {
      ctx.fillStyle = '#1e2331';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.07)';
        ctx.fillRect((i * 97) % 512, (i * 53) % 512, 3, 3);
      }
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.2)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 512; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
    } else if (type === 'industrial') {
      ctx.fillStyle = '#262930';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(234, 88, 12, 0.2)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 512; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      for (let i = 64; i < 512; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
    } else if (type === 'terrazzo') {
      ctx.fillStyle = '#f1edf5';
      ctx.fillRect(0, 0, 512, 512);
      const speckles = ['#a855f7', '#6366f1', '#d8b4fe', '#64748b', '#e2e8f0', '#c084fc'];
      for (let i = 0; i < 560; i++) {
        ctx.fillStyle = speckles[i % speckles.length];
        ctx.globalAlpha = 0.3 + ((i * 19) % 45) / 100;
        const rx = (i * 137) % 512;
        const ry = (i * 211) % 512;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate((i * 0.7) % Math.PI);
        ctx.fillRect(-4, -3, 4 + (i % 7), 3 + (i % 6));
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    } else if (type === 'herringbone') {
      ctx.fillStyle = '#795033';
      ctx.fillRect(0, 0, 512, 512);
      const shades = ['#875b3c', '#70492d', '#936644', '#664127'];
      const step = 64;
      for (let y = -64; y < 576; y += step) {
        for (let x = -64; x < 576; x += step) {
          ctx.fillStyle = shades[Math.abs((x + y) / step) % shades.length];
          ctx.fillRect(x + 2, y + 2, step - 3, step / 2 - 2);
          ctx.fillStyle = shades[Math.abs((x + y + 64) / step) % shades.length];
          ctx.fillRect(x + 2, y + step / 2 + 1, step - 3, step / 2 - 2);
        }
      }
    } else if (type === 'plazaStone') {
      // Rain-dampened warm Shiraz limestone pavers with delicate autumn sheen
      ctx.fillStyle = '#cbc1b4';
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 128) {
        for (let x = 0; x < 512; x += 128) {
          const tint = ((x / 128 + y / 128) % 3) * 5;
          ctx.fillStyle = `rgb(${198 - tint}, ${188 - tint}, ${175 - tint})`;
          ctx.fillRect(x + 2, y + 2, 124, 124);
        }
      }
      // Subtle rain-damp patches
      for (let i = 0; i < 14; i++) {
        const px = (i * 173 + 40) % 512;
        const py = (i * 97 + 60) % 512;
        const r = 34 + (i % 4) * 16;
        const grad = ctx.createRadialGradient(px, py, 4, px, py, r);
        grad.addColorStop(0, 'rgba(92, 82, 72, 0.16)');
        grad.addColorStop(1, 'rgba(92, 82, 72, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(105, 95, 86, 0.28)';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 512; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
    } else if (type === 'autumnGround') {
      // Soft poetic autumn earth, muted olive-moss grass, and fallen amber leaves
      ctx.fillStyle = '#5c543c';
      ctx.fillRect(0, 0, 512, 512);

      // Soft mossy & earthy patches
      const patches = ['#655b3f', '#544e37', '#6f5c3d', '#4d4a35', '#786240'];
      for (let i = 0; i < 45; i++) {
        const px = (i * 113 + 31) % 512;
        const py = (i * 179 + 17) % 512;
        const r = 32 + (i % 5) * 14;
        const grad = ctx.createRadialGradient(px, py, 4, px, py, r);
        grad.addColorStop(0, patches[i % patches.length]);
        grad.addColorStop(1, 'rgba(92, 84, 60, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Scattered fallen golden, russet, and amber leaf flecks
      const leafColors = ['#c26b2a', '#d98a2b', '#a84724', '#d4a137', '#8c4422', '#b87630'];
      for (let i = 0; i < 380; i++) {
        ctx.fillStyle = leafColors[i % leafColors.length];
        ctx.globalAlpha = 0.45 + ((i * 17) % 35) / 100;
        const lx = (i * 139 + 19) % 512;
        const ly = (i * 227 + 43) % 512;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate((i * 0.9) % Math.PI);
        ctx.beginPath();
        ctx.ellipse(0, 0, 4 + (i % 4), 2 + (i % 2), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    const repX =
      type === 'autumnGround' ? 75 : type === 'rotundaMarble' ? 4 : type === 'plazaStone' ? 4 : 3;
    const repY =
      type === 'autumnGround' ? 75 : type === 'rotundaMarble' ? 4 : type === 'plazaStone' ? 5 : 5;

    const tex = this.configureColorTexture(new THREE.CanvasTexture(canvas), repX, repY);
    this.floorCache.set(type, tex);
    return tex;
  }

  createSignTexture(title: string, subtitle: string, accentHex: string, darkBg = true): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 1024, 256);
    if (darkBg) {
      grad.addColorStop(0, '#131926');
      grad.addColorStop(1, '#1e2738');
    } else {
      grad.addColorStop(0, '#fcfaf7');
      grad.addColorStop(1, '#f1ece4');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 1024, 14);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 22, 996, 220);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = darkBg ? '#f8fafc' : '#18181b';
    ctx.font = '800 54px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(title, 512, 110);

    ctx.fillStyle = darkBg ? '#cbd5e1' : '#57534e';
    ctx.font = '500 30px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(subtitle, 512, 184);

    return this.configureColorTexture(new THREE.CanvasTexture(canvas));
  }

  createEntranceBannerTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 380;
    const ctx = canvas.getContext('2d')!;

    // Warm autumn twilight slate & muted amber architectural gradient
    const bg = ctx.createLinearGradient(0, 0, 1400, 380);
    bg.addColorStop(0, '#16141a');
    bg.addColorStop(0.5, '#221d24');
    bg.addColorStop(1, '#16141a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1400, 380);

    ctx.save();
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(160, 190, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1240, 190, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 0, 1400, 16);
    ctx.fillRect(0, 364, 1400, 16);
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.65)';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 26, 1360, 328);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = 'rgba(217, 119, 6, 0.16)';
    ctx.fillRect(450, 52, 500, 48);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.strokeRect(450, 52, 500, 48);
    ctx.fillStyle = '#fcd34d';
    ctx.font = '700 26px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText('نمایشگاه دانش‌آموزی پاییزی • سامانه ویترین', 700, 77);

    ctx.fillStyle = '#faf7f2';
    ctx.font = '800 68px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText('نمایشگاه مجتمع علوم پزشکی شیراز', 700, 182);

    ctx.fillStyle = '#e7dfd5';
    ctx.font = '500 32px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(
      'پزشکی و زیست  •  هوش مصنوعی  •  کدنویسی  •  فنی و مهندسی  •  علمی و پژوهشی  •  هنر و طراحی',
      700,
      286
    );

    return this.configureColorTexture(new THREE.CanvasTexture(canvas));
  }

  createEntranceTotemPosterTexture(isLeft: boolean): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 960;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, 960);
    grad.addColorStop(0, '#18151a');
    grad.addColorStop(1, '#262026');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 960);

    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 0, 512, 18);
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.52)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 28, 476, 908);

    ctx.save();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 210, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 210, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(256, 210, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';

    ctx.fillStyle = '#fcd34d';
    ctx.font = '700 28px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(isLeft ? 'خوش آمدید' : 'راهنمای تالارها', 256, 360);

    ctx.fillStyle = '#faf7f2';
    ctx.font = '800 40px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText('نمایشگاه پژوهشی', 256, 430);
    ctx.fillText('علوم پزشکی شیراز', 256, 488);

    ctx.fillStyle = '#d97706';
    ctx.fillRect(110, 535, 292, 4);

    const lines = isLeft
      ? [
          'آثار و پروژه‌های برگزیده',
          'کودکستان، ابتدایی و متوسطه',
          'معماری موزه‌ای ۶ تالار',
          'فضای باز با امتداد بی‌نهایت',
        ]
      : [
          '۱. پزشکی و زیست',
          '۲. هوش مصنوعی',
          '۳. کدنویسی',
          '۴. فنی و مهندسی',
          '۵. علمی و پژوهشی',
          '۶. هنر و طراحی',
        ];

    ctx.fillStyle = '#e7dfd5';
    ctx.font = isLeft
      ? '500 28px Vazirmatn, Tahoma, sans-serif'
      : '600 28px Vazirmatn, Tahoma, sans-serif';
    lines.forEach((line, idx) => {
      ctx.fillText(line, 256, 600 + idx * 52);
    });

    return this.configureColorTexture(new THREE.CanvasTexture(canvas));
  }

  createGalleryPosterTexture(
    tagTitle: string,
    bayLabel: string,
    accentHex: string,
    seed: number,
    isDarkRoom: boolean
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 640;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = isDarkRoom ? '#131926' : '#f7f4ef';
    ctx.fillRect(0, 0, 512, 640);

    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(256, 240, 125 + (seed % 3) * 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(256, 240, 55 + i * 30, (seed + i) * 0.45, (seed + i) * 0.45 + Math.PI * 1.35);
      ctx.stroke();
    }

    ctx.strokeStyle = isDarkRoom ? 'rgba(255,255,255,0.2)' : 'rgba(28,25,23,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, 456, 584);

    ctx.fillStyle = accentHex;
    ctx.fillRect(64, 455, 384, 5);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = isDarkRoom ? '#f8fafc' : '#1c1917';
    ctx.font = '700 34px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(tagTitle, 256, 518);

    ctx.fillStyle = isDarkRoom ? '#94a3b8' : '#78716c';
    ctx.font = '500 22px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(bayLabel, 256, 568);

    return this.configureColorTexture(new THREE.CanvasTexture(canvas));
  }

  dispose(): void {
    for (const tex of this.disposableTextures) {
      tex.dispose();
    }
    this.disposableTextures = [];
    this.floorCache.clear();
  }
}
