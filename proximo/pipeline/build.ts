/**
 * Canonical dataset build:  data/raw (frozen legacy snapshot) + pipeline/editorial  ->  data/pack
 *
 *   npx tsx pipeline/build.ts
 *
 * Deterministic: same inputs -> byte-identical outputs (stable sort orders, no timestamps in pack).
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { parseProfiles, type ProfileFields } from "./lib/profiles";
import { fold, nameKey, slugify } from "./lib/text";
import { foldForSearch, foldPlain } from "../lib/shared/search";
import { normalizeCollege } from "./lib/college";
import { currentTeams } from "./lib/current-teams";
import { parseEditorial, type EditorialRow } from "./lib/editorial";
import type { FamilyRow, Honors, Pack, Player, PosGroup, TeammateRow, Tier } from "../engine/types";

const ROOT = path.resolve(__dirname, "..");
const RAW = path.join(ROOT, "data/raw");
const OUT = path.join(ROOT, "data/pack");
export const AS_OF_SEASON = 2025; // last completed season: 2025-26
const readRaw = <T>(f: string): T => JSON.parse(fs.readFileSync(path.join(RAW, f), "utf8")) as T;

interface LegacyAthlete {
  legacyId: string; name: string; aliases: string[]; nbaId: string | null; brId: string | null;
  positionsRaw: string[]; yearsActive: string | null; collegeRaw: string | null; nationalityRaw: string | null;
}
type LedgerRow = [number, string, number, string, string | null, number | null];
type OraclePair = [string, string, number[], number, number, string[]];

interface Draft {
  nbaId: string | null;
  ledgerName: string | null;
  legacy: LegacyAthlete | null;
  stints: Map<string, "ledger" | "editorial">; // `${season}|${franchise}`
  posVotes: Record<string, number>;
  editorial: EditorialRow | null;
}

/** Owner-approved Basketball-Reference corrections kept apart from the editorial rows (see the header lines in each file). */
function readTsv(file: string): string[][] {
  const full = path.join(ROOT, "pipeline/editorial", file);
  if (!fs.existsSync(full)) return [];
  return fs.readFileSync(full, "utf8").split("\n").filter((l) => l.trim() !== "" && !l.startsWith("#")).map((l) => l.split("|").map((c) => c.trim()));
}
const verifiedYears = new Map(readTsv("verified-years.tsv").map((c) => [nameKey(c[0] as string), { debut: Number(c[1]), last: c[2] ? Number(c[2]) : null }] as const));
const teamFiles = fs.readdirSync(path.join(ROOT, "pipeline/editorial")).filter((f) => /^verified-current-teams.*\.tsv$/.test(f)).sort();
const verifiedTeams = new Map(
  teamFiles.flatMap((f) => readTsv(f)).filter((c) => c[2] === "moved").map((c) => [nameKey(c[0] as string), c[1] as string] as const),
);
/** Oldest file first (the first one has no batch number), so a later batch wins a same-day tie. */
const teamRows = [...teamFiles].sort((a, b) => a.length - b.length || a.localeCompare(b)).flatMap((f) => readTsv(f));

/** Basketball-Reference profile sidecar (height, weight, draft, career averages). Absent or empty means no profile fields. */
const profileFile = path.join(ROOT, "pipeline/editorial/bbref-profiles.tsv");
const profiles = fs.existsSync(profileFile) ? parseProfiles(fs.readFileSync(profileFile, "utf8")) : new Map<string, ProfileFields>();

const report: Record<string, unknown> = {};
const warnings: string[] = [];

// ---------- 1. universe ----------
const ledger = readRaw<LedgerRow[]>("ledger.json");
const legacy = readRaw<LegacyAthlete[]>("legacy-athletes.json");
const drafts: Draft[] = [];
const byNba = new Map<string, Draft>();

for (const [nbaId, name, season, fr, pos] of ledger) {
  const key = String(nbaId);
  let d = byNba.get(key);
  if (!d) {
    d = { nbaId: key, ledgerName: name, legacy: null, stints: new Map(), posVotes: {}, editorial: null };
    byNba.set(key, d);
    drafts.push(d);
  }
  d.stints.set(`${season}|${fr}`, "ledger");
  if (pos) d.posVotes[pos] = (d.posVotes[pos] ?? 0) + 1;
}

