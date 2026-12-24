import type { Point } from "../geometry";
import { clamp, seeded } from "../seed";
import type { Seed } from "../seed";
import { svgUrl } from "../sticker/svg";
import { dotPaths } from "./screen";
import type { DotTone, ScreenLook } from "./screen";

/** A repeating screen for the interface. Works as `background-image` and as `mask-image`, needs no file and no canvas. */
export interface Screen {
  /** `url("data:image/svg+xml,...")` */
  readonly image: string;
  /** Side of the square tile in CSS pixels. */
  readonly size: number;
  /** The angle it really has: only some angles repeat without a seam. */
  readonly angle: number;
}

export interface ScreenOptions extends ScreenLook {
  /** Share of the paper that gets ink, 0 to 1. */
  tone?: number;
  colour?: string;
  /** How unequal the dots are, 0 to 1. Real plates wear. Default 0.5. */
  wear?: number;
  seed?: Seed;
}

const number = (value: number): string => String(Math.round(value * 100) / 100);

/** The nearest angle whose screen repeats in a square tile, as steps along and across. */
export function seamless(angle: number): { along: number; across: number; angle: number } {
  const wanted = ((angle % 90) + 90) % 90;
  let best = { along: 1, across: 0, angle: 0 };
  for (let along = 1; along <= 6; along++) for (let across = 0; across <= 6; across++) {
    const own = (Math.atan2(across, along) * 180) / Math.PI;
    const gain = Math.abs(own - wanted) - Math.abs(best.angle - wanted);
    if (gain < -0.6) best = { along, across, angle: own };
  }
  return best;
}

const tileOf = (size: number, body: string): string => `url("${svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${number(size)}" height="${number(size)}">${body}</svg>`)}")`;

/** Evenly printed dots. */
export function dotScreen(options: ScreenOptions = {}): Screen {
  const { tone = 0.3, pitch = 2.4, angle = 45, colour = "#17120f", wear = 0.5, seed = 1 } = options;
  const steps = seamless(angle);
  const cells = steps.along ** 2 + steps.across ** 2;
  // Several turns of the smallest tile, so that worn dots do not line up.
  const times = Math.max(1, Math.ceil(Math.sqrt(28 / cells)));
  const size = pitch * Math.sqrt(cells) * times;
  const turn = Math.atan2(steps.across, steps.along);
  const [cos, sin] = [Math.cos(turn) * pitch, Math.sin(turn) * pitch];
  const random = seeded(seed, 901);
  const isDark = tone > 0.55;
  const radius = pitch * Math.sqrt((isDark ? 1 - clamp(tone, 0, 1) : clamp(tone, 0, 1)) / Math.PI);
  const wrap = (at: number): number => ((at % size) + size) % size;
  const seen = new Set<string>();
  let dots = "";
  const reach = (steps.along + steps.across) * times + 1;
  for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
    const [x, y] = [wrap(i * cos - j * sin + 1e-4), wrap(i * sin + j * cos + 1e-4)];
    const key = `${Math.round((x / size) * 512) % 512} ${Math.round((y / size) * 512) % 512}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const own = radius * (1 + (random() - 0.5) * 0.22 * wear);
    // Dots on the border of the tile are drawn on both sides of it.
    for (const dx of [0, x < own ? size : null, x > size - own ? -size : null]) for (const dy of [0, y < own ? size : null, y > size - own ? -size : null]) {
      if (dx !== null && dy !== null) dots += `M${number(x + dx - own)} ${number(y + dy)}a${number(own)} ${number(own)} 0 1 0 ${number(own * 2)} 0a${number(own)} ${number(own)} 0 1 0-${number(own * 2)} 0`;
    }
  }
  const sheet = isDark ? `M0 0h${number(size)}v${number(size)}h-${number(size)}z` : "";
  return { image: tileOf(size, `<path fill="${colour}" fill-rule="${isDark ? "evenodd" : "nonzero"}" d="${sheet}${dots}"/>`), size, angle: steps.angle };
}

/** Evenly printed lines, a little alive. */
export function lineScreen(options: ScreenOptions = {}): Screen {
  const { tone = 0.3, pitch = 3, angle = 45, colour = "#17120f", wear = 0.5, seed = 1 } = options;
  const steps = seamless(angle);
  const long = Math.hypot(steps.along, steps.across);
  const times = Math.max(2, Math.ceil(9 / long));
  const size = pitch * long * times;
  const phase = seeded(seed, 911)();
  const [dx, dy] = [steps.along / long, steps.across / long];
  const lanes = steps.along ** 2 + steps.across ** 2;
  let body = "";
  // Every line leaves the tile where another one enters it.
  for (let lane = -lanes * times; lane <= lanes * times * 2; lane++) {
    const off = (lane + 0.5) * pitch;
    const [ox, oy] = [-dy * off, dx * off];
    const far = size * 2.2;
    const [ax, ay, bx, by] = [ox - dx * far, oy - dy * far, ox + dx * far, oy + dy * far];
    const alive = 1 + Math.sin((((lane % times) + times) % times) * 2.4 + phase * 6) * 0.12 * wear * (1 - clamp(tone, 0, 1));
    body += `<path stroke-width="${number(pitch * clamp(tone, 0, 1) * alive)}" d="M${number(ax)} ${number(ay)}L${number(bx)} ${number(by)}"/>`;
  }
  return { image: tileOf(size, `<g stroke="${colour}">${body}</g>`), size, angle: steps.angle };
}

export interface ScreenStyle { backgroundImage: string; backgroundSize: string }
/** Prints a screen on an element. */
export const screenStyle = ({ image, size }: Screen): ScreenStyle => ({ backgroundImage: image, backgroundSize: `${number(size)}px ${number(size)}px` });

export interface ScreenMask { maskImage: string; maskSize: string; WebkitMaskImage: string; WebkitMaskSize: string }
/** Shows an element only through the dots or lines of a screen. */
export const screenMask = ({ image, size }: Screen): ScreenMask => {
  const side = `${number(size)}px ${number(size)}px`;
  return { maskImage: image, maskSize: side, WebkitMaskImage: image, WebkitMaskSize: side };
};

/** Dots that grow across a box, as an address for `background-image` or `mask-image`. Give shapes to print only inside them. */
export function dotFade(width: number, height: number, tone: DotTone | ((x: number, y: number) => number), options: ScreenLook & { colour?: string; shapes?: readonly (readonly Point[])[] } = {}): string {
  const { colour = "#17120f", shapes = [[[0, 0], [width, 0], [width, height], [0, height]]] } = options;
  const dots = dotPaths(shapes, tone, options).map(({ width: thick, path }) => `<path stroke-width="${thick}" d="${path}"/>`).join("");
  return `url("${svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${number(width)} ${number(height)}"><g fill="none" stroke="${colour}" stroke-linecap="round">${dots}</g></svg>`)}")`;
}
