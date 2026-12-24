import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, UnsignedByteType } from "three";
import type { Point } from "@/collage/contract";
import { traceCut } from "./trace";

/** A stand-in body for this lab only, until the figure makers deliver. Joints in metres, x to the right, y up, floor at 0. */
export type Pose = Readonly<Record<"neck" | "chest" | "hips" | "shoulderA" | "elbowA" | "wristA" | "shoulderB" | "elbowB" | "wristB" | "hipA" | "kneeA" | "ankleA" | "toeA" | "hipB" | "kneeB" | "ankleB" | "toeB", Point>>;

const pose = (neck: Point, chest: Point, hips: Point, armA: readonly [Point, Point, Point], armB: readonly [Point, Point, Point], legA: readonly [Point, Point, Point, Point], legB: readonly [Point, Point, Point, Point]): Pose => ({
  neck, chest, hips, shoulderA: armA[0], elbowA: armA[1], wristA: armA[2], shoulderB: armB[0], elbowB: armB[1], wristB: armB[2],
  hipA: legA[0], kneeA: legA[1], ankleA: legA[2], toeA: legA[3], hipB: legB[0], kneeB: legB[1], ankleB: legB[2], toeB: legB[3],
});

export const POSES = {
  stand: pose([0, 1.5], [0, 1.2], [0, 0.88], [[-0.23, 1.36], [-0.36, 1.08], [-0.3, 0.8]], [[0.23, 1.36], [0.42, 1.12], [0.26, 0.92]], [[-0.11, 0.84], [-0.17, 0.47], [-0.2, 0.11], [-0.33, 0.04]], [[0.11, 0.84], [0.18, 0.47], [0.2, 0.11], [0.35, 0.05]]),
  stance: pose([-0.04, 1.28], [-0.02, 1.02], [0.02, 0.72], [[-0.26, 1.16], [-0.58, 0.98], [-0.86, 0.8]], [[0.22, 1.14], [0.52, 0.96], [0.86, 0.9]], [[-0.1, 0.7], [-0.42, 0.52], [-0.52, 0.12], [-0.68, 0.05]], [[0.14, 0.7], [0.44, 0.5], [0.5, 0.12], [0.68, 0.05]]),
  dunk: pose([0.02, 1.62], [0.02, 1.34], [0.02, 1.02], [[-0.2, 1.5], [-0.5, 1.66], [-0.72, 1.92]], [[0.22, 1.5], [0.42, 1.78], [0.5, 2.12]], [[-0.1, 0.98], [-0.34, 0.76], [-0.18, 0.44], [-0.3, 0.32]], [[0.12, 0.98], [0.34, 0.66], [0.62, 0.42], [0.72, 0.28]]),
  run: pose([0.06, 1.46], [0.03, 1.18], [-0.02, 0.88], [[-0.18, 1.33], [-0.44, 1.14], [-0.3, 0.86]], [[0.25, 1.32], [0.46, 1.08], [0.68, 1.26]], [[-0.1, 0.84], [-0.3, 0.52], [-0.62, 0.38], [-0.76, 0.26]], [[0.1, 0.84], [0.34, 0.6], [0.24, 0.16], [0.4, 0.06]]),
} as const satisfies Record<string, Pose>;

export interface Colours { skin: string; jersey: string; trim: string }
export interface Mannequin { flats: DataTexture; plate: DataTexture; outline: Point[]; width: number; height: number; origin: Point; neck: Point }

const DOTS = 460;
const EDGE = 0.17;

type Pen = CanvasRenderingContext2D;
const sheetOf = (width: number, height: number, fill: string): Pen => {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const pen = canvas.getContext("2d", { willReadFrequently: true }) as Pen;
  pen.fillStyle = fill; pen.fillRect(0, 0, width, height);
  return pen;
};

function texture(width: number, height: number, read: (at: number) => readonly [number, number, number, number]): DataTexture {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const to = ((height - 1 - y) * width + x) * 4;
    const [r, g, b, a] = read((y * width + x) * 4);
    data[to] = r; data[to + 1] = g; data[to + 2] = b; data[to + 3] = a;
  }
  const map = new DataTexture(data, width, height, RGBAFormat, UnsignedByteType);
  map.minFilter = LinearMipmapLinearFilter; map.magFilter = LinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
  return map;
}

