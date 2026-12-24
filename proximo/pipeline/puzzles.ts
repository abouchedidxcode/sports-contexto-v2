/**
 * Builds the frozen answer pools and a per-candidate quality report.
 *   npx tsx pipeline/puzzles.ts
 * Quality gates (a candidate must pass all to enter a pool):
 *   hints: levels 1-3 exist and are not generic filler,
 *   reach: >= 4 recognizable (editorial tier 1-3) players in the top 30 neighbors, so famous openers still give signal,
 *   evidence: >= 12 of the top 50 neighbors carry real relationship evidence (not just era/position).
 */
import fs from "node:fs";
import path from "node:path";
import { loadUniverse } from "../engine/load";
import type { Player } from "../engine/types";
import { assignBands, BAND_NAMES, type Candidate } from "../engine/gauntlet";
import { qualityGates } from "./quality";

const ROOT = path.resolve(__dirname, "..");
const u = loadUniverse(ROOT);

interface Quality { id: string; name: string; tier: number; pass: boolean; reach: number; evidence: number; failures: string[] }
const rows: Quality[] = [];
const pools: Record<"1" | "2" | "3", string[]> = { "1": [], "2": [], "3": [] };

u.players.forEach((p: Player, i: number) => {
  if (p.tier === 0 || !p.guessable) return;
  const { failures, reach, evidence } = qualityGates(u, i);
  const pass = failures.length === 0;
  rows.push({ id: p.id, name: p.name, tier: p.tier, pass, reach, evidence, failures });
  if (pass) pools[String(p.tier) as "1" | "2" | "3"].push(p.id);
});

for (const k of Object.keys(pools) as ("1" | "2" | "3")[]) pools[k].sort();
const version = `pool-${u.pack.version}`;
const candidates: Candidate[] = rows.filter((r) => r.pass).map((r) => {
  const pl = u.players[u.idx(r.id)] as Player;
  return { id: r.id, tier: pl.tier as 1 | 2 | 3, stature: pl.stature, pop: pl.pop };
});
const bands = assignBands(candidates);
for (const line of fs.readFileSync(path.join(ROOT, "pipeline/editorial/band-overrides.tsv"), "utf8").split("\n")) {
  if (!line.trim() || line.startsWith("#")) continue;
  const [name, band] = line.split("|");
  const target = Number(band) - 1;
  const match = rows.find((r) => r.pass && r.name === name);
  if (!match || !bands[target]) continue;
  for (const b of bands) { const at = b.indexOf(match.id); if (at >= 0) b.splice(at, 1); }
  (bands[target] as string[]).push(match.id);
}
fs.writeFileSync(path.join(ROOT, "data/pack/gauntlet-bands.json"), JSON.stringify({ version: `bands-${u.pack.version}`, bands }));
process.stdout.write(`bands: ${BAND_NAMES.map((n, i) => `${n}=${bands[i]?.length ?? 0}`).join(" ")}\n`);
fs.writeFileSync(path.join(ROOT, "data/pack/answer-pools.json"), JSON.stringify({ version, tiers: pools }));
fs.writeFileSync(path.join(ROOT, "data/pack/puzzle-quality.json"), JSON.stringify(rows, null, 1));
const failed = rows.filter((r) => !r.pass);
process.stdout.write(
  `candidates=${rows.length} pass=${rows.length - failed.length} pools={t1:${pools["1"].length},t2:${pools["2"].length},t3:${pools["3"].length}}\n` +
    failed.map((f) => `  FAIL ${f.name} (tier ${f.tier}): ${f.failures.join(",")}`).join("\n") + "\n",
);
