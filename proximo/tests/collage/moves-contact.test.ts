import { describe, expect, it } from "vitest";
import { MOVE_NAMES, type Bones, type Joint, type Look, type Move, type MoveName, type Rig } from "@/collage/contract";
import { createMoves } from "@/collage/moves";
import { easy } from "@/collage/moves/library/parts";
import { cook } from "@/collage/moves/recipe";
import { apart, framesOf, measure } from "@/collage/moves/tools/measure";
import { COSTUMES } from "@/collage/set/costumes";

const moves = createMoves();
/** Muggsy Bogues and Manute Bol, and the heaviest one in between. */
const BODIES: readonly (readonly [string, Bones])[] = [["smallest", moves.bonesFor(look(160, 62))], ["tallest", moves.bonesFor(look(231, 91))], ["heaviest", moves.bonesFor(look(216, 147))]];
/** Every joint on the court, so a move that carries its cut-out can be laid over one that does not. */
function onCourt(move: Move, step: number, bones: Bones): Rig {
  const [rig, [x, y, z]] = [move.pose(step, bones), move.travel(step, bones)];
  return { ...rig, at: Object.fromEntries(Object.entries(rig.at).map(([joint, at]) => [joint, [at[0] + x, at[1] + y, at[2] + z]])) as unknown as Rig["at"] };
}
function look(height: number, weight: number): Look {
  return { id: `${height}`, height, weight, source: "typical", hand: "R", cut: "baggy", style: "flyer", gear: [] };
}
/** A runner on the spot has the floor running under the shoes. */
const TREADMILL: ReadonlySet<MoveName> = new Set(["run"]);
const LIMBS: readonly (readonly [Joint, Joint, keyof Bones])[] = [
  ["hipL", "kneeL", "thigh"], ["kneeL", "ankleL", "shin"], ["hipR", "kneeR", "thigh"], ["kneeR", "ankleR", "shin"],
  ["shoulderL", "elbowL", "upperArm"], ["elbowL", "wristL", "forearm"], ["shoulderR", "elbowR", "upperArm"], ["elbowR", "wristR", "forearm"],
];

describe.each(BODIES)("moves on the %s body", (_, bones) => {
  it("keeps standing feet where they stand and never puts a shoe through the floor", () => {
    const found = MOVE_NAMES.filter((name) => !TREADMILL.has(name)).flatMap((name) => measure(moves.move(name, { seed: 0.3 }), bones)
      .filter(({ fault, size }) => fault === "slide" || (fault === "sink" && size > 0.03)).map((fault) => ({ name, ...fault })));
    expect(found).toEqual([]);
  });

  it("has two palms on every ball that two hands hold", () => {
    const found = MOVE_NAMES.flatMap((name) => measure(moves.move(name, { seed: 0.3 }), bones).filter(({ fault, size }) => fault === "grip" && Math.abs(size) > 0.13).map((fault) => ({ name, ...fault })));
    expect(found).toEqual([]);
  });

  it("never changes the length of a bone", () => {
    for (const name of MOVE_NAMES) for (const { rig } of framesOf(moves.move(name, { seed: 0.3 }), bones)) for (const [from, to, bone] of LIMBS) {
      const [a, b] = [rig.at[from], rig.at[to]];
      expect(Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - bones[bone]), `${name} ${from}`).toBeLessThan(0.002);
    }
  });

  it("closes every loop", () => {
    for (const name of MOVE_NAMES) {
      const move = moves.move(name, { seed: 0.3 });
      if (move.loop) expect(apart(move.pose(0, bones), move.pose(move.steps - 1e-6, bones)), name).toBeLessThan(0.01);
    }
  });
});

describe("one move after the other", () => {
  it.each(COSTUMES.map(({ id, finish, after }) => [id, finish, after] as const))("%s goes from %s to %s without a jump", (_, finish, after) => {
    for (const [, bones] of BODIES) {
      const [first, second] = [moves.move(finish), moves.move(after)];
      expect(first.travel(first.steps - 1, bones)[1]).toBeCloseTo(0, 2);
      expect(apart(onCourt(first, first.steps - 1, bones), onCourt(second, 0, bones)), `${finish} to ${after}`).toBeLessThan(0.05);
    }
  });

  it("stands at home when it is over", () => {
    const home = cook({ name: "stand", steps: 1, loop: false, write: (page) => { page.key(0, easy); } });
    for (const { finish } of COSTUMES) if (finish !== "swat") for (const [, bones] of BODIES) { const move = moves.move(finish); expect(apart(onCourt(move, move.steps - 1, bones), onCourt(home, 0, bones)), finish).toBeLessThan(0.05); }
  });
});

it("gives left-handers the mirror picture", () => {
  const [, bones] = BODIES[2] as (typeof BODIES)[number];
  for (const name of ["hook", "jumper", "stepBack", "tomahawk", "layup"] as const) {
    const [right, left] = [moves.move(name, { rim: [0, 3.05, -0.95] }), moves.move(name, { hand: "L", rim: [0, 3.05, -0.95] })];
    for (let step = 0; step < right.steps; step++) {
      const [one, two] = [right.pose(step, bones).at.wristR, left.pose(step, bones).at.wristL];
      expect(Math.hypot(one[0] + two[0], one[1] - two[1], one[2] - two[2]), `${name} ${step}`).toBeLessThan(1e-6);
    }
  }
});

it("solves a pose in well under a tenth of a millisecond", () => {
  const [, bones] = BODIES[2] as (typeof BODIES)[number];
  const move = moves.move("windmill");
  const rig = move.pose(0, bones);
  for (let round = 0; round < 2000; round++) move.pose(round % move.steps, bones, rig);
  const start = performance.now();
  for (let round = 0; round < 6000; round++) move.pose(round % move.steps, bones, rig);
  expect((performance.now() - start) / 6000).toBeLessThan(0.1);
});
