import { Vector3, Vector4 } from "three";
import { describe, expect, it } from "vitest";
import type { Look, Paint, Rig } from "../contract";
import { BALL_RADIUS, createMoves } from "../moves";
import { COSTUMES } from "../set";
import { cutFor } from "../looks";
import { inHand } from "./ball/ball";
import { Flesh, MUSCLE_LIMIT } from "./body/flesh";
import { planFor } from "./body/plan";
import { Rings } from "./body/rings";
import { Skeleton } from "./body/skeleton";
import { Skin } from "./body/skin";
import { Scissors } from "./cut/scissors";
import { Sticks } from "./cut/shadow";
import { hang, hem, jerseyFlesh, shortsFlesh } from "./dress/cloth";
import { Hoops } from "./dress/hoops";
import { contrast, letterColour } from "./dress/letters";
import { outfitOf, wornBy } from "./dress/outfit";
import { cloth } from "./print/colour";

const moves = createMoves();
const lookOf = (id: string, season: number, over: Partial<Look> = {}): Look => ({ id, height: 200, weight: 100, source: "typical", hand: "R", cut: cutFor(season), style: "flyer", gear: [], ...over });
const paintOf = (costume: (typeof COSTUMES)[number]): Paint => ({ skin: "#8a5a3c", jersey: costume.jersey, trim: costume.trim, piping: costume.piping, code: costume.team });

/** Everything a print works out before it asks the graphics card. */
function reason(look: Look, name: Parameters<typeof moves.move>[0], step: number): { rig: Rig; flesh: Flesh; rings: Rings; sticks: Sticks } {
  const bones = moves.bonesFor(look); const rig = moves.move(name, { hand: look.hand, seed: 0.3 }).pose(step, bones);
  const skeleton = new Skeleton().pose(rig); const skin = new Skin(); const hoops = new Hoops(); const flesh = new Flesh(); const plan = planFor(0.5); const rings = new Rings(plan.total);
  const outfit = outfitOf(look); const hems = [hem(), hem()] as const; const sticks = new Sticks();
  flesh.begin(); skin.flesh(flesh, skeleton, rig);
  hang(hems[0], skeleton, skeleton.left, rig, outfit); hang(hems[1], skeleton, skeleton.right, rig, outfit);
  const shorts = shortsFlesh(flesh, skeleton, rig, hems, outfit); const jersey = jerseyFlesh(flesh, skeleton, rig, outfit);
  skin.rings(rings, plan, skeleton, rig, outfit, wornBy(look));
  hoops.jersey(rings, plan, skeleton, rig, outfit, jersey, skin); hoops.shorts(rings, plan, skeleton, rig, outfit, shorts, hems, skin);
  sticks.pose(skeleton, rig, hems, skin.hands, outfit, { tall: 0.12, wide: 0.148 }, inHand(rig));
  return { rig, flesh, rings, sticks };
}

describe("letters on the shirt", () => {
  it.each(COSTUMES.map((costume) => [costume.id, costume] as const))("can be read on the shirt of %s", (_id, costume) => {
    const shirt = new Vector3(); cloth(costume.jersey, shirt);
    const colour = new Vector4(); const against = letterColour(paintOf(costume), shirt, colour);
    /* Cream on a mid red or blue stays just below the measure, its ink outline makes up for it. */
    expect(against).toBeGreaterThanOrEqual(3);
    expect(contrast(new Vector3(colour.x, colour.y, colour.z), shirt)).toBeCloseTo(against, 5);
  });
});

describe("a body in a pose", () => {
  const people = [lookOf("small", 2003, { height: 183, weight: 75 }), lookOf("giant", 2005, { height: 229, weight: 141 }), lookOf("old", 1974, { gear: ["longSocks"] }), lookOf("sleeve", 2018, { hand: "L", gear: ["armSleeve", "kneePads", "wristbands"] })];
  it.each(people.map((look) => [look.id, look] as const))("has only real numbers and fits the lists: %s", (_id, look) => {
    for (const name of ["stand", "dribble", "windmill", "highJumper", "swat", "crossed"] as const) {
      const { steps } = moves.move(name, { hand: look.hand });
      for (const step of [0, Math.floor(steps / 2), steps - 1]) {
        const { flesh, rings } = reason(look, name, step);
        expect(flesh.count).toBeLessThanOrEqual(MUSCLE_LIMIT);
        expect(rings.data.every((value) => Number.isFinite(value))).toBe(true);
      }
    }
  });

  it("comes out the same every time", () => {
    const look = people[0] as Look;
    expect(reason(look, "windmill", 14).rings.data).toEqual(reason(look, "windmill", 14).rings.data);
  });
});

