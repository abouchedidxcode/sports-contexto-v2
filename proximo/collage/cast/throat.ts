import type { Point } from "../contract";

/** Where the throat is in a photo head, in pixels of the photo. */
export interface Throat {
  /** Middle of the lower end of the neck. */
  x: number;
  y: number;
  width: number;
  /** Eyes to chin. */
  face: number;
  /** Lean of the head, radians, clockwise. */
  tilt: number;
}

/** The border the scissors left around the head, as a share of the picture's height. */
const BORDER = 0.05;
/** How far up the throat the border runs out, in face heights. */
const REACH = 0.3;
/** The photo ends a little above its own cut, where the skin is still whole. */
const TRIM = 0.045;

/**
 * Takes the cream border away along the throat, so the photo's skin lies directly on the drawn neck and head and body read as one person.
 * Hair that hangs beside the neck keeps its own border.
 */
export function joinThroat(outline: readonly Point[], width: number, height: number, throat: Throat): Point[] {
  const [sin, cos] = [Math.sin(throat.tilt), Math.cos(throat.tilt)];
  const half = throat.width / 2;
  const border = height * BORDER;
  const reach = throat.face * REACH;
  return outline.map(([x, y]): Point => {
    const [awayX, awayY] = [x * width - throat.x, y * height - throat.y];
    const along = awayX * sin - awayY * cos;
    const across = awayX * cos + awayY * sin;
    if (along > reach || Math.abs(across) > half + border * 1.7) return [x, y];
    /* The border is gone at the end of the throat and whole again at the jaw. */
    const left = Math.max(along, 0) / reach;
    const room = half * 0.965 + border * left * left;
    const [nextAcross, nextAlong] = [Math.sign(across) * Math.min(Math.abs(across), room), Math.max(along, throat.face * TRIM)];
    return [(throat.x + nextAcross * cos + nextAlong * sin) / width, (throat.y + nextAcross * sin - nextAlong * cos) / height];
  });
}
