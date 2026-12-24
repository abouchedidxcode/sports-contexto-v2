import type { Rig } from "../../contract";
import { armFlesh, shoulderFlesh } from "./arm";
import type { Flesh } from "./flesh";
import { fingerFlesh, HandBones, palmFlesh } from "./hand";
import { shinFlesh, thighFlesh } from "./leg";
import { Path } from "./path";
import type { Plan } from "./plan";
import { range, type Rings } from "./rings";
import type { Limb, Skeleton } from "./skeleton";
import { trunkFlesh } from "./trunk";
import { waistband } from "../dress/cloth";
import { BARE, type Outfit, type Worn } from "../dress/outfit";

/** Where each group of muscles starts and ends in the list. */
interface Marks { shoulder: number; arm: number; fore: number; cuff: number; palm: number; fingers: number; end: number; thigh: number; shin: number; legEnd: number }
const marks = (): Marks => ({ shoulder: 0, arm: 0, fore: 0, cuff: 0, palm: 0, fingers: 0, end: 0, thigh: 0, shin: 0, legEnd: 0 });

/** Bends of the finger tubes gather towards the tip, where the shape changes fastest. */
const toTip = (share: number): number => 1 - (1 - share) ** 1.35;

const smooth = (from: number, to: number, value: number): number => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t); };
/** The clothes are measured on a man of ordinary build. */
export const CLOTH_UNIT = 1.3;

/** The naked body in one pose: muscles first, then the rings the skin is spun on. */
export class Skin {
  private readonly path = new Path();
  readonly hands = [new HandBones(), new HandBones()] as const;
  readonly marks = [marks(), marks()] as const;
  trunkEnd = 0;

  flesh(flesh: Flesh, skeleton: Skeleton, rig: Rig): void {
    const { bones } = rig;
    trunkFlesh(flesh, skeleton);
    this.trunkEnd = flesh.count;
    for (const at of [0, 1] as const) {
      const limb = at === 0 ? skeleton.left : skeleton.right;
      const mark = this.marks[at];
      mark.shoulder = flesh.count;
      shoulderFlesh(flesh, skeleton, limb);
      mark.arm = flesh.count;
      armFlesh(flesh, bones, skeleton.build, limb);
      mark.fore = mark.arm + 7;
      mark.palm = flesh.count;
      mark.cuff = mark.palm - 3;
      palmFlesh(flesh, limb.wrist, bones.hand);
      mark.fingers = flesh.count;
      fingerFlesh(flesh, limb.wrist, bones.hand, at === 0 ? rig.handL : rig.handR, this.hands[at]);
      mark.end = flesh.count;
    }
    for (const at of [0, 1] as const) {
      const limb = at === 0 ? skeleton.left : skeleton.right;
      const mark = this.marks[at];
      mark.thigh = flesh.count;
      thighFlesh(flesh, skeleton, limb);
      mark.shin = flesh.count;
      shinFlesh(flesh, bones, skeleton.build, limb);
      mark.legEnd = flesh.count;
    }
  }

  rings(rings: Rings, plan: Plan, skeleton: Skeleton, rig: Rig, outfit: Outfit | null = null, worn: Worn = BARE): void {
    for (const at of [0, 1] as const) {
      const limb = at === 0 ? skeleton.left : skeleton.right;
      this.arm(rings, plan, skeleton, rig, limb, at, worn);
      this.hand(rings, plan, skeleton, rig, limb, at);
      this.leg(rings, plan, skeleton, rig, limb, at, outfit, worn);
    }
    this.trunk(rings, plan, skeleton, rig, outfit);
  }

