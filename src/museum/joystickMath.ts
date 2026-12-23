export interface JoystickResult {
  /** Normalized horizontal strafe axis in [-1, 1] (+1 = right, -1 = left) */
  x: number;
  /** Normalized forward/backward axis in [-1, 1] (+1 = forward/up, -1 = backward/down) */
  y: number;
  /** Visual thumb offset in pixels along screen X (+right) */
  knobX: number;
  /** Visual thumb offset in pixels along screen Y (+down) */
  knobY: number;
}

/**
 * Computes circularly clamped, deadzone-compensated analog joystick output
 * from raw screen-space pointer offset `(dx, dy)` relative to pad center.
 * Note: screen Y increases downward, while forward movement `y` is positive upward.
 */
export function computeJoystickVector(
  dx: number,
  dy: number,
  maxRadius: number,
  deadzone = 0.12
): JoystickResult {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || maxRadius <= 0) {
    return { x: 0, y: 0, knobX: 0, knobY: 0 };
  }

  const dist = Math.hypot(dx, dy);
  if (dist === 0) {
    return { x: 0, y: 0, knobX: 0, knobY: 0 };
  }

  const clampedDist = Math.min(dist, maxRadius);
  const ux = dx / dist;
  const uy = dy / dist;

  const knobX = ux * clampedDist;
  const knobY = uy * clampedDist;

  const normalizedMag = clampedDist / maxRadius;
  const safeDeadzone = Math.max(0, Math.min(0.8, deadzone));

  if (normalizedMag <= safeDeadzone) {
    return { x: 0, y: 0, knobX, knobY };
  }

  // Smoothly remap [deadzone, 1] -> [0, 1] for crisp fine control near center
  const scaledMag = (normalizedMag - safeDeadzone) / (1 - safeDeadzone);
  const clampedMag = Math.min(1, Math.max(0, scaledMag));

  return {
    x: ux * clampedMag || 0,
    y: -uy * clampedMag || 0,
    knobX: knobX || 0,
    knobY: knobY || 0,
  };
}
