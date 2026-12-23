export interface IranTimeParts {
  hour: number;
  minute: number;
  second: number;
  decimalHour: number;
  formattedTime: string;
}

export interface RGBTuple {
  r: number;
  g: number;
  b: number;
}

export interface AutumnAtmosphere {
  phaseLabel: string;
  phaseKey: 'night' | 'dawn' | 'morning' | 'day' | 'afternoon' | 'sunset' | 'twilight';
  skyTopHex: number;
  skyHorizonHex: number;
  fogHex: number;
  fogDensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  ambientHex: number;
  ambientIntensity: number;
  sunHex: number;
  sunIntensity: number;
  sunPosition: [number, number, number];
  centralLightHex: number;
  centralLightIntensity: number;
  lanternGlow: number;
  rainColorHex: number;
  rainOpacity: number;
  exposure: number;
  environmentIntensity: number;
  isNightLike: boolean;
}

interface AtmosphereKeyframe {
  hour: number;
  skyTop: number;
  skyHorizon: number;
  fog: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  ambient: number;
  ambientIntensity: number;
  sun: number;
  sunIntensity: number;
  centralLight: number;
  centralLightIntensity: number;
  lanternGlow: number;
  rainColor: number;
  rainOpacity: number;
  exposure: number;
  environmentIntensity: number;
}

const KEYFRAMES: AtmosphereKeyframe[] = [
  {
    hour: 0.0,
    skyTop: 0x161d2e,
    skyHorizon: 0x2a354d,
    fog: 0x263147,
    fogDensity: 0.0068,
    hemiSky: 0x91a7c9,
    hemiGround: 0x352920,
    hemiIntensity: 0.56,
    ambient: 0x5c687a,
    ambientIntensity: 0.22,
    sun: 0xb2c6e2,
    sunIntensity: 0.26,
    centralLight: 0xffd5a6,
    centralLightIntensity: 1.08,
    lanternGlow: 1.0,
    rainColor: 0xb4c8e0,
    rainOpacity: 0.4,
    exposure: 0.92,
    environmentIntensity: 0.24,
  },
  {
    hour: 5.0,
    skyTop: 0x292d46,
    skyHorizon: 0x6b5663,
    fog: 0x5d4f5c,
    fogDensity: 0.0064,
    hemiSky: 0xc2aebf,
    hemiGround: 0x47382e,
    hemiIntensity: 0.62,
    ambient: 0x85757f,
    ambientIntensity: 0.24,
    sun: 0xf4bfa4,
    sunIntensity: 0.34,
    centralLight: 0xffd9ad,
    centralLightIntensity: 0.94,
    lanternGlow: 0.85,
    rainColor: 0xc9bec8,
    rainOpacity: 0.38,
    exposure: 0.94,
    environmentIntensity: 0.28,
  },
  {
    hour: 6.75,
    skyTop: 0x7b90aa,
    skyHorizon: 0xe8c0a2,
    fog: 0xdcbba2,
    fogDensity: 0.0058,
    hemiSky: 0xf0d6c2,
    hemiGround: 0x755740,
    hemiIntensity: 0.78,
    ambient: 0xdac3b0,
    ambientIntensity: 0.25,
    sun: 0xffd1a3,
    sunIntensity: 0.6,
    centralLight: 0xffe4c2,
    centralLightIntensity: 0.72,
    lanternGlow: 0.32,
    rainColor: 0xe6d8ca,
    rainOpacity: 0.38,
    exposure: 0.97,
    environmentIntensity: 0.34,
  },
  {
    hour: 9.5,
    skyTop: 0x8ea3b7,
    skyHorizon: 0xdfd4c6,
    fog: 0xd8cec0,
    fogDensity: 0.0055,
    hemiSky: 0xf2ebe2,
    hemiGround: 0x82654a,
    hemiIntensity: 0.86,
    ambient: 0xe5ddd2,
    ambientIntensity: 0.26,
    sun: 0xffe6c8,
    sunIntensity: 0.7,
    centralLight: 0xffefd6,
    centralLightIntensity: 0.6,
    lanternGlow: 0.0,
    rainColor: 0xe4eaf0,
    rainOpacity: 0.39,
    exposure: 0.98,
    environmentIntensity: 0.38,
  },
  {
    hour: 13.0,
    skyTop: 0x95aab8,
    skyHorizon: 0xe0d7ca,
    fog: 0xd9d1c5,
    fogDensity: 0.0054,
    hemiSky: 0xf4eee6,
    hemiGround: 0x886b4f,
    hemiIntensity: 0.88,
    ambient: 0xe8e1d8,
    ambientIntensity: 0.27,
    sun: 0xffeed6,
    sunIntensity: 0.74,
    centralLight: 0xfff1dc,
    centralLightIntensity: 0.56,
    lanternGlow: 0.0,
    rainColor: 0xe6edf4,
    rainOpacity: 0.4,
    exposure: 0.99,
    environmentIntensity: 0.4,
  },
  {
    hour: 16.25,
    skyTop: 0x7d8a9e,
    skyHorizon: 0xe2b790,
    fog: 0xd5b190,
    fogDensity: 0.0058,
    hemiSky: 0xf0d2b6,
    hemiGround: 0x725138,
    hemiIntensity: 0.8,
    ambient: 0xdcc0a6,
    ambientIntensity: 0.25,
    sun: 0xffc88a,
    sunIntensity: 0.64,
    centralLight: 0xffe1b8,
    centralLightIntensity: 0.72,
    lanternGlow: 0.3,
    rainColor: 0xead8c8,
    rainOpacity: 0.39,
    exposure: 0.97,
    environmentIntensity: 0.35,
  },
  {
    hour: 17.85,
    skyTop: 0x3f4661,
    skyHorizon: 0xcc8364,
    fog: 0xa8715c,
    fogDensity: 0.0063,
    hemiSky: 0xd9a289,
    hemiGround: 0x4f3828,
    hemiIntensity: 0.66,
    ambient: 0x9c7868,
    ambientIntensity: 0.24,
    sun: 0xf59a6c,
    sunIntensity: 0.42,
    centralLight: 0xffd5a0,
    centralLightIntensity: 0.94,
    lanternGlow: 0.82,
    rainColor: 0xd8bdb0,
    rainOpacity: 0.4,
    exposure: 0.95,
    environmentIntensity: 0.28,
  },
  {
    hour: 19.6,
    skyTop: 0x1e263b,
    skyHorizon: 0x36425b,
    fog: 0x303c54,
    fogDensity: 0.0067,
    hemiSky: 0x94a8c9,
    hemiGround: 0x362a21,
    hemiIntensity: 0.58,
    ambient: 0x626e82,
    ambientIntensity: 0.22,
    sun: 0xb0c4df,
    sunIntensity: 0.28,
    centralLight: 0xffd5a6,
    centralLightIntensity: 1.06,
    lanternGlow: 0.98,
    rainColor: 0xb4c8e0,
    rainOpacity: 0.4,
    exposure: 0.92,
    environmentIntensity: 0.25,
  },
  {
    hour: 24.0,
    skyTop: 0x161d2e,
    skyHorizon: 0x2a354d,
    fog: 0x263147,
    fogDensity: 0.0068,
    hemiSky: 0x91a7c9,
    hemiGround: 0x352920,
    hemiIntensity: 0.56,
    ambient: 0x5c687a,
    ambientIntensity: 0.22,
    sun: 0xb2c6e2,
    sunIntensity: 0.26,
    centralLight: 0xffd5a6,
    centralLightIntensity: 1.08,
    lanternGlow: 1.0,
    rainColor: 0xb4c8e0,
    rainOpacity: 0.4,
    exposure: 0.92,
    environmentIntensity: 0.24,
  },
];

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function normalizeHour(hour: number): number {
  const mod = hour % 24;
  return mod < 0 ? mod + 24 : mod;
}

