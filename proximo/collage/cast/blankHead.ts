import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, type Texture } from "three";
import type { Point } from "../contract";
import type { Head } from "./heads";

/**
 * The head of a player without a photo: cut from bare paper, with the guide lines an illustrator draws before the face. It is clearly a
 * head and clearly nobody's, so a missing photo never looks like a mistake.
 */
const WIDTH = 256;
const HEIGHT = 340;
const FACE_PIXELS = 128;
const MIDDLE = WIDTH / 2;
const PAPER_EDGE = 14;

/** Right half of the drawing from crown to the end of the neck, in pixels from the middle. */
const HALF: readonly Point[] = [
  [0, 22], [30, 25], [58, 40], [77, 68], [84, 104], [85, 128], [97, 126], [104, 138], [101, 160], [92, 178], [83, 180],
  [78, 208], [66, 236], [50, 256], [49, 286], [52, 312], [26, 318], [0, 320],
];
const whole = (half: readonly Point[]): Point[] => [
  ...half.map(([x, y]): Point => [MIDDLE + x, y]),
  ...half.slice(1, -1).reverse().map(([x, y]): Point => [MIDDLE - x, y]),
];

/** Moves every corner outwards, for the border the scissors leave. */
function grown(ring: readonly Point[], by: number): Point[] {
  return ring.map((point, i): Point => {
    const before = ring[(i + ring.length - 1) % ring.length] as Point;
    const after = ring[(i + 1) % ring.length] as Point;
    const [alongX, alongY] = [after[0] - before[0], after[1] - before[1]];
    const length = Math.hypot(alongX, alongY) || 1;
    return [point[0] + (alongY / length) * by, point[1] - (alongX / length) * by];
  });
}

function curve(pen: CanvasRenderingContext2D, ring: readonly Point[], closed: boolean): void {
  const at = (i: number): Point => ring[(i + ring.length) % ring.length] as Point;
  const start = closed ? [(at(-1)[0] + at(0)[0]) / 2, (at(-1)[1] + at(0)[1]) / 2] as const : at(0);
  pen.beginPath();
  pen.moveTo(start[0], start[1]);
  for (let i = 0; i < (closed ? ring.length : ring.length - 1); i++) {
    const [here, next] = [at(i), at(i + 1)];
    pen.quadraticCurveTo(here[0], here[1], (here[0] + next[0]) / 2, (here[1] + next[1]) / 2);
  }
  if (closed) pen.closePath(); else pen.lineTo(at(ring.length - 1)[0], at(ring.length - 1)[1]);
}

function draw(pen: CanvasRenderingContext2D): void {
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  const skull = whole(HALF);
  pen.save();
  curve(pen, skull, true);
  pen.clip();
  /* Shade falls on the right cheek and under the jaw: the light is high on the left. */
  pen.strokeStyle = "#17120f";
  pen.lineWidth = 2.6;
  for (let i = 0; i < 26; i++) { pen.beginPath(); pen.moveTo(236 - i * 1.2, 92 + i * 9); pen.lineTo(176 + Math.sin(i * 0.5) * 6 + Math.abs(i - 12) * 1.6, 118 + i * 9); pen.stroke(); }
  for (let i = 0; i < 9; i++) { pen.beginPath(); pen.moveTo(74, 262 + i * 7); pen.lineTo(184, 250 + i * 7); pen.stroke(); }
  pen.restore();
  /* Guide lines: middle of the face, eyes, end of the nose, mouth. */
  pen.strokeStyle = "#8a8279";
  pen.lineWidth = 2.4;
  curve(pen, [[MIDDLE - 2, 24], [MIDDLE - 12, 90], [MIDDLE - 14, 160], [MIDDLE - 8, 230], [MIDDLE - 2, 276]], false);
  pen.stroke();
  curve(pen, [[44, 142], [80, 154], [MIDDLE, 158], [178, 154], [212, 142]], false);
  pen.stroke();
  curve(pen, [[94, 202], [116, 208], [140, 206]], false);
  pen.stroke();
  curve(pen, [[88, 232], [116, 240], [152, 236]], false);
  pen.stroke();
  pen.strokeStyle = "#17120f";
  pen.lineCap = "round";
  pen.lineJoin = "round";
  curve(pen, skull, true);
  pen.lineWidth = 6;
  pen.stroke();
  /* A heavier line on the shaded side, and the jaw over the neck. */
  curve(pen, skull.slice(3, 16), false);
  pen.lineWidth = 9;
  pen.stroke();
  curve(pen, [[MIDDLE + 66, 236], [MIDDLE + 44, 262], [MIDDLE + 14, 278], [MIDDLE - 14, 278], [MIDDLE - 44, 262], [MIDDLE - 66, 236]], false);
  pen.lineWidth = 5;
  pen.stroke();
  for (const side of [-1, 1]) { curve(pen, [[MIDDLE + side * 88, 136], [MIDDLE + side * 96, 146], [MIDDLE + side * 90, 166]], false); pen.lineWidth = 3.5; pen.stroke(); }
}

function plate(): Texture | null {
  if (typeof document === "undefined") return null;
  const board = document.createElement("canvas");
  [board.width, board.height] = [WIDTH, HEIGHT];
  const pen = board.getContext("2d");
  if (!pen) return null;
  draw(pen);
  const texture = new CanvasTexture(board);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.name = "blank head";
  return texture;
}

/** `face` is eyes to chin on the court, the same measure the photos are scaled by. */
export function createBlankHead(face: number): Head {
  const unit = face / FACE_PIXELS;
  const outline = grown(whole(HALF), PAPER_EDGE).map(([x, y]): Point => [Math.min(Math.max(x / WIDTH, 0), 1), Math.min(Math.max(y / HEIGHT, 0), 1)]);
  return { photo: null, ink: plate(), shape: { aspect: WIDTH / HEIGHT, outline }, height: HEIGHT * unit, pin: [0.5, 318 / HEIGHT], reach: 40 * unit, neck: 100 * unit, tilt: 0, skin: null, grey: false };
}
