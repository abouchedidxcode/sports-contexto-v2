import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkActive, reviewList, scanCurrentClaims } from "../pipeline/validate/active";
import { checkAliases, checkFamily } from "../pipeline/validate/aliases";
import { matchEditorial } from "../pipeline/validate/editorialMatch";
import { checkHonors } from "../pipeline/validate/honors";
import { checkLedgerIntegrity, checkRosterSizes, rosterSizes } from "../pipeline/validate/ledger";
import { loadInputs } from "../pipeline/validate/load";
import { rank, renderReport, summarize, CANNOT_VERIFY } from "../pipeline/validate/report";
import { checkSpans } from "../pipeline/validate/spans";
import { checkTeammates, classify, compareTable, impliedLedgerGaps, ledgerPairs } from "../pipeline/validate/teammates";
import type { EditorialRow } from "../pipeline/lib/editorial";
import type { Player } from "../engine/types";
import type { Finding, Inputs, LedgerRow } from "../pipeline/validate/types";

const player = (id: string, over: Partial<Player> = {}): Player => ({
  id, name: id.replace(/-/g, " "), aliases: [], nbaId: null, legacyIds: [], group: "G", positions: [], college: null, country: null,
  debut: 2000, last: 2005, active: false, stints: [], honors: { champs: 0, mvp: 0, fmvp: 0, dpoy: 0, allStar: 0, hof: false, known: false },
  tier: 0, guessable: true, tags: [], pop: null, stature: 0, ...over,
});
const editorial = (name: string, over: Partial<EditorialRow> = {}): EditorialRow => ({
  names: [name], debut: 2000, last: null, country: null, college: null, positions: [], champs: 0, mvp: 0, fmvp: 0, dpoy: 0, allStar: 0,
  hof: false, tier: 2, tags: [], extraStints: [], source: "t.tsv:1", ...over,
});
const base = (over: Partial<Inputs> = {}): Inputs => ({
  ledger: [], franchises: ["ATL", "CHA", "NOP", "BOS"].map((id, i) => ({ id, name: id, teamId: i })),
  legacy: [], pairs: [], family: [], editorial: [], familyTsv: [], nicknameTsv: [],
  pack: { version: "t", builtFrom: "t", asOfSeason: 2025, players: [], teammates: [], family: [] },
  asOfSeason: 2025, buildAsOfSeason: 2025, ...over,
});
const ids = (f: Finding[]): string[] => f.map((x) => x.id);
const row = (id: number, name: string, season: number, fr: string): LedgerRow => [id, name, season, fr, "G", 25];

describe("ledger integrity", () => {
  it("flags unknown franchise, out-of-range season, defunct-era rows and duplicates", () => {
    const ledger = [row(1, "A", 2000, "ZZZ"), row(2, "B", 1960, "ATL"), row(3, "C", 2002, "CHA"), row(4, "D", 1990, "NOP"), row(5, "E", 2000, "ATL"), row(5, "E", 2000, "ATL")];
    const found = ids(checkLedgerIntegrity(base({ ledger })));
    expect(found).toEqual(expect.arrayContaining(["1.franchise-code", "1.season-range", "1.franchise-era", "1.duplicate-rows", "1.id-unresolved"]));
  });
  it("accepts CHA in 2004 and 1990 and NOP in 2002", () => {
    const ledger = [row(1, "A", 2004, "CHA"), row(2, "B", 1990, "CHA"), row(3, "C", 2002, "NOP")];
    const found = ids(checkLedgerIntegrity(base({ ledger })));
    expect(found).not.toContain("1.franchise-era");
  });
  it("reports an AS_OF mismatch as structural", () => {
    const f = checkLedgerIntegrity(base({ ledger: [row(1, "A", 2000, "ATL")], buildAsOfSeason: 2024 })).find((x) => x.id === "1.asof-mismatch");
    expect(f?.kind).toBe("structural");
  });
});

describe("roster sizes", () => {
  it("counts rows per team-season and flags undercounts and overcounts", () => {
    const ledger: LedgerRow[] = [];
    for (let i = 0; i < 5; i++) ledger.push(row(i, `P${i}`, 2000, "ATL"));
    for (let i = 0; i < 26; i++) ledger.push(row(100 + i, `Q${i}`, 2000, "BOS"));
    expect(rosterSizes(ledger).map((s) => s.count).sort((x, y) => x - y)).toEqual([5, 26]);
    const bounds = checkRosterSizes(base({ ledger })).find((f) => f.id === "2.roster-bounds");
    expect(bounds?.count).toBe(2);
  });
  it("reports multi-team seasons found in the ledger", () => {
    const f = checkRosterSizes(base({ ledger: [row(1, "A", 2000, "ATL"), row(1, "A", 2000, "BOS")] })).find((x) => x.id === "2.single-team-per-season");
    expect(f?.count).toBe(1);
  });
});