/** Draws the body in ink, shade and flat colour, then cuts around it. */
export function mannequin(joints: Pose, colours: Colours, bulk = 1): Mannequin {
  const all = Object.values(joints);
  const [left, right] = [Math.min(...all.map((p) => p[0])) - EDGE, Math.max(...all.map((p) => p[0])) + EDGE];
  const [low, high] = [Math.min(...all.map((p) => p[1])) - EDGE * 0.7, Math.max(...all.map((p) => p[1])) + EDGE];
  const [width, height] = [right - left, high - low];
  const [w, h] = [Math.round(width * DOTS), Math.round(height * DOTS)];
  const [colour, natural, shade, ink, mask] = [sheetOf(w, h, colours.jersey), sheetOf(w, h, "#000"), sheetOf(w, h, "#000"), sheetOf(w, h, "#000"), sheetOf(w, h, "#000")];
  const at = ([x, y]: Point): Point => [(x - left) * DOTS, (high - y) * DOTS];
  const lay = (path: Path2D, fill: string, skin: boolean, light: CanvasGradient | string, line = 5): void => {
    colour.fillStyle = fill; colour.fill(path);
    natural.fillStyle = skin ? "#fff" : "#000"; natural.fill(path);
    shade.fillStyle = light; shade.fill(path);
    ink.fillStyle = "#000"; ink.fill(path);
    ink.strokeStyle = "#fff"; ink.lineJoin = "round"; ink.lineWidth = line; ink.stroke(path);
    ink.save(); ink.translate(2.2, 2.6); ink.globalCompositeOperation = "lighter"; ink.clip(path); ink.translate(-4.6, -5.2); ink.lineWidth = line * 0.9; ink.stroke(path); ink.restore();
    mask.fillStyle = "#fff"; mask.fill(path); mask.strokeStyle = "#fff"; mask.lineWidth = line; mask.stroke(path);
  };
  const across = (a: Point, b: Point, wide: number): CanvasGradient => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const long = Math.hypot(dx, dy) || 1;
    let [nx, ny] = [-dy / long, dx / long];
    if (nx * 0.6 + ny * 0.75 < 0) [nx, ny] = [-nx, -ny];
    const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const ramp = shade.createLinearGradient(mx - nx * wide, my - ny * wide, mx + nx * wide, my + ny * wide);
    ramp.addColorStop(0, "#080808"); ramp.addColorStop(0.42, "#1c1c1c"); ramp.addColorStop(0.7, "#7c7c7c"); ramp.addColorStop(1, "#d8d8d8");
    return ramp;
  };
  const limb = (from: Point, to: Point, wideFrom: number, wideTo: number, fill: string, skin: boolean): void => {
    const [a, b] = [at(from), at(to)];
    const [ra, rb] = [wideFrom * DOTS * bulk, wideTo * DOTS * bulk];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const path = new Path2D();
    path.arc(a[0], a[1], ra, angle + Math.PI / 2, angle - Math.PI / 2);
    path.arc(b[0], b[1], rb, angle - Math.PI / 2, angle + Math.PI / 2);
    path.closePath();
    lay(path, fill, skin, across(a, b, Math.max(ra, rb)));
  };
  const cloth = (points: readonly Point[], fill: string): void => {
    const path = new Path2D();
    points.map(at).forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    const [a, b] = [at(joints.chest), at(joints.hips)];
    lay(path, fill, false, across(a, b, 0.24 * DOTS * bulk));
  };
  const leg = (hip: Point, knee: Point, ankle: Point, toe: Point): void => {
    limb(knee, ankle, 0.062, 0.043, colours.skin, true);
    limb([ankle[0] + (knee[0] - ankle[0]) * 0.3, ankle[1] + (knee[1] - ankle[1]) * 0.3], ankle, 0.056, 0.054, "#f4e9d0", false);
    limb(ankle, toe, 0.066, 0.05, colours.trim, false);
    limb(hip, knee, 0.1, 0.066, colours.skin, true);
    const [dx, dy] = [knee[0] - hip[0], knee[1] - hip[1]];
    limb(hip, [hip[0] + dx * 0.72, hip[1] + dy * 0.72], 0.118, 0.125, colours.jersey, false);
  };
  const arm = (shoulder: Point, elbow: Point, wrist: Point): void => {
    limb(shoulder, elbow, 0.075, 0.056, colours.skin, true);
    limb(elbow, wrist, 0.054, 0.036, colours.skin, true);
    const [dx, dy] = [wrist[0] - elbow[0], wrist[1] - elbow[1]];
    const long = Math.hypot(dx, dy) || 1;
    limb(wrist, [wrist[0] + (dx / long) * 0.08, wrist[1] + (dy / long) * 0.08], 0.045, 0.05, colours.skin, true);
  };
  const { neck, chest, hips, shoulderA, shoulderB } = joints;
  arm(shoulderB, joints.elbowB, joints.wristB);
  leg(joints.hipB, joints.kneeB, joints.ankleB, joints.toeB);
  leg(joints.hipA, joints.kneeA, joints.ankleA, joints.toeA);
  limb([neck[0], neck[1] - 0.12], [neck[0], neck[1] + 0.02], 0.075, 0.06, colours.skin, true);
  const wide = 0.17 * bulk;
  cloth([[shoulderA[0] + 0.05, shoulderA[1] + 0.06], [neck[0] - 0.08, neck[1] - 0.03], [neck[0], neck[1] - 0.16], [neck[0] + 0.08, neck[1] - 0.03], [shoulderB[0] - 0.05, shoulderB[1] + 0.06], [chest[0] + wide * 1.08, chest[1]], [hips[0] + wide, hips[1] - 0.02], [hips[0] - wide, hips[1] - 0.02], [chest[0] - wide * 1.08, chest[1]]], colours.jersey);
  cloth([[hips[0] - wide * 1.02, hips[1] + 0.03], [hips[0] + wide * 1.02, hips[1] + 0.03], [hips[0] + wide * 1.02, hips[1] - 0.03], [hips[0] - wide * 1.02, hips[1] - 0.03]], colours.trim);
  arm(shoulderA, joints.elbowA, joints.wristA);

  const read = (pen: Pen): Uint8ClampedArray => pen.getImageData(0, 0, w, h).data;
  const [c, n, s, i, m] = [read(colour), read(natural), read(shade), read(ink), read(mask)];
  const value = (data: Uint8ClampedArray, index: number): number => data[index] ?? 0;
  return {
    flats: texture(w, h, (k) => [value(c, k), value(c, k + 1), value(c, k + 2), value(n, k)]),
    plate: texture(w, h, (k) => [value(i, k), value(s, k), 0, value(m, k)]),
    outline: traceCut(m, w, h, 0.052 * DOTS),
    width, height, origin: [-left / width, high / height], neck: [(neck[0] - left) / width, (high - neck[1]) / height],
  };
}