const nameIndex = new Map<string, Draft[]>();
const indexName = (d: Draft, n: string): void => {
  const k = nameKey(n);
  const arr = nameIndex.get(k) ?? [];
  if (!arr.includes(d)) arr.push(d);
  nameIndex.set(k, arr);
};

let legacyDropped = 0;
let gapFilled = 0;
for (const a of legacy) {
  let d = a.nbaId ? byNba.get(a.nbaId) : undefined;
  if (!d) {
    const years = a.yearsActive ?? "";
    const junk = !a.nbaId && !/^\d{4}/.test(years);
    if (junk || /coach|quarterback/i.test(a.positionsRaw.join(" "))) { legacyDropped += 1; continue; }
    d = { nbaId: a.nbaId, ledgerName: null, legacy: a, stints: new Map(), posVotes: {}, editorial: null };
    drafts.push(d);
    if (a.nbaId) byNba.set(a.nbaId, d);
  }
  d.legacy = a;
}
for (const d of drafts) {
  if (d.ledgerName) indexName(d, d.ledgerName);
  if (d.legacy) indexName(d, d.legacy.name);
}
report["legacyRowsDropped"] = legacyDropped;

// The ledger occasionally carries two NBA ids for one person (e.g. "Marko Milic"). Merge same-name, same-debut, overlapping-stint records.
{
  const seen = new Map<string, Draft>();
  let merged = 0;
  for (const d of [...drafts]) {
    if (!d.ledgerName || d.stints.size === 0) continue;
    const first = Math.min(...[...d.stints.keys()].map((k) => Number(k.split("|")[0])));
    const key = `${nameKey(d.ledgerName)}|${first}`;
    const other = seen.get(key);
    if (other && [...d.stints.keys()].some((k) => other.stints.has(k))) {
      for (const [k, v] of d.stints) other.stints.set(k, v);
      for (const [pos, n] of Object.entries(d.posVotes)) other.posVotes[pos] = (other.posVotes[pos] ?? 0) + n;
      other.legacy ??= d.legacy;
      drafts.splice(drafts.indexOf(d), 1);
      merged += 1;
    } else seen.set(key, d);
  }
  report["duplicateLedgerIdsMerged"] = merged;
}

const firstSeason = (d: Draft): number | null => {
  const s = [...d.stints.keys()].map((k) => Number(k.split("|")[0]));
  return s.length ? Math.min(...s) : null;
};

// ---------- 2. editorial join ----------
const editorial = parseEditorial(path.join(ROOT, "pipeline/editorial"));
const unmatched: string[] = [];
const extraDrafts: Draft[] = [];
for (const e of editorial) {
  const cands = new Map<Draft, true>();
  for (const n of e.names) for (const d of nameIndex.get(nameKey(n)) ?? []) cands.set(d, true);
  let pick: Draft | null = null;
  for (const d of cands.keys()) {
    const fs0 = firstSeason(d);
    const ok =
      fs0 === null
        ? d.legacy?.yearsActive?.startsWith(String(e.debut)) ?? false
        : Math.abs(fs0 - e.debut) <= 1 ||
          (fs0 === 1970 && e.debut < 1970) ||
          (e.extraStints.length > 0 && fs0 > e.debut && fs0 - e.debut <= 12) ||
          (cands.size === 1 && Math.abs(fs0 - e.debut) <= 3);
    if (ok && !d.editorial) { pick = d; break; }
  }
  if (!pick) {
    pick = { nbaId: null, ledgerName: null, legacy: null, stints: new Map(), posVotes: {}, editorial: null };
    extraDrafts.push(pick);
    unmatched.push(`${e.names[0]} (${e.debut}) -> created editorial-only record`);
  }
  pick.editorial = e;
  const ledgerBacked = pick.stints.size > 0;
  const ABA_ERA_NBA_FRANCHISES = ["BKN", "DEN", "IND", "SAS"]; // these joined the NBA in 1976; earlier seasons were ABA
  for (const s of e.extraStints) for (let y = s.from; y <= s.to; y++) {
    // The ledger (1970-71 on, NBA only) is authoritative where it exists; editorial adds only what it cannot know.
    const ledgerCannotKnow = y < 1970 || s.franchise.startsWith("ABA-") || (ABA_ERA_NBA_FRANCHISES.includes(s.franchise) && y <= 1975);
    if (ledgerBacked && !ledgerCannotKnow) continue;
    const k = `${y}|${s.franchise}`;
    if (!pick.stints.has(k)) pick.stints.set(k, "editorial");
  }
}
drafts.push(...extraDrafts);
report["editorialRows"] = editorial.length;
report["editorialCreatedNew"] = unmatched;

