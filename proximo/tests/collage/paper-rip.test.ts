import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { RIP } from "@/collage/contract/paper";
import type { CutShape, Point } from "@/collage/contract/paper";
import { peelPlan, starPlan } from "@/collage/paper/rip/cracks";
import type { CrackPlan } from "@/collage/paper/rip/cracks";
import { courseOf, flown, landingTime, momentOf, secondsAt, secondsInAll } from "@/collage/paper/rip/motion";
import type { Moment } from "@/collage/paper/rip/motion";
import { cutStrips } from "@/collage/paper/rip/strips";
import type { StripCut } from "@/collage/paper/rip/strips";
import { seeded } from "@/collage/paper/seed";

const BODY: CutShape = { aspect: 0.6, outline: [[0.3, 0], [0.7, 0], [0.72, 0.2], [1, 0.5], [0.86, 0.55], [0.68, 0.36], [0.7, 0.6], [0.8, 1], [0.58, 1], [0.5, 0.66], [0.42, 1], [0.2, 1], [0.3, 0.6], [0.32, 0.36], [0.14, 0.55], [0, 0.5], [0.28, 0.2]] };
const HEIGHT = 2;
const SHEET = { shape: BODY, height: HEIGHT, origin: [0.5, 1] as Point, at: [0, 0] as Point, depth: 0 };
const EDGE = 0.1;

const plans = (seed: number): readonly (readonly ["hit" | "peel", CrackPlan])[] => [
  ["hit", starPlan([0.03, 1.3], 8, seeded(seed))],
  ["peel", peelPlan([0, 2], [0, 1], [2, 1.2], 4, seeded(seed))],
];
const cutOf = (plan: CrackPlan): StripCut => cutStrips([SHEET], plan.pole, plan.cracks, plan.sectors, EDGE)[0] as StripCut;

/** Whether a place on the sheet lies under one of the triangles of the strips. */
function covered(cut: StripCut, x: number, y: number): boolean {
  for (let at = 0; at < cut.count; at += 3) {
    const [ax, ay, bx, by, cx, cy] = [0, 1, 2, 3, 4, 5].map((i) => cut.flat[at * 2 + i] as number) as [number, number, number, number, number, number];
    const side = (px: number, py: number, qx: number, qy: number): number => (qx - px) * (y - py) - (qy - py) * (x - px);
    const [first, second, third] = [side(ax, ay, bx, by), side(bx, by, cx, cy), side(cx, cy, ax, ay)];
    if ((first >= -1e-9 && second >= -1e-9 && third >= -1e-9) || (first <= 1e-9 && second <= 1e-9 && third <= 1e-9)) return true;
  }
  return false;
}
const inside = (x: number, y: number): boolean => {
  let odd = false;
  const points = BODY.outline.map(([px, py]): Point => [(px - 0.5) * HEIGHT * BODY.aspect, (1 - py) * HEIGHT]);
  points.forEach(([ax, ay], i) => { const [bx, by] = points[(i + 1) % points.length] as Point; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd; });
  return odd;
};

describe("the rip", () => {
  it.each([1, 2, 3, 7, 11])("hides the whole player until it starts, seed %i", (seed) => {
    for (const [, plan] of plans(seed)) {
      const cut = cutOf(plan);
      for (let x = -0.58; x < 0.6; x += 0.071) for (let y = 0.03; y < 2; y += 0.083) if (inside(x, y)) expect(covered(cut, x, y), `hole at ${x.toFixed(2)}, ${y.toFixed(2)}`).toBe(true);
    }
  });

  it.each([1, 2, 3, 7, 11])("opens every strip, and has them all on the floor when the act is over, seed %i", (seed) => {
    const [up, probe, way] = [new Vector3(0, 1, 0), new Vector3(), new Vector3()];
    for (const [manner, plan] of plans(seed)) {
      const random = seeded(seed + 50);
      const [open, end] = [secondsAt(manner, RIP.open), secondsInAll(manner)];
      expect(secondsAt(manner, RIP.landed)).toBeCloseTo(end, 6);
      for (const strip of cutOf(plan).strips) {
        const order = plan.sectors.find((sector) => sector.left === strip.left && sector.right === strip.right)?.order ?? 0;
        const course = courseOf(strip, manner, { order }, plan.sectors.length, random);
        const moment: Moment = { hinge: 0, radius: 1, most: 3, loose: -1 };
        momentOf(strip, course, manner, 0, moment);
        expect(moment.hinge).toBeLessThan(strip.near);
        momentOf(strip, course, manner, open, moment);
        expect(moment.loose, "still hanging on when nothing may hide the player").toBeGreaterThan(-0.05);
        momentOf(strip, course, manner, end, moment);
        expect(moment.loose).toBeGreaterThan(0);
        const height = 1.4;
        const lands = landingTime(course, up, height, probe);
        expect(height + flown(course, up, lands, way).y).toBeCloseTo(0, 2);
      }
    }
  });

  it("is the same rip for the same seed", () => {
    expect(starPlan([0, 1], 8, seeded(4))).toEqual(starPlan([0, 1], 8, seeded(4)));
    expect(starPlan([0, 1], 8, seeded(4))).not.toEqual(starPlan([0, 1], 8, seeded(5)));
  });

  it("runs forward only", () => {
    for (const manner of ["hit", "peel"] as const) {
      let last = -1;
      for (let amount = 0; amount <= 1; amount += 0.01) { const now = secondsAt(manner, amount); expect(now).toBeGreaterThanOrEqual(last); last = now; }
    }
  });
});
