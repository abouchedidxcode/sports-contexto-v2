import { boundsOf, lengthOf, resample } from "../geometry";
import type { Point } from "../geometry";
import { clamp, ramp, seeded, wander } from "../seed";
import type { Seed } from "../seed";
import { rgbOf, shadowRoom, withShadow } from "../raster/picture";
import type { Picture } from "../raster/picture";
import { offsetsFrom, viewOf } from "../raster/plane";

export type Metal = "steel" | "brass" | `#${string}`;

export interface WireLook {
  /** Half the thickness of the wire, in your units. */
  radius: number;
  /** steel, brass, or the enamel of a coloured clip. Default steel. */
  metal?: Metal;
  lift?: number;
  unit?: number;
  seed?: Seed;
  /** Lights the last stretch before an end that dives into the paper. */
  dives?: boolean;
}

/** The colour of a metal where the light hits it fully. */
export const metalOf = (metal: Metal): string => (metal === "steel" ? "#eeece6" : metal === "brass" ? "#ecca8c" : metal);
const bell = (at: number, wide: number): number => Math.exp(-(at * at) / (wide * wide));

/** Bent wire, dull and a little scratched, lit from the upper left. For staples, paper clips and hooks. */
export function printWire(way: readonly Point[], look: WireLook, scale: number): Picture {
  const { radius, metal = "steel", lift = 0.4, unit = 1, seed = 1, dives = false } = look;
  // Even steps, so a share of the length is also a share of the points.
  const line = resample(way, radius * 0.8);
  const room = shadowRoom(lift, unit) as { left: number; top: number; right: number; bottom: number };
  const view = viewOf(boundsOf(line), scale, { left: room.left + radius, top: room.top + radius, right: room.right + radius, bottom: room.bottom + radius });
  const { width, height } = view;
  const { off, share, touched } = offsetsFrom(line, view, radius * 1.6, true);
  const body = new Float32Array(width * height);
  const data = new Uint8ClampedArray(width * height * 4);
  const colour = rgbOf(metalOf(metal));
  const isBare = metal === "steel" || metal === "brass";
  const [dull, scratch] = [wander(seed, 611), wander(seed, 612)];
  const grit = seeded(seed, 613);
  const long = lengthOf(line) / unit;
  // The direction of the wire at any spot, smoothed so bends stay round.
  const headings = line.map((_, i): Point => {
    const [from, to] = [line[Math.max(0, i - 1)] as Point, line[Math.min(line.length - 1, i + 1)] as Point];
    const run = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    return [(to[0] - from[0]) / run, (to[1] - from[1]) / run];
  });
  for (const at of touched) {
    const side = off[at] as number;
    const cover = clamp((radius - Math.abs(side)) * scale + 0.5, 0, 1);
    if (cover <= 0) continue;
    const along = share[at] as number;
    // Wire is clipped off flat, only an end that dives into the page is round.
    if (!dives && (along <= 0 || along >= 1)) continue;
    const spot = along * (headings.length - 1);
    const step = Math.min(headings.length - 2, Math.floor(spot));
    const [from, to] = [headings[step] as Point, headings[step + 1] as Point];
    const [dx, dy] = [from[0] + (to[0] - from[0]) * (spot - step), from[1] + (to[1] - from[1]) * (spot - step)];
    body[at] = cover;
    const across = clamp(side / radius, -1, 1);
    const walked = along * long;
    // Which side of the wire faces the lamp: 1 the left one, -1 the right one, 0 where it runs with the light.
    const lit = clamp((dy * -0.62 + dx * 0.78) * 1.9, -1, 1);
    const isEnd = along <= 0 || along >= 1;
    let light: number;
    if (isBare) {
      // Drawn wire is a mirror with a dull skin: a line of lamp, the dark of the room beside it, the glow of the page below.
      const shine = -0.5 * lit;
      light = 0.56 + bell(across - shine, 0.26) * (0.4 + dull(walked / 3.5) * 0.08) - bell(across - shine - 0.62, 0.3) * 0.24 - bell(across - shine + 0.62, 0.3) * 0.24 + bell(across - 0.68 * lit, 0.2) * 0.22 * lit * lit;
      light -= ramp(0.74, 1, Math.abs(across)) * 0.2;
      if (dives && isEnd) light = 0.62 - ramp(0.3, 0.9, Math.abs(across)) * 0.3;
      light += scratch(walked / 0.7) * 0.03 + (grit() - 0.5) * 0.05;
    } else light = 0.74 + bell(across + 0.42 * lit, 0.5) * 0.24 - ramp(0.2, 1, across * lit) * 0.22 - ramp(0.78, 1, Math.abs(across)) * 0.14 + (grit() - 0.5) * 0.04;
    if (dives) {
      const end = Math.min(walked, long - walked);
      light += bell(end - 1.5, 0.9) * 0.2 - ramp(0.7, 0, end) * 0.1;
    }
    for (let channel = 0; channel < 3; channel++) data[at * 4 + channel] = Math.min(236, (colour[channel] as number) * light);
    data[at * 4 + 3] = cover * 255;
  }
  return withShadow({ ...view, data }, lift, unit, 0.8, body);
}