// ---------- 3. fields ----------
const collegeCounts = new Map<string, number>();
for (const d of drafts) {
  const c = normalizeCollege(d.legacy?.collegeRaw);
  if (c) collegeCounts.set(c, (collegeCounts.get(c) ?? 0) + 1);
}
const knownColleges = new Set([...collegeCounts].filter(([, n]) => n >= 2).map(([c]) => c));
for (const d of drafts) if (d.editorial?.college) knownColleges.add(d.editorial.college);

const GROUP_BY_LEDGER: Record<string, PosGroup> = { G: "G", "G-F": "G", "F-G": "F", F: "F", "F-C": "F", "C-F": "C", C: "C" };
const GROUP_BY_PRECISE: Record<string, PosGroup> = { PG: "G", SG: "G", SF: "F", PF: "F", C: "C" };

const nicknameRows = fs.readFileSync(path.join(ROOT, "pipeline/editorial/nicknames.tsv"), "utf8").split("\n").filter((l) => l && !l.startsWith("#"));
const nicknames = new Map<string, string[]>();
for (const l of nicknameRows) {
  const [n, nicks] = l.split("|");
  if (n && nicks) nicknames.set(nameKey(n), nicks.split(",").map((s) => s.trim()));
}

const popViews = readRaw<{ views: Record<string, number> }>("popularity.json").views;
const logPop = (v: number): number => Math.max(0, Math.min(100, Math.round((100 * (Math.log10(v) - 4.3)) / (7 - 4.3))));

const stature = (h: Honors, seasons: number): number => {
  if (!h.known) return Math.round(Math.min(seasons, 15) * 0.8);
  return Math.round(
    Math.min(100, h.mvp * 14 + h.fmvp * 5 + h.dpoy * 5 + Math.min(h.allStar, 15) * 4 + Math.min(h.champs, 8) * 3 + (h.hof ? 10 : 0)),
  );
};

interface Built { d: Draft; p: Player }
const built: Built[] = [];
const usedIds = new Map<string, number>();
const sortedDrafts = [...drafts].sort((a, b) => {
  const an = a.ledgerName ?? a.editorial?.names[0] ?? a.legacy?.name ?? "";
  const bn = b.ledgerName ?? b.editorial?.names[0] ?? b.legacy?.name ?? "";
  return an.localeCompare(bn) || (a.nbaId ?? "").localeCompare(b.nbaId ?? "");
});

