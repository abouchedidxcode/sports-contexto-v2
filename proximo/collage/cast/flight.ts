import { Quaternion, Vector3, type Object3D } from "three";
import type { Zone } from "@/lib/shared/types";
import type { CameraRig } from "../contract";
import { clamp01, hang } from "../engine/ease";
import { freeHeight } from "../engine/framing";

/** How a cut-out sails to its place. The far end is a short, clumsy hop. Close to the rim it is a high ball that hangs and then drops. */
export interface Sail {
  /** Height of the bow above the straight line, in units. */
  bow: number;
  /** Turns head over heels. Each one shows the cardboard back once. */
  turns: number;
  /** 0 is an even throw, towards 1 it hangs near the top and comes down hard. */
  hang: number;
}

export const SAILS: Record<Zone, Sail> = {
  target: { bow: 1.1, turns: 1, hang: 0.3 },
  rim: { bow: 4.4, turns: 1, hang: 0.6 },
  paint: { bow: 3.1, turns: 1, hang: 0.45 },
  midrange: { bow: 2.3, turns: 1, hang: 0.25 },
  three: { bow: 1.8, turns: 1, hang: 0.1 },
  deep: { bow: 1.4, turns: 1, hang: 0 },
  far: { bow: 2.4, turns: 2, hang: 0 },
};

export interface Route {
  /** Feet of the cut-out when it is let go, and which way it faces. */
  from: Vector3;
  fromTurn: Quaternion;
  to: Vector3;
  /** Half the height of the cut-out: it tumbles around its middle, not around its feet. */
  half: number;
  sail: Sail;
  /** Lean at the moment of contact, radians, backwards is positive. */
  lean: number;
  /** A small roll to one side on the way, -1 to 1. */
  roll: number;
}

const sideways = new Vector3(1, 0, 0);
const ahead = new Vector3(0, 0, 1);
const extra = new Quaternion();
const upright = new Quaternion();
const middle = new Vector3();
const offset = new Vector3();
/** The tumbling is over before the feet touch, so the cut-out opens up like a cat. */
const OPEN = 0.86;

/** Moments of a flight that are looked at, and the least it rises whatever the picture is. */
const LOOKS = [0.3, 0.45, 0.6, 0.75] as const;
const LOWEST = 0.7;
/** The middle of the cut-out stays this far below the upper edge, as a share of the free window. */
const HEADROOM = 0.1;

/** How high a throw may go so that nobody leaves the picture. A picture close to the rim has little sky above it. */
export function skyFor(rig: CameraRig, from: Vector3, to: Vector3, half: number, wish: number): number {
  const { frame, camera } = rig;
  const top = frame.top + freeHeight(frame) * HEADROOM;
  const focal = frame.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
  let bow = wish;
  for (const way of LOOKS) {
    middle.lerpVectors(from, to, way).y += half;
    const { y, depth } = rig.screenOf(middle);
    bow = Math.min(bow, ((y - top) * depth) / focal / (4 * way * (1 - way)));
  }
  return Math.max(bow, LOWEST);
}

/** Puts the cut-out where it is at this share of its flight. */
export function sailTo(object: Object3D, route: Route, share: number): void {
  const { from, to, half, sail } = route;
  const way = hang(sail.hang)(clamp01(share));
  const turned = clamp01(way / OPEN);
  offset.set(0, half, 0).applyQuaternion(route.fromTurn);
  middle.copy(from).add(offset).multiplyScalar(1 - way);
  offset.copy(to);
  offset.y += half;
  middle.addScaledVector(offset, way);
  middle.y += sail.bow * 4 * way * (1 - way);
  upright.setFromAxisAngle(sideways, -route.lean);
  object.quaternion.slerpQuaternions(route.fromTurn, upright, turned);
  object.quaternion.multiply(extra.setFromAxisAngle(sideways, -Math.PI * 2 * sail.turns * turned));
  object.quaternion.multiply(extra.setFromAxisAngle(ahead, route.roll * Math.sin(turned * Math.PI) * 0.55));
  object.position.set(0, -half, 0).applyQuaternion(object.quaternion).add(middle);
}
