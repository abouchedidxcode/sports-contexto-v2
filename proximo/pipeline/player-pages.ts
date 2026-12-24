/**
 * Builds data/pack/player-pages.json for the public pages at /hoops/players/<slug>. Runs after pipeline/build.ts.
 * Spoiler rule: reads the player pack and the page list only. It must never import the chain, schedule, bands or answer pools.
 */
import fs from "node:fs";
import path from "node:path";
import { explain, sharedStints } from "../engine/explain";
import { franchiseFullNameAt } from "../engine/franchise-full-names";
import { teamNamesAcross } from "../engine/franchises";
import { loadUniverse } from "../engine/load";
import { rankAll } from "../engine/ranking";
import type { Universe } from "../engine/similarity";
import type { Player } from "../engine/types";
import { listText } from "../lib/shared/listText";
import type { MatchRow, PlayerPage, PlayerPageFile, TeamRow, TeammateRow } from "../lib/seo/playerPageTypes";
import { matchReason } from "./match-reason";
import { fullHistory, witnessedStints, type RawPair, type Stint } from "./player-history";

const ROOT = path.resolve(__dirname, "..");
const TEAMMATE_LIMIT = 8;
const MATCH_LIMIT = 8;
const KNOWN_STATURE = 30;
const TYPICAL_SHARED_GAMES = 50;
const MAX_SEASON_GAMES = 82;
const EVERYDAY_FIRST_NAMES = new Set(["steve", "rich"]);
const POSITION: Record<string, string> = { PG: "point guard", SG: "shooting guard", SF: "small forward", PF: "power forward", C: "center" };
const GROUP = { G: "guard", F: "forward", C: "center" } as const;

export const seasonLabel = (start: number): string => `${start}-${String((start + 1) % 100).padStart(2, "0")}`;

/** [2007, 2008, 2009, 2012] -> "2007-08 to 2009-10, 2012-13" */
export function seasonRuns(years: readonly number[]): string {
  const runs: [number, number][] = [];
  for (const year of [...new Set(years)].sort((a, b) => a - b)) {
    const run = runs[runs.length - 1];
    if (run && run[1] === year - 1) run[1] = year;
    else runs.push([year, year]);
  }
  return runs.map(([from, to]) => (from === to ? seasonLabel(from) : `${seasonLabel(from)} to ${seasonLabel(to)}`)).join(", ");
}

/** One row per unbroken stay with a team, so a return to an old team shows as its own row. */
export function teamRows(history: readonly Stint[]): TeamRow[] {
  const rows: { team: string; years: number[] }[] = [];
  for (const [season, franchise] of history) {
    const team = franchiseFullNameAt(franchise, season);
    const open = rows.find((row) => row.team === team && row.years[row.years.length - 1] === season - 1);
    if (open) open.years.push(season);
    else rows.push({ team, years: [season] });
  }
  return rows.map((row) => ({ team: row.team, seasons: seasonRuns(row.years), count: row.years.length }));
}

function teammateRows(u: Universe, index: number, pairs: readonly RawPair[], byLegacy: ReadonlyMap<string, number>): TeammateRow[] {
  const mine = new Set((u.players[index] as Player).legacyIds);
  const rows: TeammateRow[] = [];
  for (const [a, b, seasons, games, , franchises] of pairs) {
    if (!mine.has(a) && !mine.has(b)) continue;
    const other = byLegacy.get(mine.has(a) ? b : a);
    if (other === undefined || other === index) continue;
    const mate = u.players[other] as Player;
    const teams = listText(franchises.map((franchise) => teamNamesAcross(franchise, seasons)));
    rows.push({ name: mate.name, id: mate.id, teams, seasons: seasonRuns(seasons), count: seasons.length, games: games > 0 ? games : null });
  }
  // Some players have no games-played record, only shared roster seasons. List them too, placed by a typical season's overlap.
  const listed = new Set(rows.map((row) => row.id));
  for (const other of u.teammates[index]?.keys() ?? []) {
    const mate = u.players[other] as Player;
    const shared = [...sharedStints(u.players[index] as Player, mate)];
    if (listed.has(mate.id) || shared.length === 0) continue;
    const seasons = [...new Set(shared.flatMap(([, years]) => years))];
    rows.push({ name: mate.name, id: mate.id, teams: listText(shared.map(([franchise, years]) => teamNamesAcross(franchise, years))), seasons: seasonRuns(seasons), count: seasons.length, games: null });
  }
  const perSeason = Math.min(TYPICAL_SHARED_GAMES, Math.max(0, ...rows.map((row) => (row.games ?? 0) / row.count)));
  const weight = (row: TeammateRow): number => row.games ?? row.count * perSeason;
  return rows.sort((x, y) => weight(y) - weight(x) || Number(x.games === null) - Number(y.games === null) || y.count - x.count || x.id.localeCompare(y.id));
}