for (const d of sortedDrafts) {
  const e = d.editorial;
  const baseName = e?.names[0] ?? d.ledgerName ?? d.legacy?.name;
  if (!baseName) continue;
  // Keep diacritics: the legacy display name often has them when the roster ledger / editorial row does not.
  const name = d.legacy && d.legacy.name !== baseName && fold(d.legacy.name) === fold(baseName) ? d.legacy.name : baseName;
  const stintList = [...d.stints.keys()].map((k) => k.split("|") as [string, string]).map(([s, f]) => [Number(s), f] as [number, string]).sort((x, y) => x[0] - y[0] || x[1].localeCompare(y[1]));
  if (stintList.length === 0) continue; // no verifiable NBA participation: not part of the relationship universe
  // Gap repair: the ledger drops single seasons between two stints with the same franchise (107 players). Fill one-season holes.
  for (let i = 0; i + 1 < stintList.length; i++) {
    const [s0, f0] = stintList[i] as [number, string];
    const next = stintList.find(([s1, f1]) => s1 > s0 && f1 === f0 && s1 - s0 === 2);
    if (next && !stintList.some(([s1]) => s1 === s0 + 1)) {
      stintList.splice(i + 1, 0, [s0 + 1, f0]);
      d.stints.set(`${s0 + 1}|${f0}`, "ledger");
      gapFilled += 1;
    }
  }
  const seasons = new Set(stintList.map((s) => s[0])).size;
  const ledgerDebut = Math.min(...stintList.map((s) => s[0]));
  const vy = verifiedYears.get(nameKey(name));
  // The ledger cannot see before 1970: a reviewed player whose editorial debut is earlier keeps the editorial year. Basketball-Reference corrections win.
  const debut = vy ? vy.debut : e && ledgerDebut === 1970 && e.debut > 0 && e.debut < 1970 ? e.debut : ledgerDebut;
  // The ledger starts in 1970-71: an unreviewed player whose first record is 1970 may have debuted earlier.
  const leftCensored = !e && !vy && debut === 1970;
  const last = vy?.last ?? Math.max(...stintList.map((s) => s[0]));
  // Name keys drop "Jr.", so only an active player may take a current team: the check was never about a retired namesake.
  const currentTeam = last >= AS_OF_SEASON ? verifiedTeams.get(nameKey(name)) : undefined;
  let slug = slugify(name);
  const dup = usedIds.get(slug) ?? 0;
  usedIds.set(slug, dup + 1);
  if (dup > 0) slug = `${slug}-${debut}`;

  const modal = Object.entries(d.posVotes).sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
  const precise = (e?.positions ?? []).filter((p) => p in GROUP_BY_PRECISE);
  const group: PosGroup = precise[0] ? (GROUP_BY_PRECISE[precise[0]] as PosGroup) : modal ? (GROUP_BY_LEDGER[modal] ?? "F") : "F";

  const legacyCollege = normalizeCollege(d.legacy?.collegeRaw);
  const college = e?.college ?? (legacyCollege && knownColleges.has(legacyCollege) ? legacyCollege : null);

  const honors: Honors = e
    ? { champs: e.champs, mvp: e.mvp, fmvp: e.fmvp, dpoy: e.dpoy, allStar: e.allStar, hof: e.hof, known: true }
    : { champs: 0, mvp: 0, fmvp: 0, dpoy: 0, allStar: 0, hof: false, known: false };

  const nickKey = nameKey(name);
  const aliasSet = new Set<string>([...(e?.names.slice(1) ?? []), ...(nicknames.get(nickKey) ?? [])]);
  const nm = fold(name).split(" ");
  const views = d.legacy ? popViews[d.legacy.legacyId] : undefined;
  let tier = (e?.tier ?? 0) as Tier;
  // Old-timers are only 'Standard/Advanced' answers when they are all-time names; otherwise they are Expert.
  if (tier > 0 && tier < 3 && last < 1990 && stature(honors, seasons) < 70) tier = 3;
  const guessable = tier > 0 || (d.legacy !== null && seasons >= 3) || seasons >= 5 || last >= AS_OF_SEASON;

  const p: Player = {
    id: slug,
    name,
    aliases: [...aliasSet].sort(),
    nbaId: d.nbaId,
    legacyIds: d.legacy ? [d.legacy.legacyId] : [],
    group,
    positions: precise,
    college,
    country: e?.country ?? null,
    debut,
    last,
    active: last >= AS_OF_SEASON,
    ...(leftCensored ? { lc: true } : {}),
    ...(currentTeam ? { ct: currentTeam } : {}),
    ...(profiles.get(nameKey(name)) ?? {}),
    stints: stintList,
    honors,
    tier,
    guessable,
    tags: [...new Set([...(e?.tags ?? []), ...(honors.dpoy > 0 ? ["defender"] : [])])],
    pop: views ? logPop(views) : null,
    stature: Math.max(stature(honors, seasons), tier === 1 ? 40 : tier === 2 ? 15 : tier === 3 ? 5 : 0),
  };
  void nm;
  built.push({ d, p });
}