  private arm(rings: Rings, plan: Plan, skeleton: Skeleton, rig: Rig, limb: Limb, at: 0 | 1, worn: Worn): void {
    const { path } = this; const { build, chest } = skeleton;
    const mark = this.marks[at]; const tube = plan.arms[at];
    const u = build.muscle; const s = limb.side;
    const { shoulder, elbow, wrist } = limb;
    const jx = chest.local(0, shoulder.at[0] as number, shoulder.at[1] as number, shoulder.at[2] as number);
    const jy = chest.local(1, shoulder.at[0] as number, shoulder.at[1] as number, shoulder.at[2] as number);
    path.begin()
      .to(chest.point(0, jx - s * 0.12 * u, jy - 0.012 * u, 0), chest.point(1, jx - s * 0.12 * u, jy - 0.012 * u, 0), chest.point(2, jx - s * 0.12 * u, jy - 0.012 * u, 0))
      .to(shoulder.at[0] as number, shoulder.at[1] as number, shoulder.at[2] as number, 0.055 * u)
      .to(elbow.at[0] as number, elbow.at[1] as number, elbow.at[2] as number, 0.045 * u)
      .to(wrist.at[0] as number, wrist.at[1] as number, wrist.at[2] as number, 0.02 * u)
      .to(wrist.point(0, 0, -0.1 * rig.bones.hand, 0), wrist.point(1, 0, -0.1 * rig.bones.hand, 0), wrist.point(2, 0, -0.1 * rig.bones.hand, 0));
    const elbowAt = path.joint(2); const shoulderAt = path.joint(1);
    const shared = range(0, this.trunkEnd);
    const upperOwn = range(mark.shoulder, mark.palm); const lowerOwn = range(mark.arm, mark.fingers);
    /* Rays stay short around the elbow, so none runs along the other half of a folded arm. */
    const stout = 1 + Math.max(0, build.heavy) * 0.25; const deep = 0.2 * u; const shallow = 0.1 * u * stout; const joint = (0.1 - 0.026 * Math.min(1, Math.max(0, (limb.bentArm - 0.25) / 0.3))) * u * stout;
    const unit = u / CLOTH_UNIT; const wristAt = path.joint(3);
    const wrap = (distance: number): number => {
      const up = (wristAt - distance) / unit; const bend = (distance - elbowAt) / unit;
      const band = worn.bands ? 0.0085 * (1 - smooth(0.019, 0.031, Math.abs(up - 0.046))) : 0;
      const sleeve = worn.sleeve === at + 1 && up > 0.012 && bend > -0.17 ? 0.0026 : 0;
      const shirt = worn.shirt && bend < -0.12 ? 0.012 : 0;
      return Math.max(band, sleeve, shirt) * unit;
    };
    path.thread(rings, tube.first, tube.rings, 0, path.length, limb.shoulder.way(0, 0, 0, 1), limb.shoulder.way(1, 0, 0, 1), limb.shoulder.way(2, 0, 0, 1),
      (distance) => {
        const near = Math.abs(distance - elbowAt) < 0.085 * u ? joint : shallow;
        return distance < elbowAt * 0.75 ? [distance < shoulderAt + 0.06 * u ? deep : near, upperOwn, shared, wrap(distance)] : [near, lowerOwn, 0, wrap(distance)];
      });
    for (let i = 0; i < tube.rings; i++) { const distance = (path.length * i) / (tube.rings - 1); rings.note(tube.first + i, distance - elbowAt, wristAt - distance); }
  }

  private hand(rings: Rings, plan: Plan, skeleton: Skeleton, rig: Rig, limb: Limb, at: 0 | 1): void {
    const { path } = this; const mark = this.marks[at]; const size = rig.bones.hand; const { wrist } = limb;
    const palm = plan.palms[at];
    const px = -0.006 * size;
    path.begin()
      .to(wrist.point(0, px, 0.02 * size, 0.004 * size), wrist.point(1, px, 0.02 * size, 0.004 * size), wrist.point(2, px, 0.02 * size, 0.004 * size))
      .to(wrist.point(0, px, -0.55 * size, 0.004 * size), wrist.point(1, px, -0.55 * size, 0.004 * size), wrist.point(2, px, -0.55 * size, 0.004 * size));
    const early = range(mark.cuff, mark.fingers); const late = range(mark.palm, mark.end);
    path.thread(rings, palm.first, palm.rings, 0, path.length, wrist.way(0, 0, 0, 1), wrist.way(1, 0, 0, 1), wrist.way(2, 0, 0, 1),
      (distance) => [0.26 * size, distance < 0.2 * size ? early : late, 0, 0]);
    const { points } = this.hands[at];
    const palmRange = range(mark.palm, mark.fingers);
    for (let finger = 0; finger < 5; finger++) {
      const tube = (plan.fingers[at] as Plan["fingers"][number])[finger] as Plan["fingers"][number][number];
      const from = finger * 12;
      const at3 = (joint: number, axis: number): number => points[from + joint * 3 + axis] as number;
      const tipX = at3(3, 0) - at3(2, 0); const tipY = at3(3, 1) - at3(2, 1); const tipZ = at3(3, 2) - at3(2, 2);
      const long = Math.hypot(tipX, tipY, tipZ) || 1;
      const over = (0.0245 * size) / long;
      const deep = 0.16 * size;
      path.begin()
        .to(at3(0, 0) + wrist.way(0, 0, deep, 0), at3(0, 1) + wrist.way(1, 0, deep, 0), at3(0, 2) + wrist.way(2, 0, deep, 0))
        .to(at3(0, 0), at3(0, 1), at3(0, 2), 0.04 * size)
        .to(at3(1, 0), at3(1, 1), at3(1, 2), 0.028 * size)
        .to(at3(2, 0), at3(2, 1), at3(2, 2), 0.024 * size)
        .to(at3(3, 0) + tipX * over, at3(3, 1) + tipY * over, at3(3, 2) + tipZ * over);
      const own = range(mark.fingers + finger * 3, mark.fingers + finger * 3 + 3);
      path.thread(rings, tube.first, tube.rings, 0, path.length, wrist.way(0, 1, 0, 0), wrist.way(1, 1, 0, 0), wrist.way(2, 1, 0, 0), (distance) => [0.08 * size, own, distance < 0.3 * size ? palmRange : 0, 0], toTip);
      /* Where the two upper joints are, for the lines across them. */
      const second = path.joint(2); const third = path.joint(3);
      for (let i = 0; i < tube.rings; i++) { const distance = path.length * toTip(i / (tube.rings - 1)); rings.note(tube.first + i, distance - second, distance - third); }
      this.hide(rings, tube.first, tube.rings, skeleton);
    }
  }

