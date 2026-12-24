import type { Vector3 } from "three";
import type { Angle, Shot, StageFrame } from "../contract";

/** Where the camera has to stand for a shot, and how far the picture is shifted so the target sits in the free part of the window. */
export interface View {
  distance: number;
  /** Pixels the picture is moved: positive shows more of the right and of the bottom. */
  shiftX: number;
  shiftY: number;
}

const RADIANS = Math.PI / 180;
/** The interface may cover almost everything for a moment. The stage never plans for less than this. */
const SMALLEST_FREE = 120;

export const freeWidth = (frame: StageFrame): number => Math.max(frame.width - frame.left - frame.right, Math.min(SMALLEST_FREE, frame.width));
export const freeHeight = (frame: StageFrame): number => Math.max(frame.height - frame.top - frame.bottom, Math.min(SMALLEST_FREE, frame.height));

/** Pixels per world unit at one unit from the camera. */
const focal = (frame: StageFrame, lens: number): number => frame.height / (2 * Math.tan((lens * RADIANS) / 2));

export function viewFor(shot: Shot, frame: StageFrame, into: View): View {
  const wide = freeWidth(frame);
  const tall = freeHeight(frame);
  const scale = Math.min(wide / Math.max(shot.width, 0.01), tall / Math.max(shot.height, 0.01));
  into.distance = focal(frame, shot.lens) / Math.max(scale, 1e-4);
  into.shiftX = frame.width / 2 - (frame.left + wide / 2);
  into.shiftY = frame.height / 2 - (frame.top + tall / 2);
  return into;
}

/** The axes of a camera looking from this angle: right, up and forward, as nine numbers. */
function axesOf(angle: Angle): readonly [number, number, number, number, number, number, number, number, number] {
  const [pitch, yaw, roll] = [angle.pitch * RADIANS, angle.yaw * RADIANS, (angle.roll ?? 0) * RADIANS];
  const [sinP, cosP, sinY, cosY, sinR, cosR] = [Math.sin(pitch), Math.cos(pitch), Math.sin(yaw), Math.cos(yaw), Math.sin(roll), Math.cos(roll)];
  const [upX, upY, upZ] = [-sinY * sinP, cosP, -cosY * sinP];
  return [cosY * cosR + upX * sinR, upY * sinR, -sinY * cosR + upZ * sinR, upX * cosR - cosY * sinR, upY * cosR, upZ * cosR + sinY * sinR, -sinY * cosP, -sinP, -cosY * cosP];
}

/**
 * The closest camera from this angle that has every point inside the free part of the window. Solved exactly: seen from a fixed direction,
 * the edges of the picture are four planes, and each pair of opposite planes gives the distance at which its two outermost points just touch.
 * `hang` says where room that is left over in the height goes: 0.5 above and below, 1 all of it below.
 */
export function fitShot(points: readonly Vector3[], angle: Angle, frame: StageFrame, margin = 0.04, hang = 0.5): Shot {
  const [rightX, rightY, rightZ, upX, upY, upZ, aheadX, aheadY, aheadZ] = axesOf(angle);
  const reach = focal(frame, angle.lens);
  const edge = Math.min(freeWidth(frame), freeHeight(frame)) * margin;
  const wide = freeWidth(frame) / 2 / reach;
  const tall = freeHeight(frame) / 2 / reach;
  const insideWide = Math.max(wide - edge / reach, wide * 0.2);
  const insideTall = Math.max(tall - edge / reach, tall * 0.2);
  let [right, left, top, bottom, middle] = [-Infinity, Infinity, -Infinity, Infinity, 0];
  for (const point of points) {
    const across = point.x * rightX + point.y * rightY + point.z * rightZ;
    const upward = point.x * upX + point.y * upY + point.z * upZ;
    const ahead = point.x * aheadX + point.y * aheadY + point.z * aheadZ;
    right = Math.max(right, across - ahead * insideWide);
    left = Math.min(left, across + ahead * insideWide);
    top = Math.max(top, upward - ahead * insideTall);
    bottom = Math.min(bottom, upward + ahead * insideTall);
    middle += ahead / points.length;
  }
  if (!Number.isFinite(right)) return { ...angle, target: [0, 1.5, 4], width: 12, height: 12 };
  /* The camera's place along its own axes. It backs off until the wider of the two pairs fits, and is centred on the other. */
  const back = Math.max((right - left) / (2 * insideWide), (top - bottom) / (2 * insideTall));
  const across = (right + left) / 2;
  const upward = (bottom + back * insideTall) * (1 - hang) + (top - back * insideTall) * hang;
  const depth = Math.max(middle + back, 0.5);
  const target: [number, number, number] = [
    across * rightX + upward * upX + (depth - back) * aheadX,
    across * rightY + upward * upY + (depth - back) * aheadY,
    across * rightZ + upward * upZ + (depth - back) * aheadZ,
  ];
  return { ...angle, target, width: wide * 2 * depth, height: tall * 2 * depth };
}
