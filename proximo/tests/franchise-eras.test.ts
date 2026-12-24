import { describe, expect, it } from "vitest";
import { loadUniverse } from "@/engine/load";
import { teamNamesAcross } from "@/engine/franchises";
import { careerPath } from "@/engine/hints";
import { answerCardFor } from "@/engine/carryover";
import type { Player } from "@/engine/types";

const u = loadUniverse();
const byName = (name: string): Player => {
  const found = u.players.find((player) => player.name === name);
  if (!found) throw new Error(`player not in the pack: ${name}`);
  return found;
};

describe("teamNamesAcross", () => {
  it("shows both names when seasons span a rename, in era order", () => {
    expect(teamNamesAcross("OKC", [2009, 2007, 2008])).toBe("SuperSonics/Thunder");
    expect(teamNamesAcross("NOP", [2012, 2013, 2014])).toBe("Hornets/Pelicans");
    expect(teamNamesAcross("WAS", [1996, 1997])).toBe("Bullets/Wizards");
  });

  it("shows one name when the seasons sit inside one era, and never repeats a name", () => {
    expect(teamNamesAcross("OKC", [2008, 2012, 2015])).toBe("Thunder");
    expect(teamNamesAcross("OKC", [2005, 2006])).toBe("SuperSonics");
    expect(teamNamesAcross("BOS", [1990, 2010])).toBe("Celtics");
    expect(teamNamesAcross("LAL", [])).toBe("Lakers");
  });
});

describe("career path across a franchise rename", () => {
  it("Kevin Durant reads SuperSonics/Thunder, from the roster ledger's OKC seasons 2007 to 2015", () => {
    const durant = byName("Kevin Durant");
    const okcSeasons = durant.stints.filter(([, franchise]) => franchise === "OKC").map(([season]) => season);
    expect(Math.min(...okcSeasons)).toBe(2007);
    expect(Math.max(...okcSeasons)).toBeGreaterThanOrEqual(2015);
    expect(careerPath(durant)).toBe("Career path: SuperSonics/Thunder → Warriors → Nets → Suns → Rockets.");
  });

  it("a player who only ever wore one era's name keeps that single name", () => {
    const westbrook = byName("Russell Westbrook");
    expect(careerPath(westbrook).split("→")[0]).toContain("Thunder");
    expect(careerPath(westbrook)).not.toContain("SuperSonics");
  });

  it("the result card lists the combined name once and keeps the player's other teams", () => {
    const card = answerCardFor(u, byName("Kevin Durant"));
    expect(card.teams[0]).toBe("SuperSonics/Thunder");
    expect(card.teams.filter((team) => team.includes("Thunder"))).toHaveLength(1);
  });
});
