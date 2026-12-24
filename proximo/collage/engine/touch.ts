import { Plane, Raycaster, Vector2, Vector3 } from "three";
import { BASELINE_Z, BOARD_Z, RIM_HEIGHT, type CameraRig, type Cast, type Sound, type World } from "../contract";

/** A tap is shorter than this and stays in one place. Anything else is somebody holding their phone. */
const TAP = { ms: 300, px: 10 } as const;
/** The board with the rim in front of it, and where the first people sit. */
const BOARD = { half: 1.1, low: RIM_HEIGHT - 0.5, high: RIM_HEIGHT + 1.35 } as const;
const STANDS_Z = BASELINE_Z - 1.6;

export interface TouchWork {
  canvas: HTMLCanvasElement;
  rig: CameraRig;
  cast: Cast;
  world: World;
  sound: Sound;
  /** False while a page turns or somebody is being uncovered. */
  open: () => boolean;
  wake: (seconds: number) => void;
  onGuess?: (guessId: string) => void;
}

const FLOOR = new Plane(new Vector3(0, 1, 0), 0);
const WALL = new Plane(new Vector3(0, 0, 1), -BOARD_Z);
const STANDS = new Plane(new Vector3(0, 0, 1), -STANDS_Z);

/** The piece of paper behind a point of the window: the board, the floor, or the people behind the baseline. */
export function touchedAt(ray: Raycaster, into: Vector3): Vector3 | null {
  if (ray.ray.intersectPlane(WALL, into) && Math.abs(into.x) < BOARD.half && into.y > BOARD.low && into.y < BOARD.high) return into;
  if (ray.ray.intersectPlane(FLOOR, into) && into.z > BASELINE_Z) return into;
  return ray.ray.intersectPlane(STANDS, into);
}

/** Ours is paper on a table, so a finger finds paper. A toy: it wobbles and rustles, it never gets in the way of typing and never changes the game. */
export function listenForTouches({ canvas, rig, cast, world, sound, open, wake, onGuess }: TouchWork): () => void {
  const ray = new Raycaster();
  const at = new Vector2();
  const place = new Vector3();
  let down: { id: number; x: number; y: number; time: number } | null = null;

  const poke = (event: PointerEvent): void => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    at.set(((event.clientX - left) / Math.max(width, 1)) * 2 - 1, 1 - ((event.clientY - top) / Math.max(height, 1)) * 2);
    ray.setFromCamera(at, rig.camera);
    wake(2);
    const who = cast.poke?.(ray) ?? null;
    if (who === null) { const touched = touchedAt(ray, place); if (touched) world.poke?.(touched); }
    sound.play(who === null ? "paper.flutter" : "paper.rustle", { power: 0.3, pan: at.x * 0.6 });
    if (who !== null && who !== "mystery") onGuess?.(who);
  };
  const onDown = (event: PointerEvent): void => { down = event.isPrimary ? { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp } : null; };
  const onUp = (event: PointerEvent): void => {
    const from = down;
    down = null;
    if (!from || from.id !== event.pointerId || event.button > 0 || !open()) return;
    if (event.timeStamp - from.time <= TAP.ms && Math.hypot(event.clientX - from.x, event.clientY - from.y) <= TAP.px) poke(event);
  };
  const onCancel = (): void => { down = null; };
  /* This, and not the touch itself, is what takes the focus out of the field and closes the keyboard of a phone. */
  const keepTyping = (event: MouseEvent): void => event.preventDefault();

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);
  canvas.addEventListener("mousedown", keepTyping);
  return () => {
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("pointercancel", onCancel);
    canvas.removeEventListener("mousedown", keepTyping);
  };
}
