import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RGBAFormat, type Texture } from "three";
import { drawInk, seeded, type InkOptions, type Point } from "../../draw";
import { along } from "../drawing/shapes";
import { SLIP } from "../measures";

/**
 * Print separations, as a small press uses them. The fine sheet holds three plates: red is the black ink, green the first spot colour, blue
 * the second. The coarse sheet holds tones: red is how dense the print dots are, green where glass shines.
 */
export type Plate = "ink" | "spot1" | "spot2";
const ONLY: Record<Plate, string> = { ink: "#ff0000", spot1: "#00ff00", spot2: "#0000ff" };
/** Ink that hardly took, for scratches: brown and thin on paper. */
const FAINT = "#840000";
/** All three plates at once: hardly any ink, all of the first colour, none of the second. */
const RUST = "#7cff00";
const WITHOUT: Record<Plate, string> = { ink: "#00ffff", spot1: "#ff00ff", spot2: "#ffff00" };

export const SHEET = { width: 1408, height: 768 } as const;
const COARSE = 4;

/** A piece of the sheet, and which part of the world is drawn on it. `left` and `top` are world units, y up. */
export interface Field { x: number; y: number; width: number; height: number; left: number; top: number; scale: number }

export const uvOf = (field: Field, x: number, y: number): readonly [number, number] => [
  (field.x + (x - field.left) * field.scale) / SHEET.width,
  1 - (field.y + (field.top - y) * field.scale) / SHEET.height,
];

const pathOf = (points: readonly Point[]): Path2D => {
  const path = new Path2D();
  points.forEach(([x, y], index) => { if (index === 0) path.moveTo(x, y); else path.lineTo(x, y); });
  path.closePath();
  return path;
};

/** Draws in world units, y up, on one field of the sheet. */
export class Pen {
  constructor(readonly fine: CanvasRenderingContext2D, readonly tone: CanvasRenderingContext2D, readonly field: Field) {}

  /** Work inside this field only, starting from bare paper. */
  draw(work: () => void): void {
    const { x, y, width, height } = this.field;
    for (const context of [this.fine, this.tone]) {
      context.save();
      context.beginPath();
      context.rect(x, y, width, height);
      context.clip();
    }
    work();
    this.fine.restore();
    this.tone.restore();
  }

