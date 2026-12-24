import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { TvGames } from "@/components/arcade/TvGamesCard";
import { FRANCHISE_NAMES } from "@/engine/franchises";
import { franchiseFullNameAt } from "@/engine/franchise-full-names";
import { leadLine, tvCard, watchHref, whenLine } from "@/lib/client/tvGames";
import { parseAnswer } from "@/lib/client/validate";
import { franchiseOf, loadGames, parseFeed } from "@/lib/server/games";
import type { TvGame } from "@/lib/shared/games";
import type { AnswerCard } from "@/lib/shared/types";
import { currentTeams } from "@/pipeline/lib/current-teams";

const card = (name: string, now?: string): AnswerCard => ({ id: name, name, years: "", teams: [], college: null, country: null, note: "", franchise: "SAS", links: [], next: null, ...(now ? { now } : {}) });
const game = (away: string, home: string, start: string, extra: Partial<TvGame> = {}): TvGame => ({
  day: "2026-12-25", start, end: new Date(Date.parse(start) + 150 * 60_000).toISOString(), timeConfirmed: true, away, home, neutral: false, channel: "ESPN", path: `/nba/${away}-at-${home}/`.toLowerCase(), ...extra,
});
const NOON = Date.parse("2026-12-25T15:00:00Z");
const early = game("SAS", "NYK", "2026-12-25T17:00:00Z");
const late = game("DEN", "GSW", "2026-12-26T03:30:00Z");
const local = game("CHI", "ATL", "2026-12-25T18:00:00Z", { channel: null });

describe("which games the card shows", () => {
  it("leads with a chain player's team, national TV before an earlier local game", () => {
    const shown = tvCard([early, local, late], [card("Tim Duncan"), card("Trae Young", "ATL"), card("Nikola Jokić", "DEN")], NOON);
    expect(shown?.lead).toEqual({ game: late, match: { name: "Nikola Jokić", team: "DEN" } });
    expect(shown?.rows.map((row) => [row.game.home, row.match?.name])).toEqual([["NYK", undefined], ["ATL", "Trae Young"]]);
  });
  it("lists only national games when nobody in the chain plays", () => {
    const shown = tvCard([early, local, late], [card("Tim Duncan")], NOON);
    expect(shown).toMatchObject({ when: "today", lead: null, national: true });
    expect(shown?.rows.map((row) => row.game.home)).toEqual(["NYK", "GSW"]);
  });
  it("falls back to the day's first games when none are national, and never lists more than four", () => {
    const six = ["ATL", "BOS", "CHA", "CLE", "DAL", "DET"].map((home, i) => game("CHI", home, `2026-12-25T${17 + i}:00:00Z`, { channel: null, path: `/nba/${home.toLowerCase()}/` }));
    const shown = tvCard(six, [], NOON);
    expect(shown?.national).toBe(false);
    expect(shown?.rows.map((row) => row.game.home)).toEqual(["ATL", "BOS", "CHA", "CLE"]);
    expect(tvCard(six, [card("Jayson Tatum", "BOS")], NOON)?.rows).toHaveLength(0);
  });
  it("drops finished games, turns to tomorrow once today is over, and shows nothing past that", () => {
    const tomorrow = game("PHX", "DAL", "2026-12-27T01:00:00Z", { day: "2026-12-26" });
    expect(tvCard([early, late, tomorrow], [], Date.parse("2026-12-25T21:00:00Z"))?.rows.map((row) => row.game.home)).toEqual(["GSW"]);
    expect(tvCard([early, tomorrow], [], Date.parse("2026-12-25T21:00:00Z"))).toMatchObject({ when: "tomorrow" });
    expect(tvCard([tomorrow], [], Date.parse("2026-12-24T15:00:00Z"))).toBeNull();
    expect(tvCard([], [], NOON)).toBeNull();
  });
});

