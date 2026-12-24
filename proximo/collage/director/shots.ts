import { Vector3 } from "three";
import type { Zone } from "@/lib/shared/types";
import { BOARD_Z, MYSTERY_Z, RIM_HEIGHT, statureFor, type Angle, type Shot, type StageFrame } from "../contract";
import { clamp01, mix } from "../engine/ease";
import { fitShot, freeHeight, freeWidth, viewFor, type View } from "../engine/framing";
import type { Box } from "./path";

/**
 * Every picture of the game, as plain functions of the window. Measured on the approved pictures: on a phone the rim hangs a ninth of the way
 * down the open part of the window, the strip hides the top of the board, the mystery player fills a quarter of the height with the feet just
 * above the middle, and whoever stands at half court is not much bigger than whoever stands under the hoop.
 */

/** How much of the board has to be seen above the rim, and half its width. The strip at the top may cover the rest. */
export const BOARD_SEEN = RIM_HEIGHT + 0.9;
const BOARD_HALF = 0.95;
/** From the floor to the hair of the tallest player there is, and half the width of a figure with its tag. */
const TALL = statureFor(231);
const PERSON = 0.62;

/** 0 on a phone held upright, 1 on a wide screen or with a phone keyboard open. */
export const openness = (frame: StageFrame): number => clamp01((freeWidth(frame) / freeHeight(frame) - 0.72) / 0.95);

/** The angle everything is composed for. The lens is long, so the court stays flat and graphic like a printed page. */
export function angleFor(frame: StageFrame): Angle {
  const open = openness(frame);
  return { pitch: mix(23, 18.5, open), yaw: 0, lens: mix(19, 23, open) };
}

/** What has to be in the picture. */
export interface CourtView {
  /** Feet of the guess that must be seen, usually the newest. */
  guess: Vector3 | null;
  /** Feet of a guess the player is pointing at, in the list or on the court. */
  focus: Vector3 | null;
  /** Feet of everybody on the court. Nobody is ever cut off by the edge of the window. */
  company: readonly Vector3[];
  /** How far down the court figures are standing, as a z. */
  front: number;
  /** Closest zone reached so far, 0 to 1. Pulls the picture in. */
  nearness: number;
  /** Shot clock pressure, 0 to 1. Leans in a little more. */
  heat: number;
}
const EMPTY_COURT: CourtView = { guess: null, focus: null, company: [], front: 0, nearness: 0, heat: 0 };
/** How much closer the camera gets in a round that is nearly solved, as far as the ones who stand further out let it. */
const CLOSER = 0.42;

const RADIANS = Math.PI / 180;
/** Half the width of the rim with its bracket. */
const RING = 0.36;
const pool: Vector3[] = Array.from({ length: 160 }, () => new Vector3());
const chosen: Vector3[] = [];
const take = (x: number, y: number, z: number): void => { const point = pool[chosen.length]; if (point) chosen.push(point.set(x, y, z)); };
const person = (feet: Vector3): void => { take(feet.x - PERSON, feet.y, feet.z); take(feet.x + PERSON, feet.y + TALL, feet.z); };
const hoop = (): void => { take(-BOARD_HALF, BOARD_SEEN, BOARD_Z); take(BOARD_HALF, BOARD_SEEN, BOARD_Z); };
const around = ({ left, right, low, high, near, far }: Box): void => { for (const z of [near, far]) { take(left, low, z); take(right, low, z); take(left, high, z); take(right, high, z); } };

/** The picture to play in. */
export function courtShot(frame: StageFrame, view: CourtView): Shot {
  const open = openness(frame);
  const angle = angleFor(frame);
  const tight = frame.keyboard ? 1 : view.nearness * CLOSER;
  chosen.length = 0;
  hoop();
  take(0, 0, MYSTERY_Z);
  const near = mix(Math.max(view.front + 0.25, 11.5), Math.max(view.guess ? view.guess.z + 0.4 : 5.2, 6.8), tight) - view.heat * 0.4;
  const side = mix(2.05, 4.6, open) * mix(1, 0.72, tight);
  take(-side, 0, near);
  take(side, 0, near);
  if (view.guess) person(view.guess);
  if (view.focus) person(view.focus);
  if (!frame.keyboard) for (const feet of view.company) person(feet);
  return fitShot(chosen, { pitch: angle.pitch - view.nearness * 1.5 - view.heat * 0.7, yaw: 0, lens: angle.lens }, frame, 0.01);
}

/** The playing picture of an empty court. Everything on the court is composed for this view: use it to choose places, never the camera of the moment. */
export const restShot = (frame: StageFrame): Shot => courtShot(frame, EMPTY_COURT);

/** Hoop, mystery player and one landing, as close as the window allows. */
export function landingShot(frame: StageFrame, feet: Vector3, turn: Partial<Angle>): Shot {
  const base = angleFor(frame);
  chosen.length = 0;
  hoop();
  take(0, 0, MYSTERY_Z);
  person(feet);
  return fitShot(chosen, { pitch: base.pitch + (turn.pitch ?? 0), yaw: turn.yaw ?? 0, lens: base.lens + (turn.lens ?? 0) }, frame, 0.05);
}

