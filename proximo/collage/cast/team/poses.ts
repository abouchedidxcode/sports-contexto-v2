import type { Bones, Move, MoveName, Rig, Side, Vec3 } from "../../contract";
import { BALL_RADIUS } from "../../moves";
import { arm, dangle, leg, onBall, onHip, onKnee, plant, swing, type Hand } from "../../moves/goals";
import { cook, type Page, type Recipe } from "../../moves/recipe";
import { openRig, type OpenRig } from "../../moves/rig";

/** How people hold themselves for the photo: their own attitude from the hips up, and in the front row on one knee under it. */

/** Half the thickness of a knee on the floor, in metres. */
const PAD = 0.085;
const kneeling = ({ thigh, shin, ankle }: Bones): number => (thigh + PAD - ankle) / (thigh + shin);
/** How much lower somebody is on one knee than on two feet, in metres. */
export const kneelsBy = (bones: Bones): number => (0.955 - kneeling(bones)) * (bones.thigh + bones.shin);

/** One knee on the floor, the other foot flat in front. `down` is the knee on the floor. */
function onOneKnee(page: Page, down: Side): void {
  const [floor, step] = [leg([0.1, -1, 0.02], [0.06, -0.1, -1], 24), plant(0.24, 0.46, 12)];
  page.key(0, { hips: [0, kneeling(page.bones), 0], pelvis: [down === "R" ? -8 : 8, 3, 0], footL: down === "L" ? floor : step, footR: down === "R" ? floor : step });
}
const still = (write: Recipe["write"]): Recipe => ({ name: "stand", steps: 1, loop: false, write });
const LEGS: Record<Side, Move> = { L: cook(still((page) => onOneKnee(page, "L"))), R: cook(still((page) => onOneKnee(page, "R"))) };

/** A forearm on the knee that is up, the other hand on the hip: the captain of every team photo there is. */
const captain = (down: Side): Recipe => still((page) => {
  onOneKnee(page, down);
  const turn = down === "R" ? 1 : -1;
  const [knee, hip]: [Hand, Hand] = [onKnee({ elbow: [1, 0.3, -0.2] }), onHip()];
  page.key(0, { chest: [10 * turn, 6, 3 * turn], head: [-2 * turn, -1, -2 * turn], L: down === "R" ? knee : hip, R: down === "R" ? hip : knee });
});
/** The ball stands on the knee, with a hand on top of it. */
const keeper = (down: Side): Recipe => still((page) => {
  onOneKnee(page, down);
  const turn = down === "R" ? 1 : -1;
  page.key(0, { chest: [6 * turn, 3, -2 * turn], head: [-2 * turn, -1, 2 * turn] });
  const { rig } = page.pose(0);
  const knee: Vec3 = down === "R" ? rig.at.kneeL : rig.at.kneeR;
  const [top, rest]: [Hand, Hand] = [onBall(0.25, 0.9, 0.15, { fingers: [-0.5, -0.1, 0.8], elbow: [1, 0.1, -0.4] }), arm(swing(-4, 20), swing(16, 6), { shape: "fist" })];
  page.key(0, { ball: { on: "court", at: [knee[0], knee[1] + BALL_RADIUS + 0.09, knee[2] - 0.05], roll: 30, axis: [1, 0, 0], held: true }, L: down === "R" ? top : rest, R: down === "R" ? rest : top });
});
/** Standing at ease with a hand on a hip, for somebody whose own attitude does not fit in here. */
const easy: Recipe = still((page) => {
  page.key(0, { hips: [0.1, 0.955, 0], pelvis: [10, -1, -6], chest: [-14, -3, 5], head: [-4, -2, -2], footL: plant(0.11, -0.05, 18), footR: plant(0.4, 0.12, 36), L: onHip(), R: dangle(2, 15, 14) });
});

export const own = { captain, keeper, easy } as const;
/** A pose of this file as a move of its own. */
export const posed = (recipe: Recipe): Move => cook(recipe);

const UPPER = ["waist", "chest", "neck", "head", "shoulderL", "elbowL", "wristL", "shoulderR", "elbowR", "wristR"] as const;
const LOWER = ["hips", "hipL", "kneeL", "ankleL", "toeL", "hipR", "kneeR", "ankleR", "toeR"] as const;

/** Any attitude, only on one knee: everything from the waist up is theirs, the legs are the photographer's. */
export function onKneeAs(upper: Move, down: Side): Move {
  let spare: Rig | undefined;
  return {
    name: upper.name, steps: upper.steps, loop: upper.loop, beats: {},
    travel: () => [0, 0, 0],
    pose(step, bones, into) {
      const rig = openRig(upper.pose(step, bones, into), bones);
      const legs = openRig((spare = LEGS[down].pose(0, bones, spare)), bones);
      const by: Vec3 = [legs.at.hips[0] - rig.at.hips[0], legs.at.hips[1] - rig.at.hips[1], legs.at.hips[2] - rig.at.hips[2]];
      const move = (at: [number, number, number]): void => { at[0] += by[0]; at[1] += by[1]; at[2] += by[2]; };
      for (const joint of UPPER) move(rig.at[joint]);
      if (rig.ball) move(rig.ball.at);
      for (const joint of LOWER) { Object.assign(rig.at[joint], legs.at[joint]); if (joint !== "hips") Object.assign(rig.turn[joint], legs.turn[joint]); }
      return rig as unknown as Rig;
    },
  };
}

/** Attitudes that stand well beside others. Whoever has none of these gets one, a different one from everybody around them. */
export const CALM: readonly MoveName[] = ["crossed", "hips", "ballHip", "behind", "holdLow", "oneHip", "palmBall", "sleeve", "hero", "slouch", "think"];

/** The corners of a body in one drawing that could get in somebody's way: hands, elbows and the ball, seen from its own feet. */
export function reach(rig: Rig, bones: Bones): { at: Vec3; radius: number }[] {
  const open = rig as unknown as OpenRig;
  const parts: { at: Vec3; radius: number }[] = [];
  for (const side of ["L", "R"] as const) {
    const [elbow, wrist] = [open.at[`elbow${side}`], open.at[`wrist${side}`]];
    const long = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1], wrist[2] - elbow[2]) || 1;
    const on = (bones.hand * 0.6) / long;
    parts.push({ at: elbow, radius: 0.1 }, { at: wrist, radius: 0.09 }, { at: [wrist[0] + (wrist[0] - elbow[0]) * on, wrist[1] + (wrist[1] - elbow[1]) * on, wrist[2]], radius: 0.11 });
  }
  if (open.ball) parts.push({ at: open.ball.at, radius: BALL_RADIUS });
  return parts;
}
