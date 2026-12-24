import type { Bones, Rig } from "../../contract";
import type { ArmPose } from "./arm";
import type { Girth } from "./girth";
import type { Spindle } from "./flesh";
import { cross, frame, lerp, mix, point, reach, smooth, square, sub, unit, type Frame, type V3 } from "./vector";
import type { Rails } from "./rails";
import type { Patch } from "./patches";

export interface TrunkPose { hips: Frame; waist: Frame; chest: Frame; neck: Frame; head: Frame }

export const trunkPose = (rig: Rig): TrunkPose => ({
  hips: frame(rig.at.hips, rig.turn.hips), waist: frame(rig.at.waist, rig.turn.waist), chest: frame(rig.at.chest, rig.turn.chest),
  neck: frame(rig.at.neck, rig.turn.neck), head: frame(rig.at.head, rig.turn.head),
});

/** Half the width of the throat under the photo head. The heads are larger than life, so the neck that carries them is too. */
export const collarOf = (bones: Bones): number => bones.head * (0.212 + 0.05 * bones.mass);

/** Ribs, belly, chest and back muscles, collarbones and the slope from neck to shoulder. */
export function trunkSpindles(trunk: TrunkPose, arms: readonly [ArmPose, ArmPose], bones: Bones, girth: Girth): Spindle[] {
  const { chest, waist, neck, head } = trunk;
  const wide = girth.chestWide;
  const deep = girth.chestDeep;
  const collar = collarOf(bones);
  const throat = collar * 0.74;
  const rise = bones.chest;
  const list: Spindle[] = [
    { from: point(chest, 0, -rise * 0.5, 0), to: point(chest, 0, rise * 0.42, -deep * 0.05), start: wide * 0.72, end: wide * 0.62, flat: chest.z, thin: (deep * 0.92) / (wide * 0.72) },
    { from: point(waist, 0, 0, 0), to: point(chest, 0, -rise * 0.4, 0), start: girth.waistWide * 0.86, end: wide * 0.7, flat: waist.z, thin: girth.waistDeep / girth.waistWide },
    { from: point(chest, -wide * 0.5, rise * 0.66, -deep * 0.1), to: point(chest, wide * 0.5, rise * 0.66, -deep * 0.1), start: deep * 0.56, end: deep * 0.56 },
    /* The throat: column, windpipe. */
    { from: point(neck, 0, -throat * 0.5, -deep * 0.1), to: reach(head.at, head.y, throat * 0.7), start: collar * 0.95, end: collar * 0.9, flat: neck.z, thin: 0.74 },
    { from: point(neck, 0, -throat * 0.3, throat * 0.62), to: point(head, 0, 0, throat * 0.62), start: throat * 0.2, end: throat * 0.26, line: 41, bold: 0.4 },
  ];
  for (const arm of arms) {
    const { sign, upper, lift } = arm;
    const side = (x: number, y: number, z: number): V3 => point(chest, sign * x, y, z);
    const bone = (x: number, share: number, z: number): V3 => point(upper, x * girth.upperArm, -share * bones.upperArm, z * girth.upperArm);
    const cap = reach(reach(upper.at, arm.chest.y, girth.shoulder * 0.42), arm.chest.x, girth.shoulder * 0.1);
    list.push(
      /* Collarbone. */
      { from: side(throat * 0.24, rise * 0.9, deep * 0.66), to: reach(cap, chest.z, deep * 0.16), start: throat * 0.15, end: throat * 0.13, line: 42, bold: 1 },
      /* Trapezius, from the skull to the shoulder. */
      { from: point(head, sign * collar * 0.56, -throat * 0.1, -throat * 0.36), to: reach(cap, chest.z, -deep * 0.2), start: collar * 0.36, end: girth.shoulder * 0.5, belly: collar * 0.1, peak: 0.5, line: 43, bold: 0.6 },
      /* The two straps of the throat, from behind the ear to the notch. */
      { from: point(head, sign * collar * 0.7, 0, throat * 0.1), to: side(throat * 0.18, rise * 0.92, deep * 0.66), start: throat * 0.2, end: throat * 0.12, belly: throat * 0.1, peak: 0.45, line: 44, bold: 1 },
      /* Pectoral in two heads. */
      { from: side(wide * 0.13, rise * 0.7, deep * 0.74), to: bone(0.05, 0.2, 0.3), start: deep * 0.24, end: girth.upperArm * 0.24, belly: deep * 0.26, peak: 0.4, flat: chest.z, thin: 0.74, line: 45, bold: 0.8 },
      { from: side(wide * 0.15, rise * 0.32, deep * 0.74), to: bone(-0.05, 0.24, 0.2), start: deep * 0.26, end: girth.upperArm * 0.22, belly: deep * 0.34, peak: 0.36, flat: chest.z, thin: 0.66, line: 45, bold: 0.8 },
      /* Back: the broad muscle that makes the armpit's rear edge, and the shoulder blade. */
      { from: side(wide * 0.5, -rise * 0.5, -deep * 0.2), to: bone(-0.2, 0.16, -0.24), start: deep * 0.36, end: girth.upperArm * 0.3, belly: deep * (0.24 + lift * 0.1), peak: 0.55, line: 46, bold: 0.8 },
      { from: side(wide * 0.42, rise * 0.34, -deep * 0.62), to: bone(0, 0.12, -0.34), start: deep * 0.4, end: girth.upperArm * 0.36, belly: deep * 0.12, peak: 0.5, line: 47, bold: 0.6 },
    );
  }
  return list;
}