export function hexToRgb(hex: number): RGBTuple {
  return {
    r: (hex >> 16) & 255,
    g: (hex >> 8) & 255,
    b: hex & 255,
  };
}

export function lerpHexColor(hexA: number, hexB: number, t: number): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(a.r + (b.r - a.r) * t);
  const g = Math.round(a.g + (b.g - a.g) * t);
  const bl = Math.round(a.b + (b.b - a.b) * t);
  return (r << 16) | (g << 8) | bl;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function getIranTimeParts(
  date: Date = new Date(),
  overrideDecimalHour?: number | null
): IranTimeParts {
  if (typeof overrideDecimalHour === 'number' && Number.isFinite(overrideDecimalHour)) {
    const hNorm = normalizeHour(overrideDecimalHour);
    const hour = Math.floor(hNorm);
    const minute = Math.floor((hNorm - hour) * 60);
    const second = Math.floor(((hNorm - hour) * 60 - minute) * 60);
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      hour,
      minute,
      second,
      decimalHour: hNorm,
      formattedTime: toPersianDigits(`${pad(hour)}:${pad(minute)}`),
    };
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const second = Number(parts.find((p) => p.type === 'second')?.value ?? '0');
  const decimalHour = hour + minute / 60 + second / 3600;
  const pad = (n: number) => String(n).padStart(2, '0');

  return {
    hour,
    minute,
    second,
    decimalHour,
    formattedTime: toPersianDigits(`${pad(hour)}:${pad(minute)}`),
  };
}

