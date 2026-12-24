import { describe, expect, it } from "vitest";
import { DataTexture, Group, Object3D, RGBAFormat, Scene, Vector3 } from "three";
import { createBall } from "@/collage/ball";
import { createHoop } from "@/collage/hoop";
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

describe("paper hoop", () => {
  it("starts at the contract rim height and keeps its root finite through a swish", () => {
    const hoop = createHoop(stage());
    expect(hoop.root.children).toHaveLength(3);
    hoop.swish(1);
    for (let frame = 0; frame < 240; frame++) hoop.update({ ...stage().clock, delta: 1 / 30 });
    hoop.rise(0); hoop.rise(1);
    expect(hoop.root.position.y).toBe(0);
    expect(hoop.root.children.every((child) => Number.isFinite(child.position.y))).toBe(true);
    hoop.dispose();
  });

  it("lets a settled net report at rest without waking the stage", () => {
    let wakes = 0;
    const quiet = stage();
    const observed = { ...quiet, wake: () => { wakes += 1; } };
    const hoop = createHoop(observed);
    for (let frame = 0; frame < 360; frame++) hoop.update({ ...quiet.clock, delta: 1 / 60 });
    expect(wakes).toBe(0);
    hoop.swish(0.8);
    expect(wakes).toBeGreaterThan(0);
    hoop.dispose();
  });
});

describe("paper ball", () => {
  it("keeps its radius and applies a real turn quaternion", () => {
    const ball = createBall(stage());
    ball.place(new Vector3(1, 2, 3), [0, 0.7071068, 0, 0.7071068]);
    expect(ball.radius).toBeCloseTo(0.23);
    expect(ball.object.position.toArray()).toEqual([1, 2, 3]);
    expect(ball.object.quaternion.y).toBeCloseTo(0.7071068);
    ball.streak(1); ball.dispose();
  });
});
