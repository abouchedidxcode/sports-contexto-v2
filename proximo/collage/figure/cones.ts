import type { Cut, HandShape, Rig, Vec3 } from "../contract";
import { FOOT, girthOf, TOE_HEIGHT } from "../moves/bones";
import { qRotate, v3, type V3 } from "../moves/math";

/** The mannequin's flesh: a list of round cones. Colour parts: 1 skin, 2 jersey, 3 shorts, 4 trim, 5 shoe, 6 sole, 7 sock. */
export const MOST = 64;
export const SKIN = 1, JERSEY = 2, SHORTS = 3, TRIM = 4, SHOE = 5, SOLE = 6, SOCK = 7;

export class Cones {
  /** x, y, z, radius of both ends. */
  readonly from = new Float32Array(MOST * 4);
  readonly to = new Float32Array(MOST * 4);
  /** Colour part, line group. Cones of one group melt together without a line between them. */
  readonly kind = new Float32Array(MOST * 2);
  count = 0;
  clear(): void { this.count = 0; }
  add(a: Vec3, ra: number, b: Vec3, rb: number, part: number, group: number): void {
    if (this.count >= MOST) return;
    const i = this.count++;
    this.from.set([a[0], a[1], a[2], ra], i * 4);
    this.to.set([b[0] + 1e-4, b[1], b[2] + 1e-4, rb], i * 4);
    this.kind.set([part, group], i * 2);
  }
}

/** Hem of the shorts, as a share of the thigh. */
const HEM: Record<Cut, number> = { belted: 0.46, short: 0.36, loose: 0.72, baggy: 0.98, slim: 0.7 };
const [a, b, c, d] = [v3(), v3(), v3(), v3()];
const place = (rig: Rig, joint: keyof Rig["at"], x: number, y: number, z: number, out: V3): V3 => {
  qRotate(rig.turn[joint], [x, y, z], out);
  const at = rig.at[joint];
  out[0] += at[0]; out[1] += at[1]; out[2] += at[2];
  return out;
};

/** How far the fingers curl (degrees at the knuckle and at the middle) and how far they spread. */
const CURL: Record<HandShape, readonly [number, number, number]> = {
  relaxed: [22, 34, 3], open: [4, 6, 13], fist: [88, 100, 0], hold: [16, 26, 11], palm: [20, 24, 12], point: [88, 100, 0], grip: [62, 78, 3], flat: [8, 12, 5],
};

function hand(cones: Cones, rig: Rig, side: "L" | "R"): void {
  const { bones } = rig;
  const joint = side === "L" ? "wristL" : "wristR";
  const palmSide = side === "L" ? -1 : 1;
  const shape = side === "L" ? rig.handL : rig.handR;
  const [knuckle, middle, spread] = CURL[shape];
  const long = bones.hand;
  const group = side === "L" ? 20 : 26;
  const thick = long * 0.105;
  for (const z of [-0.12, 0.13]) cones.add(place(rig, joint, 0, -long * 0.08, z * long * 0.7, a), thick * 1.15, place(rig, joint, 0, -long * 0.5, z * long, b), thick, SKIN, group);
  const lengths = [0.42, 0.5, 0.47, 0.37];
  for (let i = 0; i < 4; i++) {
    const across = (0.21 - i * 0.14) * long;
    const straight = shape === "point" && i === 0;
    const [k, m] = straight ? [0, 0] : [knuckle, middle];
    const fan = ((1.3 - i) * spread * Math.PI) / 180;
    const half = (lengths[i] as number) * long * 0.52;
    const first = (k * Math.PI) / 180;
    const second = ((k + m) * Math.PI) / 180;
    const root: V3 = [0, -long * 0.52, across];
    const bent: V3 = [palmSide * Math.sin(first) * half, root[1] - Math.cos(first) * Math.cos(fan) * half, across + Math.sin(fan) * half];
    const tip: V3 = [bent[0] + palmSide * Math.sin(second) * half, bent[1] - Math.cos(second) * Math.cos(fan) * half, bent[2] + Math.sin(fan) * half * 0.8];
    place(rig, joint, root[0], root[1], root[2], a);
    place(rig, joint, bent[0], bent[1], bent[2], b);
    place(rig, joint, tip[0], tip[1], tip[2], c);
    cones.add(a, long * 0.075, b, long * 0.07, SKIN, group + 1 + i);
    cones.add(b, long * 0.07, c, long * 0.055, SKIN, group + 1 + i);
  }
  const tucked = shape === "fist" || shape === "grip" || shape === "point";
  place(rig, joint, palmSide * long * 0.04, -long * 0.14, long * 0.14, a);
  place(rig, joint, palmSide * long * (tucked ? 0.2 : 0.08), -long * 0.36, long * (tucked ? 0.2 : 0.36), b);
  place(rig, joint, palmSide * long * (tucked ? 0.24 : 0.1), -long * (tucked ? 0.5 : 0.52), long * (tucked ? 0.02 : 0.44), c);
  cones.add(a, long * 0.1, b, long * 0.08, SKIN, group + 5);
  cones.add(b, long * 0.08, c, long * 0.062, SKIN, group + 5);
}

