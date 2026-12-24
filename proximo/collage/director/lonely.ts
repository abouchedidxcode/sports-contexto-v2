import type { Vector3 } from "three";
import { BOARD_Z, FIGURE_HEIGHT, RIM_HEIGHT, type Shot, type StageFrame } from "../contract";
import { freeHeight, freeWidth } from "../engine/framing";
import { BOARD_SEEN, openness } from "./shots";

/** A picture made the way a page is laid out: somebody close by goes here, the hoop behind them goes there. All places are shares of the free part of the window. */
interface Layout {
  feet: Vector3;
  tall: number;
  /** Where the feet stand, and how much of the height the figure fills. */
  x: number;
  y: number;
  size: number;
  /** Where the hoop hangs: across the picture, and how far down the top of the board is. */
  hoop: number;
  top: number;
  /** Degrees from the upper to the lower edge. 20 is a telescope, 60 a wide angle. */
  open: number;
}

const RADIANS = Math.PI / 180;
const [FLATTEST, STEEPEST] = [2, 45];

/** The camera that puts the feet and the hoop at their places across the picture, for one pitch. Two places give one angle around the court, solved exactly. */
function lookFrom(frame: StageFrame, { feet, tall, x, y, size, hoop, open }: Layout, pitch: number): { shot: Shot; board: number } {
  const [wide, high] = [freeWidth(frame), freeHeight(frame)];
  const reach = high / 2 / Math.tan((open * RADIANS) / 2);
  const depth = (reach * tall) / (size * high);
  /* How far off the middle each of them is, for every unit away from the camera. */
  const near = ((x - 0.5) * wide) / reach;
  const far = ((hoop - 0.5) * wide) / reach;
  const below = ((y - 0.5) * high) / reach;
  const [sinP, cosP] = [Math.sin(pitch * RADIANS), Math.cos(pitch * RADIANS)];
  const along = feet.z - far * cosP * feet.x;
  const across = feet.x + far * cosP * feet.z;
  const turn = (far * (depth - sinP * (RIM_HEIGHT - feet.y)) - near * depth) / Math.hypot(along, across);
  const yaw = Math.atan2(across, along) + Math.asin(Math.max(-1, Math.min(1, turn)));
  const [sinY, cosY] = [Math.sin(yaw), Math.cos(yaw)];
  const target: [number, number, number] = [
    feet.x - near * depth * cosY - below * depth * sinY * sinP, feet.y + below * depth * cosP, feet.z + near * depth * sinY - below * depth * cosY * sinP,
  ];
  const [toX, toY, toZ] = [-target[0], BOARD_SEEN - target[1], BOARD_Z - target[2]];
  const up = -toX * sinY * sinP + toY * cosP - toZ * cosY * sinP;
  const ahead = depth - toX * sinY * cosP - toY * sinP - toZ * cosY * cosP;
  return {
    shot: { target, width: (wide * depth) / reach, height: (high * depth) / reach, pitch, yaw: yaw / RADIANS, lens: (2 * Math.atan(frame.height / 2 / reach)) / RADIANS },
    board: 0.5 - ((up / ahead) * reach) / high,
  };
}

/** The higher the camera, the higher the hoop hangs in the picture, so the right height is found by halving. */
export function layOut(frame: StageFrame, layout: Layout): Shot {
  let [low, high] = [FLATTEST, STEEPEST];
  for (let i = 0; i < 12; i++) {
    const middle = (low + high) / 2;
    if (lookFrom(frame, layout, middle).board > layout.top) low = middle; else high = middle;
  }
  return lookFrom(frame, layout, high).shot;
}

/** Beside the clock and the clues, which hang on the left. A wide window has room to swap the sides, so the camera never has to look past the end of the wall. */
const UPRIGHT = { x: 0.7, hoop: 0.52 };
const WIDE_RIGHT = { x: 0.7, hoop: 0.45 };
const WIDE_LEFT = { x: 0.42, hoop: 0.62 };

/**
 * Somebody landed at half court, and the picture says how far that is: they stand right in front of the camera, twice as big as anybody, with the whole
 * floor between them and the hoop. The board stays where it always hangs, at the top.
 */
export function lonelyShot(frame: StageFrame, feet: Vector3): Shot {
  const places = openness(frame) < 0.5 && frame.height > frame.width ? UPRIGHT : feet.x < 0 ? WIDE_LEFT : WIDE_RIGHT;
  return layOut(frame, { feet, tall: FIGURE_HEIGHT, ...places, y: 0.965, size: 0.62, top: 0.01, open: 38 });
}
