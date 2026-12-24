import { boundsOf } from "../geometry";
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

export const metalOf = (metal: Metal): string => (metal === "steel" ? "#a7a6a1" : metal === "brass" ? "#b8955a" : metal);
const bell = (at: number, wide: number): number => Math.exp(-(at * at) / (wide * wide));

/** Bent wire, dull and a little scratched, lit from the upper left. For staples, paper clips and hooks. */
export function printWire(line: readonly Point[], look: WireLook, scale: number): Picture {
  const { radius, metal = "steel", lift = 0.4, unit = 1, seed = 1, dives = false } = look;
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
  const long = line.reduce((sum, at, i) => (i ? sum + Math.hypot(at[0] - (line[i - 1] as Point)[0], at[1] - (line[i - 1] as Point)[1]) : 0), 0) / unit;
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
    body[at] = cover;
    const along = share[at] as number;
    const [dx, dy] = headings[Math.min(headings.length - 1, Math.round(along * (headings.length - 1)))] as Point;
    const across = clamp(side / radius, -1, 1);
    const [nx, ny, nz] = [-dy * across, dx * across, Math.sqrt(1 - across * across)];
    const facing = Math.max(0, nx * -0.46 + ny * -0.58 + nz * 0.67);
    const walked = along * long;
    let light = 0.3 + facing * 0.86;
    if (isBare) {
      // Bare metal shows the dark of the room along its lower half and a dull line of light above.
      const turn = nx * -0.62 + ny * -0.78;
      light += bell(turn - 0.52, 0.24) * (0.3 + dull(walked / 3.5) * 0.12) - bell(turn + 0.42, 0.3) * 0.34;
      light += scratch(walked / 0.7) * 0.05 + (grit() - 0.5) * 0.05;
    } else light += bell(across + 0.3, 0.3) * 0.1 + (grit() - 0.5) * 0.04;
    light *= 1 - ramp(0.78, 1, Math.abs(across)) * 0.28;
    if (dives) {
      const end = Math.min(walked, long - walked);
      light += bell(end - 1.6, 0.8) * 0.32 - ramp(0.9, 0, end) * 0.4;
    }
    for (let channel = 0; channel < 3; channel++) data[at * 4 + channel] = Math.min(236, (colour[channel] as number) * light);
    data[at * 4 + 3] = cover * 255;
  }
  return withShadow({ ...view, data }, lift, unit, 1.15, body);
}
