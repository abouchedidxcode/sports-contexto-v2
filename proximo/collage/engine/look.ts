/** Where the player's hand is: the pointer on a computer, the tilt of a phone. Both from -1 to 1, 0 in the middle. */
export interface Look {
  readonly x: number;
  readonly y: number;
  readonly moving: boolean;
  dispose(): void;
}

const TILT_RANGE = 16;
const QUIET_MS = 1_200;
const clamp = (value: number): number => Math.min(1, Math.max(-1, value));

/** iPhones only give tilt after a permission question. We never ask, so they simply go without. */
const tiltIsFree = (): boolean => typeof DeviceOrientationEvent !== "undefined" && !("requestPermission" in DeviceOrientationEvent);

export function createLook(): Look {
  let [x, y, touchedAt] = [0, 0, -QUIET_MS];
  let level: { side: number; front: number } | null = null;
  const onMove = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse") return;
    x = clamp((event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1);
    y = clamp((event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
    touchedAt = performance.now();
  };
  const onTilt = (event: DeviceOrientationEvent): void => {
    if (event.gamma === null || event.beta === null) return;
    /* However the phone is held becomes level, slowly, so lying on a sofa is not one long lean. */
    level = level ? { side: level.side + (event.gamma - level.side) * 0.01, front: level.front + (event.beta - level.front) * 0.01 } : { side: event.gamma, front: event.beta };
    const [nextX, nextY] = [clamp((event.gamma - level.side) / TILT_RANGE), clamp((event.beta - level.front) / TILT_RANGE)];
    if (Math.abs(nextX - x) + Math.abs(nextY - y) > 0.02) touchedAt = performance.now();
    x = nextX;
    y = nextY;
  };
  const onLeave = (): void => { x = 0; y = 0; touchedAt = performance.now(); };
  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  if (tiltIsFree()) window.addEventListener("deviceorientation", onTilt);
  return {
    get x() { return x; },
    get y() { return y; },
    get moving() { return performance.now() - touchedAt < QUIET_MS; },
    dispose() {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("deviceorientation", onTilt);
    },
  };
}
