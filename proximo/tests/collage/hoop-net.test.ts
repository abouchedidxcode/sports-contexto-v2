import { describe, expect, it } from "vitest";
import { DataTexture, Group, Object3D, RGBAFormat, Scene, Vector3 } from "three";
import { createBall } from "@/collage/ball";
import { createHoop } from "@/collage/hoop";
import { boardFor } from "@/collage/hoop/drawing/board";
import { RIM } from "@/collage/hoop/measures";
import { KNOTS, HOOKS, ROWS } from "@/collage/hoop/net/shape";
import { NetSwing } from "@/collage/hoop/net/swing";
import { pitchFor } from "@/collage/hoop/press/pitch";
import { paletteFor } from "@/collage/contract/palettes";
import type { PaperKit, Piece } from "@/collage/contract/paper";
import type { StageContext } from "@/collage/contract/engine";

const piece = (): Piece => {
  const object = new Object3D();
  return { object, width: 1, height: 1, print: () => undefined, bend: () => undefined, recut: () => undefined, dispose: () => object.removeFromParent() };
};
const paper = (): PaperKit => ({
  piece: () => piece(), cover: () => piece(), tape: () => piece(), tag: () => piece(), rewrite: () => undefined,
  letters: () => ({ object: new Group(), letters: [] }), jerseyText: () => new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, RGBAFormat),
  tear: () => ({ object: new Object3D(), progress: () => undefined, dispose: () => undefined }),
  burst: () => undefined, update: () => undefined, dispose: () => undefined,
});
const stage = (): StageContext => ({
  scene: new Scene(), clock: { now: 0, delta: 1 / 60, step: 0, stepped: false, rate: 1, real: 1 / 60, pose: 0, strike: () => undefined },
  motions: {} as never, rig: {} as never, paper: paper(), assets: {} as never, sound: {} as never, quality: "high", calm: false,
  random: () => 0.5, palette: paletteFor(7), mood: { secondsLeft: null, heat: 0, paused: false, typing: 0 }, renderer: {} as never,
  figures: {} as never, moves: {} as never, wake: () => undefined, warm: async () => undefined, report: () => undefined,
});

const moved = (net: NetSwing, rest: Float32Array): number => net.knots.reduce((most, value, i) => Math.max(most, Math.abs(value - (rest[i] as number))), 0);
const hanging = (): { net: NetSwing; rest: Float32Array } => { const net = new NetSwing(); net.shape({ long: 1, wide: 1, deep: 1 }); return { net, rest: net.knots.slice() }; };
const bottom = (net: NetSwing): number => { let sum = 0; for (let hook = 0; hook < HOOKS; hook++) sum += net.knots[((ROWS - 1) * HOOKS + hook) * 3 + 1] as number; return sum / HOOKS; };

describe("paper hoop", () => {
  it("folds, stands, takes a ball and lets go without losing its place", () => {
    const hoop = createHoop(stage());
    const clock = { ...stage().clock, delta: 1 / 30, stepped: true };
    hoop.rise(0); hoop.rise(1);
    hoop.swish(1); hoop.rattle(1, new Vector3(0.4, 3.05, 0)); hoop.pull(1);
    for (let frame = 0; frame < 120; frame++) hoop.update(clock);
    hoop.pull(0);
    for (let frame = 0; frame < 240; frame++) hoop.update(clock);
    hoop.root.updateMatrixWorld(true);
    expect(hoop.root.position.y).toBe(0);
    hoop.root.traverse((object) => { for (const value of object.matrixWorld.elements) expect(Number.isFinite(value)).toBe(true); });
    for (let round = 1; round <= 7; round++) hoop.dress(paletteFor(round), round);
    hoop.dispose();
  });

  it("lies flat at once on a page that was just laid out, before the first held pose", () => {
    const hoop = createHoop(stage());
    const fold = hoop.root.children[0] as Object3D;
    expect(fold.rotation.x).toBeCloseTo(0);
    hoop.rise(0);
    expect(fold.rotation.x).toBeCloseTo(Math.PI / 2);
    hoop.dispose();
  });

  it("lets the stage rest: no wake while it hangs still, and none again after a shot, a blow and a pull have died down", () => {
    let wakes = 0;
    const quiet = stage();
    const hoop = createHoop({ ...quiet, wake: () => { wakes += 1; } });
    const clock = { ...quiet.clock, delta: 1 / 60, stepped: true };
    for (let frame = 0; frame < 360; frame++) hoop.update(clock);
    expect(wakes).toBe(0);
    for (const disturb of [() => hoop.swish(0.8), () => hoop.rattle(1), () => hoop.pull(1), () => hoop.pull(0)]) {
      disturb();
      expect(wakes).toBeGreaterThan(0);
      for (let frame = 0; frame < 240; frame++) hoop.update(clock);
      wakes = 0;
      for (let frame = 0; frame < 60; frame++) hoop.update(clock);
      expect(wakes).toBe(0);
    }
    hoop.dispose();
  });
});

