import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { RIM_HEIGHT } from "@/collage/contract";
import { freeHeight, freeWidth } from "@/collage/engine/framing";
import { COSTUMES } from "@/collage/set/costumes";
import { answer, createBench, pick, round, type Bench } from "./motionBench";

const RIM = new Vector3(0, RIM_HEIGHT, 0);
/** Where a point is in the free part of the window: 0 and 1 are its edges. */
const placeOf = (bench: Bench, point: Vector3): { x: number; y: number } => {
  const { rig } = bench;
  const at = rig.screenOf(point);
  return { x: (at.x - rig.frame.left) / freeWidth(rig.frame), y: (at.y - rig.frame.top) / freeHeight(rig.frame) };
};
const within = ({ x, y }: { x: number; y: number }, slack: number): boolean => x > -slack && x < 1 + slack && y > -slack && y < 1 + slack;

/** Everybody of the example set, with the real move and the real body. */
describe.each(COSTUMES.map(({ id, finish }) => [id, finish] as const))("the solve of %s, a %s", (id) => {
  it.each([1, 7])("keeps the times of the feel table and the points in the picture, in round %i", async (index) => {
    const bench = createBench();
    const opened = bench.send({ type: "open", round: round(index) });
    await bench.until(() => opened.doneAt() !== null);
    bench.send({ type: "throw", pick: pick(id) });
    await bench.run(0.3);
    const solved = bench.send({ type: "reveal", answer: answer(id, index) });
    const reached = (beat: string) => (): boolean => bench.director.beats.some((told) => told.beat === beat);
    await bench.until(reached("impact"));
    const hit = bench.time;
    await bench.until(reached("scored"));
    const scored = bench.time - hit;
    expect(within(placeOf(bench, RIM), 0), "the rim on the frame of the points").toBe(true);
    await bench.until(() => solved.doneAt() !== null);
    const named = (solved.shownAt() ?? 0) - hit;
    const over = (solved.doneAt() ?? 0) - hit;
    expect(named).toBeGreaterThan(1.2);
    expect(named).toBeLessThan(2);
    expect(scored).toBeGreaterThan(named + 0.7);
    expect(over).toBeGreaterThan(3.5);
    expect(over).toBeLessThan(5);
    expect(bench.troubles).toEqual([]);
  });
});