  #at(points: readonly Point[], slip = 0): Point[] {
    const { x, y, left, top, scale } = this.field;
    return points.map(([px, py]) => [x + (px + SLIP[0] * slip - left) * scale, y + (top - py - SLIP[1] * slip) * scale]);
  }

  #on(plate: Plate, path: Path2D, wipe: boolean, faint = false): void {
    this.fine.globalCompositeOperation = wipe ? "multiply" : faint ? "lighten" : "lighter";
    this.fine.fillStyle = wipe ? WITHOUT[plate] : faint ? FAINT : ONLY[plate];
    this.fine.fill(path);
  }

  /** A flat area. Colours sit a little off the ink, `slip` 0 puts them exactly in place. */
  fill(plate: Plate, points: readonly Point[], slip = plate === "ink" ? 0 : 1): void { this.#on(plate, pathOf(this.#at(points, slip)), false); }
  /** Take one plate away here, down to the paper. */
  wipe(plate: Plate, points: readonly Point[], slip = plate === "ink" ? 0 : 1): void { this.#on(plate, pathOf(this.#at(points, slip)), true); }

  /** A line by hand. Corners stay sharp, everything else swings a little. */
  line(points: readonly Point[], width: number, options: InkOptions & { plate?: Plate; wipe?: boolean } = {}): void {
    const { plate = "ink", wipe = false, ...feel } = options;
    this.#on(plate, this.#stroke(points, width, plate === "ink" ? 0 : 1, feel), wipe);
  }

  /** A line of the first colour gone brown, whatever was printed there before. */
  rust(points: readonly Point[], width: number, seed: string): void {
    this.fine.globalCompositeOperation = "source-over";
    this.fine.fillStyle = RUST;
    this.fine.fill(this.#stroke(points, width, 0, { dry: 0.55, shake: 1.1, seed }));
  }

  #stroke(points: readonly Point[], width: number, slip: number, feel: InkOptions): Path2D {
    return new Path2D(drawInk([{ points: this.#at(points, slip), sharp: true }], { nib: "marker", dry: 0.22, shake: 1, ...feel, width: width * this.field.scale }).path);
  }

  /** Hairlines: pointed, broken and a little crooked. For scratches and for the grain of wood, where a real pen line each would cost too much. */
  hairs(lines: readonly (readonly Point[])[], width: number, seed: string, faint: boolean): void {
    const random = seeded(seed);
    const path = new Path2D();
    const wide = width * this.field.scale;
    for (const line of lines) {
      const points = this.#at(line);
      const [from, to] = [points[0] as Point, points[points.length - 1] as Point];
      const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
      const [ax, ay] = [(from[1] - to[1]) / long, (to[0] - from[0]) / long];
      const steps = Math.max(4, Math.round(long / 14));
      for (let i = 0; i < steps;) {
        /* One unbroken piece of the hair, swelling from a point and running out to one. */
        const end = Math.min(steps, i + 2 + Math.floor(random() * 5));
        const spine = Array.from({ length: end - i + 1 }, (_, k): Point => { const [x, y] = along(points, (i + k) / steps); const off = (random() - 0.5) * wide * 0.9; return [x + ax * off, y + ay * off]; });
        const thick = spine.map((_, k) => Math.sin((Math.PI * k) / (spine.length - 1)) * wide * (0.35 + random() * 0.4));
        spine.forEach(([x, y], k) => { const by = thick[k] as number; if (k === 0) path.moveTo(x, y); else path.lineTo(x + ax * by, y + ay * by); });
        for (let k = spine.length - 2; k > 0; k--) { const [x, y] = spine[k] as Point; const by = thick[k] as number; path.lineTo(x - ax * by, y - ay * by); }
        path.closePath();
        i = end + (random() < 0.4 ? 1 : 0);
      }
    }
    this.#on("ink", path, false, faint);
  }

  /** Little places where the colour did not take, most of them near the first point. */
  specks(plate: Plate, from: Point, to: Point, count: number, seed: string): void {
    const random = seeded(seed);
    const { scale } = this.field;
    const path = new Path2D();
    for (let i = 0; i < count; i++) {
      const share = random() ** 1.6;
      const [[x, y]] = this.#at([[from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]], 1) as [Point];
      const [long, wide, turn] = [(0.004 + 0.016 * random() ** 2) * scale, (0.002 + 0.005 * random()) * scale, random() * 3.1];
      path.ellipse(x + (random() - 0.5) * 0.05 * scale, y + (random() - 0.5) * 0.05 * scale, long, wide, turn, 0, 7);
    }
    this.#on(plate, path, true);
  }

  /** Print dots in an area, thinning out from one point to another. */
  dots(points: readonly Point[], from: Point, to: Point, dense: number, thin = 0): void { this.#coarse(points, from, to, dense, thin, "255,0,0", "lighter"); }
  /** Light on glass. */
  shine(points: readonly Point[], from: Point, to: Point, bright: number, dull = 0): void { this.#coarse(points, from, to, bright, dull, "0,255,0", "lighter"); }
  /** No dots here. */
  clear(points: readonly Point[]): void { this.#coarse(points, [0, 0], [0, 1], 1, 1, "0,255,255", "multiply"); }

  #coarse(points: readonly Point[], from: Point, to: Point, first: number, last: number, colour: string, mode: GlobalCompositeOperation): void {
    const [[ax, ay], [bx, by]] = this.#at([from, to]) as [Point, Point];
    const run = this.tone.createLinearGradient(ax, ay, bx, by);
    run.addColorStop(0, `rgba(${colour},${first})`);
    run.addColorStop(1, `rgba(${colour},${last})`);
    this.tone.globalCompositeOperation = mode;
    this.tone.fillStyle = run;
    this.tone.fill(pathOf(this.#at(points)));
  }
}

export interface Plates {
  readonly fine: Texture;
  readonly tone: Texture;
  /** Start a new print. Null where there is nothing to draw on, as in a test without a browser. */
  begin(): { on(field: Field): Pen } | null;
  /** Send the finished print to the graphics card. */
  finish(): void;
  dispose(): void;
}

const blank = (): Texture => { const texture = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, RGBAFormat); texture.needsUpdate = true; return texture; };

function canvas(width: number, height: number): { context: CanvasRenderingContext2D; texture: Texture } | null {
  if (typeof document === "undefined") return null;
  const board = document.createElement("canvas");
  board.width = width;
  board.height = height;
  const context = board.getContext("2d", { alpha: false });
  if (!context) return null;
  const texture = new CanvasTexture(board);
  texture.colorSpace = NoColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  return { context, texture };
}

export function createPlates(): Plates {
  const fine = canvas(SHEET.width, SHEET.height);
  const tone = canvas(SHEET.width / COARSE, SHEET.height / COARSE);
  const [fineTexture, toneTexture] = [fine?.texture ?? blank(), tone?.texture ?? blank()];
  return {
    fine: fineTexture,
    tone: toneTexture,
    begin() {
      if (!fine || !tone) return null;
      for (const { context } of [fine, tone]) {
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.globalCompositeOperation = "source-over";
        context.fillStyle = "#000000";
        context.fillRect(0, 0, SHEET.width, SHEET.height);
      }
      tone.context.setTransform(1 / COARSE, 0, 0, 1 / COARSE, 0, 0);
      return { on: (field) => new Pen(fine.context, tone.context, field) };
    },
    finish() { fineTexture.needsUpdate = true; toneTexture.needsUpdate = true; },
    dispose() { fineTexture.dispose(); toneTexture.dispose(); },
  };
}