/** The teammate with the most games together. `certain` is false when someone without a games record could have had more. */
function topTeammate(rows: readonly TeammateRow[]): PlayerPage["topTeammate"] {
  const counted = rows.filter((row) => row.games !== null).sort((a, b) => (b.games ?? 0) - (a.games ?? 0))[0];
  if (!counted?.games) return null;
  const games = counted.games;
  return { name: counted.name, teams: counted.teams, games, certain: rows.every((row) => row.games !== null || row.count * MAX_SEASON_GAMES < games) };
}

function matchRows(u: Universe, index: number, teammates: readonly TeammateRow[]): MatchRow[] {
  return rankAll(u, index).order.slice(1, MATCH_LIMIT + 1).map((other, offset) => {
    const match = u.players[other] as Player;
    return { name: match.name, id: match.id, why: matchReason(explain(u, index, other, 2, offset + 2), teammates.find((row) => row.id === match.id)?.teams ?? null) };
  });
}

function factsFor(p: Player, retired: boolean): string[] {
  const facts: string[] = [];
  if (p.college) facts.push(`College: ${p.college}`);
  if (p.country && p.country !== "USA") facts.push(`Country: ${p.country}`);
  if (p.draft) facts.push(p.draft.r === "U" ? "Draft: undrafted" : `Draft: ${p.draft.y}, round ${p.draft.r}, pick ${p.draft.p}`);
  if (p.body) facts.push(`Height: ${Math.floor(p.body.h / 12)}'${p.body.h % 12}"`);
  if (p.avg && retired) facts.push(`Career averages: ${p.avg.pts} points, ${p.avg.reb} rebounds, ${p.avg.ast} assists in ${p.avg.g} games`);
  return facts;
}

/** Fans search "Steve Smith", not the roster's "Steven Smith": when the page slug is the everyday first name, show that. */
function nameFor(p: Player, slug: string): string {
  const [first = ""] = slug.split("-");
  const everyday = EVERYDAY_FIRST_NAMES.has(first) && !p.id.startsWith(`${first}-`);
  return everyday ? p.name.replace(/^\S+/, `${first.charAt(0).toUpperCase()}${first.slice(1)}`) : p.name;
}

export function buildPlayerPages(root: string = ROOT): PlayerPageFile {
  const u = loadUniverse(root);
  const pairs = JSON.parse(fs.readFileSync(path.join(root, "data/raw/teammate-pairs.json"), "utf8")) as RawPair[];
  const witnessed = witnessedStints(pairs);
  const byLegacy = new Map(u.players.flatMap((p, i) => p.legacyIds.map((id) => [id, i] as [string, number])));
  const lines = fs.readFileSync(path.join(root, "pipeline/editorial/player-pages.tsv"), "utf8").split("\n").filter((line) => line && !line.startsWith("#"));
  const pages = lines.map((line): PlayerPage => {
    const [slug, id, ...oldSlugs] = line.split("|") as [string, string, ...string[]];
    const index = u.idx(id);
    const p = u.players[index] as Player;
    const seen = new Map<string, number>();
    for (const legacyId of p.legacyIds) for (const [key, count] of witnessed.get(legacyId) ?? []) seen.set(key, (seen.get(key) ?? 0) + count);
    const history = fullHistory(p, seen);
    const years = [...new Set(history.map(([season]) => season))];
    const first = Math.min(...years);
    const latest = Math.max(...years);
    const inLatestSeason = latest === u.pack.asOfSeason;
    const teams = teamRows(history);
    const teammates = teammateRows(u, index, pairs, byLegacy);
    const shown = teammates.slice(0, TEAMMATE_LIMIT);
    const known = teammates
      .map((row) => ({ row, stature: (u.players[u.idx(row.id)] as Player).stature }))
      .filter(({ stature }) => stature >= KNOWN_STATURE)
      .sort((a, b) => b.stature - a.stature || a.row.id.localeCompare(b.row.id));
    const last = history[history.length - 1];
    const role = p.positions.map((position) => POSITION[position]).filter(Boolean).slice(0, 2).join(" and ") || GROUP[p.group];
    return {
      slug, id, oldSlugs, name: nameFor(p, slug), role,
      span: years.length === 1 ? seasonLabel(first) : `${seasonLabel(first)} to ${seasonLabel(latest)}`,
      seasonCount: years.length, teams, teamNames: [...new Set(teams.map((row) => row.team))], facts: factsFor(p, !inLatestSeason),
      movedTo: p.ct && last && p.ct !== last[1] ? franchiseFullNameAt(p.ct, u.pack.asOfSeason) : null,
      inLatestSeason,
      topTeammate: topTeammate(teammates), teammates: shown, knownTeammates: known.slice(0, 3).map(({ row }) => row.name), matches: matchRows(u, index, teammates),
    };
  });
  return { dataThrough: seasonLabel(u.pack.asOfSeason), pages };
}

if (require.main === module) {
  const file = buildPlayerPages();
  fs.writeFileSync(path.join(ROOT, "data/pack/player-pages.json"), `${JSON.stringify(file, null, 1)}\n`);
  process.stdout.write(`player pages: ${file.pages.length}\n`);
}
