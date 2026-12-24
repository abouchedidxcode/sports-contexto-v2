/**
 * Shot-clock variant of original Proximo: no paid hints, no fits, no Called Shot. Each expired clock drops the next hint;
 * a player's points come from a fixed menu keyed by how many hints were showing at the make.
 *   npx tsx engine/eval/v3/clock-sim.ts [chains=150] [seed=v3-sim]
 * "Guesses per clock" stands in for typing and thinking speed (24 s clock at about 5 to 8 s a guess is 3 to 5).
 */
import { chainIds, playNight, type NightPlay, type V3Archetype } from "./sim";

/** Points for a make with 0, 1, 2 or 3 clock hints showing (the era-and-role opener is free). A pass scores 0. */
export const CLOCK_MENU: readonly number[] = (process.env.CLOCK_MENU ?? "220,130,80,40").split(",").map(Number);
export const nightPoints = (night: NightPlay, menu: readonly number[] = CLOCK_MENU): number => night.games.reduce((s, g) => s + (g.outcome === "made" ? (menu[g.hintsAtEnd] ?? 0) : 0), 0);

const q = (xs: number[], p: number): number => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0; };
const avg = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

function main(): void {
  const count = Number(process.argv[2] ?? 150);
  const seed = process.argv[3] ?? "v3-sim";
  const chains = chainIds(count, seed);
  const noCalled = { maxRank: 0, dailyCap: 0, minAhead: 99 };
  const out: Record<string, unknown> = {};
  for (const a of ["casual", "casualHints", "avid", "expert", "spammer"] as V3Archetype[]) for (const gpc of [3, 4, 5]) {
    const nights = chains.map((ids, i) => playNight(a, ids, `${seed}:${i}`, "college", noCalled, gpc));
    const pts = nights.map((nt) => nightPoints(nt));
    const tiers = [0, 1, 2, 3, -1].map((h) => Math.round((1000 * avg(nights.flatMap((nt) => nt.games.map((g) => (h < 0 ? g.outcome === "passed" : g.outcome === "made" && g.hintsAtEnd === h) ? 1 : 0)))) / 10));
    out[`${a} gpc=${gpc}`] = { mean: Math.round(avg(pts)), p10: q(pts, 0.1), p25: q(pts, 0.25), median: q(pts, 0.5), p75: q(pts, 0.75), p90: q(pts, 0.9), over1000: Math.round(1000 * avg(pts.map((x) => (x > 1000 ? 1 : 0)))) / 10, atLeast900: Math.round(1000 * avg(pts.map((x) => (x >= 900 ? 1 : 0)))) / 10, tierPct_h0_h1_h2_h3_pass: tiers };
  }
  process.stdout.write(`${JSON.stringify(out, null, 1)}\n`);
}

if (process.argv[1]?.endsWith("clock-sim.ts")) main();
