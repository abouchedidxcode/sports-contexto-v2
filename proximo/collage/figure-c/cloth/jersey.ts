import type { Bones } from "../../contract";
import { shoulderSpindles, type ArmPose } from "../solid/arm";
import type { Spindle } from "../solid/flesh";
import type { Girth } from "../solid/girth";
import { trunkSpindles, type TrunkPose } from "../solid/trunk";
import { clamp, cross, dot, lerp, point, reach, scale, size, smooth, sub, unit, type V3 } from "../solid/vector";
import type { Folds } from "./folds";
import type { Pattern } from "./tailor";

/** The jersey hangs from the shoulders and the chest and is tucked into the waistband. Its solid is the body itself, a little thicker, plus the room the tailor left. */
export function jerseySpindles(trunk: TrunkPose, arms: readonly [ArmPose, ArmPose], bones: Bones, girth: Girth, cut: Pattern): Spindle[] {
  const { chest, waist, hips } = trunk;
  const wide = girth.chestWide;
  const deep = girth.chestDeep;
  const rise = bones.chest;
  const ease = deep * cut.ease;
  const blouse = deep * cut.blouse;
  const rim = reach(hips.at, unit(sub(waist.at, hips.at)), bones.waist * cut.rise);
  const gap = 0.007 + ease * 0.12;
  const hang = girth.waistWide * 0.45 + wide * 0.46 + ease * 0.7 + blouse;
  const thicker = (part: Spindle): Spindle => ({ ...part, start: part.start + gap, end: part.end + gap });
  const muscles = trunkSpindles(trunk, arms, bones, girth);
  /* Ribs and belly are replaced by hanging cloth, throat and collarbones stay out. */
  const kept = muscles.filter((part) => part.line !== 41 && part.line !== 44).slice(2).filter((_, index) => index !== 1);
  return [
    { from: point(chest, 0, -rise * 0.5, 0), to: point(chest, 0, rise * 0.42, -deep * 0.05), start: wide * 0.76 + ease * 1.3, end: wide * 0.64 + ease, flat: chest.z, thin: (deep * 0.96 + ease) / (wide * 0.76 + ease) },
    /* Hangs straight from the ribs and bags over the waistband. */
    { from: reach(rim, waist.y, bones.waist * 0.34 + blouse * 0.5), to: point(chest, 0, -rise * 0.4, 0), start: hang, end: wide * 0.8 + ease * 1.3, flat: waist.z, thin: (girth.waistDeep * 1.04 + ease + blouse * 0.6) / hang },
    { from: reach(rim, waist.y, -bones.waist * 0.4), to: reach(rim, waist.y, bones.waist * 0.1), start: girth.waistWide * 0.8, end: girth.waistWide * 0.88, flat: waist.z, thin: girth.waistDeep / girth.waistWide },
    ...kept.map(thicker),
    ...arms.flatMap((arm) => shoulderSpindles(arm, bones, girth)).map(thicker),
  ];
}

/**
 * Strokes of the jersey. Cloth tells one story at a time: a lifted arm pulls it, a turned chest wrings it, a leaning trunk crushes it, and only a
 * quiet body lets it hang.
 */
