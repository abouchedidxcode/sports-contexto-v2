import type { Vec3 } from "../contract";
import { BALL_RADIUS, SHOULDER_DROP, type Girth } from "./bones";
import type { HandGoal } from "./goals";
import { add, clamp, copy, cross, dot, qAxes, qAxis, qMul, qRotate, reach, scale, set, square, unit, v3, FRONT, UP, q4, type Q4, type V3 } from "./math";
import type { OpenRig } from "./rig";
import type { Shift } from "./ball";

/** Shoulders, and what a hand touches and how it lies there. */

const out3 = v3();
const normal = v3();
const finger = v3();
const palm = v3();
const x = v3();
const y = v3();
const z = v3();
const along = v3();
const lift = q4();
const swing = q4();

/** Furthest a hand bends against the forearm, in degrees. */
const WRIST = 78;
const WRIST_COS = Math.cos((WRIST * Math.PI) / 180);

/** The shoulder joint, pulled up and forward by degrees around the base of the neck. The collarbone keeps its length. */
export function pullShoulder(rig: OpenRig, sign: 1 | -1, up: number, front: number, out: V3): V3 {
  const { bones, at, turn } = rig;
  qAxis(FRONT, sign * up, lift);
  qAxis(UP, -sign * front, swing);
  qMul(swing, lift, lift);
  qRotate(lift, set(out, (sign * bones.shoulders) / 2, -SHOULDER_DROP * bones.chest, 0), out);
  return add(at.neck, qRotate(turn.chest, out, out), out);
}

const outward = (goal: Vec3, sign: 1 | -1, into: V3): V3 => set(into, sign * goal[0], goal[1], goal[2]);

/** The surface a hand lies on: writes its outward normal, returns the place of the palm. */
function surface(goal: HandGoal, sign: 1 | -1, rig: OpenRig, girth: Girth, shift: Shift, ball: V3 | null, place: V3): V3 {
  const { bones, at, turn } = rig;
  const side = sign === 1;
  switch (goal.on) {
    case "hip": {
      set(normal, sign, 0.12, goal.at[2]);
      unit(qRotate(turn.hips, normal, normal), normal);
      set(place, sign * girth.waistWide * goal.at[0] * 1.02, bones.waist * (0.35 + goal.at[1]), goal.at[2] * girth.waistDeep);
      return add(at.hips, qRotate(turn.hips, place, place), place);
    }
    case "knee": {
      const [hip, knee] = side ? (["hipL", "kneeL"] as const) : (["hipR", "kneeR"] as const);
      unit(outward(goal.at, sign, normal), normal);
      qRotate(turn[hip], UP, out3);
      reach(at[knee], out3, bones.thigh * 0.16, place);
      return reach(place, normal, girth.knee * 1.15, place);
    }
    case "ball": {
      unit(outward(goal.at, sign, normal), normal);
      return ball ? reach(ball, normal, BALL_RADIUS, place) : copy(at.chest, place);
    }
    case "thigh": {
      /* On the outside of the shorts: `front` goes round the thigh, `down` along it. */
      const [hip, knee] = side ? (["hipL", "kneeL"] as const) : (["hipR", "kneeR"] as const);
      unit(qRotate(turn[hip], set(normal, sign, 0, goal.at[0]), normal), normal);
      const down = clamp(goal.at[1], 0, 1);
      set(place, at[hip][0] + (at[knee][0] - at[hip][0]) * down, at[hip][1] + (at[knee][1] - at[hip][1]) * down, at[hip][2] + (at[knee][2] - at[hip][2]) * down);
      return reach(place, normal, girth.thigh * (1.25 - 0.3 * down), place);
    }
    case "arm": {
      const [elbow, wrist] = side ? (["elbowR", "wristR"] as const) : (["elbowL", "wristL"] as const);
      qRotate(turn.chest, set(normal, 0, 0.25, 1), normal);
      unit(normal, normal);
      const along = clamp(goal.at[1], 0, 1);
      set(place, at[elbow][0] + (at[wrist][0] - at[elbow][0]) * along, at[elbow][1] + (at[wrist][1] - at[elbow][1]) * along, at[elbow][2] + (at[wrist][2] - at[elbow][2]) * along);
      return reach(place, normal, girth.forearm, place);
    }
    default: {
      scale(goal.palm ? outward(goal.palm, sign, normal) : set(normal, 0, 0, -1), -1, normal);
      unit(normal, normal);
      return set(place, goal.at[0] - shift.x, goal.at[1] - shift.y, goal.at[2] - shift.z);
    }
  }
}

