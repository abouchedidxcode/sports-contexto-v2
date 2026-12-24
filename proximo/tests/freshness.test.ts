import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { BBR_TO_FRANCHISE, candidateIds, isAllowedUrl, isBlockPage, isBlockStatus, mapTeamCode, parsePlayerPage, playerUrl, robotsAllowsPlayers, verifyIdentity } from "@/pipeline/freshness/bbref";
import { decideRow, parseArgs, runCheck, type CheckOptions, type Fetcher } from "@/pipeline/freshness/bbref-check";
import { buildCandidates, loadIds, loadPackPlayers, nextBatchPath, selectOrder, unconfirmedAnswers } from "@/pipeline/freshness/bbref-select";
import { isRunDay, tradeDeadline } from "@/pipeline/freshness/cadence";
import { run as cadenceCli } from "@/pipeline/freshness/cadence-cli";

const root = process.cwd();

function page(opts: { name: string; debut: number; team?: string; extraRows?: string }): string {
  const team = opts.team ? `<p><strong>Team</strong>: <a href='/teams/${opts.team}/2027.html'>Some Team</a></p>` : `<p><strong>Position:</strong> Guard</p>`;
  return `<html><body><h1>\n<span>${opts.name}</span>\n</h1>${team}<table><tbody>${opts.extraRows ?? ""}<tr id="per_game_stats.${opts.debut + 1}" ><th data-stat="year_id"><a href="/x">${opts.debut}-${String(opts.debut + 1).slice(2)}</a></th></tr><tr id="per_game_stats.${opts.debut + 5}" ></tr></tbody></table></body></html>`;
}

describe("bbref parsing", () => {
  it("parses a normal page", () => {
    expect(parsePlayerPage(page({ name: "Nikola Jokić", debut: 2015, team: "DEN" }))).toEqual({ name: "Nikola Jokić", firstSeason: 2015, teamCode: "DEN" });
  });
  it("skips did-not-play rows when finding the first season", () => {
    const rows = `<tr id="per_game_stats.2015" class="partial_table"><th data-stat="year_id">2014-15</th><td>Did not play - other pro league (Serbia)</td></tr>`;
    expect(parsePlayerPage(page({ name: "Nikola Jokić", debut: 2015, team: "DEN", extraRows: rows })).firstSeason).toBe(2015);
  });
  it("returns a null team when the page has no Team: line", () => {
    expect(parsePlayerPage(page({ name: "Jeff Green", debut: 2007 })).teamCode).toBeNull();
  });
  it("detects a name mismatch and a wrong first season", () => {
    const player = { name: "Jalen Green", debut: 2021 };
    expect(verifyIdentity(parsePlayerPage(page({ name: "JaMychal Green", debut: 2014, team: "LAC" })), player).ok).toBe(false);
    expect(verifyIdentity(parsePlayerPage(page({ name: "Jalen Green", debut: 2012, team: "HOU" })), player).ok).toBe(false);
    expect(verifyIdentity(parsePlayerPage(page({ name: "Jalen Green", debut: 2021, team: "HOU" })), player).ok).toBe(true);
  });
  it("accepts a first season one year off (draft-year convention) and folds diacritics and suffixes", () => {
    expect(verifyIdentity(parsePlayerPage(page({ name: "Dario Saric", debut: 2015 })), { name: "Dario Šarić", debut: 2016 }).ok).toBe(true);
    expect(verifyIdentity(parsePlayerPage(page({ name: "Tim Hardaway Jr.", debut: 2013 })), { name: "Tim Hardaway Jr.", debut: 2013 }).ok).toBe(true);
  });
  it("recognizes block pages and statuses", () => {
    expect(isBlockPage("")).toBe(true);
    expect(isBlockPage("<html><title>Just a moment...</title></html>")).toBe(true);
    expect(isBlockPage('<div id="cf-chl-widget"></div>')).toBe(true);
    expect(isBlockPage(page({ name: "Ja Morant", debut: 2019, team: "POR" }))).toBe(false);
    expect([403, 429].every(isBlockStatus)).toBe(true);
    expect([200, 404, 500].some(isBlockStatus)).toBe(false);
  });
  it("reads robots.txt rules for /players/ with wildcards", () => {
    expect(robotsAllowsPlayers("User-agent: *\nDisallow: */shooting/\n").allowed).toBe(true);
    expect(robotsAllowsPlayers("User-agent: *\nDisallow: /players/\n").allowed).toBe(false);
    expect(robotsAllowsPlayers("User-agent: OtherBot\nDisallow: /\n").allowed).toBe(true);
    expect(robotsAllowsPlayers("User-agent: ProximoHoopsDataCheck\nDisallow: /\n").allowed).toBe(false);
  });
});

