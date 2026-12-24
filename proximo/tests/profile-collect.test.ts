import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Fetcher } from "@/pipeline/freshness/bbref-check";
import { parseDraft, parseHeightIn, parseProfile } from "@/pipeline/freshness/profile-parse";
import { appendProfileRows, loadProfileRows, parseProfileArgs, parseRowLine, rowLine, runProfiles, selectProfileTargets, type ProfileOptions, type ProfileRow } from "@/pipeline/freshness/profile-check";

const root = process.cwd();
const fixture = (id: string): string => fs.readFileSync(path.join(root, "tests/fixtures/bbref-profiles", `${id}.html`), "utf8");

describe("profile parsers on trimmed real pages (fetched 2026-10-19)", () => {
  it("parses a drafted active player (LeBron James)", () => {
    expect(parseProfile(fixture("jamesle01"))).toMatchObject({ heightIn: 81, weightLb: 250, born: "1984-12-30", draftYear: 2003, draftRound: 1, draftPick: 1, draftTeam: "Cleveland Cavaliers", games: 1622, ppg: 26.8, rpg: 7.5, apg: 7.4 });
  });
  it("marks a player with no Draft line as undrafted (Ben Wallace)", () => {
    expect(parseProfile(fixture("wallabe01"))).toMatchObject({ heightIn: 81, weightLb: 240, born: "1974-09-10", draftYear: null, draftRound: "U", draftPick: null, games: 1088, ppg: 5.7, rpg: 9.6, apg: 1.3 });
  });
  it("parses an old BAA/NBA-era player (Bill Russell)", () => {
    expect(parseProfile(fixture("russebi01"))).toMatchObject({ heightIn: 82, weightLb: 215, born: "1934-02-12", draftYear: 1956, draftRound: 1, draftPick: 2, games: 963, ppg: 15.1, rpg: 22.5, apg: 4.3 });
  });
  it("parses a recent player and a six-foot-plus guard", () => {
    expect(parseProfile(fixture("edwaran01"))).toMatchObject({ heightIn: 76, weightLb: 225, born: "2001-08-05", draftYear: 2020, draftPick: 1, games: 442, ppg: 24.6 });
    expect(parseProfile(fixture("jordami01"))).toMatchObject({ heightIn: 78, weightLb: 198, draftYear: 1984, draftPick: 3, games: 1072, ppg: 30.1, rpg: 6.2, apg: 5.3 });
  });
  it("uses the per-game Career row first and the pullout only as a fallback", () => {
    const html = fixture("jamesle01");
    const noTable = html.replace(/<table[\s\S]*<\/table>/, "");
    expect(parseProfile(noTable)).toMatchObject({ games: 1622, ppg: 26.8 });
    const conflicting = html.replace("<p>26.8</p>", "<p>99.9</p>");
    expect(parseProfile(conflicting).ppg).toBe(26.8);
  });
  it("returns empty fields for a page without a bio block or stats", () => {
    expect(parseProfile("<html><body><h1>x</h1></body></html>")).toMatchObject({ heightIn: null, weightLb: null, born: null, draftRound: null, ppg: null, games: null });
  });
  it("converts heights and rejects malformed ones", () => {
    expect(parseHeightIn("<p><span>6-11</span></p>")).toBe(83);
    expect(parseHeightIn("<p><span>5-3</span></p>")).toBe(63);
    expect(parseHeightIn("<p><span>6-14</span></p>")).toBeNull();
  });
  it("handles a second-round pick and a territorial pick", () => {
    const second = `<div id="meta"><p><strong>Draft:</strong> <a href="/teams/SAS/draft.html">San Antonio Spurs</a>, 2nd round (28th pick, 58th overall), <a href="/draft/NBA_1999.html">1999 NBA Draft</a></p></div>`;
    expect(parseDraft(second)).toEqual({ round: 2, pick: 28, year: 1999, team: "San Antonio Spurs" });
    const territorial = `<div id="meta"><p><strong>Draft:</strong> <a href="/x">Philadelphia Warriors</a>, 1st round (territorial pick), <a href="/draft/BAA_1947.html">1947 BAA Draft</a></p></div>`;
    expect(parseDraft(territorial)).toMatchObject({ round: 1, pick: null, year: 1947 });
  });
});