// Duplicate display names ("Patrick Ewing" father/son) are disambiguated with the debut year.
const nameCounts = new Map<string, number>();
const guessableCounts = new Map<string, number>();
built.forEach(({ p }) => {
  nameCounts.set(p.name, (nameCounts.get(p.name) ?? 0) + 1);
  if (p.guessable) guessableCounts.set(p.name, (guessableCounts.get(p.name) ?? 0) + 1);
});
// Two guessable namesakes both get the suffix. Otherwise the one guessable player keeps the plain name and the rest are suffixed.
const plainTaken = new Set<string>();
built.forEach(({ p }) => {
  if ((nameCounts.get(p.name) ?? 0) <= 1) return;
  // Profile rows match by name only, so a shared name could attach another player's body and draft: drop them for namesakes.
  delete p.body;
  delete p.draft;
  delete p.avg;
  const keepPlain = (guessableCounts.get(p.name) ?? 0) === 1 && p.guessable && !plainTaken.has(p.name);
  if (keepPlain) plainTaken.add(p.name);
  else p.name = `${p.name} (${p.debut})`;
});

// ---------- 4. relationships ----------
const players = built.map((b) => b.p);
const idxById = new Map(players.map((p, i) => [p.id, i]));
const idxByLegacy = new Map<string, number>();
players.forEach((p, i) => p.legacyIds.forEach((l) => idxByLegacy.set(l, i)));
const hasOracle = new Set<number>(players.map((_, i) => i).filter((i) => (players[i] as Player).legacyIds.length > 0));

interface Edge { seasons: Set<number>; games: number }
const edges = new Map<number, Edge>();
const key = (a: number, b: number): number => (a < b ? a * 100000 + b : b * 100000 + a);
const edge = (a: number, b: number): Edge => {
  const k = key(a, b);
  let e = edges.get(k);
  if (!e) { e = { seasons: new Set(), games: -1 }; edges.set(k, e); }
  return e;
};

let oracleUsed = 0;
for (const [la, lb, seasons, games, , ] of readRaw<OraclePair[]>("teammate-pairs.json")) {
  const a = idxByLegacy.get(la);
  const b = idxByLegacy.get(lb);
  if (a === undefined || b === undefined || a === b || games <= 0) continue;
  const e = edge(a, b);
  seasons.forEach((s) => e.seasons.add(s));
  e.games = Math.max(e.games, 0) + games;
  oracleUsed += 1;
}

const groups = new Map<string, { i: number; src: "ledger" | "editorial" }[]>();
built.forEach(({ d }, i) => {
  for (const [k, src] of d.stints) {
    const arr = groups.get(k) ?? [];
    arr.push({ i, src });
    groups.set(k, arr);
  }
});
// The oracle table is authoritative for pairs it lists. Pairs it omits entirely fall back to ledger rosters.
const oracleKeys = new Set(edges.keys());
let stintPairs = 0;
for (const [k, members] of groups) {
  const season = Number(k.split("|")[0]);
  for (let x = 0; x < members.length; x++) for (let y = x + 1; y < members.length; y++) {
    const A = members[x] as { i: number; src: string };
    const B = members[y] as { i: number; src: string };
    if (A.i === B.i) continue;
    const oracleCovers = A.src === "ledger" && B.src === "ledger" && hasOracle.has(A.i) && hasOracle.has(B.i);
    if (oracleCovers && oracleKeys.has(key(A.i, B.i))) continue;
    edge(A.i, B.i).seasons.add(season);
    stintPairs += 1;
  }
}
const teammates: TeammateRow[] = [...edges.entries()]
  .map(([k, e]) => {
    const a = Math.floor(k / 100000);
    const b = k % 100000;
    const ss = [...e.seasons];
    return [a, b, ss.length, e.games, Math.max(...ss)] as TeammateRow;
  })
  .filter((r) => r[2] > 0)
  .sort((x, y) => x[0] - y[0] || x[1] - y[1]);

