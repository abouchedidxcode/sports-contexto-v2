import { boundsOf } from "../geometry";
import { clamp, mix, ramp, seedOf } from "../seed";
import type { Seed } from "../seed";
import type { PixelStore } from "../stock/pixels";
import { pulpOf } from "../raster/paper";
import { rgbOf } from "../raster/picture";
import type { Picture } from "../raster/picture";
import { coverageOf, offsetsFrom, viewOf } from "../raster/plane";
import { easeHand } from "./ink";
import type { InkDrawing } from "./ink";
import type { Nib } from "./ribbon";

export interface InkLook {
  /** `#rrggbb`, default the black of the magazine. */
  colour?: string;
  /** How much of the paper shows through: 0 a full felt tip, 0.5 a dry one, 1 chalk. Each nib has its own. */
  grain?: number;
  /** How much one stroke hides. Where strokes cross it gets denser. Default 0.95, coloured felt tips look good at 0.86. */
  dense?: number;
  /** Length of one CSS pixel in the units of the drawing. */
  unit?: number;
  seed?: Seed;
}

/** Printed ink. `time` says for every pixel when the tip came past, 0 to 255 for the whole drawing. */
export interface InkPicture extends Picture { readonly time: Uint8Array<ArrayBuffer> }

const GRAIN: Record<Nib, number> = { marker: 0.3, brush: 0.55, pen: 0.2 };

/** The time that belongs to a place along a stroke: the reverse of `easeHand`. */
const clock = ((): (() => Float32Array) => {
  let table: Float32Array | null = null;
  return () => {
    if (table) return table;
    table = new Float32Array(257);
    for (let i = 0, step = 0; i <= 256; i++) {
      while (step < 1024 && easeHand(step / 1024) < i / 256) step++;
      table[i] = step / 1024;
    }
    return table;
  };
})();

/** Ink on paper, pixel by pixel. It sits on the high fibres, misses the low ones where the tip is dry, and pools along the rim. */
export function printInk(drawing: InkDrawing, look: InkLook, scale: number, store: PixelStore): InkPicture {
  const { colour = "#17120f", unit = 1, seed = 1, dense = 0.95 } = look;
  const { width: nibWidth, nib } = drawing.feel;
  const grain = look.grain ?? GRAIN[nib];
  const view = viewOf(boundsOf(...drawing.outlines), scale, 1.5 * unit);
  const { width, height } = view;
  const clear = new Float32Array(width * height).fill(1);
  const time = new Uint8Array(width * height).fill(255);
  const { near, far } = pulpOf(store, seedOf(seed, 7));
  const wide = nibWidth / unit;
  const back = clock();
  drawing.passes.forEach((pass, index) => {
    const part = viewOf(boundsOf(...pass.outlines), scale, unit);
    const [left, top] = [Math.round((part.x - view.x) * scale), Math.round((part.y - view.y) * scale)];
    const cover = coverageOf(pass.outlines, part);
    const { off, share, touched } = offsetsFrom(pass.line, part, nibWidth * 0.85, true);
    const long = pass.line.reduce((sum, [x, y], i) => (i ? sum + Math.hypot(x - (pass.line[i - 1] as readonly [number, number])[0], y - (pass.line[i - 1] as readonly [number, number])[1]) : 0), 0) / unit;
    const lane = index * 37;
    for (const at of touched) {
      const solid = cover[at] as number;
      if (solid <= 0) continue;
      const [column, row] = [at % part.width, Math.floor(at / part.width)];
      const [x, y] = [column + left, row + top];
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const [cssX, cssY] = [(part.x + (column + 0.5) / scale) / unit, (part.y + (row + 0.5) / scale) / unit];
      const along = share[at] as number;
      const side = Math.abs(off[at] as number) / (nibWidth / 2);
      const dry = mix(pass.thirst[0], pass.thirst[1], along);
      // Streaks run with the hand: the same fibres, stretched along the way of the tip.
      const streak = near(along * long * 0.16 + lane, ((off[at] as number) / unit) * (5.5 / Math.max(1, wide * 0.16)) + lane);
      const tooth = near(cssX * 2.1, cssY * 2.1) * 0.75 + far(cssX * 0.7, cssY * 0.7) * 0.35;
      const thin = grain * (0.55 + dry * 1.5 + ramp(0.55, 1.05, side) * 0.8);
      const reach = tooth * 0.8 + streak * (0.35 + dry * 0.55) * (nib === "pen" ? 0.4 : 1);
      const lands = ramp(-0.55, 0.45, reach + 3.05 - thin * 3.1);
      // Felt tips leave a little more ink along the rim than in the middle.
      const pool = nib === "marker" ? 0.93 + ramp(0.55, 0.9, side) * 0.07 : 1;
      const ink = solid * lands * dense * pool;
      if (ink <= 0) continue;
      const spot = y * width + x;
      clear[spot] = (clear[spot] as number) * (1 - ink);
      const when = pass.from + (pass.to - pass.from) * (back[Math.round(along * 256)] as number);
      time[spot] = Math.min(time[spot] as number, Math.round(when * 254));
    }
  });
  const data = new Uint8ClampedArray(width * height * 4);
  const [red, green, blue] = rgbOf(colour);
  for (let i = 0; i < clear.length; i++) {
    const ink = 1 - (clear[i] as number);
    if (ink <= 0) continue;
    const [cssX, cssY] = [(view.x + ((i % width) + 0.5) / scale) / unit, (view.y + (Math.floor(i / width) + 0.5) / scale) / unit];
    // Dried ink is matt and never one even tone.
    const tone = 1 + far(cssX * 0.5 + 40, cssY * 0.5 + 80) * 0.022 + near(cssX * 2.1, cssY * 2.1) * 0.03;
    const lift = (red + green + blue < 180 ? 5 : 0) * clamp(tone * 6 - 5.4, 0, 2);
    data[i * 4] = red * tone + lift;
    data[i * 4 + 1] = green * tone + lift;
    data[i * 4 + 2] = blue * tone + lift;
    data[i * 4 + 3] = clamp(ink, 0, 1) * 255;
  }
  return { ...view, data, time };
}

