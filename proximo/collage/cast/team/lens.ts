import type { Shot, StageFrame, Vec3 } from "../../contract";
import { viewFor, type View } from "../../engine/framing";

const RADIANS = Math.PI / 180;

/** A flat sheet across the picture that may lean back: every point with `up * y + front * z = at`. */
export interface Plane { up: number; front: number; at: number }

/** The camera of a picture that is only planned: what will be where in the window once it gets there. */
export interface Lens {
  /** Window pixels, and how far from the camera. */
  see(x: number, y: number, z: number): readonly [x: number, y: number, depth: number];
  /** Pixels one metre fills at this distance. */
  scaleAt(depth: number): number;
  /** The place on a plane that is seen at this pixel. */
  meet(px: number, py: number, plane: Plane): Vec3;
  /** Metres to the right and up in the picture, as a way on the court. */
  readonly right: Vec3;
  readonly up: Vec3;
}

export function lensOf(shot: Shot, frame: StageFrame): Lens {
  const view: View = viewFor(shot, frame, { distance: 0, shiftX: 0, shiftY: 0 });
  const [pitch, yaw] = [shot.pitch * RADIANS, shot.yaw * RADIANS];
  const [sinP, cosP, sinY, cosY] = [Math.sin(pitch), Math.cos(pitch), Math.sin(yaw), Math.cos(yaw)];
  const right: Vec3 = [cosY, 0, -sinY];
  const up: Vec3 = [-sinY * sinP, cosP, -cosY * sinP];
  const ahead: Vec3 = [-sinY * cosP, -sinP, -cosY * cosP];
  const eye: Vec3 = [shot.target[0] - ahead[0] * view.distance, shot.target[1] - ahead[1] * view.distance, shot.target[2] - ahead[2] * view.distance];
  const focal = frame.height / (2 * Math.tan((shot.lens * RADIANS) / 2));
  const [middleX, middleY] = [frame.width / 2 - view.shiftX, frame.height / 2 - view.shiftY];
  const along = (way: Vec3, x: number, y: number, z: number): number => way[0] * x + way[1] * y + way[2] * z;
  return {
    right, up,
    scaleAt: (depth) => focal / Math.max(depth, 0.01),
    see(x, y, z) {
      const [dx, dy, dz] = [x - eye[0], y - eye[1], z - eye[2]];
      const depth = Math.max(along(ahead, dx, dy, dz), 0.01);
      return [middleX + (focal * along(right, dx, dy, dz)) / depth, middleY - (focal * along(up, dx, dy, dz)) / depth, depth];
    },
    meet(px, py, { up: tall, front, at }) {
      const [across, above] = [(px - middleX) / focal, (middleY - py) / focal];
      const way: Vec3 = [ahead[0] + right[0] * across + up[0] * above, ahead[1] + right[1] * across + up[1] * above, ahead[2] + right[2] * across + up[2] * above];
      const reach = (at - tall * eye[1] - front * eye[2]) / (tall * way[1] + front * way[2]);
      return [eye[0] + way[0] * reach, eye[1] + way[1] * reach, eye[2] + way[2] * reach];
    },
  };
}
