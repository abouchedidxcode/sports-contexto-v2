import type { Quat, Vec3 } from "../contract";

/** Small vector and quaternion helpers. Everything writes into its last argument, so a pose makes no garbage. */

export type V3 = [number, number, number];
export type Q4 = [number, number, number, number];

export const v3 = (x = 0, y = 0, z = 0): V3 => [x, y, z];
export const q4 = (): Q4 => [0, 0, 0, 1];

export const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;
export const smooth = (share: number): number => { const t = clamp(share, 0, 1); return t * t * (3 - 2 * t); };
export const RAD = Math.PI / 180;

export function set(out: V3, x: number, y: number, z: number): V3 { out[0] = x; out[1] = y; out[2] = z; return out; }
export function copy(from: Vec3, out: V3): V3 { out[0] = from[0]; out[1] = from[1]; out[2] = from[2]; return out; }
export function add(a: Vec3, b: Vec3, out: V3): V3 { return set(out, a[0] + b[0], a[1] + b[1], a[2] + b[2]); }
export function sub(a: Vec3, b: Vec3, out: V3): V3 { return set(out, a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
export function scale(a: Vec3, by: number, out: V3): V3 { return set(out, a[0] * by, a[1] * by, a[2] * by); }
/** a + b * by */
export function reach(a: Vec3, b: Vec3, by: number, out: V3): V3 { return set(out, a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by); }
export function lerp(a: Vec3, b: Vec3, share: number, out: V3): V3 {
  return set(out, a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share, a[2] + (b[2] - a[2]) * share);
}
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const size = (a: Vec3): number => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
export const distance = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export function cross(a: Vec3, b: Vec3, out: V3): V3 {
  return set(out, a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
}
/** Unit length. A vector without length becomes `spare`. */
export function unit(a: Vec3, out: V3, spare: Vec3 = DOWN): V3 {
  const long = size(a);
  return long < 1e-9 ? copy(spare, out) : scale(a, 1 / long, out);
}
export const DOWN: Vec3 = [0, -1, 0];
export const UP: Vec3 = [0, 1, 0];
export const FRONT: Vec3 = [0, 0, 1];

/** The part of `a` that is square to the unit vector `axis`, with unit length. */
export function square(a: Vec3, axis: Vec3, out: V3, spare: Vec3): V3 {
  const along = dot(a, axis);
  set(out, a[0] - axis[0] * along, a[1] - axis[1] * along, a[2] - axis[2] * along);
  if (size(out) > 1e-5) return unit(out, out);
  const other = dot(spare, axis);
  set(out, spare[0] - axis[0] * other, spare[1] - axis[1] * other, spare[2] - axis[2] * other);
  if (size(out) > 1e-5) return unit(out, out);
  return Math.abs(axis[0]) < 0.9 ? unit(set(out, 1 - axis[0] * axis[0], -axis[0] * axis[1], -axis[0] * axis[2]), out) : unit(set(out, -axis[1] * axis[0], 1 - axis[1] * axis[1], -axis[1] * axis[2]), out);
}

export function qCopy(from: Quat, out: Q4): Q4 { out[0] = from[0]; out[1] = from[1]; out[2] = from[2]; out[3] = from[3]; return out; }
export function qMul(a: Quat, b: Quat, out: Q4): Q4 {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  out[0] = aw * bx + ax * bw + ay * bz - az * by;
  out[1] = aw * by - ax * bz + ay * bw + az * bx;
  out[2] = aw * bz + ax * by - ay * bx + az * bw;
  out[3] = aw * bw - ax * bx - ay * by - az * bz;
  return out;
}
export function qRotate(q: Quat, v: Vec3, out: V3): V3 {
  const [x, y, z, w] = q;
  const [vx, vy, vz] = v;
  const tx = 2 * (y * vz - z * vy);
  const ty = 2 * (z * vx - x * vz);
  const tz = 2 * (x * vy - y * vx);
  return set(out, vx + w * tx + y * tz - z * ty, vy + w * ty + z * tx - x * tz, vz + w * tz + x * ty - y * tx);
}
/** Turn by `degrees` around a unit axis. */
export function qAxis(axis: Vec3, degrees: number, out: Q4): Q4 {
  const half = (degrees * RAD) / 2;
  const s = Math.sin(half);
  out[0] = axis[0] * s; out[1] = axis[1] * s; out[2] = axis[2] * s; out[3] = Math.cos(half);
  return out;
}
/** Shortest way round, normalised. Close enough to a true slerp for the small turns between two keys. */
export function qMix(a: Quat, b: Quat, share: number, out: Q4): Q4 {
  const facing = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  const x = a[0] + (b[0] * facing - a[0]) * share;
  const y = a[1] + (b[1] * facing - a[1]) * share;
  const z = a[2] + (b[2] * facing - a[2]) * share;
  const w = a[3] + (b[3] * facing - a[3]) * share;
  const long = Math.sqrt(x * x + y * y + z * z + w * w) || 1;
  out[0] = x / long; out[1] = y / long; out[2] = z / long; out[3] = w / long;
  return out;
}
/** The turn whose x, y and z axes are these unit vectors. */
export function qAxes(x: Vec3, y: Vec3, z: Vec3, out: Q4): Q4 {
  const trace = x[0] + y[1] + z[2];
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    out[3] = 0.25 / s; out[0] = (y[2] - z[1]) * s; out[1] = (z[0] - x[2]) * s; out[2] = (x[1] - y[0]) * s;
  } else if (x[0] > y[1] && x[0] > z[2]) {
    const s = 2 * Math.sqrt(Math.max(1e-12, 1 + x[0] - y[1] - z[2]));
    out[3] = (y[2] - z[1]) / s; out[0] = 0.25 * s; out[1] = (y[0] + x[1]) / s; out[2] = (z[0] + x[2]) / s;
  } else if (y[1] > z[2]) {
    const s = 2 * Math.sqrt(Math.max(1e-12, 1 + y[1] - x[0] - z[2]));
    out[3] = (z[0] - x[2]) / s; out[0] = (y[0] + x[1]) / s; out[1] = 0.25 * s; out[2] = (z[1] + y[2]) / s;
  } else {
    const s = 2 * Math.sqrt(Math.max(1e-12, 1 + z[2] - x[0] - y[1]));
    out[3] = (x[1] - y[0]) / s; out[0] = (z[0] + x[2]) / s; out[1] = (z[1] + y[2]) / s; out[2] = 0.25 * s;
  }
  return out;
}

const spin = q4();
/**
 * A body turn in degrees, authored the way it is seen: first twisted around its own axis (`yaw`, plus brings the front to the right of the
 * picture), then leaned towards the viewer (`lean`), then tilted in the plane of the picture (`side`, plus is to the right).
 */
export function qBody(yaw: number, lean: number, side: number, out: Q4): Q4 {
  qAxis(UP, yaw, out);
  qAxis(RIGHT, lean, spin);
  qMul(spin, out, out);
  qAxis(FRONT, -side, spin);
  return qMul(spin, out, out);
}
const RIGHT: Vec3 = [1, 0, 0];
/** Degrees between two turns. */
export const qAngle = (a: Quat, b: Quat): number => (2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])))) / RAD;