  /** A finger that dives into the cloth of the hips from behind must not come out in front. Seen from above the shorts are two circles and what lies between. */
  private hide(rings: Rings, first: number, amount: number, skeleton: Skeleton): void {
    const { hips, build, rig } = skeleton; const u = build.muscle; const top = waistband(rig); let sunk = false;
    for (let i = first; i < first + amount; i++) {
      const x = rings.middle(i, 0); const y = rings.middle(i, 1); const z = rings.middle(i, 2);
      const up = hips.local(1, x, y, z);
      /* Above the waistband the body gets narrow. */
      const middle = rig.bones.hips * 0.35 * Math.min(1, Math.max(0.3, 1 + (top - up) / (0.04 * u)));
      if (up > -0.12 * u && up < 0.2 * u && Math.hypot(Math.max(0, Math.abs(hips.local(0, x, y, z)) - middle), hips.local(2, x, y, z)) < 0.084 * u) sunk = true;
      if (sunk) rings.close(i);
    }
  }

  private leg(rings: Rings, plan: Plan, skeleton: Skeleton, rig: Rig, limb: Limb, at: 0 | 1, outfit: Outfit | null, worn: Worn): void {
    const { path } = this; const { build } = skeleton; const mark = this.marks[at]; const tube = plan.legs[at];
    const { hip, knee, ankle } = limb; const u = build.muscle;
    path.begin()
      .to(hip.point(0, 0, 0.03 * u, 0), hip.point(1, 0, 0.03 * u, 0), hip.point(2, 0, 0.03 * u, 0))
      .to(hip.at[0] as number, hip.at[1] as number, hip.at[2] as number, 0.01)
      .to(knee.at[0] as number, knee.at[1] as number, knee.at[2] as number, 0.065 * u)
      .to(ankle.at[0] as number, ankle.at[1] as number, ankle.at[2] as number, 0.02)
      .to(ankle.at[0] as number, (ankle.at[1] as number) - 0.02, ankle.at[2] as number);
    const kneeAt = path.joint(2); const hipAt = path.joint(1);
    const sockAt = path.joint(3) - (outfit ? outfit.socks.top : 0) * rig.bones.shin;
    const own = range(mark.thigh, mark.legEnd); const shared = range(0, 2); const shin = range(mark.shin, mark.legEnd);
    path.thread(rings, tube.first, tube.rings, 0, path.length, hip.way(0, 0, 0, 1), hip.way(1, 0, 0, 1), hip.way(2, 0, 0, 1),
      (distance) => {
        const down = distance - sockAt; const bend = Math.abs(distance - kneeAt) / (u / CLOTH_UNIT);
        const sock = outfit && down > 0 ? (0.0035 + 0.0045 * Math.exp(-(((down - 0.012) / 0.012) ** 2)) + outfit.socks.slouch * 0.0045 * (0.5 + 0.5 * Math.sin(down * 150)) * Math.exp(-down * 5)) * u : 0;
        const roll = Math.max(sock, worn.pads ? 0.011 * u * (1 - smooth(0.062, 0.082, bend)) : 0, worn.tights && distance > kneeAt - 0.2 * u ? 0.002 * u : 0);
        return distance < hipAt + (kneeAt - hipAt) * 0.4 ? [0.24 * u, own, shared, 0] : Math.abs(distance - kneeAt) < 0.1 * u ? [0.1 * u, own, 0, roll] : distance < kneeAt * 1.15 ? [0.15 * u, own, 0, roll] : [0.11 * u, shin, 0, roll];
      });
    for (let i = 0; i < tube.rings; i++) { const distance = (path.length * i) / (tube.rings - 1); rings.note(tube.first + i, distance - kneeAt, outfit ? distance - sockAt : -1); }
  }

