import { HEAD_HEIGHT, statureFor, type Bones, type Look } from "../contract";
import { clamp, mix } from "./math";

/** Share of the photo head that rises above the chin. The rest is throat and overlaps the neck. */
export const HEAD_RISE = 0.86;
/** The ball on the court, in metres. As much larger than life as the rim is. */
export const BALL_RADIUS = 0.23;
/** Shoulder joints hang this far below the base of the neck, as a share of `bones.chest`. */
export const SHOULDER_DROP = 0.2;
/** Shares of `bones.foot`: heel behind the ankle, ankle to the ball of the foot (the toe joint), and the toes in front of it. They add up to 1. */
export const FOOT = { heel: 0.27, ball: 0.43, toes: 0.3 } as const;
/** Height of the toe joint above the floor, as a share of `bones.ankle`. */
export const TOE_HEIGHT = 0.36;

const SMALLEST = 155;
const TALLEST = 235;

/** Body mass index at the middle of the road, and how far it reaches to either end. Bol is 19.2, a typical player 24.8, O'Neal 31.6. */
export function massFor(height: number, weight: number): number {
  const build = weight / (height / 100) ** 2;
  return clamp(build < 24.8 ? 0.5 - (24.8 - build) / 11.2 : 0.5 + (build - 24.8) / 13.8, 0, 1);
}

/** Real height and weight become the lengths of a graphic, chunky figure: big hands and feet, strong legs, one head size for everybody. */
export function bonesFor(look: Pick<Look, "height" | "weight">): Bones {
  const tall = clamp((look.height - SMALLEST) / (TALLEST - SMALLEST), 0, 1);
  const mass = massFor(look.height, look.weight);
  const heavy = mass - 0.5;
  const body = statureFor(look.height) - HEAD_HEIGHT * HEAD_RISE;

  /* Tall people are mostly legs. The trunk takes what the legs leave. */
  const legs = body * mix(0.562, 0.637, tall);
  const ankle = legs * 0.118;
  const thigh = legs * 0.45;
  const shin = legs - ankle - thigh;
  const trunk = body - legs;
  const neck = trunk * mix(0.12, 0.17, tall) * (1 - heavy * 0.25);
  const rest = trunk - neck;

  const arm = body * mix(0.385, 0.425, tall);
  return {
    body, head: HEAD_HEIGHT, neck, chest: rest * 0.42, spine: rest * 0.36, waist: rest * 0.22,
    shoulders: (0.1 + body * mix(0.27, 0.225, tall)) * (1 + heavy * 0.3),
    hips: (0.03 + body * 0.125) * (1 + heavy * 0.28),
    upperArm: arm * 0.535, forearm: arm * 0.465, hand: 0.05 + body * mix(0.145, 0.165, tall),
    thigh, shin, ankle, foot: 0.05 + body * mix(0.2, 0.205, tall), mass,
  };
}

/** The mystery player: an ordinary, athletic body, the same for every round and every answer. */
export const STRANGER: Bones = Object.freeze(bonesFor({ height: 200, weight: 99.2 }));

/** Thickness of the body around the bones, in metres (half widths). Hands rest on this surface, so flesh drawn on a rig should come close to it. */
export interface Girth {
  neck: number; chestWide: number; chestDeep: number; waistWide: number; waistDeep: number; hipWide: number; hipDeep: number;
  shoulder: number; upperArm: number; forearm: number; wrist: number; palm: number; thigh: number; knee: number; calf: number; ankle: number;
}

const known = new WeakMap<Bones, Girth>();
export function girthOf(bones: Bones): Girth {
  const found = known.get(bones);
  if (found) return found;
  const heavy = bones.mass - 0.5;
  const unit = 0.32 + bones.body * 0.4;
  const thick = (share: number, gain: number): number => unit * share * (1 + heavy * gain);
  const girth: Girth = {
    neck: thick(0.085, 0.7), chestWide: bones.shoulders * 0.47, chestDeep: thick(0.13, 0.7), waistWide: bones.shoulders * (0.36 + heavy * 0.12), waistDeep: thick(0.12, 0.9),
    hipWide: bones.hips * 0.5 + thick(0.085, 0.8), hipDeep: thick(0.135, 0.8),
    shoulder: thick(0.095, 0.7), upperArm: thick(0.075, 0.9), forearm: thick(0.062, 0.7), wrist: thick(0.043, 0.5), palm: bones.hand * 0.12,
    thigh: thick(0.118, 0.8), knee: thick(0.076, 0.5), calf: thick(0.08, 0.6), ankle: thick(0.052, 0.4),
  };
  known.set(bones, girth);
  return girth;
}
