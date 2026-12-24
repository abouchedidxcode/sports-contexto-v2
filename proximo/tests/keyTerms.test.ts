import { describe, expect, it } from "vitest";
import { clueTerms, reasonTerms, type Term } from "@/lib/client/keyTerms";
import { linkPhrase, type Link } from "@/engine/connections";
import { contrastRatio } from "@/components/arcade/chipColors";
import type { Player } from "@/engine/types";

const ANCHOR = "Dwyane Wade";
const joined = (terms: Term[]): string => terms.map((term) => term.text).join("");
const answer = { college: "Texas", country: "Canada" } as Player;
const link = (kind: Link["kind"], detail: string, teams?: string): Link => ({ kind, strength: 80, detail, ...(teams ? { teams } : {}) });

/** Every sentence linkPhrase can emit, built by the engine itself. */
const CLUES: { text: string; strong: string[]; weak: string[] }[] = [
  { text: linkPhrase(link("teammates", "teammates"), ANCHOR), strong: ["Teammates"], weak: [" with "] },
  { text: linkPhrase(link("teammates", "teammates, Heat 2010–14", "Heat 2010–14"), ANCHOR), strong: ["Teammates", "Heat 2010–14"], weak: [" with "] },
  { text: linkPhrase(link("teammates", "teammates, including Heat 2010–14", "including Heat 2010–14"), ANCHOR), strong: ["Teammates", "Heat 2010–14"], weak: [" with ", "including "] },
  { text: linkPhrase(link("college", "went to Texas"), ANCHOR, answer), strong: ["Texas"], weak: ["Went to ", ", like "] },
  { text: linkPhrase(link("family", "his brother"), ANCHOR), strong: ["brother"], weak: ["Is ", "'s "] },
  { text: linkPhrase(link("family", "his son"), ANCHOR), strong: ["son"], weak: ["Is ", "'s "] },
  { text: linkPhrase(link("family", "his father"), ANCHOR), strong: ["father"], weak: ["Is ", "'s "] },
  { text: linkPhrase(link("family", "a family member"), ANCHOR), strong: ["a family member"], weak: ["Is ", "'s "] },
  { text: linkPhrase(link("class", "entered the league in the same year (2003)"), ANCHOR), strong: ["the same year"], weak: ["Entered the league in ", " as "] },
  { text: linkPhrase(link("country", "from Canada"), ANCHOR, answer), strong: ["Canada"], weak: ["Is from ", ", like "] },
  { text: linkPhrase(link("award", "also an NBA MVP"), ANCHOR), strong: ["an NBA MVP"], weak: ["Is also ", ", like "] },
  { text: linkPhrase(link("award", "also a Defensive Player of the Year"), ANCHOR), strong: ["a Defensive Player of the Year"], weak: ["Is also ", ", like "] },
];

describe("clue key terms", () => {
  it("covers every template: the text is unchanged, the name is its own segment, and a fact term stands out", () => {
    for (const clue of CLUES) {
      const terms = clueTerms(clue.text, ANCHOR);
      expect(joined(terms), clue.text).toBe(clue.text);
      expect(terms.filter((term) => term.kind === "name").map((term) => term.text), clue.text).toEqual([ANCHOR]);
      expect(terms.filter((term) => term.kind === "strong").map((term) => term.text), clue.text).toEqual(clue.strong);
      expect(terms.filter((term) => term.kind === "weak").map((term) => term.text), clue.text).toEqual(clue.weak);
      for (const term of terms) expect(term.text.length).toBeGreaterThan(0);
    }
  });
  it("handles a name with punctuation and an unknown sentence without altering the text", () => {
    const odd = clueTerms("Went to Texas, like Shaquille O'Neal", "Shaquille O'Neal");
    expect(odd.map((term) => term.kind)).toEqual(["weak", "strong", "weak", "name"]);
    const unknown = clueTerms("Something new about Dwyane Wade", ANCHOR);
    expect(joined(unknown)).toBe("Something new about Dwyane Wade");
    expect(unknown.find((term) => term.kind === "name")?.text).toBe(ANCHOR);
    expect(clueTerms("No name here", ANCHOR)).toEqual([{ text: "No name here", kind: "plain" }]);
  });
});

const REASONS = [
  "Brothers", "Father and son", "Related", "Teammates for 3 seasons", "Teammates for 1 season", "Teammates: Cavaliers and Lakers", "Teammates: Hornets",
  "Both played for the Bulls", "Both played for the Bulls and Lakers (in different eras)", "Both went to Kentucky", "Both from Canada", "Same rookie class (2003)",
  "Rookie classes a year or two apart", "Both Defensive Players of the Year", "Both MVPs", "Both Finals MVPs", "Both multiple-time champions", "Both Hall of Famers",
  "Similar role: defender, shooter", "Shared teammates", "Different eras: their careers never overlapped", "Different eras: their careers barely overlap",
  "Different generations: they debuted many years apart", "Different position: this guess is a forward", "Different position: this guess is a big man",
  "No team, college or country link", "Same era",
];

describe("reason key terms", () => {
  it("covers every reason template without changing the text, with a fact term in each", () => {
    for (const reason of REASONS) {
      const terms = reasonTerms(reason);
      expect(joined(terms), reason).toBe(reason);
      expect(terms.some((term) => term.kind === "strong"), reason).toBe(true);
    }
  });
  it("marks the teams in a teammate reason and the connector words around them", () => {
    expect(reasonTerms("Teammates: Cavaliers and Lakers")).toEqual([{ text: "Teammates", kind: "strong" }, { text: ": ", kind: "weak" }, { text: "Cavaliers and Lakers", kind: "strong" }]);
    expect(reasonTerms("Both went to Kentucky").map((term) => term.kind)).toEqual(["weak", "strong"]);
    expect(reasonTerms("Something else")).toEqual([{ text: "Something else", kind: "plain" }]);
  });
});

describe("term colours", () => {
  it("bold white and the dimmer connector colour both hold 4.5:1 on the navy panel and on the latest row", () => {
    for (const background of ["#11246b", "#1b3591", "#0a1646"]) {
      expect(contrastRatio("#ffffff", background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio("#d3dcfa", background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
