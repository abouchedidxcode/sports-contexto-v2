import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Player } from "@/engine/types";
import file from "@/data/pack/player-pages.json";
import { PLAYER_PAGES, playerDescription, playerTitle, teamsAnswer, teammatesAnswer } from "@/lib/seo/playerPages";
import { SITE_NAME } from "@/lib/seo/site";
import { fullHistory, witnessedStints, type RawPair } from "@/pipeline/player-history";
import { matchReason } from "@/pipeline/match-reason";
import { buildPlayerPages, seasonRuns, teamRows } from "@/pipeline/player-pages";

const ROOT = path.resolve(__dirname, "..");
const page = (slug: string): (typeof PLAYER_PAGES)[number] => {
  const found = PLAYER_PAGES.find((item) => item.slug === slug);
  if (!found) throw new Error(`no page for ${slug}`);
  return found;
};

describe("spoiler safety", () => {
  const sources = ["pipeline/player-pages.ts", "pipeline/player-history.ts", "pipeline/match-reason.ts", "lib/seo/playerPages.ts", "lib/seo/playerPageTypes.ts", "components/players/PlayerSections.tsx", "app/hoops/players/page.tsx", "app/hoops/players/[slug]/page.tsx"];
  it.each(sources)("%s never touches puzzle data", (source) => {
    const imports = fs.readFileSync(path.join(ROOT, source), "utf8").split("\n").filter((line) => /^import |readFileSync|import\(/.test(line)).join("\n");
    expect(imports).not.toMatch(/gauntlet|chain|schedule|bands|answer-pools|puzzle|lib\/server|hints|carryover/i);
  });
  it("publishes no field that ranks, grades or dates a player for the puzzle", () => {
    const keys = new Set<string>();
    JSON.stringify(file, (key: string, value: unknown) => { keys.add(key); return value; });
    for (const banned of ["rank", "tier", "band", "difficulty", "guessable", "pop", "stature", "day"]) expect(keys.has(banned)).toBe(false);
  });
});

describe("page data", () => {
  it("is in step with the pack and the page list", () => {
    expect(buildPlayerPages(ROOT)).toEqual(file);
  });
  it("is about 100 distinct players", () => {
    expect(PLAYER_PAGES.length).toBeGreaterThanOrEqual(80);
    expect(PLAYER_PAGES.length).toBeLessThanOrEqual(110);
    expect(new Set(PLAYER_PAGES.map((item) => item.slug)).size).toBe(PLAYER_PAGES.length);
    expect(new Set(PLAYER_PAGES.map((item) => item.id)).size).toBe(PLAYER_PAGES.length);
    expect(PLAYER_PAGES.every((item) => /^[a-z0-9-]+$/.test(item.slug))).toBe(true);
  });
  it("gives every page its own teams, teammates and matches", () => {
    for (const item of PLAYER_PAGES) {
      expect(item.teams.length, item.slug).toBeGreaterThan(0);
      expect(item.teammates.length, item.slug).toBeGreaterThan(0);
      expect(item.matches, item.slug).toHaveLength(8);
      expect(item.matches.some((match) => match.id === item.id)).toBe(false);
    }
    const bodies = PLAYER_PAGES.map((item) => `${teamsAnswer(item)} ${teammatesAnswer(item)}`);
    expect(new Set(bodies).size).toBe(PLAYER_PAGES.length);
  });
  it("keeps both teams of a mid-season move", () => {
    expect(teamsAnswer(page("rodney-stuckey"))).toBe("Rodney Stuckey played for the Detroit Pistons and the Indiana Pacers from 2007-08 to 2016-17.");
    expect(page("john-salley").teamNames).toEqual(["Detroit Pistons", "Miami Heat", "Toronto Raptors", "Chicago Bulls", "Los Angeles Lakers"]);
    expect(page("steve-smith").name).toBe("Steve Smith");
  });
  it("fits search snippets and avoids banned words", () => {
    for (const item of PLAYER_PAGES) {
      expect(`${playerTitle(item)} | ${SITE_NAME}`.length, item.slug).toBeLessThanOrEqual(65);
      expect(playerDescription(item).length, item.slug).toBeGreaterThanOrEqual(110);
      expect(playerDescription(item).length, item.slug).toBeLessThanOrEqual(170);
      expect(`${teamsAnswer(item)} ${teammatesAnswer(item)}`).not.toMatch(/\b(wrong|invalid|failed|incorrect)\b|undefined|NaN/i);
    }
  });
});

describe("match reasons", () => {
  it("reads like a fan, not a data label", () => {
    expect(page("zach-lavine").matches[0]).toMatchObject({ name: "Andrew Wiggins", why: "Timberwolves teammates, same 2014 rookie class" });
    expect(matchReason([{ kind: "debutClass", text: "Rookie classes a year or two apart", points: 5 }, { kind: "teammate", text: "Teammates for 1 season", points: 4 }], "Bulls")).toBe("Bulls teammates, came into the league a year or two apart");
  });
  it("gives every match a reason without label punctuation", () => {
    for (const match of PLAYER_PAGES.flatMap((item) => item.matches)) expect(match.why).toMatch(/^[A-Z0-9][^;]+$/);
    expect(PLAYER_PAGES.flatMap((item) => item.matches).filter((match) => /Teammates:|former teammates/i.test(match.why))).toEqual([]);
  });
});

describe("history merge", () => {
  const player = (stints: Player["stints"]): Player => ({ stints }) as Player;
  const pairs = (count: number, season: number, team: string): RawPair[] => Array.from({ length: count }, (_, index): RawPair => ["me", `${team}-${index}`, [season], 10, 0, [team]]);
  it("adds a team confirmed by enough teammates and drops an unconfirmed ledger team", () => {
    const seen = witnessedStints([...pairs(6, 2001, "TOR"), ...pairs(6, 2001, "MIA"), ...pairs(6, 2002, "TOR"), ...pairs(2, 2003, "UTA")]).get("me") ?? new Map<string, number>();
    expect(fullHistory(player([[2001, "MIA"], [2002, "DEN"], [2003, "BOS"]]), seen)).toEqual([[2001, "TOR"], [2001, "MIA"], [2002, "TOR"], [2003, "BOS"]]);
  });
  it("ignores pairs that cannot say which team belongs to which season", () => {
    expect(witnessedStints([["a", "b", [2001, 2002], 10, 0, ["TOR", "MIA"]]]).size).toBe(0);
  });
  it("formats runs and separates a return to an old team", () => {
    expect(seasonRuns([1999, 2000, 2003])).toBe("1999-00 to 2000-01, 2003-04");
    expect(teamRows([[2000, "UTA"], [2001, "SAC"], [2002, "UTA"]]).map((row) => row.team)).toEqual(["Utah Jazz", "Sacramento Kings", "Utah Jazz"]);
  });
});