export function getPhaseInfo(decimalHour: number): {
  phaseKey: AutumnAtmosphere['phaseKey'];
  phaseLabel: string;
  isNightLike: boolean;
} {
  const h = normalizeHour(decimalHour);
  if (h >= 5.2 && h < 7.2) {
    return { phaseKey: 'dawn', phaseLabel: 'سپیده‌دم پاییزی', isNightLike: false };
  }
  if (h >= 7.2 && h < 11.2) {
    return { phaseKey: 'morning', phaseLabel: 'صبح پاییزی', isNightLike: false };
  }
  if (h >= 11.2 && h < 15.5) {
    return { phaseKey: 'day', phaseLabel: 'روز پاییزی', isNightLike: false };
  }
  if (h >= 15.5 && h < 17.2) {
    return { phaseKey: 'afternoon', phaseLabel: 'عصر پاییزی', isNightLike: false };
  }
  if (h >= 17.2 && h < 18.8) {
    return { phaseKey: 'sunset', phaseLabel: 'غروب پاییزی', isNightLike: false };
  }
  if (h >= 18.8 && h < 20.5) {
    return { phaseKey: 'twilight', phaseLabel: 'سرشب پاییزی', isNightLike: true };
  }
  return { phaseKey: 'night', phaseLabel: 'شب بارانی پاییز', isNightLike: true };
}

export function computeSunPosition(decimalHour: number): [number, number, number] {
  const h = normalizeHour(decimalHour);
  // Daylight arc: 6:00 (East +X) -> 12:30 (High South-East) -> 18:30 (West -X)
  if (h >= 5.5 && h <= 18.8) {
    const progress = (h - 5.5) / (18.8 - 5.5); // 0 .. 1
    const elevation = Math.sin(progress * Math.PI); // 0 -> 1 -> 0
    const x = Math.cos(progress * Math.PI) * 48; // +48 (East) -> -48 (West)
    const y = 12 + elevation * 38; // 12 .. 50
    const z = 22 + Math.sin(progress * Math.PI) * 14;
    return [Number(x.toFixed(2)), Number(y.toFixed(2)), Number(z.toFixed(2))];
  }

  // Soft moon arc during night hours
  const nightProgress = h > 18.8 ? (h - 18.8) / 10.7 : (h + 5.2) / 10.7;
  const moonElev = Math.sin(Math.min(1, Math.max(0, nightProgress)) * Math.PI);
  const mx = Math.cos(nightProgress * Math.PI) * 34;
  const my = 20 + moonElev * 24;
  const mz = 26;
  return [Number(mx.toFixed(2)), Number(my.toFixed(2)), mz];
}

export function getAtmosphereForIranHour(decimalHour: number): AutumnAtmosphere {
  const h = normalizeHour(decimalHour);

  let k0 = KEYFRAMES[0];
  let k1 = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].hour && h <= KEYFRAMES[i + 1].hour) {
      k0 = KEYFRAMES[i];
      k1 = KEYFRAMES[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, k1.hour - k0.hour);
  const t = smoothstep((h - k0.hour) / span);
  const phase = getPhaseInfo(h);

  return {
    phaseLabel: phase.phaseLabel,
    phaseKey: phase.phaseKey,
    skyTopHex: lerpHexColor(k0.skyTop, k1.skyTop, t),
    skyHorizonHex: lerpHexColor(k0.skyHorizon, k1.skyHorizon, t),
    fogHex: lerpHexColor(k0.fog, k1.fog, t),
    fogDensity: lerpNum(k0.fogDensity, k1.fogDensity, t),
    hemiSkyHex: lerpHexColor(k0.hemiSky, k1.hemiSky, t),
    hemiGroundHex: lerpHexColor(k0.hemiGround, k1.hemiGround, t),
    hemiIntensity: lerpNum(k0.hemiIntensity, k1.hemiIntensity, t),
    ambientHex: lerpHexColor(k0.ambient, k1.ambient, t),
    ambientIntensity: lerpNum(k0.ambientIntensity, k1.ambientIntensity, t),
    sunHex: lerpHexColor(k0.sun, k1.sun, t),
    sunIntensity: lerpNum(k0.sunIntensity, k1.sunIntensity, t),
    sunPosition: computeSunPosition(h),
    centralLightHex: lerpHexColor(k0.centralLight, k1.centralLight, t),
    centralLightIntensity: lerpNum(k0.centralLightIntensity, k1.centralLightIntensity, t),
    lanternGlow: lerpNum(k0.lanternGlow, k1.lanternGlow, t),
    rainColorHex: lerpHexColor(k0.rainColor, k1.rainColor, t),
    rainOpacity: lerpNum(k0.rainOpacity, k1.rainOpacity, t),
    exposure: lerpNum(k0.exposure, k1.exposure, t),
    environmentIntensity: lerpNum(k0.environmentIntensity, k1.environmentIntensity, t),
    isNightLike: phase.isNightLike,
  };
}