export function flesh(cones: Cones, rig: Rig, cut: Cut): void {
  cones.clear();
  const { bones, at } = rig;
  const g = girthOf(bones);
  cones.add(place(rig, "chest", 0, bones.chest * 0.9, 0, a), g.neck * 1.25, place(rig, "neck", 0, bones.neck * 1.1, 0, b), g.neck, SKIN, 1);
  /* Trunk: two columns from armpit to waist, a yoke across the shoulders and a belly. */
  const wide = g.chestWide;
  for (const side of [-1, 1]) {
    place(rig, "chest", side * (wide - g.chestDeep), bones.chest * 0.5, 0, a);
    place(rig, "hips", side * (g.waistWide - g.waistDeep), bones.waist * 0.9, 0, b);
    cones.add(a, g.chestDeep, b, g.waistDeep, JERSEY, 2);
    place(rig, "chest", side * bones.shoulders * 0.27, bones.chest * 0.84, 0, c);
    cones.add(c, g.shoulder * 0.86, a, g.chestDeep, JERSEY, 2);
    place(rig, "hips", side * (g.hipWide - g.hipDeep), bones.waist * 0.05, 0, d);
    cones.add(b, g.waistDeep * 1.02, d, g.hipDeep, SHORTS, 3);
  }
  cones.add(place(rig, "chest", 0, bones.chest * 0.45, 0, a), g.chestDeep * 1.04, place(rig, "hips", 0, bones.waist * 0.8, 0, b), g.waistDeep * 1.05, JERSEY, 2);
  cones.add(place(rig, "hips", -g.waistWide * 0.72, bones.waist * 0.72, 0, a), g.waistDeep * 0.9, place(rig, "hips", g.waistWide * 0.72, bones.waist * 0.72, 0, b), g.waistDeep * 0.9, TRIM, 3);
  for (const side of ["L", "R"] as const) {
    const [shoulder, elbow, wrist] = side === "L" ? (["shoulderL", "elbowL", "wristL"] as const) : (["shoulderR", "elbowR", "wristR"] as const);
    const [hip, knee, ankle, toe] = side === "L" ? (["hipL", "kneeL", "ankleL", "toeL"] as const) : (["hipR", "kneeR", "ankleR", "toeR"] as const);
    const arm = side === "L" ? 10 : 11;
    cones.add(at[shoulder], g.shoulder, place(rig, shoulder, 0, -bones.upperArm * 0.45, 0, b), g.upperArm, SKIN, arm);
    cones.add(b, g.upperArm, at[elbow], g.forearm * 0.92, SKIN, arm);
    place(rig, elbow, 0, -bones.forearm * 0.3, 0, a);
    cones.add(at[elbow], g.forearm * 0.92, a, g.forearm * 1.08, SKIN, arm);
    cones.add(a, g.forearm * 1.08, at[wrist], g.wrist, SKIN, arm);
    hand(cones, rig, side);
    const leg = side === "L" ? 12 : 14;
    const hem = HEM[cut];
    const flare = cut === "baggy" || cut === "loose" ? 1.3 : 1.12;
    place(rig, hip, 0, -bones.thigh * hem, 0, a);
    cones.add(at[hip], g.thigh * 1.08, a, g.thigh * flare, SHORTS, leg + 20);
    place(rig, hip, 0, -bones.thigh * 0.3, 0, b);
    cones.add(b, g.thigh, at[knee], g.knee, SKIN, leg);
    place(rig, knee, 0, -bones.shin * 0.3, -g.calf * 0.3, c);
    cones.add(at[knee], g.knee, c, g.calf, SKIN, leg);
    cones.add(c, g.calf, place(rig, knee, 0, -bones.shin * 0.72, 0, d), g.ankle * 1.1, SKIN, leg);
    cones.add(d, g.ankle * 1.28, at[ankle], g.ankle * 1.3, SOCK, leg + 1);
    const low = bones.ankle * 0.42;
    place(rig, ankle, 0, -bones.ankle * 0.1, -FOOT.heel * bones.foot * 0.35, a);
    place(rig, ankle, 0, -bones.ankle + low * 0.95, -FOOT.heel * bones.foot + low, b);
    place(rig, ankle, 0, -bones.ankle + low * 1.05, FOOT.ball * bones.foot * 0.9, c);
    place(rig, toe, 0, low * 0.9 - bones.ankle * TOE_HEIGHT, FOOT.toes * bones.foot - low, d);
    cones.add(a, g.ankle * 1.55, c, low * 1.15, SHOE, leg + 30);
    cones.add(b, low * 1.05, a, g.ankle * 1.5, SHOE, leg + 30);
    cones.add(b, low, c, low * 1.16, SOLE, leg + 30);
    cones.add(c, low * 1.16, d, low, SHOE, leg + 30);
  }
}
