import { boundsOf, lengthOf } from "../geometry";
import { clamp, mix, ramp, seedOf } from "../seed";
import type { Seed } from "../seed";
import type { PixelStore } from "../stock/pixels";
import { pulpOf } from "../raster/pulp";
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

/** How a nib leaves its ink on the tooth of the paper. */
interface Touch {
  /** How much paper shows through, unless the look says so. */
  grain: number;
  /** Ink that still reaches the hollows, as a share of the full tone. */
  haze: number;
  /** Extra ink along the rim, below 0 the rim runs dry first. */
  rim: number;
  /** How strongly bare streaks follow the hand. */
  streak: number;
  /** How far the tooth breaks the outline, in CSS pixels. */
  ragged: number;
  /** How gently ink fades from a high grain into a hollow. */
  gentle: number;
}
const TOUCH: Record<Nib, Touch> = {
  marker: { grain: 0.22, haze: 0.74, rim: 0.5, streak: 0.5, ragged: 0.1, gentle: 0.6 },
  crayon: { grain: 0.6, haze: 0.54, rim: 0.7, streak: 0.12, ragged: 0.13, gentle: 1.15 },
  brush: { grain: 0.5, haze: 0.14, rim: -0.7, streak: 1.1, ragged: 0.2, gentle: 0.45 },
  pen: { grain: 0.2, haze: 0.6, rim: 0, streak: 0, ragged: 0.06, gentle: 0.6 },
};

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

/** A plane between four pixels, 0 outside. */
function lookAt(plane: Float32Array, width: number, height: number, x: number, y: number): number {
  const [fx, fy] = [Math.floor(x), Math.floor(y)];
  if (fx < 0 || fy < 0 || fx >= width - 1 || fy >= height - 1) return 0;
  const at = fy * width + fx;
  const [sx, sy] = [x - fx, y - fy];
  const high = (plane[at] as number) * (1 - sx) + (plane[at + 1] as number) * sx;
  const low = (plane[at + width] as number) * (1 - sx) + (plane[at + width + 1] as number) * sx;
  return high * (1 - sy) + low * sy;
}

/** Ink on paper, pixel by pixel. It sits on the high grains of the paper and misses the hollows where the tip is dry or light. */
export function printInk(drawing: InkDrawing, look: InkLook, scale: number, store: PixelStore): InkPicture {
  const { colour = "#17120f", unit = 1, seed = 1 } = look;
  const { width: nibWidth, nib } = drawing.feel;
  const touch = TOUCH[nib];
  const { grain = touch.grain, dense = nib === "crayon" ? 0.9 : 0.95 } = look;
  const view = viewOf(boundsOf(...drawing.outlines), scale, 1.5 * unit);
  const { width, height } = view;
  const clear = new Float32Array(width * height).fill(1);
  const time = new Uint8Array(width * height).fill(255);
  const { near, far, grain: tooth } = pulpOf(store, seedOf(seed, 7));
  const wide = nibWidth / unit;
  const lanes = 5.5 / Math.max(1, wide * 0.16);
  const push = touch.ragged * unit * scale;
  const back = clock();
  drawing.passes.forEach((pass, index) => {
    const part = viewOf(boundsOf(...pass.outlines), scale, 1.5 * unit);
    const [left, top] = [Math.round((part.x - view.x) * scale), Math.round((part.y - view.y) * scale)];
    const cover = coverageOf(pass.outlines, part);
    const { off, share, touched } = offsetsFrom(pass.line, part, nibWidth * 0.85 + unit, true);
    const long = lengthOf(pass.line) / unit;
    const lane = index * 37;
    for (const at of touched) {
      const [column, row] = [at % part.width, Math.floor(at / part.width)];
      const [x, y] = [column + left, row + top];
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const [cssX, cssY] = [(part.x + (column + 0.5) / scale) / unit, (part.y + (row + 0.5) / scale) / unit];
      const high = tooth(cssX, cssY);
      // The tooth breaks the rim: every pixel looks a little to the side.
      const solid = lookAt(cover, part.width, part.height, column + high * push, row + tooth(cssX + 31, cssY + 17) * push);
      if (solid <= 0.01) continue;
      const along = share[at] as number;
      const side = Math.abs(off[at] as number) / (nibWidth / 2);
      const dry = mix(pass.thirst[0], pass.thirst[1], along);
      // Streaks run with the hand: the same fibres, stretched along the way of the tip.
      const streak = touch.streak ? near(along * long * 0.14 + lane, ((off[at] as number) / unit) * lanes + lane) * touch.streak : 0;
      const hollow = tooth(cssX * 1.6 + 9, cssY * 1.6) * 0.9 + high * 0.3 + far(cssX * 0.4, cssY * 0.4) * 0.3 - streak * (0.45 + dry * 0.8);
      const reach = 2.9 - grain * 3.7 - dry * grain * 2.6 + touch.rim * ramp(0.5, 0.95, side);
      const lands = ramp(-touch.gentle, touch.gentle, reach - hollow);
      const ink = solid * mix(touch.haze * (1 - dry * 0.5), 1, lands) * dense;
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
    const tone = 1 + far(cssX * 0.5 + 40, cssY * 0.5 + 80) * 0.02 + tooth(cssX * 1.7, cssY * 1.7) * 0.035;
    const lift = (red + green + blue < 180 ? 5 : 0) * clamp(tone * 6 - 5.4, 0, 2);
    data[i * 4] = red * tone + lift;
    data[i * 4 + 1] = green * tone + lift;
    data[i * 4 + 2] = blue * tone + lift;
    data[i * 4 + 3] = clamp(ink, 0, 1) * 255;
  }
  return { ...view, data, time };
}

/** For shaders: red is ink, green is the time the tip came past, blue is the grain inside the ink. See `dkInk` in `DRAW_GLSL`. */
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