describe("boards", () => {
  it("are seven different cuts, about three wide and two high, with the target in the same place", () => {
    const cuts = new Set<string>();
    for (let round = 1; round <= 7; round++) {
      const { outline } = boardFor(round);
      const [xs, ys] = [outline.map(([x]) => x), outline.map(([, y]) => y)];
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2.2);
      expect(Math.max(...xs)).toBeLessThan(1.6);
      expect(Math.min(...ys)).toBeLessThan(RIM.y);
      expect(Math.max(...ys)).toBeGreaterThan(RIM.y + 1);
      cuts.add(JSON.stringify(outline));
    }
    expect(cuts.size).toBe(7);
  });

  it("print in dots that a window can show, and never finer than the approved picture", () => {
    expect(pitchFor(780, 1688)).toBeCloseTo(0.0314, 3);
    expect(pitchFor(1440, 900)).toBeCloseTo(0.0478, 3);
    expect(pitchFor(300, 400)).toBe(0.056);
    expect(pitchFor(1170, 2532)).toBe(0.026);
  });
});

describe("net", () => {
  it("opens for the ball, throws its end up and hangs still again in about seven tenths of a second", () => {
    const { net, rest } = hanging();
    const still = bottom(net);
    net.ball(1);
    let [widest, highest] = [0, -9];
    for (let i = 0; i < 40; i++) {
      net.advance(1 / 60);
      for (let knot = HOOKS; knot < KNOTS; knot++) widest = Math.max(widest, Math.hypot(net.knots[knot * 3] as number, net.knots[knot * 3 + 2] as number));
      highest = Math.max(highest, bottom(net));
    }
    expect(widest).toBeGreaterThan(0.26);
    expect(highest - still).toBeGreaterThan(0.12);
    for (let i = 0; i < 24; i++) net.advance(1 / 60);
    expect(moved(net, rest)).toBeLessThan(0.06);
    for (let i = 0; i < 90; i++) net.advance(1 / 60);
    expect(net.busy).toBe(false);
    expect(moved(net, rest)).toBe(0);
  });

  it("swings the same way every time and never explodes", () => {
    const run = (): Float32Array => { const { net } = hanging(); net.shake(1, 1, 0); net.ball(1); for (let i = 0; i < 20; i++) net.advance(1 / 24); return net.knots.slice(); };
    expect(run()).toEqual(run());
    expect(Math.max(...run().map(Math.abs))).toBeLessThan(1.6);
  });
});

describe("paper ball", () => {
  it("goes where it is put and keeps its radius", () => {
    const ball = createBall(stage());
    ball.place(new Vector3(1, 2, 3), [0, 0.7071068, 0, 0.7071068]);
    expect(ball.radius).toBeCloseTo(0.23);
    expect(ball.object.position.toArray()).toEqual([1, 2, 3]);
    ball.streak(1); ball.streak(0); ball.dispose();
  });
});
