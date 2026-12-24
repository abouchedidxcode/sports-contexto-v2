/** npx tsx engine/eval/run.ts  -> agreement of the engine with the fan-judged ordinal expectations. */
import { loadUniverse } from "../load";
import { rankAll } from "../ranking";
import { FAN_PAIRS, type Triple } from "./fan-pairs";
import { BLIND_PAIRS } from "./blind-pairs";

export interface EvalResult { total: number; passed: number; holdoutTotal: number; holdoutPassed: number; skipped: string[]; failures: string[] }

export function evaluate(pairs: Triple[] = FAN_PAIRS): EvalResult {
  const u = loadUniverse();
  const byName = { get: (n: string): number | undefined => { try { return u.findByName(n); } catch { return undefined; } } };
  const cache = new Map<number, ReturnType<typeof rankAll>>();
  const res: EvalResult = { total: 0, passed: 0, holdoutTotal: 0, holdoutPassed: 0, skipped: [], failures: [] };
  pairs.forEach(([t, a, b, why], i) => {
    const ti = byName.get(t), ai = byName.get(a), bi = byName.get(b);
    if (ti === undefined || ai === undefined || bi === undefined || !(u.players[ai]?.guessable && u.players[bi]?.guessable)) {
      res.skipped.push(`${t}: ${a} > ${b}`);
      return;
    }
    const r = cache.get(ti) ?? rankAll(u, ti);
    cache.set(ti, r);
    const ra = r.rankOf.get(ai) as number;
    const rb = r.rankOf.get(bi) as number;
    const ok = ra < rb;
    const holdout = i % 4 === 0;
    res.total += 1; if (ok) res.passed += 1;
    if (holdout) { res.holdoutTotal += 1; if (ok) res.holdoutPassed += 1; }
    if (!ok) res.failures.push(`${holdout ? "[H] " : ""}${t}: expected ${a}(#${ra}) < ${b}(#${rb})  -- ${why}`);
  });
  return res;
}

if (process.argv[1]?.endsWith("run.ts")) {
  const which = process.argv[2] === "blind" ? "blind" : "fan";
  const r = evaluate(which === "blind" ? (BLIND_PAIRS as Triple[]) : FAN_PAIRS);
  if (which === "blind") {
    const hard = BLIND_PAIRS.map((t, i) => ({ t, i })).filter(({ t }) => t[3].startsWith("HARD:"));
    console.log(`hard cases: ${hard.length}`);
  }
  const pct = (a: number, b: number): string => `${a}/${b} (${b ? Math.round((100 * a) / b) : 0}%)`;
  console.log(`overall ${pct(r.passed, r.total)}   holdout ${pct(r.holdoutPassed, r.holdoutTotal)}   skipped ${r.skipped.length}`);
  if (r.skipped.length) console.log("SKIPPED:\n  " + r.skipped.join("\n  "));
  console.log("FAILURES:\n  " + r.failures.join("\n  "));
}