describe("the scissors", () => {
  const random = (index: number): number => { const x = Math.sin(index * 78.233) * 43758.5453; return x - Math.floor(x); };
  it.each(["windmill", "highJumper", "swat", "hips", "dribble"] as const)("never cut into the body: %s", (name) => {
    const look = lookOf("cut", 1996); const { sticks } = reason(look, name, Math.floor(moves.move(name).steps * 0.4));
    const box = new Float64Array(4); sticks.bounds(box);
    const margin = 0.07; const left = (box[0] as number) - margin; const bottom = (box[1] as number) - margin; const width = (box[2] as number) + margin - left; const height = (box[3] as number) + margin - bottom;
    const { outline, holes = [] } = new Scissors().cut(sticks, left, bottom, width, height, 0.05, random);
    expect(outline.length).toBeGreaterThan(12);
    expect(outline.length).toBeLessThan(140);
    for (let i = 0; i < sticks.count * 6; i += 3) {
      const x = ((sticks.data[i] as number) - left) / width; const y = 1 - ((sticks.data[i + 1] as number) - bottom) / height;
      expect(inside(outline, x, y)).toBe(true);
      for (const hole of holes) expect(inside(hole, x, y)).toBe(false);
    }
  });
});

describe("a ball in the hand", () => {
  const rigOf = (name: Parameters<typeof moves.move>[0], share: number): Rig => {
    const move = moves.move(name, { seed: 0.3 });
    return move.pose(Math.floor(move.steps * share), moves.bonesFor(lookOf("ball", 1996)));
  };
  const loose = (rig: Rig): Rig => ({ ...rig, ball: rig.ball && { ...rig.ball, held: null } });

  it("is left to the stage once it flies, and to the cast where the cast lays its own on top", () => {
    const [low, side] = [rigOf("holdLow", 0.4), rigOf("ballHip", 0.4)];
    expect([low.ball?.held, side.ball?.held]).toEqual(["both", "R"]);
    expect([inHand(low), inHand(side), inHand(loose(side))]).toEqual([low.ball, side.ball, null]);
    expect([inHand(low, "behind"), inHand(side, "behind"), inHand(side, "none")]).toEqual([null, side.ball, null]);
  });

  it.each(["ballHip", "palmBall", "dribble"] as const)("hides the paper ball behind the card: %s", (name) => {
    const look = lookOf("ball", 1996); const { sticks, rig } = reason(look, name, Math.floor(moves.move(name).steps * 0.4));
    const ball = inHand(rig, "behind");
    if (!ball) throw new Error("this move holds its ball beside the body");
    sticks.cover(ball);
    const box = new Float64Array(4); sticks.bounds(box);
    const left = (box[0] as number) - 0.07; const bottom = (box[1] as number) - 0.07; const width = (box[2] as number) + 0.07 - left; const height = (box[3] as number) + 0.07 - bottom;
    const { outline } = new Scissors().cut(sticks, left, bottom, width, height, 0.05, () => 0.5);
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2; const far = BALL_RADIUS * 1.05;
      expect(inside(outline, (ball.at[0] + Math.cos(angle) * far - left) / width, 1 - (ball.at[1] + Math.sin(angle) * far - bottom) / height)).toBe(true);
    }
  });
});

function inside(points: readonly (readonly [number, number])[], x: number, y: number): boolean {
  let odd = false;
  points.forEach(([ax, ay], i) => {
    const [bx, by] = points[(i + points.length - 1) % points.length] as readonly [number, number];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  });
  return odd;
}
