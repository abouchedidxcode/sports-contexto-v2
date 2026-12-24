/**
 * Proximo v3 calibration report. Plays chains once (sim.ts), then scores the recorded play under several configurations.
 *   npx tsx engine/eval/v3/report.ts [chains=120] [seed=v3-sim]
 * Prints JSON: per-archetype totals, point mix, records under candidate par sets, fit-scale sweep and Called Shot rates.
 */
import { calledShotPoints, DEFAULT_CONFIG, fitPoints, isWin, makePoints, type ClockMode, type V3Config } from "./rules";
import { chainIds, playNight, V3_ARCHETYPES, type GamePlay, type NightPlay, type V3Archetype } from "./sim";
import { ROUND_COUNT } from "../../gauntlet";

export interface NightScore { total: number; make: number; fit: number; called: number; wins: number }

export function scoreNight(night: NightPlay, mode: ClockMode, cfg: V3Config = DEFAULT_CONFIG): NightScore {
  let make = 0, fit = 0, called = 0, wins = 0;
  for (const g of night.games) {
    fit += fitPoints(g.fits, cfg);
    const guesses = g.guesses + (cfg.expiryCostsGuess ? g.expiries : 0);
    if (g.outcome === "made") make += makePoints(g.round, guesses, g.paidHints, { mode, onFire: g.onFireAtMake, cfg });
    if (g.outcome === "called") called += calledShotPoints(g.round, mode, cfg);
    const outcome = g.outcome === "made" ? { kind: "made" as const, guesses, paidHints: g.paidHints } : { kind: g.outcome };
    if (isWin(g.round, outcome, cfg)) wins += 1;
  }
  return { total: make + fit + called, make, fit, called, wins };
}

const q = (xs: number[], p: number): number => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0; };
const avg = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const r1 = (x: number): number => Math.round(x * 10) / 10;

export function summarizeScores(scores: NightScore[]): Record<string, unknown> {
  const totals = scores.map((s) => s.total);
  const wins = scores.map((s) => s.wins);
  const record: Record<string, number> = {};
  for (let w = 7; w >= 0; w--) record[`${w}-${7 - w}`] = r1((100 * wins.filter((x) => x === w).length) / scores.length);
  return {
    total: { mean: Math.round(avg(totals)), p10: q(totals, 0.1), median: q(totals, 0.5), p90: q(totals, 0.9) },
    mixPct: { make: r1((100 * avg(scores.map((s) => s.make))) / Math.max(1, avg(totals))), fit: r1((100 * avg(scores.map((s) => s.fit))) / Math.max(1, avg(totals))), called: r1((100 * avg(scores.map((s) => s.called))) / Math.max(1, avg(totals))) },
    winsMedian: q(wins, 0.5),
    recordPct: record,
  };
}

/** Par per game from the q-quantile of one archetype's guesses-to-make (a pass counts as never made). */
export function parFrom(nights: NightPlay[], quantile: number): number[] {
  return Array.from({ length: ROUND_COUNT }, (_, i) => {
    const xs = nights.map((n) => n.games[i] as GamePlay).filter((g) => g.outcome !== "called").map((g) => (g.outcome === "made" ? g.guesses : Infinity));
    return q(xs, quantile);
  });
}

function main(): void {
  const count = Number(process.argv[2] ?? 120);
  const seed = process.argv[3] ?? "v3-sim";
  const chains = chainIds(count, seed);
  const play: Record<string, NightPlay[]> = {};
  for (const a of V3_ARCHETYPES) play[a] = chains.map((ids, i) => playNight(a, ids, `${seed}:${i}`, "college"));
  for (const m of ["pro", "expert"] as ClockMode[]) play[`avid@${m}`] = chains.map((ids, i) => playNight("avid", ids, `${seed}:${i}`, m));

  const per = (cfg: V3Config): Record<string, unknown> => Object.fromEntries(Object.entries(play).map(([k, nights]) => {
    const mode: ClockMode = k.includes("@") ? (k.split("@")[1] as ClockMode) : "college";
    return [k, summarizeScores(nights.map((nt) => scoreNight(nt, mode, cfg)))];
  }));

  const behaviour = Object.fromEntries(Object.entries(play).map(([k, nights]) => [k, {
    solveRateByGame: Array.from({ length: ROUND_COUNT }, (_, i) => r1(100 * avg(nights.map((nt) => ((nt.games[i] as GamePlay).outcome === "passed" ? 0 : 1))))),
    medianGuessesToMake: Array.from({ length: ROUND_COUNT }, (_, i) => q(nights.map((nt) => nt.games[i] as GamePlay).filter((g) => g.outcome === "made").map((g) => g.guesses), 0.5)),
    fitsPerGame: r1(avg(nights.flatMap((nt) => nt.games.map((g) => g.fits.length)))),
    calledShotsPerNight: Math.round(100 * avg(nights.map((nt) => nt.calledShots))) / 100,
    nightsWithCalledShotPct: r1(100 * avg(nights.map((nt) => (nt.calledShots > 0 ? 1 : 0)))),
    onFireAtMakePct: r1(100 * avg(nights.flatMap((nt) => nt.games.filter((g) => g.outcome === "made").map((g) => (g.onFireAtMake ? 1 : 0))))),
    expiriesPerNight: r1(avg(nights.map((nt) => nt.expiries))),
  }]));

  const clueSizes = (play.avid as NightPlay[]).flatMap((nt) => nt.games.filter((g) => g.round > 1 && g.outcome !== "called").map((g) => g.clueSize));
  const parSets: Record<string, number[]> = { default: DEFAULT_CONFIG.par };
  for (const pq of [0.5, 0.6, 0.7]) parSets[`avid-q${pq}`] = parFrom(play.avid as NightPlay[], pq);
  const records = Object.fromEntries(Object.entries(parSets).map(([name, par]) => [name, { par, byArchetype: Object.fromEntries(
    (["casual", "casualHints", "avid", "expert", "fitFarmer", "spammer"] as V3Archetype[]).map((a) => [a, summarizeScores((play[a] as NightPlay[]).map((nt) => scoreNight(nt, "college", { ...DEFAULT_CONFIG, par })))]),
  ) }]));

  const fitSweep = Object.fromEntries([0, 0.5, 1, 1.5, 2].map((scale) => {
    const cfg: V3Config = { ...DEFAULT_CONFIG, fitTiers: DEFAULT_CONFIG.fitTiers.map((t) => ({ ...t, points: Math.round((t.points * scale) / 5) * 5 })) };
    const mean = (a: string): number => Math.round(avg((play[a] as NightPlay[]).map((nt) => scoreNight(nt, "college", cfg).total)));
    const fitShare = (a: string): number => { const s = (play[a] as NightPlay[]).map((nt) => scoreNight(nt, "college", cfg)); return r1((100 * avg(s.map((x) => x.fit))) / Math.max(1, avg(s.map((x) => x.total)))); };
    return [`x${scale}`, { casual: mean("casual"), avid: mean("avid"), expert: mean("expert"), fitFarmer: mean("fitFarmer"), spammer: mean("spammer"), fitSharePct: { casual: fitShare("casual"), avid: fitShare("avid"), expert: fitShare("expert") } }];
  }));

  process.stdout.write(`${JSON.stringify({ count, seed, clueSize: { p10: q(clueSizes, 0.1), median: q(clueSizes, 0.5), p90: q(clueSizes, 0.9) }, behaviour, scoresDefault: per(DEFAULT_CONFIG), records, fitSweep }, null, 1)}\n`);
}

if (process.argv[1]?.endsWith("report.ts")) main();
