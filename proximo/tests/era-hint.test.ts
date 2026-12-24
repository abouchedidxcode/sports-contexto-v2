import { describe, expect, it } from "vitest";
import { loadUniverse } from "@/engine/load";
import { buildHints } from "@/engine/hints";
import type { Player } from "@/engine/types";

const universe = loadUniverse();
const eraFor = (name: string): string => (buildHints(universe, universe.findByName(name)).find((hint) => hint.level === 1) as { text: string }).text;

describe("era and position hint", () => {
  it("narrows the era to a third of a decade", () => {
    for (const idx of universe.guessable.slice(0, 400)) {
      const player = universe.players[idx] as Player;
      const text = buildHints(universe, idx)[0]?.text ?? "";
      if (player.debut === 1970) continue;
      expect(text, player.name).toMatch(/^[^.]+\. Debuted in the ((early|mid|late) )?'\d0s, /);
    }
  });

  it("names the precise position when the pack has one", () => {
    const withPositions = universe.guessable.map((idx) => universe.players[idx] as Player).filter((player) => player.positions.length > 0);
    expect(withPositions.length).toBeGreaterThan(0);
    const text = eraFor(withPositions[0]?.name as string);
    expect(text).toMatch(/^(Point guard|Shooting guard|Small forward|Power forward|Center)\b/);
  });

  it("falls back to the coarse wording when a qualifier would echo the answer's name", () => {
    const text = eraFor("Acie Earl");
    expect(text.toLowerCase()).not.toContain("early");
    expect(text).toMatch(/Debuted in the '\d0s/);
  });

  it("is deterministic", () => {
    const idx = universe.guessable[0] as number;
    expect(buildHints(universe, idx)).toEqual(buildHints(universe, idx));
  });
});
