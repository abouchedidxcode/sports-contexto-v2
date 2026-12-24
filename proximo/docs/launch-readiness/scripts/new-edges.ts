/* QA: compare teammate edges of the previous pack (HEAD~1, path given as argv[2]) with the current pack. */
import fs from "node:fs";
import type { Pack, Player } from "../../../engine/types";
const oldPack = JSON.parse(fs.readFileSync(process.argv[2] as string, "utf8")) as Pack;
const cur = JSON.parse(fs.readFileSync("data/pack/pack.json", "utf8")) as Pack;
const ledger = JSON.parse(fs.readFileSync("data/raw/ledger.json", "utf8")) as [number, string, number, string, string, number][];
const rows = new Map<string, Map<string, string>>();
for (const [id, , season, team, pos, age] of ledger) { const k = String(id); if (!rows.has(k)) rows.set(k, new Map()); (rows.get(k) as Map<string, string>).set(`${season}|${team}`, `${pos},${age}`); }
const keyOf = (p: Pack, a: number, b: number): string => { const x = (p.players[a] as Player).id, y = (p.players[b] as Player).id; return x < y ? `${x}|${y}` : `${y}|${x}`; };
const oldSet = new Map<string, number>(); for (const [a, b, s] of oldPack.teammates) oldSet.set(keyOf(oldPack, a, b), s);
const curSet = new Map<string, number>(); for (const [a, b, s] of cur.teammates) curSet.set(keyOf(cur, a, b), s);
const created = [...curSet.keys()].filter((k) => !oldSet.has(k));
const removed = [...oldSet.keys()].filter((k) => !curSet.has(k));
const changed = [...curSet.entries()].filter(([k, s]) => oldSet.has(k) && oldSet.get(k) !== s);
const byId = new Map(cur.players.map((p) => [p.id, p] as [string, Player]));
interface Row { pair: string; seasons: number; ledgerShared: number; shared: string; bothGuessable: boolean; maxPerTeamSeasonRoster: number }
const info: Row[] = created.map((k) => {
  const [x, y] = k.split("|") as [string, string]; const a = byId.get(x) as Player, b = byId.get(y) as Player;
  const ra = rows.get(a.nbaId ?? ""), rb = rows.get(b.nbaId ?? ""); const sh: string[] = [];
  if (ra && rb) for (const kk of ra.keys()) if (rb.has(kk)) sh.push(kk.replace("|", " "));
  return { pair: `${a.name} / ${b.name}`, seasons: curSet.get(k) as number, ledgerShared: sh.length, shared: sh.sort().join(", "), bothGuessable: a.guessable && b.guessable, maxPerTeamSeasonRoster: 0 };
});
const dist = (f: (r: Row) => boolean): number => info.filter(f).length;
let seed = 777; const rnd = (n: number): number => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed % n; };
const sample: Row[] = []; const pool = [...info]; while (sample.length < 30) sample.push(pool.splice(rnd(pool.length), 1)[0] as Row);
const summary = { oldEdges: oldSet.size, newEdges: curSet.size, created: created.length, removed: removed.length, seasonsChanged: changed.length,
  createdBothGuessable: dist((r) => r.bothGuessable), createdLedgerShared0: dist((r) => r.ledgerShared === 0), createdLedgerShared1: dist((r) => r.ledgerShared === 1), createdLedgerShared2: dist((r) => r.ledgerShared === 2), createdLedgerShared3plus: dist((r) => r.ledgerShared >= 3),
  createdStrong3plus: dist((r) => r.seasons >= 3), createdStrong3plusBothGuessable: dist((r) => r.seasons >= 3 && r.bothGuessable), singleSeasonShare: Math.round((100 * dist((r) => r.seasons === 1)) / created.length) };
fs.writeFileSync("docs/launch-readiness/new-edges.json", JSON.stringify({ summary, sample, strongSample: info.filter((r) => r.seasons >= 3 && r.bothGuessable).slice(0, 25), suspiciousZeroLedger: info.filter((r) => r.ledgerShared === 0).slice(0, 40) }, null, 1));
process.stdout.write(JSON.stringify(summary, null, 1) + "\n" + sample.map((r) => `${r.pair} | seasons ${r.seasons} | ledger ${r.ledgerShared}: ${r.shared}`).join("\n") + "\n");