/** Close on one figure of this height. `room` is the share of the free window left empty around it. */
export function portraitShot(frame: StageFrame, feet: Vector3, tall: number, angle: Angle, room = 0.12): Shot {
  chosen.length = 0;
  take(feet.x - tall * 0.3, feet.y, feet.z);
  take(feet.x + tall * 0.3, feet.y + tall, feet.z);
  return fitShot(chosen, angle, frame, room);
}

/** The camera never goes lower than a photographer lying on the floor. */
const LOWEST = 0.4;
const view: View = { distance: 0, shiftX: 0, shiftY: 0 };

/** How much of the hoop a picture shows. */
export type Hoop = "none" | "rim" | "board";

/** On a phone there is room left over in the height. Most of it goes to the floor, nobody wants to look at a dark ceiling. */
const HANG = 0.62;

/** A stretch of a finish: bodies and balls, as much of the hoop as the picture asks for, and a share of the window left empty around it. Looks up as steeply as asked, or as the floor allows. */
export function actionShot(frame: StageFrame, boxes: readonly Box[], angle: Angle, seen: Hoop, room: number): Shot {
  chosen.length = 0;
  boxes.forEach(around);
  if (seen !== "none") { take(-RING, RIM_HEIGHT - 0.55, 0); take(RING, RIM_HEIGHT + 0.12, 0); }
  if (seen === "board") hoop();
  let shot = fitShot(chosen, angle, frame, room, HANG);
  for (let i = 0; i < 5; i++) {
    const { distance } = viewFor(shot, frame, view);
    if (shot.pitch >= 0 || shot.target[1] + Math.sin(shot.pitch * RADIANS) * distance >= LOWEST) break;
    const pitch = Math.min(-Math.asin(clamp01((shot.target[1] - LOWEST) / distance)) / RADIANS + 0.2, 0);
    shot = fitShot(chosen, { ...angle, pitch }, frame, room, HANG);
  }
  return shot;
}

/** Paper above the highest hair or hand in the picture that stays. */
const AIR = 0.2;

/** Lowest point of the net and how far it stands out from the hoop, and the steepest anybody looks at a face. */
const NET = { low: 2.45, out: 0.23 } as const;
const STEEPEST = 32;

/** The picture beside the card: the whole player, shoes and all, with air above the hair. Seen from high enough that the net hangs clear of the head of whoever is this tall. */
export function foundShot(frame: StageFrame, boxes: readonly Box[], tall: number): Shot {
  chosen.length = 0;
  for (const box of boxes) around({ ...box, high: box.high + AIR });
  const clear = Math.atan2(tall - NET.low, Math.max((boxes[0]?.near ?? MYSTERY_Z) - NET.out, 0.1)) / RADIANS;
  const pitch = Math.min(Math.max(clear, mix(24, 21, openness(frame))), STEEPEST);
  return fitShot(chosen, { pitch, yaw: 0, lens: angleFor(frame).lens }, frame, 0.05);
}

/** Between two pictures. Angles, sizes and places all move together, so the way between them is a straight, calm line. */
export function mixShot(from: Shot, to: Shot, share: number): Shot {
  return {
    target: [mix(from.target[0], to.target[0], share), mix(from.target[1], to.target[1], share), mix(from.target[2], to.target[2], share)],
    width: mix(from.width, to.width, share), height: mix(from.height, to.height, share), pitch: mix(from.pitch, to.pitch, share),
    yaw: mix(from.yaw, to.yaw, share), lens: mix(from.lens, to.lens, share), roll: mix(from.roll ?? 0, to.roll ?? 0, share),
  };
}

/** The same picture from a little further back (above 1) or closer. */
export const scaleShot = (shot: Shot, scale: number): Shot => ({ ...shot, width: shot.width * scale, height: shot.height * scale });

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

/** Near the rim the camera goes low and close. In between it mostly stays where it is. At half court it has a joke of its own (lonely.ts). */
export const ACCENTS: Record<Zone, Accent> = {
  target: { push: 0.9, yaw: 0, pitch: -7, lens: 0, hold: 1 },
  rim: { push: 0.85, yaw: 7, pitch: -7, lens: 0, hold: 1.05 },
  paint: { push: 0.7, yaw: 5, pitch: -4, lens: 0, hold: 0.75 },
  midrange: { push: 0.45, yaw: 3, pitch: -2, lens: 0, hold: 0.5 },
  three: { push: 0.25, yaw: 2, pitch: -1, lens: 0, hold: 0.4 },
  deep: { push: 0.2, yaw: 1, pitch: -1, lens: 0, hold: 0.4 },
  far: { push: 0.3, yaw: 1, pitch: -1, lens: 0, hold: 0.4 },
};
/** Seconds the joke at half court is held. */
export const LONELY_HOLD = 1;
