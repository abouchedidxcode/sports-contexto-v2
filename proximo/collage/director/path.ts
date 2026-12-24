import type { Vector3 } from "three";
import { RIM_HEIGHT, type Bones, type Joint, type Move, type Rig, type Vec3 } from "../contract";

/** A finish the way the cast is going to play it: the move, the body, and the place its first step stands on. */
export interface Finish { move: Move; bones: Bones; place: Vector3 }

/** The moments of a finish: first step, off the floor, highest (or the ball leaves the hand), points, back on the floor, last pose. */
export type Mark = "start" | "leave" | "top" | "points" | "land" | "end";
export type Marks = Readonly<Record<Mark, number>>;

/** How much of a body a picture shows: down to the shoes, the knees or the belt. */
export type Crop = "whole" | "knees" | "belt";

/** A piece of the world that has to be in the picture. */
export interface Box { left: number; right: number; low: number; high: number; near: number; far: number }

export interface Path {
  readonly marks: Marks;
  /** The side they come from on their way up: 1 from the right of the hoop, -1 from the left, 0 when they jump right under it. */
  readonly from: 1 | 0 | -1;
  /** Everything a body takes up between two marks. */
  body(from: Mark, to: Mark, crop: Crop): Box;
  /** The same for the ball. Null when there is none. */
  ball(from: Mark, to: Mark): Box | null;
  /** A runner on this step, where they were and where they will be a moment later, with the ball as long as it is theirs. Hands may leave the picture, faces and feet may not. */
  runner(step: number): Box;
}

/** From the chin to the hair, as a share of the photo. */
const HAIR = 0.8;
/** Flesh, shoes and cut edge around the joints. */
const FLESH = 0.14;
const BALL = 0.26;
/** Higher than this a ball may leave the picture for a moment. Following it would make everybody else tiny. */
const HIGHEST_BALL = 4.9;
/** Half the width of a runner without their arms, how many steps a camera next to them looks ahead, and how many it remembers. */
const SHOULDERS = 0.5;
const AHEAD = 3;
const BEHIND = 1;
/** Closer to the middle of the hoop than this is right under it. */
const UNDER = 0.4;
/** Nobody is framed tighter than this to either side, there has to be room for arms that go up in joy. */
const ELBOWS = 0.78;
const OUTER: readonly Joint[] = ["shoulderL", "shoulderR", "elbowL", "elbowR", "wristL", "wristR", "kneeL", "kneeR", "ankleL", "ankleR", "toeL", "toeR"];

interface Held { x: number; left: number; right: number; feet: number; hips: number; high: number; z: number; ball: Vec3 | null }

function hold({ move, bones, place }: Finish, step: number, rig: Rig | undefined): { held: Held; rig: Rig } {
  const pose = move.pose(step, bones, rig);
  const [x, y, z] = move.travel(step, bones);
  const at = [place.x + x, place.y + y, place.z + z] as const;
  const held: Held = { x: at[0] + pose.at.hips[0], left: Infinity, right: -Infinity, feet: Infinity, hips: at[1] + pose.at.hips[1], high: at[1] + pose.at.head[1] + bones.head * HAIR, z: at[2], ball: null };
  for (const joint of OUTER) {
    const spot = pose.at[joint];
    held.left = Math.min(held.left, at[0] + spot[0] - FLESH);
    held.right = Math.max(held.right, at[0] + spot[0] + FLESH);
    held.feet = Math.min(held.feet, at[1] + spot[1] - FLESH * 0.5);
    held.high = Math.max(held.high, at[1] + spot[1] + FLESH);
  }
  if (pose.ball) held.ball = [at[0] + pose.ball.at[0], at[1] + pose.ball.at[1], at[2] + pose.ball.at[2]];
  return { held, rig: pose };
}

/**
 * On which steps of this finish something happens. The points are the slam, the hand on the ball, or the first drawing in which the ball has come down
 * through the rim. A ball that is stolen or thrown off the glass before anybody jumps does not count as either.
 */
function marksFrom({ move: { beats, steps } }: Finish, poses: readonly Held[]): Marks {
  const { leave = Math.min(4, steps - 1), release, slam, contact, land = Math.max(steps - 4, 0) } = beats;
  const struck = slam ?? (contact !== undefined && contact >= leave ? contact : undefined);
  let points = struck ?? -1;
  if (points < 0 && release !== undefined) {
    const above = (step: number): boolean => (poses[step]?.ball?.[1] ?? 0) >= RIM_HEIGHT;
    for (let step = release + 1; step < poses.length && points < 0; step++) if (above(step - 1) && !above(step)) points = step;
  }
  if (points < 0) points = Math.min(land + 1, steps - 1);
  let top = struck === undefined ? release ?? leave : leave;
  if (struck !== undefined) for (let step = leave; step < points; step++) if ((poses[step]?.hips ?? 0) > (poses[top]?.hips ?? 0) + 0.01) top = step;
  return { start: 0, leave, top, points, land, end: steps - 1 };
}

