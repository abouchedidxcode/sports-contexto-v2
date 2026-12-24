/**
 * Proximo v3 variant sweep: Called Shot eligibility, hint and expiry rules, par sets and mode multipliers.
 *   npx tsx engine/eval/v3/sweep.ts [chains=150] [seed=v3-sim]
 */
import { DEFAULT_CONFIG, MODE_MULTIPLIER, type ClockMode, type V3Config } from "./rules";
import { chainIds, playNight, type CalledShotRule, type NightPlay, type V3Archetype } from "./sim";
import { scoreNight } from "./report";

const avg = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const q = (xs: number[], p: number): number => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0; };
const pct = (xs: boolean[]): number => Math.round((1000 * xs.filter(Boolean).length) / Math.max(1, xs.length)) / 10;
const PLAYERS: V3Archetype[] = ["casual", "casualHints", "avid", "expert", "fitFarmer", "spammer"];

function row(nights: NightPlay[], mode: ClockMode, cfg: V3Config): Record<string, number> {
  const s = nights.map((nt) => scoreNight(nt, mode, cfg));
  const wins = s.map((x) => x.wins);
  return {
    mean: Math.round(avg(s.map((x) => x.total))),
    calledPct: Math.round((1000 * avg(s.map((x) => x.called))) / Math.max(1, avg(s.map((x) => x.total)))) / 10,
    winsMedian: q(wins, 0.5),
    undefeatedPct: pct(wins.map((w) => w === 7)),
    winning4Pct: pct(wins.map((w) => w >= 4)),
  };
}

function main(): void {
  const count = Number(process.argv[2] ?? 150);
  const seed = process.argv[3] ?? "v3-sim";
  const chains = chainIds(count, seed);
  const play = (a: V3Archetype, mode: ClockMode, rule?: CalledShotRule): NightPlay[] => chains.map((ids, i) => playNight(a, ids, `${seed}:${i}`, mode, rule));

  const rules: Record<string, CalledShotRule> = {
    "rank120-cap2-next": { maxRank: 120, dailyCap: 2, minAhead: 1 },
    "rank40-cap1-next": { maxRank: 40, dailyCap: 1, minAhead: 1 },
    "rank120-cap1-skip1": { maxRank: 120, dailyCap: 1, minAhead: 2 },
    "rank40-cap1-skip1": { maxRank: 40, dailyCap: 1, minAhead: 2 },
  };
  const called: Record<string, unknown> = {};
  const byRule: Record<string, Record<string, NightPlay[]>> = {};
  for (const [name, rule] of Object.entries(rules)) {
    byRule[name] = Object.fromEntries(PLAYERS.map((a) => [a, play(a, "college", rule)]));
    called[name] = Object.fromEntries(PLAYERS.map((a) => {
      const nights = byRule[name]![a] as NightPlay[];
      return [a, { nightsWithCalledPct: pct(nights.map((nt) => nt.calledShots > 0)), ...row(nights, "college", DEFAULT_CONFIG) }];
    }));
  }

  const base = byRule["rank40-cap1-skip1"] as Record<string, NightPlay[]>;
  const parSets: Record<string, number[]> = {
    "6-8-10-12-15-18-20": [6, 8, 10, 12, 15, 18, 20],
    "8-10-12-13-14-15-16": [8, 10, 12, 13, 14, 15, 16],
    "8-10-12-14-16-18-20": [8, 10, 12, 14, 16, 18, 20],
    "10-12-13-14-15-16-18": [10, 12, 13, 14, 15, 16, 18],
  };
  const records: Record<string, unknown> = {};
  for (const [pname, par] of Object.entries(parSets)) for (const hintCost of [0, 3, 5]) {
    const cfg: V3Config = { ...DEFAULT_CONFIG, par, parGuessesPerHint: hintCost };
    records[`${pname} hint=${hintCost}`] = Object.fromEntries(PLAYERS.map((a) => [a, row(base[a] as NightPlay[], "college", cfg)]));
  }

  const rule = rules["rank40-cap1-skip1"] as CalledShotRule;
  const modes: Record<string, unknown> = {};
  const avidBy = Object.fromEntries((["college", "pro", "expert"] as ClockMode[]).map((m) => [m, play("avid", m, rule)])) as Record<ClockMode, NightPlay[]>;
  const multSets: Record<string, Record<ClockMode, number>> = { current: MODE_MULTIPLIER, small: { college: 1, pro: 1.05, expert: 1.1 } };
  for (const [mname, mult] of Object.entries(multSets)) for (const expiryCostsGuess of [false, true]) {
    const cfg: V3Config = { ...DEFAULT_CONFIG, par: parSets["8-10-12-14-16-18-20"] as number[], parGuessesPerHint: 3, expiryCostsGuess, modeMultiplier: mult };
    modes[`${mname} expiryCostsGuess=${expiryCostsGuess}`] = Object.fromEntries((["college", "pro", "expert"] as ClockMode[]).map((m) => {
      const s = avidBy[m].map((nt) => scoreNight(nt, m, cfg));
      return [m, { mean: Math.round(avg(s.map((x) => x.total))), winsMedian: q(s.map((x) => x.wins), 0.5), undefeatedPct: pct(s.map((x) => x.wins === 7)) }];
    }));
  }
  process.stdout.write(`${JSON.stringify({ count, seed, called, records, modes }, null, 1)}\n`);
}

if (process.argv[1]?.endsWith("sweep.ts")) main();