const family: FamilyRow[] = [];
for (const [la, lb, rel] of readRaw<[string, string, string][]>("family.json")) {
  const a = idxByLegacy.get(la);
  const b = idxByLegacy.get(lb);
  if (a !== undefined && b !== undefined) family.push([Math.min(a, b), Math.max(a, b), rel]);
}

const familyMissing: string[] = [];
const famKeys = new Set(family.map((f) => `${f[0]}|${f[1]}`));
const resolveName = (ref: string): number | null => {
  const [nm, deb] = ref.split("@") as [string, string | undefined];
  const hits = players.map((p, i) => ({ p, i })).filter(({ p }) => nameKey(p.name.replace(/ \(\d{4}\)$/, "")) === nameKey(nm));
  const filtered = deb ? hits.filter(({ p }) => p.debut === Number(deb)) : hits;
  return filtered.length === 1 ? (filtered[0] as { i: number }).i : null;
};
for (const line of fs.readFileSync(path.join(ROOT, "pipeline/editorial/family.tsv"), "utf8").split("\n")) {
  if (!line.trim() || line.startsWith("#")) continue;
  const [ra, rb, rel] = line.split("|") as [string, string, string];
  const a = resolveName(ra);
  const b = resolveName(rb);
  if (a === null || b === null) { familyMissing.push(`${ra} | ${rb}`); continue; }
  const k = `${Math.min(a, b)}|${Math.max(a, b)}`;
  if (famKeys.has(k)) continue;
  famKeys.add(k);
  family.push([Math.min(a, b), Math.max(a, b), rel]);
}

// ---------- 5. write ----------
const pack: Pack = { version: "", builtFrom: "legacy-snapshot+editorial", asOfSeason: AS_OF_SEASON, players, teammates, family };
const body = JSON.stringify({ ...pack, version: "" });
pack.version = crypto.createHash("sha256").update(body).digest("hex").slice(0, 12);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "pack.json"), JSON.stringify(pack));
fs.writeFileSync(path.join(OUT, "current-teams.json"), `${JSON.stringify(currentTeams(players, teamRows, nameKey), null, 1)}\n`);

const searchIndex = players
  .filter((p) => p.guessable)
  .map((p) => ({
    id: p.id,
    n: p.name,
    q: [...new Set([foldForSearch(p.name), foldPlain(p.name)]), ...new Set(p.aliases.flatMap((a) => [foldForSearch(a), foldPlain(a)]))].join("|"),
    p: new Set([foldForSearch(p.name), foldPlain(p.name)]).size,
    y: [p.debut, p.last],
    t: p.ct ?? p.stints[p.stints.length - 1]?.[1] ?? "",
    g: p.group,
    w: Math.max(p.pop ?? 0, p.stature),
  }))
  .sort((a, b) => b.w - a.w || a.n.localeCompare(b.n));
fs.mkdirSync(path.join(ROOT, "public/data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "public/data/search-index.json"), JSON.stringify({ v: pack.version, items: searchIndex }));

const tierCounts = { t1: 0, t2: 0, t3: 0 };
players.forEach((p) => { if (p.tier === 1) tierCounts.t1++; else if (p.tier === 2) tierCounts.t2++; else if (p.tier === 3) tierCounts.t3++; });
Object.assign(report, {
  version: pack.version,
  players: players.length,
  guessable: players.filter((p) => p.guessable).length,
  tiers: tierCounts,
  teammateEdges: teammates.length,
  oraclePairsUsed: oracleUsed,
  stintPairSeasons: stintPairs,
  familyEdges: family.length,
  familyRowsNotResolved: familyMissing,
  withCountry: players.filter((p) => p.country).length,
  withCollege: players.filter((p) => p.college).length,
  honorsKnown: players.filter((p) => p.honors.known).length,
  gapSeasonsFilled: gapFilled,
  warnings,
});
fs.writeFileSync(path.join(OUT, "build-report.json"), JSON.stringify(report, null, 2));
void idxById;
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