describe("teammate table vs ledger", () => {
  const legacy = [{ legacyId: "la", name: "A", aliases: [], nbaId: "1", yearsActive: null }, { legacyId: "lb", name: "B", aliases: [], nbaId: "2", yearsActive: null }, { legacyId: "lc", name: "C", aliases: [], nbaId: "3", yearsActive: null }];
  it("classifies season sets", () => {
    expect(classify([1, 2], [1, 2])).toBe("equal");
    expect(classify([1, 2, 3], [1, 2])).toBe("table-more");
    expect(classify([1], [1, 2])).toBe("ledger-more");
    expect(classify([1, 3], [1, 2])).toBe("mixed");
    expect(classify([], [1])).toBe("ledger-only");
    expect(classify([1], [])).toBe("table-only");
  });
  it("recomputes shared team-seasons from ledger rows", () => {
    const pairs = ledgerPairs([row(1, "A", 2000, "ATL"), row(2, "B", 2000, "ATL"), row(3, "C", 2000, "BOS")], () => true);
    expect([...pairs.keys()]).toEqual(["1|2"]);
  });
  it("lists disagreements in both directions and counts a histogram", () => {
    const ledger = [row(1, "A", 2000, "ATL"), row(2, "B", 2000, "ATL"), row(1, "A", 2001, "ATL"), row(2, "B", 2001, "ATL"), row(1, "A", 2002, "BOS"), row(3, "C", 2002, "BOS")];
    const pairs: Inputs["pairs"] = [["la", "lb", [2000, 2001, 2002], 10, 0, ["ATL"]]];
    const c = compareTable(base({ ledger, legacy, pairs }));
    expect(c.byKind["table-more"]).toBe(1);
    expect(c.byKind["ledger-only"]).toBe(1);
    expect(c.histogram["1"]).toBe(1);
    expect(c.histogram["-1"]).toBe(1);
    expect(c.top[0]?.delta).toBeDefined();
  });
  it("finds ledger holes implied by the table", () => {
    const gaps = impliedLedgerGaps(base({ ledger: [row(1, "A", 2000, "ATL")], legacy, pairs: [["la", "lb", [2000, 2001], 5, 0, ["ATL"]]] }));
    expect(gaps.holes).toBe(3);
  });
  it("emits findings without throwing on tiny inputs", () => {
    const f = checkTeammates(base({ ledger: [row(1, "A", 2000, "ATL"), row(2, "B", 2000, "ATL")], legacy, pairs: [] }));
    expect(ids(f)).toContain("3.ledger-only-pairs-dropped");
  });
});

describe("editorial matching and honors", () => {
  const ledger = [row(1, "Pat Roe", 2000, "ATL"), row(1, "Pat Roe", 2001, "ATL"), row(2, "Sam Poe", 1990, "ATL")];
  const inp = (rows: EditorialRow[]): Inputs => base({ ledger, editorial: rows });
  it("assigns a status and a reason to every editorial row", () => {
    const m = matchEditorial(inp([editorial("Pat Roe"), editorial("Bill Old", { debut: 1955, last: 1962 }), editorial("Ghost Name"), editorial("Sam Poe", { debut: 1975 }), editorial("Rook Ie", { debut: 2030 })]));
    expect(m.map((x) => x.status)).toEqual(["matched", "pre-ledger-era", "name-not-in-ledger", "debut-mismatch", "after-ledger"]);
  });
  it("does not let two rows claim one ledger player", () => {
    const m = matchEditorial(inp([editorial("Pat Roe"), editorial("Pat Roe")]));
    expect(m[1]?.status).toBe("duplicate-claim");
  });
  it("flags ceilings, All-Stars over seasons played, Finals MVP over titles and duplicate rows", () => {
    const found = ids(checkHonors(inp([editorial("Pat Roe", { allStar: 5, mvp: 9, fmvp: 2, champs: 1 }), editorial("Pat Roe", { source: "t.tsv:2" })])));
    expect(found).toEqual(expect.arrayContaining(["5.ceilings", "5.as-gt-seasons", "5.fmvp-gt-champs", "5.duplicate-rows", "5.mvp-gt-as"]));
  });
  it("counts ABA stints as seasons played", () => {
    const e = editorial("Pat Roe", { allStar: 4, extraStints: [{ franchise: "ABA-KEN", from: 1996, to: 1999 }] });
    expect(ids(checkHonors(inp([e])))).not.toContain("5.as-gt-seasons");
  });
  it("flags editorial stints that contradict the ledger", () => {
    const e = editorial("Pat Roe", { extraStints: [{ franchise: "BOS", from: 2000, to: 2000 }] });
    expect(ids(checkSpans(inp([e])))).toContain("4.stint-contradicts-ledger");
  });
  it("reports ledger players with missing seasons in their span", () => {
    const holes = checkSpans(base({ ledger: [row(1, "A", 2000, "ATL"), row(1, "A", 2003, "ATL")] }));
    expect(ids(holes)).toContain("4.ledger-internal-holes");
  });
});

