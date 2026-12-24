import type { Bones } from "../../contract";
import type { Spindle } from "../solid/flesh";
import type { Girth } from "../solid/girth";
import type { LegPose } from "../solid/leg";
import type { Rails } from "../solid/rails";
import type { TrunkPose } from "../solid/trunk";
import { clamp, cross, dot, lerp, mix, point, reach, scale, size, smooth, square, sub, unit, type V3 } from "../solid/vector";
import type { Folds } from "./folds";
import type { Pattern } from "./tailor";

/** One leg of the shorts: the cloth lies on top of the thigh and hangs down below it. */
export interface Trouser {
  hip: V3; hem: V3; knee: V3;
  /** Direction from hip to hem, and how level the thigh is, 0 hanging to 1 level. */
  along: V3; level: number;
  top: number; bottom: number; thigh: number;
}

export function trouser(leg: LegPose, bones: Bones, girth: Girth, cut: Pattern): Trouser {
  const { upper, lower } = leg;
  const way = scale(upper.y, -1);
  const down: V3 = [0, -1, 0];
  const level = Math.sqrt(Math.max(0, 1 - way[1] * way[1]));
  const onThigh = Math.min(cut.hem, 1);
  const past = Math.max(0, cut.hem - 1) * bones.thigh;
  const thighThere = mix(girth.thigh, girth.knee, smooth(0.1, 1.05, onThigh));
  const bottom = thighThere + girth.thigh * cut.flare * 0.62;
  const slack = bottom - thighThere;
  let hem = reach(upper.at, way, onThigh * bones.thigh);
  /* Past the knee the cloth follows the shin a little and gravity more. */
  if (past > 0) hem = reach(hem, unit(lerp(lerp(way, scale(lower.y, -1), 0.45), down, 0.55)), past);
  hem = reach(hem, down, slack * 0.62 * level);
  return { hip: upper.at, hem, knee: lower.at, along: unit(sub(hem, upper.at)), level, top: girth.thigh * (1 + cut.room), bottom, thigh: thighThere };
}

export function shortsSpindles(trunk: TrunkPose, legs: readonly [Trouser, Trouser], bones: Bones, girth: Girth, cut: Pattern): Spindle[] {
  const { hips, waist } = trunk;
  const room = girth.thigh * cut.room;
  const deep = girth.hipDeep * 0.86 + room * 0.6;
  const list: Spindle[] = [
    { from: point(hips, -bones.hips * 0.36, 0.01, -girth.hipDeep * 0.06), to: point(hips, bones.hips * 0.36, 0.01, -girth.hipDeep * 0.06), start: deep, end: deep },
    { from: point(hips, 0, bones.waist * 0.3, 0), to: reach(hips.at, unit(sub(waist.at, hips.at)), bones.waist * (cut.rise + 0.1)), start: girth.waistWide * 1.0 + room * 0.3, end: girth.waistWide * 0.93, flat: hips.z, thin: (girth.waistDeep / girth.waistWide) * 1.02 },
  ];
  for (const [index, leg] of legs.entries()) {
    const sign = index === 0 ? 1 : -1;
    list.push(
      { from: reach(leg.hip, leg.along, girth.thigh * 0.1), to: leg.hem, start: leg.top * 0.94, end: leg.bottom },
      /* The thigh itself, or the knee would come through where the cloth sags. */
      { from: leg.hip, to: lerp(leg.hip, leg.knee, Math.min(cut.hem, 0.98)), start: girth.thigh * 1.02, end: leg.thigh * 1.12 + 0.012 },
      { from: point(hips, sign * bones.hips * 0.3, -girth.thigh * 0.1, -girth.hipDeep * 0.55), to: point(hips, sign * bones.hips * 0.34, girth.thigh * 0.3, -girth.hipDeep * 0.5), start: girth.hipDeep * 0.62 + room * 0.4, end: girth.hipDeep * 0.55 },
    );
  }
  return list;
}