describe("team code mapping", () => {
  it("maps the renamed codes and returns unknown-team without guessing", () => {
    expect(mapTeamCode("PHO")).toEqual({ status: "ok", franchise: "PHX" });
    expect(mapTeamCode("BRK")).toEqual({ status: "ok", franchise: "BKN" });
    expect(mapTeamCode("CHO")).toEqual({ status: "ok", franchise: "CHA" });
    expect(mapTeamCode("TOT")).toEqual({ status: "unknown-team", code: "TOT" });
  });
  it("covers every franchise code the pack uses", () => {
    const franchises = new Set<string>();
    for (const player of loadPackPlayers(root)) for (const [, code] of player.stints) if (!code.startsWith("ABA-")) franchises.add(code);
    const targets = new Set(Object.values(BBR_TO_FRANCHISE));
    expect([...franchises].filter((code) => !targets.has(code))).toEqual([]);
    expect(franchises.size).toBe(30);
  });
});

describe("id candidates", () => {
  it("builds lastname5 + firstname2 + 01..04", () => {
    expect(candidateIds("Nikola Jokić")).toEqual(["jokicni01", "jokicni02", "jokicni03", "jokicni04"]);
    expect(candidateIds("Shai Gilgeous-Alexander")[0]).toBe("gilgesh01");
    expect(candidateIds("Karl-Anthony Towns")[0]).toBe("townska01");
    expect(candidateIds("Dennis Schröder")[0]).toBe("schrode01");
    expect(candidateIds("Jonas Valančiūnas")[0]).toBe("valanjo01");
    expect(candidateIds("A.C. Green")[0]).toBe("greenac01");
    expect(candidateIds("Nick Van Exel")[0]).toBe("vanexni01");
  });
  it("tries 02 first for generational suffixes because the father usually owns 01", () => {
    expect(candidateIds("Tim Hardaway Jr.")).toEqual(["hardati02", "hardati01", "hardati03", "hardati04"]);
    expect(candidateIds("Gary Payton II")[0]).toBe("paytoga02");
  });
  it("only forms the allowed player url shape", () => {
    expect(playerUrl("jokicni01")).toBe("https://www.basketball-reference.com/players/j/jokicni01.html");
    expect(playerUrl("../x")).toBeNull();
    expect(isAllowedUrl("https://www.basketball-reference.com/players/j/jokicni01.html")).toBe(true);
    expect(isAllowedUrl("https://www.basketball-reference.com/leagues/NBA_2026_transactions.html")).toBe(false);
    expect(isAllowedUrl("https://example.com/players/j/jokicni01.html")).toBe(false);
  });
});

describe("selection order on the committed data", () => {
  const order = selectOrder(buildCandidates(root));
  it("lists flagged players first, then never-checked, then oldest accessed", () => {
    const groups = order.map((c) => c.group);
    const firstNever = groups.indexOf("never-checked");
    const firstOldest = groups.indexOf("oldest");
    expect(groups.slice(0, firstNever).every((g) => g === "flagged")).toBe(true);
    expect(firstNever).toBeGreaterThan(0);
    expect(firstOldest).toBeGreaterThan(firstNever);
    expect(groups.slice(firstNever, firstOldest).every((g) => g === "never-checked")).toBe(true);
    const flagged = order.filter((c) => c.group === "flagged");
    expect(flagged.every((c) => c.lastRow && ["none", "mismatch-id"].includes(c.lastRow.status))).toBe(true);
    const dates = order.filter((c) => c.group === "oldest").map((c) => c.accessed ?? "");
    expect([...dates].sort()).toEqual(dates);
  });
  it("contains only active players, each once", () => {
    expect(order.every((c) => c.player.active)).toBe(true);
    expect(new Set(order.map((c) => c.key)).size).toBe(order.length);
  });
  it("dry-run lists the selection without touching the network", async () => {
    const fetcher: Fetcher = () => { throw new Error("network used in dry run"); };
    const opts = parseArgs(["--dry-run", "--max-pages=20", "--today=2026-10-19"]) as CheckOptions;
    const result = await runCheck(opts, { fetcher, sleep: async () => undefined, root });
    expect(result.code).toBe(0);
    expect(result.stdout).toContain("would check 20 of");
    expect(result.stdout.split("\n").filter((l) => /^\d+\. /.test(l))).toHaveLength(20);
  });
  it("seeds the ids cache from the existing sidecars", () => {
    const ids = loadIds(root);
    expect(ids.size).toBeGreaterThan(150);
    expect([...ids.values()].find((r) => r.name.startsWith("Nikola Joki"))?.id).toBe("jokicni01");
  });
});