/** For shaders: red is ink, green is the time the tip came past, blue is the grain inside the ink. See `INK_GLSL`. */
export function inkTexels(picture: InkPicture): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(picture.time.length * 4);
  const top = Math.max(1, ...[0, 1, 2].map((channel) => picture.data.reduce((most, value, i) => (i % 4 === channel && value > most ? value : most), 0)));
  for (let i = 0; i < picture.time.length; i++) {
    out[i * 4] = picture.data[i * 4 + 3] as number;
    out[i * 4 + 1] = picture.time[i] as number;
    out[i * 4 + 2] = (Math.max(picture.data[i * 4] as number, picture.data[i * 4 + 1] as number, picture.data[i * 4 + 2] as number) / top) * 255;
    out[i * 4 + 3] = 255;
  }
  return out;
}

export interface InkReel {
  /** Holds the drawing as far as it is done. Put it on the page, draw it, or use it as a texture. */
  readonly canvas: HTMLCanvasElement;
  /** Shows the drawing up to `share`, 0 to 1. Costs only the new pixels. Returns false when nothing changed. */
  show(share: number): boolean;
}

/** A drawing that draws itself. Printed once, then every frame only adds what the tip just passed. */
export function inkReel(picture: InkPicture): InkReel {
  const { width, height, data, time } = picture;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const image = new ImageData(width, height);
  // Pixels sorted by the moment they appear.
  const starts = new Uint32Array(257);
  for (let i = 0; i < time.length; i++) if (data[i * 4 + 3]) starts[(time[i] as number) + 1] = (starts[(time[i] as number) + 1] as number) + 1;
  for (let i = 1; i <= 256; i++) starts[i] = (starts[i] as number) + (starts[i - 1] as number);
  const order = new Uint32Array(starts[256] as number);
  const next = starts.slice();
  for (let i = 0; i < time.length; i++) if (data[i * 4 + 3]) { const moment = time[i] as number; order[next[moment] as number] = i; next[moment] = (next[moment] as number) + 1; }
  let shown = 0;
  return {
    canvas,
    show(share) {
      const moment = Math.floor(clamp(share, 0, 1) * 255);
      const until = share <= 0 ? 0 : (starts[Math.min(256, moment + 1)] as number);
      if (until === shown || !context) return false;
      let [left, top, right, bottom] = [width, height, 0, 0];
      const [from, to] = [Math.min(shown, until), Math.max(shown, until)];
      for (let k = from; k < to; k++) {
        const i = order[k] as number;
        const at = i * 4;
        const isOn = until > shown;
        for (let channel = 0; channel < 4; channel++) image.data[at + channel] = isOn ? (data[at + channel] as number) : 0;
        const [x, y] = [i % width, (i / width) | 0];
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
      shown = until;
      if (right >= left) context.putImageData(image, 0, 0, left, top, right - left + 1, bottom - top + 1);
      return true;
    },
  };
}
