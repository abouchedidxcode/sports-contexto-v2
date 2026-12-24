import { Vector3 } from "three";
import type { Zone } from "@/lib/shared/types";
import { BOARD_Z, MYSTERY_Z, RIM_HEIGHT, type Angle, type CameraRig, type Shot, type StageFrame } from "../contract";
import { clamp01, mix } from "../engine/ease";
import { freeHeight, freeWidth } from "../engine/framing";

/** Top edge of the board and half its width. Under the top strip of a phone a little of the board may hide, as on the approved pictures. */
const BOARD_TOP = RIM_HEIGHT + 0.86;
const BOARD_HALF = 0.95;
const TALL = 2.45;
const PERSON = 0.62;

/** 0 on a phone held upright, 1 on a wide screen or with a phone keyboard open. */
export const openness = (frame: StageFrame): number => clamp01((freeWidth(frame) / freeHeight(frame) - 0.68) / 0.95);

/** The angle everything is composed for: high enough on a phone to lay the court out, lower on a wide screen to see the arena. */
export function angleFor(frame: StageFrame): Angle {
  const open = openness(frame);
  return { pitch: mix(29, 18.5, open), yaw: 0, lens: mix(25, 28, open) };
}

/** What has to be in the picture. */
export interface CourtView {
  /** Feet of the guess that must be seen, usually the newest. */
  guess: Vector3 | null;
  /** Feet of a guess the player is pointing at in the list. */
  focus: Vector3 | null;
  /** How far down the court figures are standing, as a z. */
  front: number;
  /** Closest zone reached so far, 0 to 1. Pulls the picture in. */
  nearness: number;
  /** Shot clock pressure, 0 to 1. Leans in a little more. */
  heat: number;
}

const pool: Vector3[] = Array.from({ length: 16 }, () => new Vector3());
const chosen: Vector3[] = [];
const take = (x: number, y: number, z: number): void => { const point = pool[chosen.length]; if (point) chosen.push(point.set(x, y, z)); };
const person = (feet: Vector3): void => { take(feet.x - PERSON, feet.y, feet.z); take(feet.x + PERSON, feet.y + TALL, feet.z); };
const hoop = (): void => { take(-BOARD_HALF, BOARD_TOP, BOARD_Z); take(BOARD_HALF, BOARD_TOP, BOARD_Z); };

/** The picture to play in. */
export function courtShot(rig: CameraRig, frame: StageFrame, view: CourtView): Shot {
  const open = openness(frame);
  const angle = angleFor(frame);
  const tight = frame.keyboard ? 1 : view.nearness * 0.8;
  chosen.length = 0;
  hoop();
  take(0, 0, MYSTERY_Z);
  const near = mix(Math.max(view.front, 11.6), Math.max(view.guess ? view.guess.z + 0.5 : 5.4, 7.2), tight) - view.heat * 0.5;
  const side = mix(2.15, 4.2, open) * mix(1, 0.72, tight);
  take(-side, 0, near);
  take(side, 0, near);
  if (view.guess) person(view.guess);
  if (view.focus) person(view.focus);
  return rig.fit(chosen, { pitch: angle.pitch - view.nearness * 2 - view.heat, yaw: view.focus ? -view.focus.x * 0.9 : 0, lens: angle.lens }, 0.035);
}

/** Hoop, mystery player and one landing, as close as the window allows. */
export function landingShot(rig: CameraRig, frame: StageFrame, feet: Vector3, angle: Partial<Angle>): Shot {
  const base = angleFor(frame);
  chosen.length = 0;
  hoop();
  take(0, 0, MYSTERY_Z);
  person(feet);
  return rig.fit(chosen, { pitch: base.pitch + (angle.pitch ?? 0), yaw: angle.yaw ?? 0, lens: base.lens + (angle.lens ?? 0) }, 0.05);
}

/** Close on one figure of this height. `room` is the share of the free window left empty around it. */
export function portraitShot(rig: CameraRig, feet: Vector3, tall: number, angle: Angle, room = 0.12): Shot {
  chosen.length = 0;
  take(feet.x - tall * 0.3, feet.y, feet.z);
  take(feet.x + tall * 0.3, feet.y + tall, feet.z);
  return rig.fit(chosen, angle, room);
}

/** A figure and the hoop together, for the finish: from under the board to the top of whoever is flying. */
export function finishShot(rig: CameraRig, feet: Vector3, tall: number, angle: Angle, room = 0.06): Shot {
  chosen.length = 0;
  hoop();
  take(-0.5, RIM_HEIGHT - 0.7, 0);
  take(feet.x - 0.7, feet.y, feet.z);
  take(feet.x + 0.7, feet.y + tall, feet.z);
  return rig.fit(chosen, angle, room);
}

/** Between two pictures. Angles, sizes and places all move together, so the way between them is a straight, calm line. */
export function mixShot(from: Shot, to: Shot, share: number): Shot {
  return {
    target: [mix(from.target[0], to.target[0], share), mix(from.target[1], to.target[1], share), mix(from.target[2], to.target[2], share)],
    width: mix(from.width, to.width, share), height: mix(from.height, to.height, share), pitch: mix(from.pitch, to.pitch, share),
    yaw: mix(from.yaw, to.yaw, share), lens: mix(from.lens, to.lens, share),
  };
}

/** What the camera does for a landing in each zone. `push` blends from the playing picture (0) to the close one (1). */
export interface Accent {
  push: number;
  /** Degrees, toward the side where it lands. */
  yaw: number;
  pitch: number;
  lens: number;
  /** Seconds of stage time after the slap before the camera goes home. */
  hold: number;
}

/**
 * Far away the lens goes wide while the figure keeps its size, so the hoop seems to run away from the poor man at half court. Near the rim
 * it does the opposite: low, long and close.
 */
export const ACCENTS: Record<Zone, Accent> = {
  target: { push: 1, yaw: 0, pitch: -8, lens: 0, hold: 1 },
  rim: { push: 1, yaw: 7, pitch: -8, lens: -1, hold: 1.05 },
  paint: { push: 0.85, yaw: 5, pitch: -5, lens: -1, hold: 0.75 },
  midrange: { push: 0.6, yaw: 4, pitch: -2, lens: 0, hold: 0.55 },
  three: { push: 0.4, yaw: 3, pitch: -1, lens: 0, hold: 0.45 },
  deep: { push: 0.35, yaw: 2, pitch: -2, lens: 4, hold: 0.45 },
  far: { push: 1, yaw: 2, pitch: -7, lens: 11, hold: 0.95 },
};
