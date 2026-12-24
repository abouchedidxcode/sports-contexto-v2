import { describe, expect, it } from "vitest";
import { DrivenClock, LONGEST_FRAME, STEP_SECONDS } from "@/collage/engine/clock";
import { createMotions } from "@/collage/engine/motions";
import { createPipeline } from "@/collage/engine/pipeline";

const run = (clock: DrivenClock, seconds: number, fps: number, each: () => void = () => undefined): void => {
  for (let left = Math.round(seconds * fps); left > 0; left--) { clock.tick(1 / fps); each(); }
};
const stepsIn = (rate: number, seconds: number, fps: number): number => {
  const clock = new DrivenClock();
  clock.rate = rate;
  let steps = 0;
  run(clock, seconds, fps, () => { if (clock.stepped) steps += 1; });
  return steps;
};

describe("the clock", () => {
  it.each([30, 60, 90, 120, 144])("holds twelve poses a second at %i frames a second", (fps) => {
    expect(Math.abs(stepsIn(1, 4, fps) - 48)).toBeLessThanOrEqual(2);
  });

  it("draws as many poses in slow motion, only closer together", () => {
    expect(Math.abs(stepsIn(0.3, 4, 60) - 48)).toBeLessThanOrEqual(2);
  });

  it("stands still in a held frame and shows every pose in fast-forward", () => {
    expect(stepsIn(0, 2, 60)).toBe(0);
    expect(stepsIn(8, 1, 60)).toBe(60);
  });

  it("never jumps after a stall, a hidden tab or a broken number", () => {
    const clock = new DrivenClock();
    for (const seconds of [40, Number.NaN, Number.POSITIVE_INFINITY, -3]) {
      const before = clock.now;
      clock.tick(seconds);
      expect(clock.now - before).toBeGreaterThanOrEqual(0);
      expect(clock.now - before).toBeLessThanOrEqual(LONGEST_FRAME);
    }
  });

  it("holds the pose of a contact for a full twelfth from the very frame it is struck", () => {
    const clock = new DrivenClock();
    run(clock, 0.5, 60);
    clock.tick(1 / 60);
    clock.tick(1 / 60);
    clock.strike();
    expect(clock.stepped).toBe(true);
    expect(clock.step).toBe(clock.now);
    const struck = clock.step;
    let held = 0;
    do { clock.tick(1 / 60); held += 1 / 60; } while (!clock.stepped);
    expect(held).toBeGreaterThan(STEP_SECONDS - 0.01);
    expect(clock.step).toBeGreaterThan(struck);
  });
});

describe("motions", () => {
  it("ends on exactly 1, settles, and applies the end even when nothing else would have been drawn", async () => {
    const clock = new DrivenClock();
    const motions = createMotions(clock);
    const seen: number[] = [];
    const motion = motions.run(0.25, (share) => { seen.push(share); }, { stepped: true });
    run(clock, 0.4, 60, motions.update);
    await motion.done;
    expect(seen[0]).toBe(0);
    expect(seen.at(-1)).toBe(1);
    expect(motions.busy).toBe(false);
  });

  it("settles whatever ends it: finish, cancel, a group, an exception or the end of the stage", async () => {
    const clock = new DrivenClock();
    const motions = createMotions(clock);
    let last = 0;
    const finished = motions.run(5, (share) => { last = share; });
    finished.finish();
    expect(last).toBe(1);
    const cancelled = motions.run(5, (share) => { last = share; });
    cancelled.cancel();
    expect(last).toBe(0);
    const grouped = motions.wait(5, "book");
    motions.finishGroup("book");
    let calls = 0;
    const broken = motions.run(5, () => { calls += 1; if (calls > 1) throw new Error("torn"); });
    clock.tick(1 / 60);
    motions.update();
    const left = motions.wait(500);
    motions.dispose();
    await Promise.all([finished.done, cancelled.done, grouped.done, broken.done, left.done]);
    expect(motions.count).toBe(0);
  });

  it("lands what waits for a motion in the same picture", async () => {
    const clock = new DrivenClock();
    const motions = createMotions(clock);
    const order: string[] = [];
    const frame = createPipeline(clock, motions, { begin: () => undefined, direct: () => undefined, parts: () => { order.push("parts"); }, camera: () => { order.push("camera"); } });
    void motions.wait(0.03).done.then(() => { order.push("contact"); });
    for (let i = 0; i < 2; i++) await new Promise<void>((resolve) => { frame(1 / 60, () => { order.push("picture"); resolve(); }); });
    expect(order).toEqual(["parts", "camera", "picture", "contact", "parts", "camera", "picture"]);
  });
});