describe("profile tsv writer", () => {
  const row: ProfileRow = { name: "Test Player", bbrefId: "playete01", heightIn: 83, weightLb: 250, born: "1990-01-02", draftYear: null, draftRound: "U", draftPick: null, ppg: 15, rpg: 7.3, apg: null, games: 400, source: "https://www.basketball-reference.com/players/p/playete01.html", accessed: "2026-10-19" };
  it("writes the fixed column order and round-trips", () => {
    const line = rowLine(row);
    expect(line).toBe("Test Player|playete01|83|250|1990-01-02||U||15.0|7.3||400|https://www.basketball-reference.com/players/p/playete01.html|2026-10-19");
    expect(parseRowLine(line)).toEqual(row);
  });
  it("appends rows after a header and loads them in order", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "profiles-writer-"));
    fs.mkdirSync(path.join(tmp, "pipeline/editorial"), { recursive: true });
    appendProfileRows(tmp, [row]);
    appendProfileRows(tmp, [{ ...row, ppg: 16 }]);
    const text = fs.readFileSync(path.join(tmp, "pipeline/editorial/bbref-profiles.tsv"), "utf8");
    expect(text.split("\n")[0]).toBe("# name|bbrefId|heightIn|weightLb|born|draftYear|draftRound|draftPick|ppg|rpg|apg|games|source|accessed");
    expect(loadProfileRows(tmp).map((r) => r.ppg)).toEqual([15, 16]);
    fs.rmSync(tmp, { recursive: true, force: true });
  });
  it("the committed sidecar has the fixed header", () => {
    const first = fs.readFileSync(path.join(root, "pipeline/editorial/bbref-profiles.tsv"), "utf8").split("\n")[0];
    expect(first).toBe("# name|bbrefId|heightIn|weightLb|born|draftYear|draftRound|draftPick|ppg|rpg|apg|games|source|accessed");
  });
});

describe("profile selection on the committed pack", () => {
  it("covers every answer-pool player in tier then pool order", () => {
    const pools = JSON.parse(fs.readFileSync(path.join(root, "data/pack/answer-pools.json"), "utf8")) as { tiers: Record<string, string[]> };
    const expected = ["1", "2", "3"].flatMap((tier) => pools.tiers[tier] ?? []);
    const { all } = selectProfileTargets(root);
    expect(all.map((p) => p.id)).toEqual(expected);
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
  });
  it("drops players that already have a row and keeps the order", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "profiles-select-"));
    fs.mkdirSync(path.join(tmp, "data"), { recursive: true });
    fs.cpSync(path.join(root, "data/pack"), path.join(tmp, "data/pack"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "pipeline/editorial"), { recursive: true });
    const { all } = selectProfileTargets(tmp);
    const [first, second] = all;
    appendProfileRows(tmp, [{ name: (second as { name: string }).name, bbrefId: "x", heightIn: null, weightLb: null, born: null, draftYear: null, draftRound: null, draftPick: null, ppg: null, rpg: null, apg: null, games: null, source: "", accessed: "2026-10-19" }]);
    const { pending } = selectProfileTargets(tmp);
    expect(pending.length).toBe(all.length - 1);
    expect(pending[0]?.id).toBe(first?.id);
    expect(pending.some((p) => p.id === second?.id)).toBe(false);
    fs.rmSync(tmp, { recursive: true, force: true });
  });
  it("rejects bad flags", () => {
    expect(parseProfileArgs(["--delay-ms=1000"])).toMatch(/at least 6000/);
    expect(parseProfileArgs(["--max-pages=0"])).toMatch(/max-pages/);
    expect(parseProfileArgs(["--bogus"])).toMatch(/Unknown/);
    expect(parseProfileArgs([], new Date("2026-10-19T12:00:00Z"))).toEqual({ maxPages: 150, delayMs: 7000, dryRun: false, today: "2026-10-19" });
  });
});