  private trunk(rings: Rings, plan: Plan, skeleton: Skeleton, rig: Rig, outfit: Outfit | null): void {
    const { path } = this; const { hips, waist, chest, neck, head, build } = skeleton; const { bones } = rig; const u = build.muscle;
    const tube = plan.trunk;
    const own = range(0, (this.marks[0] as Marks).arm); const shared = range((this.marks[1] as Marks).shoulder, (this.marks[1] as Marks).arm);
    const fan = Math.round(tube.rings * 0.4); const straight = tube.rings - fan;
    path.begin()
      .to(hips.point(0, 0, -0.05 * u, 0), hips.point(1, 0, -0.05 * u, 0), hips.point(2, 0, -0.05 * u, 0))
      .to(waist.at[0] as number, waist.at[1] as number, waist.at[2] as number, 0.06 * u)
      .to(chest.at[0] as number, chest.at[1] as number, chest.at[2] as number, 0.06 * u)
      .to(chest.point(0, 0, 0.62 * bones.chest, -0.01 * u), chest.point(1, 0, 0.62 * bones.chest, -0.01 * u), chest.point(2, 0, 0.62 * bones.chest, -0.01 * u));
    const reach = bones.shoulders * 0.4 + 0.02 * u;
    /* What a shirt always covers is not drawn, so nothing can come through at the waist. */
    const hidden = outfit ? path.joint(2) + (0.8 * bones.chest - (outfit.jersey.armDeep * u) / CLOTH_UNIT) - 0.12 * u : -1;
    path.thread(rings, tube.first, straight, 0, path.length, hips.axes[0] as number, hips.axes[1] as number, hips.axes[2] as number, (distance) => [distance < hidden ? 0 : reach, own, shared, 0]);
    this.umbrella(rings, tube.first + straight, fan, skeleton, 0.62 * bones.chest, reach, own, shared, 0, 80);
    for (let i = 0; i < tube.rings; i++) rings.oval(tube.first + i, (bones.shoulders * 0.34) / reach);
    path.begin()
      .to(chest.point(0, 0, 0.8 * bones.chest, -0.012 * u), chest.point(1, 0, 0.8 * bones.chest, -0.012 * u), chest.point(2, 0, 0.8 * bones.chest, -0.012 * u))
      .to(neck.at[0] as number, neck.at[1] as number, neck.at[2] as number, 0.03 * u)
      .to(head.point(0, 0, 0.12 * bones.neck, 0), head.point(1, 0, 0.12 * bones.neck, 0), head.point(2, 0, 0.12 * bones.neck, 0));
    const top = plan.neck.rings - 1;
    path.thread(rings, plan.neck.first, plan.neck.rings, 0, path.length, chest.axes[0] as number, chest.axes[1] as number, chest.axes[2] as number, (_distance, i) => [i === top ? 0 : 0.2 * u, own, shared, 0], (share) => Math.min(1, (share * top) / (top - 1)));
  }

  /** Rays that open like an umbrella over the shoulders. */
  umbrella(rings: Rings, first: number, amount: number, skeleton: Skeleton, height: number, reach: number, own: number, shared: number, extra: number, open: number): void {
    const { chest, build } = skeleton; const a = chest.axes;
    for (let i = 0; i < amount; i++) {
      const lean = Math.tan((((i + 1) / amount) * open * Math.PI) / 180);
      const z = -0.01 * build.muscle;
      rings.put(first + i, chest.point(0, 0, height, z), chest.point(1, 0, height, z), chest.point(2, 0, height, z), reach, a[0] as number, a[1] as number, a[2] as number, own,
        -(a[6] as number), -(a[7] as number), -(a[8] as number), shared, extra, 10 + i, 1);
      rings.lean(first + i, (a[3] as number) * lean, (a[4] as number) * lean, (a[5] as number) * lean);
    }
  }
}