describe("the words on the card", () => {
  it("writes the lead line, possessives included", () => {
    expect(leadLine({ name: "Luka Dončić", team: "LAL" }, "today")).toBe("Luka Dončić’s Lakers play today");
    expect(leadLine({ name: "Harrison Barnes", team: "SAS" }, "tomorrow")).toBe("Harrison Barnes’ Spurs play tomorrow");
  });
  it("gives the Eastern time and channel, and only what is known", () => {
    expect(whenLine(early, NOON)).toBe("12\u00a0PM\u00a0ET on ESPN");
    expect(whenLine(late, NOON)).toBe("10:30\u00a0PM\u00a0ET on ESPN");
    expect(whenLine(local, NOON)).toBe("1\u00a0PM\u00a0ET");
    expect(whenLine(early, Date.parse("2026-12-25T18:00:00Z"))).toBe("On now, ESPN");
    expect(whenLine({ ...local, timeConfirmed: false }, NOON)).toBe("Time to be confirmed");
  });
  it("links every game to its Watch My Sports page, tagged by spot, in a new tab", () => {
    const html = renderToStaticMarkup(<TvGames games={[early, late]} chain={[card("Nikola Jokić", "DEN")]} now={NOON} />);
    expect(html).toContain("Nikola Jokić’s Nuggets play today");
    expect(html).toContain("https://watchmysports.com/nba/den-at-gsw/?utm_source=proximo&amp;utm_medium=referral&amp;utm_campaign=results-card&amp;utm_content=match");
    expect(html.match(/<a /g)).toHaveLength(3);
    expect(html.match(/target="_blank" rel="noopener"/g)).toHaveLength(3);
    expect(html).not.toMatch(/\b(wrong|invalid|failed|incorrect)\b/i);
    expect(watchHref("/nba/tonight/", "all")).toContain("utm_content=all");
  });
  it("ends with a how to watch link for tonight, or tomorrow once today is over", () => {
    const tomorrow = game("PHX", "DAL", "2026-12-27T01:00:00Z", { day: "2026-12-26" });
    expect(renderToStaticMarkup(<TvGames games={[early]} chain={[]} now={NOON} />)).toContain(">How to watch NBA tonight<");
    expect(renderToStaticMarkup(<TvGames games={[early]} chain={[card("Jalen Brunson", "NYK")]} now={NOON} />)).toContain(">How to watch NBA tonight<");
    expect(renderToStaticMarkup(<TvGames games={[early, tomorrow]} chain={[]} now={Date.parse("2026-12-25T21:00:00Z")} />)).toContain(">How to watch NBA tomorrow<");
  });
  it("renders nothing without games", () => {
    expect(renderToStaticMarkup(<TvGames games={[]} chain={[]} now={NOON} />)).toBe("");
  });
});

describe("reading the schedule feed", () => {
  const raw = { ...early, away: "San Antonio Spurs", home: "New York Knicks" };
  const feed = (games: unknown[], generatedAt = "2026-12-25T14:00:00.000Z"): unknown => ({ generatedAt, games });
  afterEach(() => vi.unstubAllGlobals());

  it("knows every NBA team by its full name, both spellings of the Clippers included", () => {
    for (const id of Object.keys(FRANCHISE_NAMES).filter((key) => !key.startsWith("ABA-"))) expect(franchiseOf(franchiseFullNameAt(id, 2026))).toBe(id);
    expect(franchiseOf("LA Clippers")).toBe("LAC");
    expect(franchiseOf("Real Madrid")).toBeNull();
  });
  it("keeps good games and skips odd ones", () => {
    const bad = [{ ...raw, home: "Real Madrid" }, { ...raw, path: "https://example.com/" }, { ...raw, start: "soon" }, null];
    expect(parseFeed(feed([raw, ...bad]), new Date(NOON))).toEqual([early]);
  });
  it("ignores a feed that stopped updating or is not a feed", () => {
    expect(parseFeed(feed([raw], "2026-12-23T14:00:00.000Z"), new Date(NOON))).toEqual([]);
    expect(parseFeed("<html>", new Date(NOON))).toEqual([]);
  });
  it("gives no games when the other site does not answer", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await loadGames()).toEqual([]);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 404 })));
    expect(await loadGames()).toEqual([]);
  });
});

describe("who counts as playing for a team now", () => {
  const key = (name: string): string => name.toLowerCase();
  const player = (name: string, active = true): { id: string; name: string; active: boolean } => ({ id: key(name).replace(/ /g, "-"), name, active });
  it("uses the latest confirmed check and leaves everyone else out", () => {
    const rows = [
      ["Moved Man", "BOS", "moved", "", "2026-10-18"], ["Moved Man", "MIA", "moved", "", "2026-12-21"], ["Free Agent", "LAL", "same", "", "2026-10-18"],
      ["Free Agent", "-", "none", "", "2026-12-21"], ["Old Star", "CHI", "same", "", "2026-12-21"], ["Same Day", "NYK", "same", "", "2026-10-18"], ["Same Day", "PHX", "moved", "", "2026-10-18"],
    ];
    const players = [player("Moved Man"), player("Free Agent"), player("Old Star", false), player("Same Day"), player("Never Checked")];
    expect(currentTeams(players, rows, key)).toEqual({ "moved-man": "MIA", "same-day": "PHX" });
  });
  it("survives a saved game, and older saves without it still load", () => {
    expect(parseAnswer(card("Nikola Jokić", "DEN"))?.now).toBe("DEN");
    expect(parseAnswer(card("Nikola Jokić"))).not.toHaveProperty("now");
  });
});
