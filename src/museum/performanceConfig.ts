export const MAIN_SITE_URL = 'https://behradb289.github.io/vetren/';
export const DEFAULT_PERFORMANCE_MODE = true;

export function resolveInitialPerformanceMode(savedValue: string | null | undefined): boolean {
  if (savedValue === 'false') return false;
  if (savedValue === 'true') return true;
  return DEFAULT_PERFORMANCE_MODE;
}

export interface PerformanceProfile {
  pixelRatio: number;
  shadowsEnabled: boolean;
  useEnvironmentMap: boolean;
  enablePointLights: boolean;
  hemiLightMultiplier: number;
  ambientLightBonus: number;
  exposureBonus: number;
  weatherFrameInterval: number;
  rainRatio: number;
  leafRatio: number;
  showRainRipples: boolean;
  presenterActiveDistance: number;
  presenterUpdateInterval: number;
  boothWakeDistance: number;
  cullOffHallBooths: boolean;
  rotundaBoothCullRadius: number;
  showWelcomeHologram3D: boolean;
}

/**
 * Returns whether the in-world 3D floating Welcome Hologram inside the central hall
 * should be visible. It is displayed in high-quality mode and hidden when Performance Mode
 * ("حالت بهینه") is active.
 */
export function shouldShowWelcomeHologram3D(optimizedMode: boolean): boolean {
  return !optimizedMode;
}

/**
 * Computes exact rendering & simulation parameters.
 * Standard mode (`optimizedMode === false`) preserves full visual fidelity untouched.
 * Optimized mode (`optimizedMode === true`) aggressively cuts GPU fill-rate, IBL/point-light
 * shader cost, draw calls, particle uploads, and distant skeletal updates without dulling the look.
 */
export function getPerformanceProfile(
  optimizedMode: boolean,
  isSoftwareGl: boolean,
  devicePixelRatio: number
): PerformanceProfile {
  if (!optimizedMode) {
    return {
      pixelRatio: isSoftwareGl ? 1 : Math.min(Math.max(devicePixelRatio || 1, 1), 2),
      shadowsEnabled: !isSoftwareGl,
      useEnvironmentMap: true,
      enablePointLights: true,
      hemiLightMultiplier: 1.0,
      ambientLightBonus: 0.0,
      exposureBonus: 0.0,
      weatherFrameInterval: 1,
      rainRatio: 1.0,
      leafRatio: 1.0,
      showRainRipples: true,
      presenterActiveDistance: Infinity,
      presenterUpdateInterval: 1,
      boothWakeDistance: 13.5,
      cullOffHallBooths: false,
      rotundaBoothCullRadius: Infinity,
      showWelcomeHologram3D: true,
    };
  }

  return {
    pixelRatio: isSoftwareGl ? 0.78 : Math.min(Math.max(devicePixelRatio || 1, 0.75), 0.8),
    shadowsEnabled: false,
    useEnvironmentMap: false,
    enablePointLights: false,
    hemiLightMultiplier: 1.2,
    ambientLightBonus: 0.24,
    exposureBonus: 0.04,
    weatherFrameInterval: 2,
    rainRatio: 0.12,
    leafRatio: 0.18,
    showRainRipples: false,
    presenterActiveDistance: 16.5,
    presenterUpdateInterval: 2,
    boothWakeDistance: 6.5,
    cullOffHallBooths: true,
    rotundaBoothCullRadius: 24.0,
    showWelcomeHologram3D: false,
  };
}

/**
 * Determines whether a project booth mesh group should be rendered this frame.
 * In standard mode, every booth is always visible.
 * In optimized mode during Walk Mode, booths in other enclosed halls (or far away when
 * standing outside/in the rotunda) are hidden to eliminate 600-850 invisible draw calls.
 */
export function shouldRenderProjectBooth(
  optimizedMode: boolean,
  viewMode: 'walk' | 'orbit',
  activeWingId: string | null,
  boothRoomId: string,
  distToPlayerSq: number,
  rotundaCullRadius = 24.0
): boolean {
  if (!optimizedMode || viewMode === 'orbit') {
    return true;
  }

  if (activeWingId !== null) {
    return boothRoomId === activeWingId;
  }

  return distToPlayerSq <= rotundaCullRadius * rotundaCullRadius;
}