/** Reads a whole finish before it happens. Costs a few thousandths of a second, so do it once, when the answer is on the table. */
export function pathOf(finish: Finish): Path {
  const poses: Held[] = [];
  let rig: Rig | undefined;
  for (let step = 0; step < finish.move.steps; step++) { const next = hold(finish, step, rig); poses.push(next.held); rig = next.rig; }
  const marks = marksFrom(finish, poses);
  const { thigh } = finish.bones;
  const aside = poses[marks.top]?.x ?? 0;
  const between = (from: Mark, to: Mark): Held[] => poses.slice(marks[from], Math.max(marks[to], marks[from]) + 1);
  return {
    marks,
    from: Math.abs(aside) < UNDER ? 0 : aside > 0 ? 1 : -1,
    body(from, to, crop) {
      const box: Box = { left: Infinity, right: -Infinity, low: Infinity, high: -Infinity, near: -Infinity, far: Infinity };
      for (const { x, left, right, feet, hips, high, z } of between(from, to)) {
        box.left = Math.min(box.left, left, x - ELBOWS);
        box.right = Math.max(box.right, right, x + ELBOWS);
        box.low = Math.min(box.low, crop === "whole" ? feet : crop === "knees" ? hips - thigh : hips - thigh * 0.2);
        box.high = Math.max(box.high, high);
        box.near = Math.max(box.near, z);
        box.far = Math.min(box.far, z);
      }
      return box;
    },
    ball(from, to) {
      const balls = between(from, to).flatMap(({ ball }) => (ball && ball[1] > 0 ? [ball] : []));
      if (balls.length === 0) return null;
      const reach = (axis: 0 | 1 | 2): [number, number] => [Math.min(...balls.map((ball) => ball[axis])), Math.max(...balls.map((ball) => ball[axis]))];
      const [[left, right], [low, high], [far, near]] = [reach(0), reach(1), reach(2)];
      return { left: left - BALL, right: right + BALL, low: low - BALL, high: Math.min(high, HIGHEST_BALL) + BALL, near, far };
    },
    runner(step) {
      const now = Math.min(Math.max(Math.floor(step), 0), poses.length - 1);
      const box: Box = { left: Infinity, right: -Infinity, low: Infinity, high: -Infinity, near: -Infinity, far: Infinity };
      const add = (left: number, right: number, low: number, high: number, z: number): void => {
        [box.left, box.right, box.low, box.high] = [Math.min(box.left, left), Math.max(box.right, right), Math.min(box.low, low), Math.max(box.high, high)];
        [box.near, box.far] = [Math.max(box.near, z), Math.min(box.far, z)];
      };
      const from = Math.max(now - BEHIND, 0);
      poses.slice(from, now + AHEAD + 1).forEach(({ x, feet, high, z, ball }, i) => {
        add(x - SHOULDERS, x + SHOULDERS, feet, high, z);
        if (ball && from + i <= marks.leave) add(ball[0] - BALL, ball[0] + BALL, Math.max(ball[1] - BALL, 0), Math.min(ball[1], HIGHEST_BALL) + BALL, ball[2]);
      });
      return box;
    },
  };
}

/** The steps on which the cast tells `crouch`, `takeoff`, `hang`, `slam`, `land` and `celebrate`, so camera, clock and actors mean the same drawing. */
export const marksOf = (finish: Finish): Marks => pathOf(finish).marks;

/** Somebody who only stands there, for a cast that does not say what is coming. */
export function standing(feet: Vector3, tall: number): Path {
  const marks: Marks = { start: 0, leave: 9, top: 13, points: 19, land: 26, end: 33 };
  const box = (crop: Crop): Box => ({ left: feet.x - ELBOWS, right: feet.x + ELBOWS, low: crop === "whole" ? 0 : tall * (crop === "knees" ? 0.26 : 0.46), high: tall, near: feet.z, far: feet.z });
  return { marks, from: 0, ball: () => null, body: (_from, _to, crop) => box(crop), runner: () => box("whole") };
}