/** Where the wrist has to be so that the palm is where it was asked to be. */
export function handTarget(goal: HandGoal, sign: 1 | -1, rig: OpenRig, girth: Girth, shift: Shift, ball: V3 | null, shoulder: V3, wrist: V3): V3 {
  const { bones, at, turn } = rig;
  if (goal.on === "shoulder") {
    const arm = bones.upperArm + bones.forearm;
    return set(wrist, shoulder[0] + sign * goal.at[0] * arm, shoulder[1] + goal.at[1] * arm, shoulder[2] + goal.at[2] * arm);
  }
  if (goal.on === "chest") {
    const wide = bones.shoulders;
    return add(at.chest, qRotate(turn.chest, set(wrist, sign * goal.at[0] * wide, goal.at[1] * wide, goal.at[2] * wide), wrist), wrist);
  }
  surface(goal, sign, rig, girth, shift, ball, wrist);
  fingersOf(goal, sign, rig, wrist, shoulder, finger);
  square(finger, normal, finger, UP);
  reach(wrist, normal, girth.palm, wrist);
  return reach(wrist, finger, -0.52 * bones.hand, wrist);
}

/** The wrist of a hand that is turned like this and has its palm at its place on the ball. */
export function palmOnBall(goal: HandGoal, sign: 1 | -1, { bones }: OpenRig, ball: V3, turn: Q4, wrist: V3): V3 {
  unit(outward(goal.at, sign, normal), normal);
  reach(ball, normal, BALL_RADIUS + bones.hand * 0.12, wrist);
  return add(wrist, qRotate(turn, set(out3, 0, 0.52 * bones.hand, 0), out3), wrist);
}

/** Fingers and palm are written in the picture, or in the chest's own space when the hand rides on it. */
const way = (goal: HandGoal, wish: Vec3, sign: 1 | -1, rig: OpenRig, into: V3): V3 => (goal.rides ? qRotate(rig.turn.chest, outward(wish, sign, into), into) : outward(wish, sign, into));

function fingersOf(goal: HandGoal, sign: 1 | -1, rig: OpenRig, place: V3, shoulder: V3, into: V3): V3 {
  if (goal.fingers) return way(goal, goal.fingers, sign, rig, into);
  return set(into, place[0] - shoulder[0], place[1] - shoulder[1], place[2] - shoulder[2]);
}

/** How the hand is turned: fingers and palm where they were asked to be, as far as a wrist can go. */
export function handTurn(goal: HandGoal, sign: 1 | -1, rig: OpenRig, forearm: Q4, out: Q4): Q4 {
  qRotate(forearm, UP, along);
  scale(along, -1, along);
  qRotate(forearm, set(palm, -sign, 0, 0), palm);
  if (goal.palm) way(goal, goal.palm, sign, rig, palm);
  const lies = goal.on === "ball" || goal.on === "hip" || goal.on === "knee" || goal.on === "thigh" || goal.on === "arm";
  if (lies) {
    if (goal.on === "hip") qRotate(rig.turn.hips, set(palm, sign, 0.12, goal.at[2]), palm);
    else if (goal.on === "thigh") qRotate(rig.turn[sign === 1 ? "hipL" : "hipR"], set(palm, sign, 0, goal.at[0]), palm);
    else if (goal.on === "arm") qRotate(rig.turn.chest, set(palm, 0, 0.25, 1), palm);
    else outward(goal.at, sign, palm);
    scale(unit(palm, palm), -1, palm);
  }
  if (goal.fingers) unit(way(goal, goal.fingers, sign, rig, finger), finger, along);
  else copy(along, finger);
  if (lies) square(finger, palm, finger, along);
  const bend = dot(finger, along);
  if (bend < WRIST_COS) {
    /* Too far for a wrist: stop at the limit, on the way to the wish. */
    square(finger, along, out3, palm);
    const s = Math.sin((WRIST * Math.PI) / 180);
    set(finger, along[0] * WRIST_COS + out3[0] * s, along[1] * WRIST_COS + out3[1] * s, along[2] * WRIST_COS + out3[2] * s);
  }
  square(palm, finger, palm, along);
  scale(finger, -1, y);
  scale(palm, -sign, x);
  cross(x, y, z);
  return qAxes(x, y, z, out);
}
