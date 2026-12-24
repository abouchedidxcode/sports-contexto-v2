import type { Shot, StageFrame } from "../../contract";
import { viewFor } from "../../engine/framing";

/** A box in window pixels. */
export interface Box { left: number; top: number; right: number; bottom: number }
export interface Seen { x: number; y: number; /** Pixels for one unit of the world at that depth. */ scale: number }

/** What a camera at rest sees, without needing the camera to be there. */
export interface Lens {
  see(x: number, y: number, z: number): Seen;
  /** The part of the window the interface leaves free. */
  readonly free: Box;
  /** Radians above the floor. */
  readonly pitch: number;
}

const RADIANS = Math.PI / 180;

export function lensFor(shot: Shot, frame: StageFrame): Lens {
  const pitch = shot.pitch * RADIANS;
  const yaw = shot.yaw * RADIANS;
  const [sinP, cosP, sinY, cosY] = [Math.sin(pitch), Math.cos(pitch), Math.sin(yaw), Math.cos(yaw)];
  const view = viewFor(shot, frame, { distance: 1, shiftX: 0, shiftY: 0 });
  const focal = frame.height / (2 * Math.tan((shot.lens * RADIANS) / 2));
  const [eyeX, eyeY, eyeZ] = [shot.target[0] + sinY * cosP * view.distance, shot.target[1] + sinP * view.distance, shot.target[2] + cosY * cosP * view.distance];
  return {
    pitch,
    free: { left: frame.left, top: frame.top, right: frame.width - frame.right, bottom: frame.height - frame.bottom },
    see(x, y, z) {
      const [awayX, awayY, awayZ] = [x - eyeX, y - eyeY, z - eyeZ];
      const depth = Math.max(-awayX * sinY * cosP - awayY * sinP - awayZ * cosY * cosP, 0.1);
      const scale = focal / depth;
      return {
        x: frame.width / 2 + (awayX * cosY - awayZ * sinY) * scale - view.shiftX,
        y: frame.height / 2 - (-awayX * sinY * sinP + awayY * cosP - awayZ * cosY * sinP) * scale - view.shiftY,
        scale,
      };
    },
  };
}

export const area = (box: Box): number => Math.max(0, box.right - box.left) * Math.max(0, box.bottom - box.top);

/** Share of `under` that lies behind `over`. */
export function hidden(over: Box, under: Box): number {
  const wide = Math.min(over.right, under.right) - Math.max(over.left, under.left);
  if (wide <= 0) return 0;
  const tall = Math.min(over.bottom, under.bottom) - Math.max(over.top, under.top);
  return tall <= 0 ? 0 : (wide * tall) / Math.max(area(under), 1);
}

/** Share of a box that hangs out of another. */
export const outside = (box: Box, room: Box): number => 1 - hidden(room, box);