/** Rings up the trunk, then a fan over the top of the shoulders. The same rings carry the skin and the jersey. */
export function layTrunk(rails: Rails, patch: Patch, rings: number, trunk: TrunkPose, bones: Bones, girth: Girth, ease: number, bottom: number): void {
  const { waist, chest } = trunk;
  const fan = Math.round(rings * 0.34);
  const straight = rings - fan;
  const start = point(waist, 0, bottom, 0);
  const core = point(chest, 0, bones.chest * 0.42, 0);
  const middle = chest.at;
  for (let ring = 0; ring < rings; ring++) {
    if (ring < straight) {
      const share = ring / (straight - 1);
      const one = lerp(start, middle, share);
      const two = lerp(middle, core, share);
      const place = lerp(one, two, share);
      const along = unit(sub(two, one));
      const right = square(lerp(waist.x, chest.x, smooth(0, 0.8, share)), along);
      const front = cross(along, scaleBack(right));
      const guess = mix(girth.waistWide, girth.chestWide, smooth(0, 0.8, share)) * 0.8 + ease;
      rails.ring(patch, ring, place, right, front, guess, guess * 1.75, share);
    } else {
      const angle = ((ring - straight + 1) / fan) * Math.PI * 0.5;
      const cos = Math.max(0.02, Math.cos(angle));
      const scaled = (axis: V3): V3 => [axis[0] * cos, axis[1] * cos, axis[2] * cos];
      const sin = Math.sin(angle);
      const guess = girth.chestWide * 0.8 + ease;
      rails.ring(patch, ring, core, scaled(chest.x), scaled(chest.z), guess, bones.shoulders * 0.62 + ease, 1 + (ring - straight + 1) / fan, [chest.y[0] * sin, chest.y[1] * sin, chest.y[2] * sin]);
    }
  }
}
const scaleBack = (axis: V3): V3 => [-axis[0], -axis[1], -axis[2]];

export function layNeck(rails: Rails, rings: number, trunk: TrunkPose, bones: Bones, girth: Girth): void {
  const { neck, head, chest } = trunk;
  const base = point(chest, 0, bones.chest * 0.62, -girth.chestDeep * 0.05);
  const collar = collarOf(bones);
  const top = reach(head.at, head.y, collar * 0.5);
  for (let ring = 0; ring < rings; ring++) {
    const share = ring / (rings - 1);
    const one = lerp(base, neck.at, share);
    const two = lerp(neck.at, top, share);
    const place = lerp(one, two, share);
    const along = unit(sub(two, one));
    const right = square(lerp(chest.x, head.x, share), along);
    const front = cross(along, scaleBack(right));
    rails.ring("neck", ring, place, right, front, collar, collar * 1.5, share);
  }
}