describe("profile collection run in a temp root", () => {
  let tmp = "";
  const opts: ProfileOptions = { maxPages: 10, delayMs: 7000, dryRun: false, today: "2026-10-19" };
  const players = [
    { id: "ben-wallace", name: "Ben Wallace", debut: 1996 },
    { id: "bill-russell", name: "Bill Russell", debut: 1956 },
    { id: "lebron-james", name: "LeBron James", debut: 2003 },
  ].map((p) => ({ ...p, aliases: [], active: false, tier: 1, stature: 1, pop: null, stints: [[p.debut, "BOS"]] }));
  const snapshot = (dir: string): string[] => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name)).sort();
  const pageFor = (url: string): string | null => {
    const id = /\/([a-z]+\d{2})\.html$/.exec(url)?.[1];
    return id && fs.existsSync(path.join(root, "tests/fixtures/bbref-profiles", `${id}.html`)) ? fixture(id) : null;
  };
  const okFetcher: Fetcher = async (url) => {
    if (url.endsWith("/robots.txt")) return { status: 200, body: "User-agent: *\nDisallow: /nothing/\n" };
    const body = pageFor(url);
    return body ? { status: 200, body } : { status: 404, body: "" };
  };

  beforeAll(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "profiles-run-"));
    fs.mkdirSync(path.join(tmp, "data/pack"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "pipeline/editorial"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "data/pack/pack.json"), JSON.stringify({ players }));
    fs.writeFileSync(path.join(tmp, "data/pack/answer-pools.json"), JSON.stringify({ tiers: { "1": ["ben-wallace", "bill-russell", "lebron-james"] } }));
    fs.writeFileSync(path.join(tmp, "pipeline/editorial/bbref-ids.tsv"), "# name|bbrefId|verifiedOn\nBill Russell|russebi01|2026-10-17\n");
  });
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

  it("writes only the sidecar and the ids cache, verifies identity, and resolves unknown ids", async () => {
    const before = snapshot(tmp);
    const result = await runProfiles(opts, { fetcher: okFetcher, sleep: async () => undefined, root: tmp });
    expect(result.code).toBe(0);
    expect(result.summary.rows.map((r) => r.name)).toEqual(["Ben Wallace", "Bill Russell", "LeBron James"]);
    const changed = snapshot(tmp);
    expect(changed.filter((f) => !before.includes(f)).map((f) => path.relative(tmp, f))).toEqual(["pipeline/editorial/bbref-profiles.tsv"]);
    expect(fs.readFileSync(path.join(tmp, "data/pack/pack.json"), "utf8")).toBe(JSON.stringify({ players }));
    const ids = fs.readFileSync(path.join(tmp, "pipeline/editorial/bbref-ids.tsv"), "utf8");
    expect(ids).toContain("Ben Wallace|wallabe01|2026-10-19");
    expect(ids).toContain("LeBron James|jamesle01|2026-10-19");
    expect(ids.match(/Bill Russell/g)).toHaveLength(1);
    expect(loadProfileRows(tmp).find((r) => r.name === "Ben Wallace")).toMatchObject({ draftRound: "U", heightIn: 81 });
  });
  it("selects nothing once every player has a row", async () => {
    const calls: string[] = [];
    const result = await runProfiles(opts, { fetcher: async (url) => { calls.push(url); return okFetcher(url); }, sleep: async () => undefined, root: tmp });
    expect(result.summary.rows).toHaveLength(0);
    expect(result.summary.remaining).toBe(0);
    expect(calls.filter((u) => u.includes("/players/"))).toHaveLength(0);
  });
  it("dry run writes nothing and fetches nothing", async () => {
    const before = fs.readFileSync(path.join(tmp, "pipeline/editorial/bbref-profiles.tsv"), "utf8");
    let fetched = 0;
    const result = await runProfiles({ ...opts, dryRun: true }, { fetcher: async () => { fetched += 1; return { status: 200, body: "" }; }, sleep: async () => undefined, root: tmp });
    expect(fetched).toBe(0);
    expect(result.stdout).toContain("Dry run");
    expect(fs.readFileSync(path.join(tmp, "pipeline/editorial/bbref-profiles.tsv"), "utf8")).toBe(before);
  });
});

