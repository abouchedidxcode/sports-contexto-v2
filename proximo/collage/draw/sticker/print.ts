import { boundsOf, turnOf } from "../geometry";
import type { Point } from "../geometry";
import { clamp, ramp, seedOf } from "../seed";
import type { Seed } from "../seed";
import type { PixelStore } from "../stock/pixels";
import { dotAt, toneAt } from "../tone/screen";
import type { ScreenLook } from "../tone/screen";
import { layStock } from "../raster/fill";
import { pulpOf } from "../raster/paper";
import { rgbOf, shadowRoom, withShadow } from "../raster/picture";
import type { Picture, Rgb } from "../raster/picture";
import { coverageOf, distancesTo, softened, viewOf } from "../raster/plane";
import { cutAround, inkOf } from "./cut";
import type { Art, ArtLayer, InkRole } from "./pen";

export interface ArtColours { readonly one: string; readonly two: string; readonly paper?: string; readonly pale?: string; readonly ink?: string }

export interface ArtLook extends ScreenLook {
  colours: ArtColours;
  /** Height of the drawing on screen without its border, in your units. */
  size: number;
  /** Paper left round the drawing, in CSS pixels. 0 prints the drawing alone, without paper. Left out: what suits the size. */
  border?: number;
  /** How far the colours miss the line, 0 to 2. Default 1. */
  slip?: number;
  /** 0 no shadow, 1 lying, 3 lifted. */
  lift?: number;
  /** Length of one CSS pixel in your units. */
  unit?: number;
  seed?: Seed;
}

/** A printed sticker. 0,0 of the picture is the upper left of the drawing, not of its border. */
export interface ArtPicture extends Picture {
  /** Where the scissors went: the outside first, then the gaps. For a mesh or a hit area. */
  readonly cut: readonly (readonly Point[])[];
}

const mixed = (from: Rgb, to: Rgb, share: number): Rgb => [0, 1, 2].map((i) => (from[i] as number) * (1 - share) + (to[i] as number) * share) as unknown as Rgb;

/** The five inks of a drawing as numbers. */
export function inksOf(colours: ArtColours): Record<InkRole, Rgb> {
  const [paper, two] = [rgbOf(colours.paper ?? "#f4e9d0"), rgbOf(colours.two)];
  return { one: rgbOf(colours.one), two, paper, pale: colours.pale ? rgbOf(colours.pale) : mixed(two, paper, 0.66), ink: rgbOf(colours.ink ?? "#17120f") };
}

/** Where each colour lands beside the line, in CSS pixels, for a drawing 64 pixels high. */
export const SLIPS: Record<InkRole, Point> = { one: [1.45, 1.15], two: [-0.9, 1.2], paper: [0.35, 0.3], pale: [0.8, 0.7], ink: [0, 0] };
export const slipOf = (role: InkRole, size: number, slip: number): Point => {
  const much = slip * clamp(size / 64, 0.35, 2.6);
  return [SLIPS[role][0] * much, SLIPS[role][1] * much];
};
export const borderOf = (size: number): number => 1.5 + size * 0.045;

/** Neighbouring layers of the same ink become one. */
function gathered(layers: readonly ArtLayer[]): ArtLayer[] {
  const out: ArtLayer[] = [];
  for (const layer of layers) {
    const last = out[out.length - 1];
    if (layer.kind === "line" && last?.kind === "line") out[out.length - 1] = { kind: "line", shapes: [...last.shapes, ...layer.shapes] };
    else out.push(layer);
  }
  return out;
}

