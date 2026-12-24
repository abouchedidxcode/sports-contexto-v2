import { describe, expect, it } from "vitest";
import { Wobble } from "./wobble";

const after = (rate: number, seconds: number): number => {
  const wobble = new Wobble(2.4, 0.18);
  wobble.kick(5);
  for (let i = 0; i < Math.round(seconds * rate); i++) wobble.step(1 / rate);
  return wobble.at;
};

describe("wobble", () => {
  it("is in the same place at any frame rate", () => {
    expect(after(12, 0.5)).toBeCloseTo(after(120, 0.5), 6);
    expect(after(24, 1)).toBeCloseTo(after(60, 1), 6);
  });
  it("swings through its rest and then stops", () => {
    const wobble = new Wobble(2.4, 0.18);
    wobble.kick(5);
    const seen = Array.from({ length: 48 }, () => wobble.step(1 / 12));
    expect(Math.max(...seen)).toBeGreaterThan(0.1);
    expect(Math.min(...seen)).toBeLessThan(-0.05);
    expect(wobble.resting).toBe(true);
  });
  it("moves to a new rest", () => {
    const wobble = new Wobble(2, 0.4);
    for (let i = 0; i < 40; i++) wobble.step(1 / 12, 0.3);
    expect(wobble.at).toBeCloseTo(0.3, 3);
  });
});
