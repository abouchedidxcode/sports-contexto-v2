import type { Rig } from "../../contract";
import { BALL_RADIUS } from "../../moves/bones";
import type { HandBones } from "../body/hand";
import type { Skeleton } from "../body/skeleton";
import type { Hem } from "../dress/cloth";
import { thighRadius, waistband } from "../dress/cloth";
import type { Outfit } from "../dress/outfit";

/** From figure space to the picture plane, the same sums the graphics card does. */
export interface Lens { near: number; eye: number; tilt: number }
export const LENS: Lens = { near: 1 / 7, eye: 1.1, tilt: 0.12 };
export const lensX = (x: number, z: number): number => x / (1 - z * LENS.near);
export const lensY = (y: number, z: number): number => LENS.eye + (y - LENS.eye) / (1 - z * LENS.near) - z * LENS.tilt;

const LIMIT = 96;

/** The body as a handful of tapered sticks on the picture plane. Close enough to know where the scissors go, without asking the graphics card. */
export class Sticks {
  /** ax, ay, radius, bx, by, radius */
  readonly data = new Float64Array(LIMIT * 6);
  count = 0;

  private add(ax: number, ay: number, az: number, ar: number, bx: number, by: number, bz: number, br: number): void {
    if (this.count >= LIMIT) return;
    const at = this.count++ * 6; const d = this.data;
    d[at] = lensX(ax, az); d[at + 1] = lensY(ay, az); d[at + 2] = ar / (1 - az * LENS.near);
    d[at + 3] = lensX(bx, bz); d[at + 4] = lensY(by, bz); d[at + 5] = br / (1 - bz * LENS.near);
  }

  pose(skeleton: Skeleton, rig: Rig, hems: readonly [Hem, Hem], hands: readonly [HandBones, HandBones], outfit: Outfit, shoe: { tall: number; wide: number }, ball: Rig["ball"]): void {
    this.count = 0;
    const { hips, waist, chest, neck, head, build } = skeleton; const { bones } = rig;
    const u = build.muscle; const wide = bones.shoulders / 2;
    const p = (frame: typeof hips, x: number, y: number, z: number): [number, number, number] => [frame.point(0, x, y, z), frame.point(1, x, y, z), frame.point(2, x, y, z)];
    const join = (a: readonly [number, number, number], ar: number, b: readonly [number, number, number], br: number): void => this.add(a[0], a[1], a[2], ar, b[0], b[1], b[2], br);
    join(p(neck, 0, -0.02, 0), 0.066 * u, p(head, 0, 0.06 * bones.neck, 0), 0.066 * u);
    const top = waistband(rig);
    for (const s of [1, -1]) {
      join(p(chest, s * wide * 0.36, 0.3 * bones.chest, 0), 0.088 * u, p(chest, s * wide * 0.4, 0.66 * bones.chest, 0), 0.075 * u);
      join(p(hips, s * 0.055 * u, top, 0), 0.082 * u + outfit.jersey.blouse * u, p(chest, s * wide * 0.36, 0.3 * bones.chest, 0), 0.088 * u);
      join(p(hips, s * 0.05 * u, top, 0), 0.08 * u, p(hips, s * bones.hips * 0.36, 0, 0), 0.094 * u);
    }
    join(p(waist, -0.02, 0, 0), 0.1 * u, p(waist, 0.02, 0, 0), 0.1 * u);
    const leg = thighRadius(skeleton);
    [skeleton.left, skeleton.right].forEach((limb, at) => {
      const { shoulder, elbow, wrist, hip, knee, ankle, toe } = limb; const end = hems[at] as Hem;
      join(p(chest, limb.side * 0.03 * u, 1.05 * bones.chest, 0), 0.05 * u, p(shoulder, -0.01 * u, 0, 0), 0.064 * u);
      join(p(shoulder, 0.004 * u, -0.01 * u, 0), 0.066 * u, p(shoulder, 0.004 * u, -0.45 * bones.upperArm, 0), 0.058 * u);
      join(p(shoulder, 0, -0.45 * bones.upperArm, 0), 0.058 * u, p(elbow, 0, 0, 0), 0.045 * u);
      join(p(elbow, 0, -0.02 * u, 0), 0.05 * u, p(wrist, 0, 0, 0), 0.034 * u);
      const h = bones.hand;
      join(p(wrist, 0, -0.1 * h, 0), 0.13 * h, p(wrist, 0, -0.4 * h, 0.02 * h), 0.2 * h);
      const { points } = hands[at] as HandBones;
      for (let finger = 0; finger < 5; finger++) {
        for (let bone = 0; bone < 3; bone++) {
          const i = (finger * 4 + bone) * 3;
          this.add(points[i] as number, points[i + 1] as number, points[i + 2] as number, 0.052 * h, points[i + 3] as number, points[i + 4] as number, points[i + 5] as number, 0.046 * h);
        }
      }
      join(p(hip, 0, 0, 0), leg * 1.08, p(knee, 0, 0, 0), 0.066 * u);
      const at3: [number, number, number] = [end.at[0] as number, end.at[1] as number, end.at[2] as number];
      const bendAt: [number, number, number] = [end.knee[0] as number, end.knee[1] as number, end.knee[2] as number];
      if (end.over) { join(p(hip, 0, 0, 0), leg * 1.1, bendAt, end.radius * 0.95); join(bendAt, end.radius * 0.95, at3, end.radius); } else join(p(hip, 0, 0, 0), leg * 1.1, at3, end.radius);
      join(p(knee, 0, 0, 0), 0.066 * u, p(knee, 0, -0.35 * bones.shin, -0.012 * u), 0.062 * u);
      join(p(knee, 0, -0.35 * bones.shin, -0.012 * u), 0.062 * u, p(ankle, 0, 0, 0), 0.045 * u);
      const f = bones.foot;
      join(p(ankle, 0, shoe.tall * f, -0.02 * f), 0.13 * f, p(ankle, 0, -bones.ankle * 0.62, -0.12 * f), 0.13 * f);
      join(p(ankle, 0, -bones.ankle * 0.4, 0), 0.14 * f, p(toe, 0, 0, 0), shoe.wide * f);
      join(p(toe, 0, 0, 0), shoe.wide * f, p(toe, 0, -0.01 * f, 0.18 * f), shoe.wide * 0.86 * f);
    });
    if (ball) { const [x, y, z] = ball.at; this.add(x, y, z, BALL_RADIUS, x, y, z, BALL_RADIUS); }
  }

  /** Cream enough to hide the paper ball the cast lays behind the card. It is placed without our lens, so it sits a few centimetres off. */
  cover({ at: [x, y] }: NonNullable<Rig["ball"]>): void { this.add(x, y, 0, BALL_RADIUS * 0.94, x, y, 0, BALL_RADIUS * 0.94); }

  /** Left, bottom, right, top of everything. */
  bounds(into: Float64Array): void {
    into[0] = Infinity; into[1] = Infinity; into[2] = -Infinity; into[3] = -Infinity;
    for (let i = 0; i < this.count * 6; i += 3) {
      const x = this.data[i] as number; const y = this.data[i + 1] as number; const r = this.data[i + 2] as number;
      into[0] = Math.min(into[0] as number, x - r); into[1] = Math.min(into[1] as number, y - r);
      into[2] = Math.max(into[2] as number, x + r); into[3] = Math.max(into[3] as number, y + r);
    }
  }
}