/** Rings from the waistband down one side of the hips and along the leg. Where the legs touch, both sheets stop halfway. */
export function layShorts(rails: Rails, patch: "shortsL" | "shortsR", rings: number, trunk: TrunkPose, legs: readonly [Trouser, Trouser], bones: Bones, girth: Girth, cut: Pattern): number {
  const mine = patch === "shortsL" ? legs[0] : legs[1];
  const other = patch === "shortsL" ? legs[1] : legs[0];
  const sign = patch === "shortsL" ? 1 : -1;
  const { hips } = trunk;
  const spine = unit(sub(trunk.waist.at, hips.at));
  const topOf = (side: number): V3 => point({ ...hips, at: reach(hips.at, spine, bones.waist * cut.rise) }, side * bones.hips * 0.16, 0, 0);
  const start = topOf(sign);
  const away = topOf(-sign);
  const long = size(sub(mine.hip, start)) + size(sub(mine.hem, mine.hip));
  const turn = size(sub(mine.hip, start)) / long;
  const walk = (leg: Trouser, from: V3, share: number): { place: V3; along: V3 } => {
    const one = share < turn ? lerp(from, leg.hip, share / turn) : lerp(leg.hip, leg.hem, (share - turn) / (1 - turn));
    const before = lerp(from, leg.hip, clamp((share - 0.1) / turn, 0, 1));
    const after = lerp(leg.hip, leg.hem, clamp((share + 0.12 - turn) / (1 - turn), 0, 1));
    const level = smooth(turn * 0.95, turn * 0.25, share);
    return { place: one, along: unit(lerp(unit(sub(after, before)), scale(spine, -1), level)) };
  };
  for (let ring = 0; ring < rings; ring++) {
    const share = ring / (rings - 1);
    const { place, along } = walk(mine, start, share);
    const front = square(hips.z, along, [0, 1, 0]);
    const right = cross(scale(along, -1), front);
    const guess = mix(girth.waistWide * 0.7, mine.bottom, smooth(0, 0.9, share));
    rails.ring(patch, ring, place, right, front, guess, guess * 2.1, share);
    const gap = sub(walk(other, away, share).place, place);
    const inward = reach(gap, along, -dot(gap, along));
    const half = size(inward) * 0.5;
    if (half > 1e-4) rails.fence(patch, ring, unit(inward), Math.max(half, 0.004));
  }
  return long;
}

/** Fans from the crotch, creases over the lifted thigh, pipes that hang to the hem. */
export function shortsFolds(folds: Folds, trunk: TrunkPose, legs: readonly [Trouser, Trouser], bones: Bones, girth: Girth, cut: Pattern): void {
  const { hips } = trunk;
  const thick = girth.thigh;
  const loose = 0.55 + cut.flare * 0.75;
  const spread = clamp(size(sub(legs[0].hem, legs[1].hem)) / (bones.hips + bones.thigh * cut.hem) - 0.35, 0, 1);
  const crotch = point(hips, 0, -thick * 0.62, girth.hipDeep * 0.55);
  legs.forEach((leg, index) => {
    const sign = index === 0 ? 1 : -1;
    const { along, level } = leg;
    const front = square(hips.z, along, [0, 1, 0]);
    const out = square(scale(hips.x, sign), along);
    const on = (share: number, side: number, ahead: number): V3 => {
      const radius = mix(leg.top, leg.bottom, share);
      return reach(reach(lerp(leg.hip, leg.hem, share), out, side * radius), front, ahead * radius);
    };
    const pull = 0.4 + spread * 0.7 + level * 0.5;
    /* From the crotch: a fan over the thigh, the first stroke the boldest. */
    for (let stroke = 0; stroke < 3; stroke++) {
      const share = stroke / 2;
      const to = on(0.2 + share * 0.5, 0.52 - share * 0.42, 0.88);
      folds.add({ from: reach(reach(crotch, hips.x, sign * thick * 0.08), hips.y, -share * thick * 0.12), to, bow: scale(hips.y, thick * (0.12 - share * 0.16)), wide: thick * (0.14 + share * 0.04), high: thick * 0.09 * pull * loose, ink: (1 - share * 0.35) * clamp(pull + 0.2, 0, 1) });
    }
    /* Hip crease: from the outer hip towards the crotch when the thigh comes up. */
    if (level > 0.25) {
      for (let stroke = 0; stroke < 3; stroke++) {
        const share = stroke / 2;
        folds.add({ from: on(0.03 + share * 0.14, 0.95, 0.3), to: on(0.16 + share * 0.2, -0.35, 0.8), bow: scale(along, -thick * 0.16), wide: thick * 0.15, high: thick * 0.12 * level * loose, ink: 0.95 - share * 0.3 });
      }
      folds.add({ from: on(0.98, 0.3, -0.6), to: on(0.45, 0.72, 0.6), bow: scale(out, thick * 0.1), wide: thick * 0.2, high: thick * 0.12 * level * loose, ink: 0.8 });
    }
    /* Pipes: they rise from the hem and die on the thigh. */
    const hang = 1 - level * 0.5;
    for (const [side, tall, ink] of [[0.68, 0.5, 0.85], [0.08, 0.36, 0.6], [-0.5, 0.42, 0.7]] as const) {
      const ahead = Math.sqrt(1 - side * side);
      folds.add({ from: on(1.03, side, ahead), to: on(1.03 - tall, side * 0.86, ahead), bow: scale(out, thick * 0.05 * sign), wide: leg.bottom * 0.17, high: leg.bottom * 0.11 * hang * loose, ink: ink * hang * (sign > 0 ? 1 : 0.75) });
    }
    /* Gathers under the waistband. */
    for (let gather = 0; gather < 3; gather++) {
      const side = 0.2 + gather * 0.28;
      const high = reach(hips.at, hips.y, bones.waist * cut.rise);
      const at = (drop: number, extra: number): V3 => point({ ...hips, at: high }, sign * girth.waistWide * side * extra, -drop, girth.waistDeep * Math.sqrt(1 - side * side) * extra);
      folds.add({ from: at(thick * 0.42, 1), to: at(thick * (0.8 + gather * 0.14), 1.08), wide: thick * 0.08, high: thick * 0.05 * loose, ink: 0.55 });
    }
  });
}