export function jerseyFolds(folds: Folds, trunk: TrunkPose, arms: readonly [ArmPose, ArmPose], bones: Bones, girth: Girth, cut: Pattern): void {
  const { chest, waist, hips } = trunk;
  const wide = girth.chestWide;
  const deep = girth.chestDeep;
  const loose = 0.62 + cut.ease * 2.2 + cut.blouse * 0.6;
  const rim = reach(hips.at, unit(sub(waist.at, hips.at)), bones.waist * cut.rise);
  const torso = sub(chest.at, rim);
  /* A place on the front of the cloth: height 0 at the waistband, 1 at the chest joint; side -1 to 1; facing 1 front, -1 back. */
  const on = (height: number, side: number, facing = 1): V3 => {
    const share = clamp(height, 0, 1);
    const base = reach(rim, torso, height);
    const x = unit(lerp(hips.x, chest.x, share));
    const z = unit(lerp(hips.z, chest.z, share));
    const across = girth.waistWide + (wide - girth.waistWide) * share;
    const bulge = Math.sqrt(Math.max(0.02, 1 - side * side));
    return reach(reach(base, x, side * across), z, facing * deep * 1.02 * bulge);
  };
  const fine = deep * 0.095 * loose;
  /* How far the chest is turned against the hips. */
  const twist = dot(cross([hips.x[0], 0, hips.x[2]], [chest.x[0], 0, chest.x[2]]), [0, 1, 0]);
  const wring = clamp(Math.abs(twist) * 2.4 - 0.35, 0, 1);
  const lifted = Math.max(...arms.map((arm) => smooth(0.3, 0.8, arm.lift)));
  const calm = clamp(1 - Math.max(wring, lifted) * 1.2, 0, 1);
  for (const { sign, lift } of arms) {
    const high = smooth(0.3, 0.8, lift);
    const span = size(sub(point(chest, sign * wide, 0, 0), reach(rim, hips.x, sign * girth.waistWide))) / size(torso);
    const crush = clamp((1.0 - span) * 5, 0, 1) * (1 - wring * 0.7);
    /* Pulled from the armpit towards the other hip. */
    if (high > 0.05) for (let stroke = 0; stroke < 3; stroke++) {
      const pit = point(chest, sign * wide * (0.94 - stroke * 0.05), bones.chest * (0.12 - stroke * 0.36), deep * (0.44 + stroke * 0.14));
      folds.add({ from: pit, to: on(0.86 - stroke * 0.34, sign * (-0.16 + stroke * 0.22)), bow: scale(chest.y, -deep * (0.22 - stroke * 0.05)), wide: deep * 0.15, high: fine * (1.15 - stroke * 0.2) * high, ink: (1 - stroke * 0.2) * high });
    }
    /* Hanging from the chest, leaning in to the waistband. Stronger on the side away from the lamp. */
    const dusk = sign > 0 ? 1 : 0.62;
    folds.add({ from: on(0.72, sign * 0.88), to: on(0.12, sign * 0.5), bow: scale(chest.x, sign * deep * 0.12), wide: deep * 0.16, high: fine * calm * dusk, ink: 0.85 * calm * dusk });
    folds.add({ from: on(0.4, sign * 0.97), to: on(0.06, sign * 0.68), bow: scale(chest.x, sign * deep * 0.06), wide: deep * 0.12, high: fine * 0.8 * (0.35 + calm * 0.65), ink: 0.75 * (0.4 + calm * 0.6) * dusk });
    /* Crushed on the inside of a bend: short wedges from the flank. */
    if (crush > 0.12) for (let stroke = 0; stroke < 2; stroke++) {
      const height = 0.26 + stroke * 0.26;
      folds.add({ from: on(height, sign * 0.99), to: on(height - 0.05, sign * (0.34 + stroke * 0.1)), bow: scale(chest.y, -deep * 0.09), wide: deep * 0.12, high: fine * crush, ink: (1 - stroke * 0.15) * Math.sqrt(crush) });
    }
  }
  /* Wrung: long strokes from the leading shoulder to the other hip. */
  if (wring > 0.1) for (let stroke = 0; stroke < 3; stroke++) {
    const way = Math.sign(twist);
    folds.add({ from: on(0.98 - stroke * 0.26, way * (0.9 - stroke * 0.04)), to: on(0.34 - stroke * 0.12, -way * (0.5 - stroke * 0.42)), bow: scale(chest.y, -deep * 0.2), wide: deep * 0.15, high: fine * wring * 1.1, ink: (1 - stroke * 0.15) * Math.sqrt(wring) });
  }
  /* Bagging over the waistband: short strokes that start where it is tucked in. */
  for (const [side, tall, ink] of [[-0.72, 0.17, 0.6], [-0.34, 0.1, 0.45], [0.06, 0.14, 0.5], [0.4, 0.2, 0.75], [0.74, 0.13, 0.8]] as const) {
    folds.add({ from: on(0.015, side), to: on(tall, side + 0.13), bow: scale(chest.x, deep * 0.05), wide: deep * 0.09, high: fine * (0.45 + cut.blouse * 1.5), ink });
  }
}
