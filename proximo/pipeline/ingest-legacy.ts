/**
 * One-time (re-runnable) snapshot of the usable inputs from the legacy app (nba-contexto/ and data/)
 * into compact, frozen raw files under data/raw/. The v2 build reads ONLY data/raw + pipeline/editorial,
 * so the legacy tree can be retired without breaking the pipeline.
 *
 * The legacy tree has been retired: nba-contexto/ and data/ exist only on the archive/legacy-layout branch.
 * To re-run it, restore those two folders from that branch into the repo root; its output is already committed in data/raw.
 *
 *   npx tsx pipeline/ingest-legacy.ts
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const REPO = path.resolve(__dirname, "../..");
const LEGACY_PUBLIC = path.join(REPO, "nba-contexto/public/data");
const OUT = path.resolve(__dirname, "../data/raw");

type Json = Record<string, unknown>;
const readJson = <T = Json>(p: string): T => JSON.parse(fs.readFileSync(p, "utf8")) as T;
const sha = (p: string): string => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex").slice(0, 16);
const write = (name: string, value: unknown): void => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(value));
};

interface Concept {
  id: string;
  type: string;
  display_name: string;
  aliases?: string[];
  metadata: {
    positions?: string[];
    teams?: string[];
    years_active?: string;
    college?: string | null;
    nationality?: string;
    nba_player_id?: string;
    br_id?: string;
    achievements?: Record<string, unknown>;
    championships?: number;
  };
}

interface FranchiseFile {
  franchises: { team_id: number; modern_name: string; modern_abbr: string }[];
}
interface LedgerRow {
  player_nba_id: number;
  player_name: string;
  team_id: number;
  season: string;
  position: string;
  player_age: number | null;
  team_abbr: string;
}
interface OracleEdge {
  player_id: string;
  team: string;
  seasons: string[];
  games_played_together: number | null;
  games_played_together_playoffs: number | null;
  last_season_together: string;
}

const franchiseFile = readJson<FranchiseFile>(path.join(REPO, "data/mappings/franchise-lineage.json"));
const abbrByTeamId = new Map(franchiseFile.franchises.map((f) => [f.team_id, f.modern_abbr]));
const abbrByName = new Map(franchiseFile.franchises.map((f) => [f.modern_name, f.modern_abbr]));
write("franchises.json", franchiseFile.franchises.map((f) => ({ id: f.modern_abbr, name: f.modern_name, teamId: f.team_id })));

const concepts = readJson<Concept[]>(path.join(LEGACY_PUBLIC, "concepts/all-concepts.json") as never) as unknown as Concept[];
const athletes = concepts.filter((c) => c.type === "athlete");
write(
  "legacy-athletes.json",
  athletes.map((a) => ({
    legacyId: a.id,
    name: a.display_name,
    aliases: a.aliases ?? [],
    nbaId: a.metadata.nba_player_id ?? null,
    brId: a.metadata.br_id ?? null,
    positionsRaw: a.metadata.positions ?? [],
    teamsRaw: a.metadata.teams ?? [],
    yearsActive: a.metadata.years_active ?? null,
    collegeRaw: a.metadata.college ?? null,
    nationalityRaw: a.metadata.nationality ?? null,
  })),
);

const ledgerFile = readJson<{ records: LedgerRow[] }>(path.join(LEGACY_PUBLIC, "mappings/player-season-team.json"));
// 2026-27 is a partial scrape (season not started) - excluded on purpose.
const ledger = ledgerFile.records.filter((r) => r.season !== "2026-27");
write(
  "ledger.json",
  ledger.map((r) => [
    r.player_nba_id,
    r.player_name,
    Number(r.season.slice(0, 4)),
    abbrByTeamId.get(r.team_id) ?? r.team_abbr,
    r.position,
    r.player_age,
  ]),
);

const idToNba = new Map(athletes.map((a) => [a.id, a.metadata.nba_player_id ?? ""]));
const oracle = readJson<Record<string, { teammates: OracleEdge[] }>>(path.join(LEGACY_PUBLIC, "mappings/teammate-relationships.json"));
interface Pair { a: string; b: string; seasons: Set<number>; games: number; playoff: number; franchises: Set<string> }
const pairs = new Map<string, Pair>();
let unmappedTeams = 0;
for (const [from, { teammates }] of Object.entries(oracle)) {
  for (const t of teammates) {
    const [a, b] = from < t.player_id ? [from, t.player_id] : [t.player_id, from];
    const key = `${a}|${b}`;
    const abbr = abbrByName.get(t.team);
    if (!abbr) unmappedTeams += 1;
    const cur = pairs.get(key) ?? { a, b, seasons: new Set<number>(), games: 0, playoff: 0, franchises: new Set<string>() };
    for (const s of t.seasons) if (s !== "2026-27") cur.seasons.add(Number(s.slice(0, 4)));
    // each directed edge reports the same totals; take max to avoid double counting
    const seen = cur as Pair & { _g?: Map<string, number> };
    const gmap = (seen._g ??= new Map());
    const tk = `${t.team}`;
    gmap.set(tk, Math.max(gmap.get(tk) ?? 0, t.games_played_together ?? 0));
    cur.playoff = Math.max(cur.playoff, t.games_played_together_playoffs ?? 0);
    if (abbr) cur.franchises.add(abbr);
    pairs.set(key, cur);
  }
}
const pairRows = [...pairs.values()]
  .filter((p) => p.seasons.size > 0)
  .map((p) => {
    const g = (p as Pair & { _g?: Map<string, number> })._g;
    const games = g ? [...g.values()].reduce((x, y) => x + y, 0) : 0;
    return [p.a, p.b, [...p.seasons].sort((x, y) => x - y), games, p.playoff, [...p.franchises].sort()] as const;
  });
write("teammate-pairs.json", pairRows);

const pop = readJson<{ players: { player_id: string; annual_pageviews: number; popularity_tier: string; popularity_score: number }[] }>(
  path.join(LEGACY_PUBLIC, "mappings/player-popularity.json"),
);
const popByLegacy = new Map<string, number>();
for (const p of pop.players) popByLegacy.set(p.player_id, Math.max(popByLegacy.get(p.player_id) ?? 0, p.annual_pageviews));
write("popularity.json", { source: "Wikipedia pageviews, calendar 2024 (legacy snapshot)", views: Object.fromEntries(popByLegacy) });

const fam = readJson<Record<string, { relative_id: string; relationship: string }[]>>(path.join(LEGACY_PUBLIC, "mappings/family-relationships.json"));
const famEdges = new Set<string>();
for (const [a, rels] of Object.entries(fam)) for (const r of rels) {
  const [x, y] = a < r.relative_id ? [a, r.relative_id] : [r.relative_id, a];
  famEdges.add(`${x}|${y}|${r.relationship}`);
}
write("family.json", [...famEdges].map((e) => e.split("|")));

const manifest = {
  generatedFrom: "legacy sports-contexto repo",
  inputs: {
    "concepts/all-concepts.json": sha(path.join(LEGACY_PUBLIC, "concepts/all-concepts.json")),
    "mappings/player-season-team.json": sha(path.join(LEGACY_PUBLIC, "mappings/player-season-team.json")),
    "mappings/teammate-relationships.json": sha(path.join(LEGACY_PUBLIC, "mappings/teammate-relationships.json")),
  },
  counts: { athletes: athletes.length, ledgerRows: ledger.length, teammatePairs: pairRows.length, familyEdges: famEdges.size, unmappedOracleTeams: unmappedTeams },
  idToNbaCount: [...idToNba.values()].filter(Boolean).length,
};
fs.writeFileSync(path.join(OUT, "MANIFEST.json"), JSON.stringify(manifest, null, 2));
process.stdout.write(`${JSON.stringify(manifest, null, 2)}\n`);
