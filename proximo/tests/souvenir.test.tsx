import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { initialsOf } from "@/components/arcade/initials";
import { ChainBoard, tieRails } from "@/components/arcade/ChainBoard";
import { emptyRound, type RoundState } from "@/lib/client/gauntletState";
import type { AnswerCard } from "@/lib/shared/types";

const card = (name: string): AnswerCard => ({ id: name, name, years: "", teams: [], college: null, country: null, note: "", franchise: "SAS", links: [], next: null });

describe("souvenir jerseys", () => {
  it("takes first and last initials, ignoring suffixes and bracketed years", () => {
    expect(initialsOf("Tim Duncan")).toBe("TD");
    expect(initialsOf("Gary Payton II")).toBe("GP");
    expect(initialsOf("Larry Nance Jr.")).toBe("LN");
    expect(initialsOf("Shaquille O'Neal")).toBe("SO");
    expect(initialsOf("Bobby Jones (1974)")).toBe("BJ");
    expect(initialsOf("Nene")).toBe("NE");
  });
  it("shows points under a solved player and PASS under a passed one, with the points in the accessible name", () => {
    const solved: RoundState = { ...emptyRound(), status: "solved", answer: card("Tim Duncan"), points: 15 };
    const passed: RoundState = { ...emptyRound(), status: "passed", answer: card("Tony Parker") };
    const html = renderToStaticMarkup(<ChainBoard rounds={[solved, passed, emptyRound()]} current={3} onReview={() => undefined} />);
    expect(html).toContain(">+15<");
    expect(html).toContain(">PASS<");
    expect(html).toContain("Player 1: Tim Duncan, +15 points. Review");
    expect(html).toContain("Player 2: Tony Parker (passed). Review");
  });
});

describe("linked-pair ring and bracket", () => {
  const solved = (name: string): RoundState => ({ ...emptyRound(), status: "solved", answer: card(name), points: 10, links: [] });
  const link = (withRound: number): RoundState["links"][number] => ({ kind: "teammates", text: "t", withRound, withName: "n", withFranchise: "SAS" });

  it("draws nothing without a chord link", () => {
    const html = renderToStaticMarkup(<ChainBoard rounds={[solved("A B"), { ...emptyRound(), links: [link(1)] }]} current={2} onReview={() => undefined} />);
    expect(html).not.toContain("board-ties");
    expect(html).not.toContain("tied");
  });

  it("rings both ends of a chord and draws one bracket rail in the earlier player's colour", () => {
    const rounds = [solved("A B"), solved("C D"), solved("E F"), { ...emptyRound(), links: [link(3), link(1)] }];
    const html = renderToStaticMarkup(<ChainBoard rounds={rounds} current={4} onReview={() => undefined} />);
    expect(html.match(/class="bnode [a-z]+ tied"/g)).toHaveLength(2);
    expect((html.split("board-ties")[1] ?? "").match(/<path /g)).toHaveLength(1);
    expect(html).toContain("--tie:");
  });

  it("puts overlapping rails in separate lanes and leaves disjoint ones in the first", () => {
    expect(tieRails([[1, 3], [2, 4]]).map((rail) => rail.lane)).toEqual([0, 1]);
    expect(tieRails([[1, 2], [4, 6]]).map((rail) => rail.lane)).toEqual([0, 0]);
  });
});
