import { describe, expect, it } from "vitest";
import type { StageEvent } from "@/collage/contract";
import type { Zone } from "@/lib/shared/types";
import { restShot } from "@/collage/director/shots";
import { answer, createBench, guess, PHONE, pick, round, type Bench } from "./motionBench";

/** The same storm for the same number, so a failure can be looked at again. */
const dice = (seed: number): (() => number) => {
  let state = seed * 7919 + 17;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
};
const LANDINGS: readonly (readonly [Zone, number])[] = [["rim", 3], ["paint", 11], ["midrange", 33], ["three", 90], ["deep", 260], ["far", 1200]];

interface Storm { bench: Bench; sent: { type: string; beats: ReturnType<Bench["send"]> }[] }

/** What a restless player and a slow network can throw at the stage, in any order and with no pause. */
async function storm(seed: number, options: Parameters<typeof createBench>[0] = {}): Promise<Storm> {
  const bench = createBench(options);
  const roll = dice(seed);
  const sent: Storm["sent"] = [];
  const send = (event: StageEvent): void => { sent.push({ type: event.type, beats: bench.send(event) }); };
  let [page, people] = [1, 0];
  const inHand: string[] = [];
  send({ type: "cover", chain: [] });
  await bench.run(roll() * 0.6);
  send({ type: "open", round: round(1) });
  for (let i = 0; i < 26; i++) {
    const luck = roll();
    if (luck < 0.3) { const id = `p${people++}`; inHand.push(id); send({ type: "throw", pick: pick(id) }); }
    else if (luck < 0.58 && inHand.length > 0) {
      const id = inHand.splice(Math.floor(roll() * inHand.length), 1)[0] as string;
      const [zone, rank] = LANDINGS[Math.floor(roll() * LANDINGS.length)] as (typeof LANDINGS)[number];
      if (roll() < 0.15) send({ type: "return", pick: pick(id) });
      else send({ type: "land", guess: guess(id, rank, zone, roll() < 0.6) });
    }
    else if (luck < 0.68) send({ type: "hint", from: "clock", hint: { level: 1 + Math.floor(roll() * 4), label: "", text: "" } });
    else if (luck < 0.76) send({ type: "focus", guessId: roll() < 0.5 ? null : `p${Math.floor(roll() * people)}` });
    else if (luck < 0.84) bench.director.hurry();
    else if (luck < 0.92) { send({ type: "reveal", answer: answer("star", page, roll() < 0.7 ? "solved" : "passed") }); page = Math.min(page + 1, 7); if (roll() < 0.8) send({ type: "turn", round: round(page) }); }
    else if (luck < 0.95) { send({ type: "cover", chain: [] }); send({ type: "open", round: round(page) }); }
    bench.mood({ typing: Math.floor(roll() * 8), secondsLeft: roll() * 12, heat: roll(), paused: roll() < 0.3 });
    await bench.run(roll() * roll() * 1.6);
  }
  return { bench, sent };
}

describe("a storm of events", () => {
  it.each(Array.from({ length: 24 }, (_, i) => i + 1))("settles every promise and comes back to normal, storm %i", async (seed) => {
    const { bench, sent } = await storm(seed, { calm: seed % 6 === 0, fps: seed % 5 === 0 ? 24 : 60 });
    await bench.until(() => sent.every(({ beats }) => beats.doneAt() !== null && beats.shownAt() !== null), 20);
    bench.mood({ heat: 0, secondsLeft: null, paused: true, typing: 0 });
    await bench.run(2.5);
    expect(bench.troubles).toEqual([]);
    expect(bench.clock.rate).toBe(1);
    expect(bench.motions.busy).toBe(false);
    for (const { type, beats } of sent) expect((beats.shownAt() ?? 0) - (beats.doneAt() ?? 0), type).toBeLessThanOrEqual(0.001);
  });

  it.each([31, 32, 33])("brings the camera back to exactly the playing picture of a new page, storm %i", async (seed) => {
    const { bench } = await storm(seed);
    const turned = bench.send({ type: "turn", round: round(5) });
    bench.mood({ heat: 0, secondsLeft: null, paused: true, typing: 0 });
    await bench.until(() => turned.doneAt() !== null, 15);
    await bench.run(2.5);
    const home = restShot(PHONE);
    const { shot } = bench.rig;
    for (const [is, wanted] of [[shot.width, home.width], [shot.height, home.height], [shot.pitch, home.pitch], [shot.yaw, home.yaw], [shot.lens, home.lens], ...shot.target.map((at, i) => [at, home.target[i]])]) expect(is).toBeCloseTo(wanted ?? NaN, 2);
  });

  it("finishes the show with the finale, whatever came before", async () => {
    const { bench } = await storm(99);
    const chain = Array.from({ length: 7 }, (_, i) => answer(`star-${i}`, i + 1));
    const finale = bench.send({ type: "finale", chain, total: 700, band: "" });
    await bench.until(() => finale.doneAt() !== null, 12);
    expect(bench.director.beats.at(-1)?.beat).toBe("finished");
    expect(bench.troubles).toEqual([]);
  });

  it("leaves nothing behind when the stage goes away in the middle", async () => {
    const { bench, sent } = await storm(5);
    bench.director.dispose();
    bench.motions.dispose();
    await bench.run(0.2);
    expect(sent.every(({ beats }) => beats.doneAt() !== null)).toBe(true);
  });
});
