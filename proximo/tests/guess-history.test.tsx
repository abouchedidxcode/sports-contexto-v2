import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { GuessFeed } from "@/components/arcade/GuessFeed";
import { LatestGuess } from "@/components/arcade/LatestGuess";
import type { GuessResult } from "@/lib/shared/types";

const g = (id: string, rank: number): GuessResult => ({ guessId: id, guessName: `Player ${id}`, rank, zone: rank < 6 ? "rim" : "far", reasons: [{ kind: "teammate", text: `Reason ${id}` }], solved: false });
const guesses = [g("a", 900), g("b", 12), g("c", 4000)];

describe("guess history", () => {
  it("lists every guess, including the latest, exactly once", () => {
    const html = renderToStaticMarkup(<GuessFeed guesses={guesses} latestId="c" />);
    for (const id of ["a", "b", "c"]) expect((html.match(new RegExp(`Player ${id}(?:<| )`, "g")) ?? []).length, id).toBe(1);
    expect((html.match(/class="row/g) ?? []).length).toBe(3);
    expect(html).not.toContain("LATEST");
    expect((html.match(/is-latest/g) ?? []).length).toBe(1);
  });
  it("marks the latest guess in the history row, and the highlight panel shows the same guess", () => {
    const latest = guesses[guesses.length - 1] as GuessResult;
    const panel = renderToStaticMarkup(<LatestGuess guess={latest} />);
    const feed = renderToStaticMarkup(<GuessFeed guesses={guesses} latestId={latest.guessId} />);
    expect(panel).toContain(latest.guessName);
    expect(feed).toContain(latest.guessName);
    expect(feed.indexOf("is-latest")).toBeGreaterThan(-1);
  });
  it("sorts closest first by default", () => {
    const html = renderToStaticMarkup(<GuessFeed guesses={guesses} latestId={null} />);
    expect(html.indexOf("Player b<")).toBeLessThan(html.indexOf("Player a<"));
    expect(html.indexOf("Player a<")).toBeLessThan(html.indexOf("Player c<"));
  });
  it("renders nothing for an empty round and never mutates the guess list", () => {
    expect(renderToStaticMarkup(<GuessFeed guesses={[]} latestId={null} />)).toBe("");
    const copy = [...guesses];
    renderToStaticMarkup(<GuessFeed guesses={guesses} latestId="a" />);
    expect(guesses).toEqual(copy);
  });
});

describe("row tags (D50)", () => {
  it("puts 'Matches clue' in the right-hand column instead of a pill on the name line", () => {
    const fit: GuessResult = { ...g("d", 30), fits: [0] };
    const both: GuessResult = { ...g("e", 31), fits: [0, 1] };
    const html = renderToStaticMarkup(<GuessFeed guesses={[fit, both]} latestId={null} />);
    expect(html).not.toContain("fits-badge");
    expect(html).toContain('<span class="row-tag is-clue">Matches clue</span>');
    expect(html).toContain('<span class="row-tag is-clue">Matches both clues</span>');
    expect(html).not.toMatch(/class="nm">[^<]*<span class="row-tag/);
  });
});
