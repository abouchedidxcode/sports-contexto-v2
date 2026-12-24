/**
 * Builds the recognizable-player pool (D54) from Wikipedia page views.
 *   npx tsx pipeline/daily-pool.ts --from-day=68
 * Takes the reviewed players (editorial tiers 1 to 3) plus pipeline/editorial/era-players.tsv who pass the fairness gates, keeps the POOL_SIZE best known and splits
 * them into seven bands. Players of the Kobe and LeBron era count ERA_WEIGHT times their views, because today's page views
 * undersell them to the fans who grew up on them. The opener is limited to editorial tier 1 so a news spike cannot make a
 * role player the warm-up. `fromDay` must be a puzzle day nobody has played yet: chains before it do not change.
 */
import fs from "node:fs";
import path from "node:path";
import { ROUND_COUNT } from "../engine/gauntlet";
import { loadUniverse } from "../engine/load";
import type { Universe } from "../engine/similarity";
import type { Player } from "../engine/types";
import { qualityGates } from "./quality";

export const POOL_SIZE = 450;
/** Season start years a fan who grew up with Kobe and LeBron watched. */
export const ERA = { from: 1998, to: 2014, minSeasons: 4 } as const;
export const ERA_WEIGHT = 3;

const inEra = (p: Player): boolean => new Set(p.stints.map(([season]) => season).filter((season) => season >= ERA.from && season <= ERA.to)).size >= ERA.minSeasons;
export const familiarity = (p: Player, views: number): number => views * (inEra(p) ? ERA_WEIGHT : 1);

export const eraNames = (root: string): Set<string> =>
  new Set(fs.readFileSync(path.join(root, "pipeline/editorial/era-players.tsv"), "utf8").split("\n").filter((line) => line && !line.startsWith("#")));

/** Seven bands, best known first. Ties break on id so the result is stable. */
export function recognizableBands(u: Universe, views: Record<string, number>, extra: ReadonlySet<string>, size = POOL_SIZE): string[][] {
  const pool = Object.entries(views)
    .filter(([id]) => { const p = u.players[u.idx(id)] as Player; return p.tier > 0 || extra.has(p.name); })
    .filter(([id]) => qualityGates(u, u.idx(id)).failures.length === 0)
    .map(([id, count]) => ({ id, icon: (u.players[u.idx(id)] as Player).tier === 1, known: familiarity(u.players[u.idx(id)] as Player, count) }))
    .sort((a, b) => b.known - a.known || (a.id < b.id ? -1 : 1))
    .slice(0, size);
  const perBand = Math.ceil(pool.length / ROUND_COUNT);
  const opener = pool.filter((entry) => entry.icon).slice(0, perBand);
  const rest = pool.filter((entry) => !opener.includes(entry));
  return [opener, ...Array.from({ length: ROUND_COUNT - 1 }, (_, i) => rest.slice(i * perBand, (i + 1) * perBand))].map((band) => band.map((entry) => entry.id));
}

function main(): void {
  const root = path.resolve(__dirname, "..");
  const fromDay = Number(process.argv.find((arg) => arg.startsWith("--from-day="))?.split("=")[1]);
  if (!Number.isInteger(fromDay) || fromDay < 1) throw new Error("--from-day=<puzzle number> is required");
  const { views } = JSON.parse(fs.readFileSync(path.join(root, "data/raw/recognition.json"), "utf8")) as { views: Record<string, number> };
  const universe = loadUniverse(root);
  const extra = eraNames(root);
  const unknown = [...extra].filter((name) => !universe.players.some((p) => p.name === name && views[p.id] !== undefined));
  if (unknown.length > 0) throw new Error(`era-players.tsv names without a player or page views: ${unknown.join(", ")}`);
  const bands = recognizableBands(universe, views, extra);
  fs.writeFileSync(path.join(root, "data/pack/daily-pool.json"), `${JSON.stringify({ fromDay, bands })}\n`);
  process.stdout.write(`daily pool from day ${fromDay}: ${bands.map((band) => band.length).join("/")}\n`);
}

if (process.argv[1]?.endsWith("daily-pool.ts")) main();
