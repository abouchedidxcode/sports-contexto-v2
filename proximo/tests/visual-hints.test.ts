import { describe, expect, it } from "vitest";
import { linkPhrase, primaryLink } from "@/engine/connections";
import { buildHints } from "@/engine/hints";
import { loadUniverse } from "@/engine/load";
import { layOut } from "@/components/arcade/jerseyLettering";
import { eraHint, pathHint, factHint, identifierHint, linkVisual } from "@/lib/client/visualHints";

describe("visual hints from revealed text", () => {
  it("keeps the era as broad as the served clue, including truncated and same-decade careers", () => {
    expect(eraHint("Center. Debuted in the late '80s, played into the early '00s."))
      .toEqual({ position: "Center", start: "Late '80s", end: "Early '00s" });
    expect(eraHint("Guard. Career began in or before 1970, played into the '70s."))
      .toMatchObject({ position: "Guard", start: "1970 or earlier", end: "'70s" });
    expect(eraHint("Forward. Debuted in the '90s, played his last season the same decade."))
      .toMatchObject({ position: "Forward", start: "'90s", end: "Same decade" });
  });

  it("keeps every revealed position in words, in clue order", () => {
    const era = ". Debuted in the late '90s, played into the early '10s.";
    expect(eraHint("Point guard and shooting guard" + era)?.position).toBe("Point guard and shooting guard");
    expect(eraHint("Small forward and power forward" + era)?.position).toBe("Small forward and power forward");
    expect(eraHint("Center and wing" + era)).toBeNull();
  });

  it("keeps renamed franchises together and the omitted teams anonymous", () => {
    expect(pathHint("Career path since 1970: SuperSonics/Thunder → Bullets → Jazz → … → Bucks (8 teams)."))
      .toEqual({ since1970: true, count: 8, teams: [
        { name: "SuperSonics/Thunder", code: "SEA" }, { name: "Bullets", code: "WAS" },
        { name: "Jazz", code: "UTA" }, { name: "+4", code: null }, { name: "Bucks", code: "MIL" },
      ] });
    expect(pathHint("Played 5 NBA seasons.")).toBeNull();
    expect(factHint("Played 5 NBA seasons.")).toEqual({ icon: "calendar", label: "5 NBA seasons" });
  });

  it("preserves repeat awards, punctuation, and initial-only clues", () => {
    expect(factHint("Won the NBA MVP award more than once.").label).toBe("Multiple NBA MVPs");
    expect(factHint("Spent 5 seasons as a teammate of J.R. Smith.").label).toContain("J.R. Smith");
    expect(identifierHint("Initials A.C. G.")).toEqual({ letters: ["A", "C", "G"], fact: { icon: null, label: "" } });
    expect(identifierHint("Initials D. R. Won Defensive Player of the Year.")).toMatchObject({ letters: ["D", "R"], fact: { icon: "shield" } });
  });

  it("names what joins two players, and leaves unfamiliar links to their sentence", () => {
    const link = (text: string): ReturnType<typeof linkVisual> => linkVisual({ text, withName: "Tim Duncan" });
    expect(link("Teammates with Tim Duncan (including Spurs 1998\u201301 and Heat 2002\u201303)")).toEqual({ icon: "people", label: "Teammates", note: "Spurs 1998\u2060\u2013\u206001\nHeat 2002\u2060\u2013\u206003" });
    expect(link("Teammates with Tim Duncan")).toMatchObject({ label: "Teammates", note: "" });
    expect(link("Went to Wake Forest, like Tim Duncan")).toEqual({ icon: "college", label: "Wake Forest", note: "Same college" });
    expect(link("Is Tim Duncan's son")).toMatchObject({ label: "His son" });
    expect(link("Is Tim Duncan's a family member")).toMatchObject({ label: "Family" });
    expect(link("Is also an NBA MVP, like Tim Duncan")).toMatchObject({ icon: "crown", label: "NBA MVP" });
    expect(link("Shares a birthday with Tim Duncan")).toBeNull();
  });

  it("draws every connection used by the current roster", () => {
    const universe = loadUniverse();
    const missing = new Set<string>();
    for (const [i, player] of universe.players.entries()) for (const j of universe.players.keys()) {
      if (!player.guessable || !universe.players[j]!.guessable) continue;
      const found = primaryLink(universe, i, j);
      const text = found && linkPhrase(found, player.name, universe.players[j]);
      if (text && !linkVisual({ text, withName: player.name })) missing.add(text);
    }
    expect([...missing]).toEqual([]);
  });

  it("leaves unfamiliar templates for text rendering", () => {
    expect(eraHint("Guard from the 1980s.")).toBeNull();
    expect(pathHint("Career path: Hawks → Unknown.")).toBeNull();
    expect(factHint("Another clue.")).toEqual({ icon: null, label: "Another clue." });
    expect(identifierHint("Mystery initials")).toBeNull();
  });

  it("recognizes the current roster's clues and can draw every jersey code", () => {
    const universe = loadUniverse();
    const codes = new Set<string>();
    const missing = new Set<string>();
    for (const [i] of universe.players.entries()) {
      const [era, career, signature, identifier] = buildHints(universe, i).map((hint) => hint.text);
      if (!eraHint(era!)) missing.add(era!);
      const route = pathHint(career!);
      if (!route && !factHint(career!).icon) missing.add(career!);
      for (const team of route?.teams ?? []) if (team.code) codes.add(team.code);
      if (!factHint(signature!).icon) missing.add(signature!);
      const last = identifierHint(identifier!);
      if (!last || (last.fact.label && !last.fact.icon)) missing.add(identifier!);
    }
    expect([...missing]).toEqual([]);
    for (const code of codes) expect(layOut(code).glyphs.length === code.length).toBe(true);
  });
});
