import type { Rig } from "../../contract";
import { Path } from "../body/path";
import type { Plan } from "../body/plan";
import { range, type Rings } from "../body/rings";
import type { Skeleton } from "../body/skeleton";
import type { Skin } from "../body/skin";
import { waistband, type Hem } from "./cloth";
import type { Outfit } from "./outfit";

const smooth = (from: number, to: number, value: number): number => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t); };

/** Rings of the jersey and the shorts, with rolled edges so every hem has a thickness and an inside. */
export class Hoops {
  private readonly path = new Path();
  /** Length of each trouser leg from the waistband to the hem, for the pattern on the cloth. */
  readonly legs = [1, 1];
  band = 0.04;

  jersey(rings: Rings, plan: Plan, skeleton: Skeleton, rig: Rig, outfit: Outfit, group: readonly [number, number], skin: Skin): void {
    const { hips, waist, chest, build } = skeleton; const { bones } = rig; const u = build.muscle; const { path } = this;
    const tube = plan.jersey; const top = waistband(rig);
    const { air, blouse } = outfit.jersey;
    const low = top - 0.05 * u;
    path.begin()
      .to(hips.point(0, 0, low, 0), hips.point(1, 0, low, 0), hips.point(2, 0, low, 0))
      .to(waist.at[0] as number, waist.at[1] as number, waist.at[2] as number, 0.05 * u)
      .to(chest.at[0] as number, chest.at[1] as number, chest.at[2] as number, 0.06 * u)
      .to(chest.point(0, 0, 0.62 * bones.chest, -0.01 * u), chest.point(1, 0, 0.62 * bones.chest, -0.01 * u), chest.point(2, 0, 0.62 * bones.chest, -0.01 * u));
    const fan = Math.round(tube.rings * 0.36); const straight = tube.rings - fan; const lip = 5;
    const base = 0.05 * u; const total = path.length; const own = range(group[0], group[1]);
    const lipAt = [base + 0.03 * u, base - 0.002 * u, base - 0.014 * u, base - 0.014 * u, base - 0.004 * u];
    const lipOut = [-0.016 * u, 0.002 * u, blouse * 0.5 * u, blouse * 0.86 * u, blouse * u];
    const reach = bones.shoulders * 0.62;
    path.thread(rings, tube.first, straight, 0, total, hips.axes[0] as number, hips.axes[1] as number, hips.axes[2] as number, (distance, i) => {
      const high = distance - base;
      return [reach, own, 0, i < lip ? (lipOut[i] as number) : air * u * 0.5 + (blouse - air * 0.5) * u * (1 - smooth(0.012 * u, 0.13 * u, high))];
    }, (share) => {
      const i = Math.round(share * (straight - 1));
      return (i < lip ? (lipAt[i] as number) : base - 0.004 * u + (total - base + 0.004 * u) * ((i - lip + 1) / (straight - lip))) / total;
    });
    for (let i = 0; i < straight; i++) {
      const wave = i === 0 ? 0 : (0.3 + 0.7 * (1 - smooth(lip, lip + straight * 0.35, i))) * blouse * 0.36 * u;
      rings.note(tube.first + i, wave, i / straight);
    }
    skin.umbrella(rings, tube.first + straight, fan, skeleton, 0.62 * bones.chest, reach, own, 0, air * u * 0.4, 76);
    for (let i = 0; i < fan; i++) rings.note(tube.first + straight + i, 0, 1);
    /* The cloth also lies on the body itself: trunk and left shoulder, then the right one. */
    const [leftMarks, rightMarks] = skin.marks;
    const trunk = range(0, leftMarks.arm); const other = range(rightMarks.shoulder, rightMarks.arm);
    for (let i = 0; i < tube.rings; i++) {
      rings.oval(tube.first + i, (bones.shoulders * 0.365 + air * u * 0.8) / reach);
      rings.share(tube.first + i, trunk);
      rings.third(tube.first + i, other);
    }
  }

  shorts(rings: Rings, plan: Plan, skeleton: Skeleton, rig: Rig, outfit: Outfit, group: readonly [number, number, number, number], hems: readonly [Hem, Hem], skin: Skin): void {
    const { hips, build } = skeleton; const { bones } = rig; const u = build.muscle; const { path } = this;
    const top = waistband(rig); const half = bones.hips / 2;
    this.band = 0.036 * u;
    for (const at of [0, 1] as const) {
      const tube = plan.shorts[at]; const end = hems[at]; const limb = at === 0 ? skeleton.left : skeleton.right; const s = limb.side;
      const inner = s * half * 0.42;
      path.begin()
        .to(hips.point(0, inner, top + 0.05 * u, 0), hips.point(1, inner, top + 0.05 * u, 0), hips.point(2, inner, top + 0.05 * u, 0))
        .to(limb.hip.point(0, 0, 0.02 * u, 0), limb.hip.point(1, 0, 0.02 * u, 0), limb.hip.point(2, 0, 0.02 * u, 0), 0.05 * u);
      if (end.over) path.to(end.knee[0] as number, end.knee[1] as number, end.knee[2] as number, 0.08 * u);
      path.to(end.at[0] as number, end.at[1] as number, end.at[2] as number);
      const total = path.length; this.legs[at] = total;
      const own = range(at === 0 ? group[1] : group[2], at === 0 ? group[2] : group[3]); const shared = range(group[0], group[1]);
      const thigh = range(skin.marks[at].thigh, skin.marks[at].shin);
      const last = tube.rings - 1;
      const reach = 0.32 * u + end.radius * 0.4;
      const placeOf = (i: number): number => {
        if (i === 0) return 0.03 * u;
        if (i <= 4) return ((i - 1) / 3) * this.band;
        if (i > last - 3) return total - [0.1, 0.03, 0.004][last - i]! * u;
        return this.band * 1.04 + (total - this.band * 1.04) * ((i - 5) / (last - 3 - 5));
      };
      const wave = outfit.shorts.flow * 0.013 * u;
      path.thread(rings, tube.first, tube.rings, 0, total, hips.axes[0] as number, hips.axes[1] as number, hips.axes[2] as number, (_distance, i) => {
        const extra = i === 0 ? -0.014 * u : i <= 4 ? 0.0045 * u : i > last - 3 ? [-0.022, -0.013, -0.006][last - i]! * u : 0.001 * u;
        return [reach, i <= 4 ? 0 : own, shared, extra];
      }, (share) => placeOf(Math.round(share * last)) / total);
      for (let i = 0; i <= last; i++) {
        const down = placeOf(i) / total;
        rings.note(tube.first + i, wave * smooth(0.28, 1, down), i > last - 3 ? 2 : i === 0 ? -1 : down);
        rings.third(tube.first + i, i <= 4 ? 0 : thigh);
      }
    }
  }
}
