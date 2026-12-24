import { seeded, type Random } from "./random";

/** Small repeating pictures of paper, drawn once in code: the tooth of the sheet, and the rough pulp inside it where it is torn. */
export interface Tiles { grain: HTMLCanvasElement; pulp: HTMLCanvasElement; black: HTMLCanvasElement }

const SIZE = 256;

function blank(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  return [canvas, canvas.getContext("2d") as CanvasRenderingContext2D];
}

/** Noise that wraps around, smoothed `blur` times, scaled back to about -1 to 1. */
function field(random: Random, blur: number): Float32Array {
  let cells = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < cells.length; i++) cells[i] = random() * 2 - 1;
  for (let pass = 0; pass < blur; pass++) {
    const next = new Float32Array(cells.length);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const left = (x + SIZE - 1) % SIZE;
        const right = (x + 1) % SIZE;
        const up = ((y + SIZE - 1) % SIZE) * SIZE;
        const down = ((y + 1) % SIZE) * SIZE;
        next[y * SIZE + x] = ((cells[y * SIZE + x] ?? 0) * 2 + (cells[y * SIZE + left] ?? 0) + (cells[y * SIZE + right] ?? 0) + (cells[up + x] ?? 0) + (cells[down + x] ?? 0)) / 6;
      }
    }
    cells = next;
  }
  let power = 0;
  for (const value of cells) power += value * value;
  const gain = 0.5 / Math.sqrt(power / cells.length);
  return cells.map((value) => value * gain);
}

/** Dark where the noise is low, light where it is high, clear in between. */
function shade(context: CanvasRenderingContext2D, layers: readonly (readonly [Float32Array, number])[], dark: number, light: number): void {
  const image = context.createImageData(SIZE, SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    let value = 0;
    for (const [cells, share] of layers) value += (cells[i] ?? 0) * share;
    const bright = value > 0;
    const tone = bright ? 255 : 24;
    image.data[i * 4] = tone;
    image.data[i * 4 + 1] = bright ? 252 : 16;
    image.data[i * 4 + 2] = bright ? 244 : 10;
    image.data[i * 4 + 3] = Math.min(1, Math.abs(value)) * (bright ? light : dark) * 255;
  }
  context.putImageData(image, 0, 0);
}

interface Hair { count: number; long: number; dark: number; light: number; wide: number }

/** Loose fibres pressed into the sheet. Drawn at every wrap so the tile has no seam. */
function hairs(context: CanvasRenderingContext2D, random: Random, hair: Hair): void {
  context.lineCap = "round";
  for (let i = 0; i < hair.count; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const angle = random() * Math.PI * 2;
    const length = hair.long * (0.35 + random() * 0.65);
    const bend = (random() - 0.5) * length * 0.7;
    const isDark = random() < 0.55;
    context.strokeStyle = isDark ? `rgba(60,42,24,${(hair.dark * (0.4 + random() * 0.6)).toFixed(3)})` : `rgba(255,253,246,${(hair.light * (0.4 + random() * 0.6)).toFixed(3)})`;
    context.lineWidth = hair.wide * (0.6 + random() * 0.6);
    const dx = Math.cos(angle) * length;
    const dy = Math.sin(angle) * length;
    for (const ox of [0, -SIZE, SIZE]) {
      for (const oy of [0, -SIZE, SIZE]) {
        if (x + ox < -hair.long || x + ox > SIZE + hair.long || y + oy < -hair.long || y + oy > SIZE + hair.long) continue;
        context.beginPath();
        context.moveTo(x + ox, y + oy);
        context.quadraticCurveTo(x + ox + dx / 2 - dy * 0.02 * bend, y + oy + dy / 2 + dx * 0.02 * bend, x + ox + dx, y + oy + dy);
        context.stroke();
      }
    }
  }
}

let made: Tiles | null = null;

export function tiles(): Tiles {
  if (made) return made;
  const random = seeded(1994);
  const speck = field(random, 0);
  const soft = field(random, 1);
  const cloud = field(random, 9);
  const [grain, grainContext] = blank();
  shade(grainContext, [[speck, 0.85], [soft, 0.3], [cloud, 0.3]], 0.066, 0.1);
  hairs(grainContext, random, { count: 90, long: 9, dark: 0.055, light: 0.17, wide: 0.8 });
  const [pulp, pulpContext] = blank();
  shade(pulpContext, [[soft, 0.6], [field(random, 3), 0.8], [speck, 0.25]], 0.3, 0.62);
  hairs(pulpContext, random, { count: 900, long: 11, dark: 0.26, light: 0.7, wide: 1 });
  const [black, blackContext] = blank();
  shade(blackContext, [[speck, 0.7], [soft, 0.4]], 0.28, 0.085);
  hairs(blackContext, random, { count: 70, long: 13, dark: 0, light: 0.1, wide: 0.8 });
  made = { grain, pulp, black };
  return made;
}

/** A repeating fill whose paper tooth stays the same size on every screen. */
export function patternOf(context: CanvasRenderingContext2D, tile: HTMLCanvasElement, scale: number, shift = 0): CanvasPattern {
  const pattern = context.createPattern(tile, "repeat") as CanvasPattern;
  // The context is already scaled to CSS pixels, and one tile pixel should be half a CSS pixel.
  pattern.setTransform(new DOMMatrix().translate(shift % 97, (shift * 7) % 89).scale(Math.max(0.5, 1 / Math.max(scale, 1))));
  return pattern;
}
