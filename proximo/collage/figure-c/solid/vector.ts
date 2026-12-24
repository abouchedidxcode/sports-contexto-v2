import type { Quat, Vec3 } from "../../contract";

/** Small vector helpers. A pose needs a few hundred of these, so plain arrays are fine. */
export type V3 = [number, number, number];

export const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;
export const smooth = (low: number, high: number, value: number): number => {
  const share = clamp((value - low) / (high - low), 0, 1);
  return share * share * (3 - 2 * share);
};
export const add = (a: Vec3, b: Vec3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, by: number): V3 => [a[0] * by, a[1] * by, a[2] * by];
/** a + b * by */
export const reach = (a: Vec3, b: Vec3, by: number): V3 => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
export const lerp = (a: Vec3, b: Vec3, share: number): V3 => [mix(a[0], b[0], share), mix(a[1], b[1], share), mix(a[2], b[2], share)];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const size = (a: Vec3): number => Math.sqrt(dot(a, a));
export const cross = (a: Vec3, b: Vec3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: Vec3, spare: Vec3 = [0, -1, 0]): V3 => {
  const long = size(a);
  return long < 1e-7 ? [spare[0], spare[1], spare[2]] : scale(a, 1 / long);
};
/** The part of `a` square to the unit vector `axis`, unit length. */
export const square = (a: Vec3, axis: Vec3, spare: Vec3 = [0, 0, 1]): V3 => {
  const flat = reach(a, axis, -dot(a, axis));
  if (size(flat) > 1e-4) return unit(flat);
  const other = reach(spare, axis, -dot(spare, axis));
  return size(other) > 1e-4 ? unit(other) : unit(cross(axis, [0.3, 0.8, 0.5]));
};
export const rotate = (turn: Quat, v: Vec3): V3 => {
  const [x, y, z, w] = turn;
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
/** Turn `v` around the unit `axis` by `angle` radians. */
export const spin = (v: Vec3, axis: Vec3, angle: number): V3 => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const side = cross(axis, v);
  const along = dot(axis, v) * (1 - cos);
  return [v[0] * cos + side[0] * sin + axis[0] * along, v[1] * cos + side[1] * sin + axis[1] * along, v[2] * cos + side[2] * sin + axis[2] * along];
};

/** A place with three directions. `x` may be mirrored, so that it always points away from the middle of the body. */
export interface Frame { at: V3; x: V3; y: V3; z: V3 }
export const frame = (at: Vec3, turn: Quat, mirror: 1 | -1 = 1): Frame => ({
  at: [at[0], at[1], at[2]], x: rotate(turn, [mirror, 0, 0]), y: rotate(turn, [0, 1, 0]), z: rotate(turn, [0, 0, 1]),
});
/** The same place turned the shortest way that brings one direction to another, and put down at `at`. */
export const steer = (base: Frame, from: Vec3, to: Vec3, at: Vec3): Frame => {
  const [one, two] = [unit(from), unit(to)];
  const axis = cross(one, two);
  const share = 1 / Math.max(1e-3, 1 + dot(one, two));
  const turned = (v: V3): V3 => { const side = cross(axis, v); return reach(add(v, side), cross(axis, side), share); };
  return { at: [at[0], at[1], at[2]], x: turned(base.x), y: turned(base.y), z: turned(base.z) };
};
export const point = (base: Frame, x: number, y: number, z: number): V3 => [
  base.at[0] + base.x[0] * x + base.y[0] * y + base.z[0] * z,
  base.at[1] + base.x[1] * x + base.y[1] * y + base.z[1] * z,
  base.at[2] + base.x[2] * x + base.y[2] * y + base.z[2] * z,
];
export const direction = (base: Frame, x: number, y: number, z: number): V3 => unit([
  base.x[0] * x + base.y[0] * y + base.z[0] * z, base.x[1] * x + base.y[1] * y + base.z[1] * z, base.x[2] * x + base.y[2] * y + base.z[2] * z,
]);
