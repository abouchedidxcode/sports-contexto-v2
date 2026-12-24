import { HEAD_HEIGHT, type Bones, type Move, type Rig, type Vec3 } from "../../contract";
import { faced } from "../facing";
import { TUNING } from "../tuning";

/** A stretch of somebody's height and how far they reach to both sides in it, in court units from the spot under the hips. */
export interface Slab { low: number; high: number; left: number; right: number }

/** The room somebody takes up, whatever small things they do while they stand there. */
export interface Build {
  /** Floor to hair. */
  tall: number;
  /** Everything solid, from the shoes to raised hands, cream border and ball included. */
  slabs: readonly Slab[];
  /** Eyes, nose, mouth and hair: what nobody may cover. */
  face: Slab;
  /** Width of the scrap with the rank. */
  tag: number;
}

/** The tallest stretch that is looked at in one piece. */
const BAND = 0.3;
/** Half the thickness of body parts with their cream border. */
const THICK = { upperArm: 0.15, forearm: 0.13, hand: 0.13, thigh: 0.2, shin: 0.15, foot: 0.15, trunk: 0.17, ball: 0.3 } as const;
/** Photo head around the root of the neck: half the width with and without its border, chin and hair. */
const HEAD = { half: 0.23, border: 0.3, chin: 0.05, hair: HEAD_HEIGHT + 0.03 } as const;
/** How far people turn from the lens, toward whoever stands beside them. */
export const FACING = 0.62;

type Stretch = readonly [from: Vec3, to: Vec3, thick: number];

/** Fingers end this far behind the wrist, in line with the forearm. */
function fingers(elbow: Vec3, wrist: Vec3, hand: number): Vec3 {
  const long = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1], wrist[2] - elbow[2]) || 1;
  return [0, 1, 2].map((axis) => (wrist[axis] as number) + (((wrist[axis] as number) - (elbow[axis] as number)) / long) * hand) as unknown as Vec3;
}

function partsOf({ at, bones, ball }: Rig): Stretch[] {
  const parts: Stretch[] = [
    [at.shoulderL, at.shoulderR, THICK.trunk], [at.shoulderL, at.hipL, THICK.trunk], [at.shoulderR, at.hipR, THICK.trunk], [at.chest, at.neck, THICK.trunk],
    [at.shoulderL, at.elbowL, THICK.upperArm], [at.elbowL, at.wristL, THICK.forearm], [at.wristL, fingers(at.elbowL, at.wristL, bones.hand), THICK.hand],
    [at.shoulderR, at.elbowR, THICK.upperArm], [at.elbowR, at.wristR, THICK.forearm], [at.wristR, fingers(at.elbowR, at.wristR, bones.hand), THICK.hand],
    [at.hipL, at.kneeL, THICK.thigh], [at.kneeL, at.ankleL, THICK.shin], [at.ankleL, at.toeL, THICK.foot],
    [at.hipR, at.kneeR, THICK.thigh], [at.kneeR, at.ankleR, THICK.shin], [at.ankleR, at.toeR, THICK.foot],
  ];
  if (ball?.held) parts.push([ball.at, ball.at, THICK.ball]);
  return parts;
}

/** Adds one body part to every stretch of height it passes through. */
function spread([from, to, thick]: Stretch, slabs: Slab[]): void {
  const [low, high] = [Math.min(from[1], to[1]) - thick, Math.max(from[1], to[1]) + thick];
  for (let i = Math.max(Math.floor(low / BAND), 0); i * BAND < high; i++) {
    const slab = (slabs[i] ??= { low: i * BAND, high: (i + 1) * BAND, left: Infinity, right: -Infinity });
    const rise = to[1] - from[1];
    const share = (y: number): number => (Math.abs(rise) < 1e-6 ? 0 : Math.min(Math.max((y - from[1]) / rise, 0), 1));
    const flat = Math.abs(rise) < 1e-6;
    for (const at of [flat ? 0 : share(slab.low - thick), flat ? 1 : share(slab.high + thick)]) {
      const x = from[0] + (to[0] - from[0]) * at;
      slab.left = Math.min(slab.left, x - thick);
      slab.right = Math.max(slab.right, x + thick);
    }
  }
}

export const tagWidth = (rank: number): number => TUNING.tag.height * (0.72 + `#${rank.toLocaleString("en-US")}`.length * 0.4);

/**
 * Looks at a few drawings of what somebody does in their place, turned to both sides, and takes the room all of them need together. Whoever plays
 * at the hoop hands over the same move once for every side of the hoop, because it turns with the place.
 */
export function buildOf(moves: readonly Move[], still: number, bones: Bones, tall: number, rank: number): Build {
  const slabs: Slab[] = [];
  const face: Slab = { low: Infinity, high: -Infinity, left: Infinity, right: -Infinity };
  const turns = moves.length > 1 ? [0] : [-FACING, 0, FACING];
  for (const move of moves) for (const step of new Set(move.loop ? [0, 3, 6, 9].map((later) => (still + later) % move.steps) : [still, Math.max(still - 1, 0), Math.min(still + 1, move.steps - 1)])) for (const facing of turns) {
    const rig = faced(move.pose(step, bones), facing, undefined);
    for (const part of partsOf(rig)) spread(part, slabs);
    const [x, y] = rig.at.neck;
    spread([[x, y + 0.1, 0], [x, y + HEAD.hair - HEAD.border, 0], HEAD.border], slabs);
    face.left = Math.min(face.left, x - HEAD.half);
    face.right = Math.max(face.right, x + HEAD.half);
    face.low = Math.min(face.low, y + HEAD.chin);
    face.high = Math.max(face.high, y + HEAD.hair);
  }
  return { tall, slabs: slabs.filter((slab) => slab !== undefined && slab.right > slab.left), face, tag: tagWidth(rank) };
}

/** Somebody nobody knows yet, with the arms a little away from the body. */
export const averageBuild = (tall: number, rank = 100): Build => ({
  tall, tag: tagWidth(rank),
  slabs: [{ low: 0, high: tall * 0.45, left: -0.42, right: 0.42 }, { low: tall * 0.45, high: tall * 0.8, left: -0.52, right: 0.52 }, { low: tall * 0.8, high: tall, left: -0.3, right: 0.3 }],
  face: { low: tall - HEAD_HEIGHT + 0.02, high: tall, left: -HEAD.half, right: HEAD.half },
});