/** Prints a drawing on cream paper and cuts it out: colours slip, dots grow, the line keeps the bite of a real pen. */
export function printArt(art: Art, look: ArtLook, scale: number, store: PixelStore): ArtPicture {
  const { colours, size, slip = 1, lift = 1, unit = 1, seed = art.name, pitch = 2.2, angle = 45 } = look;
  const css = size / unit;
  const border = look.border ?? borderOf(css);
  const grow = size / art.height;
  // One winding for every outline, so overlapping strokes never cancel each other out.
  const place = (points: readonly Point[], [dx, dy]: Point = [0, 0]): Point[] => {
    const moved = points.map(([x, y]): Point => [x * grow + dx * unit, y * grow + dy * unit]);
    return turnOf(moved) < 0 ? moved.reverse() : moved;
  };
  const cut = border > 0 ? cutAround(inkOf(art).map((points) => place(points)), { border: border * unit, seed, haste: 1.15 }) : [];
  const view = viewOf(boundsOf(...(border > 0 ? cut : inkOf(art).map((points) => place(points)))), scale, border > 0 ? shadowRoom(lift, unit) : 2 * unit);
  const { width, height } = view;
  const fine = scale * unit;
  const inks = inksOf(colours);
  const sheet = layStock(view, unit, { stock: "cream", seed }, store);
  const data = new Uint8ClampedArray(sheet);
  const alone = border > 0 ? null : new Float32Array(width * height);
  const { near, far } = pulpOf(store, seedOf(seed, 9));
  const bite = new Float32Array(width * height);
  const mottle = new Float32Array(width * height);
  const [left, top] = [view.x / unit, view.y / unit];
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const [cssX, cssY] = [left + (x + 0.5) / fine, top + (y + 0.5) / fine];
    bite[i] = near(cssX * 2.3, cssY * 2.3);
    mottle[i] = far(cssX * 0.5, cssY * 0.5);
  }
  const cos = Math.cos((angle * Math.PI) / 180);
  const sin = Math.sin((angle * Math.PI) / 180);
  /** Coverage with an edge that follows the fibres, sharp at any size. */
  const bitten = (shapes: readonly (readonly Point[])[], much: number): Float32Array => {
    const cover = coverageOf(shapes, view);
    const blur = 0.3 * fine;
    const soft = blur > 0.8 ? softened(cover, width, height, blur) : cover;
    const crisp = blur > 0.8 ? Math.max(1.2, blur * 1.7) : 1;
    for (let i = 0; i < soft.length; i++) {
      const share = soft[i] as number;
      if (share <= 0.001 || share >= 0.999) continue;
      soft[i] = clamp((share - 0.5 + (bite[i] as number) * much * 4 * share * (1 - share)) * crisp + 0.5, 0, 1);
    }
    return soft;
  };
  for (const layer of gathered(art.layers)) {
    if (layer.kind === "shade") {
      const cover = coverageOf(layer.shapes.map((points) => place(points)), view);
      const tone = { from: [layer.from[0] * grow, layer.from[1] * grow] as Point, to: [layer.to[0] * grow, layer.to[1] * grow] as Point, low: layer.low, high: layer.high };
      for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
        const share = cover[i] as number;
        if (share <= 0) continue;
        const [ownX, ownY] = [view.x + (x + 0.5) / scale, view.y + (y + 0.5) / scale];
        const dot = dotAt(ownX / unit, ownY / unit, toneAt(tone, ownX, ownY) * (1 + (bite[i] as number) * 0.07), { pitch, cos, sin }, fine) * share;
        const keep = 1 - dot * 0.66;
        for (let channel = 0; channel < 3; channel++) data[i * 4 + channel] = (data[i * 4 + channel] as number) * keep;
      }
      continue;
    }
    const role: InkRole = layer.kind === "line" ? "ink" : layer.ink;
    const cover = bitten(layer.shapes.map((points) => place(points, slipOf(role, css, slip))), role === "ink" ? 0.2 : 0.34);
    const ink = inks[role];
    const paper = inks.paper;
    for (let i = 0; i < cover.length; i++) {
      let share = cover[i] as number;
      if (share <= 0) continue;
      if (alone) alone[i] = Math.max(alone[i] as number, share);
      const at = i * 4;
      if (role === "paper") { for (let channel = 0; channel < 3; channel++) data[at + channel] = (data[at + channel] as number) * (1 - share) + (sheet[at + channel] as number) * share; continue; }
      // Pinholes, where the paper lay too low for the ink.
      const low = (bite[i] as number) * 0.7 + (mottle[i] as number) * 0.5;
      share *= 1 - ramp(-1.45, -1.95, low) * (role === "ink" ? 0.5 : 0.62);
      const tone = 1 + (mottle[i] as number) * (role === "ink" ? 0.05 : 0.018) + (bite[i] as number) * 0.012;
      for (let channel = 0; channel < 3; channel++) {
        const grain = (sheet[at + channel] as number) / (paper[channel] as number);
        data[at + channel] = (data[at + channel] as number) * (1 - share) + (ink[channel] as number) * tone * (role === "ink" ? 1 : 0.5 + grain * 0.5) * share;
      }
    }
  }
  if (alone) {
    for (let i = 0; i < alone.length; i++) data[i * 4 + 3] = (alone[i] as number) * 255;
    return { ...view, data, cut };
  }
  const body = coverageOf(cut, view);
  const rims = cut.map((points) => distancesTo(points, body, view, 1.1 * unit));
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const share = body[i] as number;
    data[i * 4 + 3] = share * 255;
    if (share <= 0 || x === 0 || y === 0) continue;
    for (const { away, edge } of rims) if ((edge[i] as number) >= 0) {
      // The thickness of the paper: light on the upper rims, shade on the lower ones.
      const deep = (away[i] as number) / unit;
      const slope = deep - (away[i - width - 1] as number) / unit;
      const light = 1 + clamp(slope * fine * 0.6, -1, 1) * ramp(0.75, 0.15, deep) * (slope > 0 ? 0.07 : 0.2);
      for (let channel = 0; channel < 3; channel++) data[i * 4 + channel] = (data[i * 4 + channel] as number) * light;
    }
  }
  return { ...withShadow({ ...view, data }, lift, unit), cut };
}