describe("profile collection blocking", () => {
  const blocks: Array<[string, { status: number; body: string }]> = [
    ["403", { status: 403, body: "Forbidden" }],
    ["429", { status: 429, body: "Too many requests" }],
    ["a challenge page", { status: 200, body: "<html><title>Just a moment...</title></html>" }],
  ];
  for (const [label, response] of blocks) {
    it(`stops at ${label}, keeps earlier rows and exits 3`, async () => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "profiles-block-"));
      fs.mkdirSync(path.join(tmp, "data/pack"), { recursive: true });
      fs.mkdirSync(path.join(tmp, "pipeline/editorial"), { recursive: true });
      const players = [{ id: "ben-wallace", name: "Ben Wallace", debut: 1996 }, { id: "bill-russell", name: "Bill Russell", debut: 1956 }, { id: "lebron-james", name: "LeBron James", debut: 2003 }]
        .map((p) => ({ ...p, aliases: [], active: false, tier: 1, stature: 1, pop: null, stints: [[p.debut, "BOS"]] }));
      fs.writeFileSync(path.join(tmp, "data/pack/pack.json"), JSON.stringify({ players }));
      fs.writeFileSync(path.join(tmp, "data/pack/answer-pools.json"), JSON.stringify({ tiers: { "1": ["ben-wallace", "bill-russell", "lebron-james"] } }));
      let playerFetches = 0;
      const fetcher: Fetcher = async (url) => {
        if (url.endsWith("/robots.txt")) return { status: 200, body: "User-agent: *\nDisallow: /nothing/\n" };
        playerFetches += 1;
        if (playerFetches === 1) return { status: 200, body: fixture("wallabe01") };
        return response;
      };
      const result = await runProfiles({ maxPages: 10, delayMs: 7000, dryRun: false, today: "2026-10-19" }, { fetcher, sleep: async () => undefined, root: tmp });
      expect(result.code).toBe(3);
      expect(playerFetches).toBe(2);
      expect(result.summary.stopped).toBeTruthy();
      expect(loadProfileRows(tmp).map((r) => r.name)).toEqual(["Ben Wallace"]);
      fs.rmSync(tmp, { recursive: true, force: true });
    });
  }
  it("stops when robots.txt disallows /players/", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "profiles-robots-"));
    fs.mkdirSync(path.join(tmp, "data/pack"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "pipeline/editorial"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "data/pack/pack.json"), JSON.stringify({ players: [{ id: "ben-wallace", name: "Ben Wallace", debut: 1996, tier: 1, stints: [] }] }));
    fs.writeFileSync(path.join(tmp, "data/pack/answer-pools.json"), JSON.stringify({ tiers: { "1": ["ben-wallace"] } }));
    let fetched = 0;
    const fetcher: Fetcher = async (url) => { fetched += 1; return url.endsWith("/robots.txt") ? { status: 200, body: "User-agent: *\nDisallow: /players/\n" } : { status: 200, body: "" }; };
    const result = await runProfiles({ maxPages: 10, delayMs: 7000, dryRun: false, today: "2026-10-19" }, { fetcher, sleep: async () => undefined, root: tmp });
    expect(result.code).toBe(3);
    expect(fetched).toBe(1);
    expect(fs.existsSync(path.join(tmp, "pipeline/editorial/bbref-profiles.tsv"))).toBe(false);
    fs.rmSync(tmp, { recursive: true, force: true });
  });
});