describe("argument checks", () => {
  it("enforces the minimum delay and the hard page cap", () => {
    expect(parseArgs(["--delay-ms=5999"])).toMatch(/at least 6000/);
    expect(parseArgs(["--max-pages=401"])).toMatch(/max-pages/);
    expect(parseArgs(["--bogus"])).toMatch(/Unknown argument/);
    expect((parseArgs([]) as CheckOptions).maxPages).toBe(150);
    expect((parseArgs(["--full-audit"]) as CheckOptions).maxPages).toBe(400);
  });
});

describe("row decisions", () => {
  const order = selectOrder(buildCandidates(root));
  const candidate = order.find((c) => c.lastRow?.status === "none") ?? order[0];
  it("emits nothing when a flagged player is still none, and a row when a team appears", () => {
    if (!candidate) throw new Error("no candidate");
    expect(decideRow(candidate, null, "none", "u", "2026-10-26", false)).toBeNull();
    const row = decideRow(candidate, "BOS", "team", "u", "2026-10-26", false);
    expect(row?.status === "moved" || row?.status === "same").toBe(true);
  });
});

describe("the script writes only sidecar files and the ids cache", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "freshness-"));
  const snapshot = (): Map<string, string> => {
    const out = new Map<string, string>();
    const walk = (dir: string): void => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const full = path.join(dir, e.name); if (e.isDirectory()) walk(full); else out.set(path.relative(tmp, full), fs.readFileSync(full, "utf8")); } };
    walk(tmp);
    return out;
  };
  beforeAll(() => {
    fs.mkdirSync(path.join(tmp, "data/pack"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "pipeline/editorial"), { recursive: true });
    fs.copyFileSync(path.join(root, "data/pack/pack.json"), path.join(tmp, "data/pack/pack.json"));
    for (const f of fs.readdirSync(path.join(root, "pipeline/editorial")).filter((n) => /^(verified-current-teams|bbref-ids)/.test(n))) fs.copyFileSync(path.join(root, "pipeline/editorial", f), path.join(tmp, "pipeline/editorial", f));
  });
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const opts = (extra: string[]): CheckOptions => parseArgs(["--max-pages=3", "--today=2026-10-26", ...extra]) as CheckOptions;
  const players = loadPackPlayers(root);
  const first = selectOrder(buildCandidates(root))[0]?.player;
  const robots = { status: 200, body: "User-agent: *\nDisallow: */shooting/\n" };
  const sleeps: number[] = [];
  const sleep = async (ms: number): Promise<void> => { sleeps.push(ms); };

  it("writes the next batch file and nothing else on a good run", async () => {
    if (!first) throw new Error("no player");
    const before = snapshot();
    const expectedBatch = path.basename(nextBatchPath(tmp));
    const urls: string[] = [];
    const fetcher: Fetcher = async (url) => {
      urls.push(url);
      if (url.endsWith("robots.txt")) return robots;
      return { status: 200, body: page({ name: first.name, debut: first.debut, team: "BOS" }) };
    };
    const result = await runCheck(opts([]), { fetcher, sleep, root: tmp });
    expect(result.code).toBe(0);
    const after = snapshot();
    const changed = [...after.keys()].filter((k) => before.get(k) !== after.get(k));
    expect(changed.every((k) => /^pipeline\/editorial\/(verified-current-teams\.batch\d+\.tsv|bbref-ids\.tsv)$/.test(k))).toBe(true);
    expect(changed.some((k) => k.endsWith(expectedBatch))).toBe(true);
    expect(urls.every((u) => u.endsWith("robots.txt") || isAllowedUrl(u))).toBe(true);
    expect(sleeps.every((ms) => ms >= 6000)).toBe(true);
    expect(urls.length).toBeLessThanOrEqual(4);
    expect(players.length).toBeGreaterThan(0);
  });

  it("stops at once on a 429 and exits 3, keeping rows collected so far", async () => {
    let calls = 0;
    const fetcher: Fetcher = async (url) => {
      if (url.endsWith("robots.txt")) return robots;
      calls += 1;
      return { status: 429, body: "" };
    };
    const result = await runCheck(opts(["--out=" + path.join(tmp, "pipeline/editorial/verified-current-teams.batch9.tsv")]), { fetcher, sleep, root: tmp });
    expect(result.code).toBe(3);
    expect(calls).toBe(1);
    expect(result.stdout).toContain("Blocked");
  });

  it("stops on a challenge page served with status 200", async () => {
    const fetcher: Fetcher = async (url) => (url.endsWith("robots.txt") ? robots : { status: 200, body: "<title>Just a moment...</title>" });
    expect((await runCheck(opts([]), { fetcher, sleep, root: tmp })).code).toBe(3);
  });

  it("aborts when robots.txt disallows /players/", async () => {
    const fetcher: Fetcher = async () => ({ status: 200, body: "User-agent: *\nDisallow: /players/\n" });
    const result = await runCheck(opts([]), { fetcher, sleep, root: tmp });
    expect(result.code).toBe(3);
    expect(result.summary.fetched).toBe(0);
  });

  it("refuses an output path outside the sidecar files", async () => {
    const fetcher: Fetcher = async () => ({ status: 200, body: "" });
    const result = await runCheck(opts(["--out=" + path.join(tmp, "data/pack/pack.json")]), { fetcher, sleep, root: tmp });
    expect(result.code).toBe(2);
  });

  it("picks the next unused batch number", () => {
    const dir = path.join(root, "pipeline/editorial");
    const highest = Math.max(...fs.readdirSync(dir).map((name) => Number(/^verified-current-teams\.batch(\d+)\.tsv$/.exec(name)?.[1] ?? 0)));
    expect(path.basename(nextBatchPath(root))).toBe(`verified-current-teams.batch${highest + 1}.tsv`);
  });
});