describe("family and aliases", () => {
  it("rejects family edges that name an unknown legacy id", () => {
    const legacy = [{ legacyId: "x", name: "X", aliases: [], nbaId: null, yearsActive: null }];
    const f = checkFamily(base({ legacy, family: [["x", "nope", "brothers"]] }));
    expect(f.find((x) => x.id === "6.family-endpoints")?.kind).toBe("structural");
  });
  it("downgrades relatives who are valid but outside the pack", () => {
    const legacy = ["x", "y"].map((l) => ({ legacyId: l, name: l, aliases: [], nbaId: null, yearsActive: null }));
    expect(ids(checkFamily(base({ legacy, family: [["x", "y", "brothers"]] })))).toContain("6.family-not-in-pack");
  });
  it("finds one alias resolving to two players and an alias equal to another name", () => {
    const players = [player("a-one", { aliases: ["Ace", "B Two"] }), player("b-two", { aliases: ["Ace"] })];
    const found = checkAliases(base({ pack: { ...base().pack, players } }));
    expect(ids(found)).toEqual(expect.arrayContaining(["6.alias-shared", "6.alias-name-collision"]));
  });
  it("flags nicknames applied to same-name players", () => {
    const players = [player("pat-ewing"), player("pat-ewing-jr", { name: "Pat Ewing Jr." })];
    const found = checkAliases(base({ nicknameTsv: ["Pat Ewing|Big"], pack: { ...base().pack, players } }));
    expect(ids(found)).toContain("6.nickname-namesake");
  });
});

describe("active players and app text", () => {
  const stale = player("old-guy", { active: true, last: 2025, debut: 2008, stature: 60, nbaId: "9", stints: [[2024, "ATL"], [2025, "BOS"]] });
  const inp = base({ ledger: [[9, "Old Guy", 2025, "BOS", "G", 38]], pack: { ...base().pack, players: [stale] } });
  it("builds a review list with reasons rather than assertions", () => {
    const rows = reviewList(inp);
    expect(rows[0]?.flags.join(" ")).toMatch(/age 38/);
    expect(rows[0]?.flags.join(" ")).toMatch(/first season with this team/);
  });
  it("fails structurally when the active flag disagrees with last", () => {
    const broken = base({ pack: { ...base().pack, players: [player("x", { active: true, last: 2010 })] } });
    expect(checkActive(broken, []).find((f) => f.id === "7.active-flag")?.kind).toBe("structural");
  });
  it("greps app text for current-team claims but skips comments", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "validate-"));
    fs.mkdirSync(path.join(dir, "engine"));
    fs.writeFileSync(path.join(dir, "engine/a.ts"), ['// currently a comment', 'export const t = "He is currently on the Celtics";', 'export const u = 1;'].join("\n"));
    const claims = scanCurrentClaims(dir, ["engine"]);
    expect(claims).toHaveLength(1);
    expect(claims[0]?.line).toBe(2);
  });
});

describe("report", () => {
  const f = (id: string, check: number, severity: Finding["severity"], count: number): Finding => ({ id, check, severity, kind: "review", title: id, count, players: [], evidence: [], why: "w" });
  it("ranks by severity then player-facing check priority", () => {
    const ranked = rank([f("low", 1, "low", 9), f("med", 3, "med", 1), f("high-late", 1, "high", 1), f("high-early", 8, "high", 1)]);
    expect(ranked.map((x) => x.id)).toEqual(["high-early", "high-late", "med", "low"]);
  });
  it("counts structural high findings separately", () => {
    const s = summarize([{ ...f("a", 1, "high", 1), kind: "structural" }, f("b", 2, "high", 1)]);
    expect(s.structuralHigh).toBe(1);
    expect(s.bySeverity.high).toBe(2);
  });
  it("always renders the external-source limits", () => {
    const out = renderReport({ findings: [], summary: summarize([]), schedule: { params: { secretKind: "dev-secret", epoch: "x", firstDay: 1, days: 0, bandsVersion: "b", packVersion: "p" }, days: [] }, testers: [], today: "2026-10-17", inputs: base() });
    expect(out.markdown).toContain("What this cannot verify without an external source");
    expect(CANNOT_VERIFY.length).toBeGreaterThan(5);
  });
});

describe("real repository data", () => {
  it("has no high-severity structural findings", () => {
    const inp = loadInputs(path.resolve(__dirname, ".."));
    const found = [...checkLedgerIntegrity(inp), ...checkRosterSizes(inp), ...checkSpans(inp), ...checkHonors(inp), ...checkFamily(inp), ...checkAliases(inp), ...checkActive(inp, [])];
    expect(found.filter((x) => x.kind === "structural" && x.severity === "high").map((x) => x.id)).toEqual([]);
  });
});
