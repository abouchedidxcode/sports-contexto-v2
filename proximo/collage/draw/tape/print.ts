import { smoothPoints } from "../geometry";
import type { Point } from "../geometry";
import { clamp, ramp, wander } from "../seed";
import type { Seed } from "../seed";
import type { PixelStore } from "../stock/pixels";
import { biteInto } from "../raster/fill";
import { pulpOf } from "../raster/pulp";
import { rgbOf, shadowRoom, withShadow } from "../raster/picture";
import type { Picture } from "../raster/picture";
import { coverageOf, distancesTo, offsetsFrom, viewOf } from "../raster/plane";
import type { TapeStrip } from "./tape";

export interface TapeLook {
  /** masking: warm paper tape. clear: milky, nearly without colour. Any `#rrggbb`: coloured paper tape. */
  kind?: "masking" | "clear" | `#${string}`;
  /** How much it hides, 0 to 1. Each kind has its own. */
  hides?: number;
  /** Default 0.06. Tape lies flat. */
  lift?: number;
  seed?: Seed;
}

const KINDS = { masking: { colour: "#d9cbab", hides: 0.67 }, clear: { colour: "#e6e4db", hides: 0.46 } } as const;
const bell = (at: number, wide: number): number => Math.exp(-(at * at) / (wide * wide));

/**
 * Tape you can see through: milky where air is caught under it, clearer where it sticks, white on its ridges.
 * The picture has real transparency, so two strips over each other come out denser, as they should.
 */
export function printTape(strip: TapeStrip, look: TapeLook, scale: number, store: PixelStore): Picture {
  const { kind = "masking", lift = 0.06, seed = 1 } = look;
  const { unit } = strip;
  const known = kind === "masking" || kind === "clear" ? KINDS[kind] : { colour: kind, hides: 0.8 };
  const hides = look.hides ?? known.hides;
  const colour = rgbOf(known.colour);
  const isPaper = kind !== "clear";
  const view = viewOf({ x: 0, y: 0, width: strip.length, height: strip.width }, scale, shadowRoom(lift, unit, 1));
  const { width, height } = view;
  const body = coverageOf([strip.points], view);
  const rim = distancesTo(strip.points, body, view, 1.6 * unit);
  const pleat = strip.pleat ? coverageOf([strip.pleat], view) : null;
  const { near, far, grain } = pulpOf(store, seed);
  const white = new Float32Array(width * height);
  const shade = new Float32Array(width * height);
  strip.ridges.forEach(({ line, half }, index) => {
    const path = smoothPoints(line, 5);
    const [first, last] = [path[0] as Point, path[path.length - 1] as Point];
    const facing = Math.sign(-(last[1] - first[1]) * 0.62 + (last[0] - first[0]) * 0.78) || 1;
    const wide = half / unit;
    const { off, share, touched } = offsetsFrom(path, view, Math.max(6, wide * 4.5) * unit);
    const luck = wander(seed, 860 + index);
    for (const at of touched) {
      const along = share[at] as number;
      const [u, v] = [(at % width) / (scale * unit), Math.floor(at / width) / (scale * unit)];
      const away = ((off[at] as number) / unit) * facing;
      // Air sits under the lit side: a pale haze that thins out, broken up by the weave.
      const strong = ramp(0, 0.16, along) * ramp(1.02, 0.8, along) * (0.72 + luck(along * 5) * 0.28);
      const haze = (away > 0 ? Math.exp(-away / (wide * 1.7)) : Math.exp(away / 0.5)) * (0.42 + grain(u * 1.2, v * 1.2) * 0.13);
      // The crease itself is one sharp line. A second, weaker one comes and goes beside it.
      const crisp = bell(away - 0.1, 0.34) * ramp(-0.95, -0.2, luck(along * 9 + 40) + near(u * 2, v * 2) * 0.2);
      const apart = wide * (1.5 + luck(along * 2.4 + 90) * 0.9);
      const second = bell(away - apart, 0.3) * ramp(-0.1, 0.7, luck(along * 3.1 + 200)) * 0.7;
      white[at] = Math.min(1, (white[at] as number) + (Math.max(0, haze) + crisp * 0.8 + second) * strong);
      shade[at] = (shade[at] as number) + (bell(away + 0.75, 0.5) * 0.75 + (away < 0 ? Math.exp(away / (wide * 0.9)) * 0.3 : 0) + bell(away - apart - 0.7, 0.4) * 0.3 * second) * strong;
    }
  });
  const data = new Uint8ClampedArray(width * height * 4);
  const fine = scale * unit;
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const cover = body[i] as number;
    if (cover <= 0) continue;
    const [u, v] = [(view.x + (x + 0.5) / scale) / unit, (view.y + (y + 0.5) / scale) / unit];
    // Crepe runs across the strip, the pull of the machine along it.
    const crepe = isPaper ? grain((u + v * 0.24) * 1.15, v * 0.62) * 0.55 + grain(u * 0.6 + 90, v * 1.25 + 30) * 0.5 + near((u + v * 0.2) * 3.4, v * 0.8) * 0.2 : near(u * 0.4, v * 2.4) * 0.4;
    const pull = near(u * 0.3 + 60, v * 3.4 + 20) * (isPaper ? 0.5 : 1);
    const air = ramp(-0.6, 1.4, far(u * 0.16 + 9, v * 0.2 + 5));
    const deep = (rim.away[i] as number) / unit;
    const isNear = (rim.edge[i] as number) >= 0;
    // The cut side of the tape: a hair of light above, a hair of shade below.
    const up = x > 0 && y > 0 ? (rim.away[i - width - 1] as number) / unit : deep;
    const side = isNear ? clamp((deep - up) * fine * 0.5, -1, 1) * ramp(0.95, 0.1, deep) : 0;
    const twice = pleat ? (pleat[i] as number) : 0;
    const crest = white[i] as number;
    const light = 1 + crepe * (isPaper ? 0.028 : 0.016) + pull * 0.012 + (air - 0.4) * 0.06 + side * 0.13 - (shade[i] as number) * 0.15 - twice * 0.05;
    const milk = clamp(crest * 0.75 + Math.max(0, crepe - 1) * 0.06, 0, 1);
    for (let channel = 0; channel < 3; channel++) data[i * 4 + channel] = Math.min(250, (colour[channel] as number) * light) * (1 - milk) + 248 * milk;
    const dense = hides + (air - 0.4) * 0.12 + crepe * 0.014 + (isNear ? ramp(0.8, 0, deep) * 0.1 : 0) + (shade[i] as number) * 0.06;
    const seen = clamp(dense, 0.12, 0.97);
    data[i * 4 + 3] = cover * clamp(1 - (1 - seen) * (1 - twice * 0.45) * (1 - crest * 0.45), 0, 1) * 255;
  }
  biteInto(data, view, unit, store.tooth, seed, isPaper ? 1.7 : 0.8);
  return withShadow({ ...view, data }, lift, unit, 0.7, body);
}