describe("cadence", () => {
  const mode = (date: string): string => `${isRunDay(date).mode}:${isRunDay(date).run}`;
  it("runs every Monday in the opening weeks, Oct 19 to Nov 9", () => {
    expect(mode("2026-10-19")).toBe("weekly:true");
    expect(mode("2026-11-09")).toBe("weekly:true");
    expect(mode("2026-11-16")).toBe("skip:false");
    expect(mode("2026-10-12")).toBe("skip:false");
    expect(mode("2026-10-20")).toBe("skip:false");
  });
  it("runs the trade-deadline week (first Thursday of February)", () => {
    expect(tradeDeadline(2027)).toBe("2027-02-04");
    expect(mode("2027-02-01")).toBe("weekly:true");
    expect(mode("2027-02-08")).toBe("skip:false");
    expect(mode("2027-01-25")).toBe("skip:false");
  });
  it("runs every Monday of free agency, Jun 30 to Jul 31", () => {
    expect(mode("2027-07-05")).toBe("weekly:true");
    expect(mode("2027-07-26")).toBe("weekly:true");
    expect(mode("2027-06-28")).toBe("skip:false");
    expect(mode("2027-08-02")).toBe("monthly:true");
    expect(mode("2027-08-09")).toBe("skip:false");
  });
  it("runs a full audit Dec 14-21 on any day and on the last Monday of September", () => {
    expect(mode("2026-12-14")).toBe("full-audit:true");
    expect(mode("2026-12-17")).toBe("full-audit:true");
    expect(mode("2026-12-21")).toBe("full-audit:true");
    expect(mode("2026-12-13")).toBe("skip:false");
    expect(mode("2026-12-22")).toBe("skip:false");
    expect(mode("2026-09-28")).toBe("full-audit:true");
    expect(mode("2026-09-21")).toBe("skip:false");
    expect(mode("2027-09-27")).toBe("full-audit:true");
  });
  it("otherwise runs only the first Monday of the month", () => {
    expect(mode("2026-12-07")).toBe("monthly:true");
    expect(mode("2026-12-28")).toBe("skip:false");
    expect(mode("2027-03-01")).toBe("monthly:true");
    expect(mode("2027-03-08")).toBe("skip:false");
    expect(mode("2026-09-07")).toBe("monthly:true");
  });
  it("rejects bad dates and prints JSON from the CLI", () => {
    expect(() => isRunDay("2026-02-30")).toThrow();
    expect(JSON.parse(cadenceCli(["--today=2026-10-19"]).stdout)).toMatchObject({ run: true, mode: "weekly" });
    expect(cadenceCli(["--today=nope"]).code).toBe(2);
  });
});

describe("the --unconfirmed run", () => {
  it("covers exactly the active answers the results screen cannot name", () => {
    const bands = JSON.parse(fs.readFileSync(path.join(root, "data/pack/gauntlet-bands.json"), "utf8")) as { bands: string[][] };
    const confirmed = JSON.parse(fs.readFileSync(path.join(root, "data/pack/current-teams.json"), "utf8")) as Record<string, string>;
    const wanted = loadPackPlayers(root).filter((p) => p.active && p.id && bands.bands.flat().includes(p.id) && !confirmed[p.id]).map((p) => p.name);
    expect(unconfirmedAnswers(root, buildCandidates(root)).map((c) => c.player.name)).toEqual(wanted);
    expect(parseArgs(["--unconfirmed"])).toMatchObject({ unconfirmed: true });
  });
});
