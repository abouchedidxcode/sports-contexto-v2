import { finding, head, seasonLabel, type Finding, type Inputs, type LedgerRow } from "./types";
import type { Pack } from "../../engine/types";

export type DiffKind = "table-more" | "ledger-more" | "mixed" | "table-only" | "ledger-only";

export interface Disagreement {
  a: string; b: string; kind: DiffKind;
  table: number[]; ledger: number[]; delta: number;
  tableFranchises: string[]; ledgerFranchises: string[];
}

export interface TableComparison {
  domainIds: number;
  tablePairs: number;
  comparable: number;
  equal: number;
  byKind: Record<DiffKind, number>;
  histogram: Record<string, number>;
  top: Disagreement[];
  all: Disagreement[];
  unresolved: number;
  sample: { size: number; disagree: number; rate: number };
}

const pairKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Shared (season -> franchises) per unordered pair of ledger ids, recomputed from ledger rows only. */
export function ledgerPairs(ledger: LedgerRow[], inDomain: (id: string) => boolean): Map<string, Map<number, Set<string>>> {
  const groups = new Map<string, string[]>();
  for (const r of ledger) {
    const id = String(r[0]);
    if (!inDomain(id)) continue;
    const k = `${r[2]}|${r[3]}`;
    groups.set(k, [...(groups.get(k) ?? []), id]);
  }
  const out = new Map<string, Map<number, Set<string>>>();
  for (const [k, ids] of groups) {
    const [season, fr] = k.split("|") as [string, string];
    const uniq = [...new Set(ids)];
    for (let i = 0; i < uniq.length; i++) for (let j = i + 1; j < uniq.length; j++) {
      const key = pairKey(uniq[i] as string, uniq[j] as string);
      const m = out.get(key) ?? new Map<number, Set<string>>();
      const s = m.get(Number(season)) ?? new Set<string>();
      s.add(fr);
      m.set(Number(season), s);
      out.set(key, m);
    }
  }
  return out;
}

const sameSet = (a: number[], b: number[]): boolean => a.length === b.length && a.every((v) => b.includes(v));

export function classify(table: number[], ledger: number[]): DiffKind | "equal" {
  if (table.length === 0) return "ledger-only";
  if (ledger.length === 0) return "table-only";
  if (sameSet(table, ledger)) return "equal";
  if (ledger.every((s) => table.includes(s))) return "table-more";
  if (table.every((s) => ledger.includes(s))) return "ledger-more";
  return "mixed";
}

export function compareTable(inp: Inputs): TableComparison {
  const nbaOf = new Map(inp.legacy.map((a) => [a.legacyId, a.nbaId] as const));
  const domain = new Set(inp.legacy.map((a) => a.nbaId).filter((v): v is string => v !== null));
  const ledgerIds = new Set(inp.ledger.map((r) => String(r[0])));
  const inDomain = (id: string): boolean => domain.has(id);
  const lp = ledgerPairs(inp.ledger, inDomain);
  const tableByKey = new Map<string, { seasons: number[]; frs: string[] }>();
  let unresolved = 0;
  for (const [la, lb, seasons, , , frs] of inp.pairs) {
    const a = nbaOf.get(la);
    const b = nbaOf.get(lb);
    if (!a || !b || !ledgerIds.has(a) || !ledgerIds.has(b)) { unresolved += 1; continue; }
    tableByKey.set(pairKey(a, b), { seasons: [...seasons].sort((x, y) => x - y), frs });
  }
  const keys = new Set([...tableByKey.keys(), ...lp.keys()]);
  const byKind: Record<DiffKind, number> = { "table-more": 0, "ledger-more": 0, mixed: 0, "table-only": 0, "ledger-only": 0 };
  const histogram: Record<string, number> = {};
  const all: Disagreement[] = [];
  let equal = 0;
  const sampleKeys = [...tableByKey.keys()].filter((_, i) => i % 50 === 0);
  const sampleSet = new Set(sampleKeys);
  let sampleDis = 0;
  for (const key of keys) {
    const t = tableByKey.get(key);
    const l = lp.get(key);
    const ledgerSeasons = l ? [...l.keys()].sort((x, y) => x - y) : [];
    const kind = classify(t?.seasons ?? [], ledgerSeasons);
    const delta = (t?.seasons.length ?? 0) - ledgerSeasons.length;
    if (kind === "equal") { equal += 1; continue; }
    if (sampleSet.has(key)) sampleDis += 1;
    byKind[kind] += 1;
    histogram[String(delta)] = (histogram[String(delta)] ?? 0) + 1;
    const [a, b] = key.split("|") as [string, string];
    all.push({ a, b, kind, table: t?.seasons ?? [], ledger: ledgerSeasons, delta, tableFranchises: t?.frs ?? [], ledgerFranchises: [...new Set([...(l?.values() ?? [])].flatMap((s) => [...s]))].sort() });
  }
  const top = [...all].sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta) || Math.max(y.table.length, y.ledger.length) - Math.max(x.table.length, x.ledger.length) || (x.a + x.b < y.a + y.b ? -1 : 1)).slice(0, 50);
  return { domainIds: domain.size, tablePairs: tableByKey.size, comparable: keys.size, equal, byKind, histogram, top, all, unresolved, sample: { size: sampleKeys.length, disagree: sampleDis, rate: sampleKeys.length ? sampleDis / sampleKeys.length : 0 } };
}

export interface TableHygiene { duplicates: number; gamesNonPositive: number; badSeasons: number; unknownIds: number; selfPairs: number }

export function tableHygiene(inp: Inputs): TableHygiene {
  const known = new Set(inp.legacy.map((a) => a.legacyId));
  const seen = new Set<string>();
  const h: TableHygiene = { duplicates: 0, gamesNonPositive: 0, badSeasons: 0, unknownIds: 0, selfPairs: 0 };
  for (const [a, b, seasons, games] of inp.pairs) {
    const k = pairKey(a, b);
    if (seen.has(k)) h.duplicates += 1;
    seen.add(k);
    if (games <= 0) h.gamesNonPositive += 1;
    if (a === b) h.selfPairs += 1;
    if (!known.has(a) || !known.has(b)) h.unknownIds += 1;
    if (seasons.length === 0 || seasons.some((s) => s < 1946 || s > inp.asOfSeason)) h.badSeasons += 1;
  }
  return h;
}

/** Strong pack edges (3+ seasons) whose link text cannot list the same years the table counts, so the text reads "including ...". */
export function inexactStrongEdges(pack: Pack): { strong: number; inexact: number; examples: string[] } {
  const sets = pack.players.map((p) => new Set(p.stints.map(([s, f]) => `${s}|${f}`)));
  let strong = 0;
  let inexact = 0;
  const examples: string[] = [];
  for (const [a, b, seasons] of pack.teammates) {
    if (seasons < 3) continue;
    strong += 1;
    let counted = 0;
    for (const k of sets[a] as Set<string>) if ((sets[b] as Set<string>).has(k)) counted += 1;
    if (counted !== seasons) {
      inexact += 1;
      if (examples.length < 10) examples.push(`${pack.players[a]?.name} + ${pack.players[b]?.name}: table ${seasons}, ledger-shared ${counted}`);
    }
  }
  return { strong, inexact, examples };
}

/** Ledger-only pairs (shared team-seasons in the ledger, no table row) and whether the built pack still has an edge for them. */
export function ledgerOnlyDropped(inp: Inputs, c: TableComparison): { total: number; dropped: number; examples: Disagreement[] } {
  const idToIdx = new Map(inp.pack.players.filter((q) => q.nbaId).map((q, ) => [q.nbaId as string, inp.pack.players.indexOf(q)] as const));
  const edges = new Set(inp.pack.teammates.map(([x, y]) => `${x}|${y}`));
  const only = c.all.filter((d) => d.kind === "ledger-only");
  const dropped = only.filter((d) => {
    const x = idToIdx.get(d.a);
    const y = idToIdx.get(d.b);
    return x === undefined || y === undefined || !edges.has(`${Math.min(x, y)}|${Math.max(x, y)}`);
  });
  return { total: only.length, dropped: dropped.length, examples: dropped.sort((x, y) => y.ledger.length - x.ledger.length).slice(0, 10) };
}

export interface ImpliedGaps { holes: number; wrongTeam: number; players: number; examples: string[] }

/**
 * The table lists a season for a pair, so both players were on a roster that season. If a player has no ledger row for it, the ledger has a hole.
 * If the player has a row but only with a franchise the table does not list for the pair, the ledger recorded the other team of a traded player.
 */
export function impliedLedgerGaps(inp: Inputs): ImpliedGaps {
  const nbaOf = new Map(inp.legacy.map((a) => [a.legacyId, a.nbaId] as const));
  const have = new Map<string, Set<string>>();
  for (const r of inp.ledger) { const k = `${r[0]}|${r[2]}`; have.set(k, (have.get(k) ?? new Set()).add(r[3])); }
  const holes = new Map<string, number>();
  const wrong = new Set<string>();
  for (const [la, lb, seasons, , , frs] of inp.pairs) {
    for (const id of [nbaOf.get(la), nbaOf.get(lb)]) {
      if (!id) continue;
      for (const s of seasons) {
        if (s < 1970) continue;
        const mine = have.get(`${id}|${s}`);
        if (!mine) holes.set(`${id}|${s}`, s);
        else if (frs.length > 0 && ![...mine].some((f) => frs.includes(f))) wrong.add(`${id}|${s}`);
      }
    }
  }
  const names = new Map(inp.ledger.map((r) => [String(r[0]), r[1]] as const));
  const byPlayer = new Map<string, number[]>();
  for (const k of holes.keys()) { const [id, s] = k.split("|") as [string, string]; byPlayer.set(id, [...(byPlayer.get(id) ?? []), Number(s)]); }
  const examples = [...byPlayer].filter(([id]) => names.has(id)).sort((x, y) => y[1].length - x[1].length || (x[0] < y[0] ? -1 : 1)).slice(0, 12).map(([id, ss]) => `${names.get(id)}: table places him on a roster in ${ss.sort((x, y) => x - y).map(seasonLabel).join(", ")} but the ledger has no row for those seasons`);
  return { holes: holes.size, wrongTeam: wrong.size, players: byPlayer.size, examples };
}

export interface ExtraSeasons { hole: number; differentTeam: number; sameTeamNoOverlap: number; decades: Record<string, number> }

/** For every season the table lists but the ledger does not share: is a player's ledger row missing, or do both have rows on different teams? */
export function explainExtras(inp: Inputs, c: TableComparison): ExtraSeasons {
  const have = new Map<string, Set<string>>();
  for (const r of inp.ledger) { const k = `${r[0]}|${r[2]}`; have.set(k, (have.get(k) ?? new Set()).add(r[3])); }
  const out: ExtraSeasons = { hole: 0, differentTeam: 0, sameTeamNoOverlap: 0, decades: {} };
  for (const d of c.all) {
    const seasons = [...d.table.filter((x) => !d.ledger.includes(x)), ...d.ledger.filter((x) => !d.table.includes(x))];
    if (seasons.length === 0) continue;
    const dec = `${Math.floor(Math.min(...seasons) / 10) * 10}s`;
    out.decades[dec] = (out.decades[dec] ?? 0) + 1;
    for (const s of d.table.filter((x) => x >= 1970 && !d.ledger.includes(x))) {
      const ha = have.get(`${d.a}|${s}`);
      const hb = have.get(`${d.b}|${s}`);
      if (!ha || !hb) out.hole += 1;
      else if (![...ha].some((f) => hb.has(f))) out.differentTeam += 1;
      else out.sameTeamNoOverlap += 1;
    }
  }
  return out;
}

export function checkTeammates(inp: Inputs): Finding[] {
  const c = compareTable(inp);
  const names = new Map(inp.ledger.map((r) => [String(r[0]), r[1]] as const));
  const nm = (id: string): string => names.get(id) ?? id;
  const disagree = c.all.length;
  const ex = explainExtras(inp, c);
  const fmt = (d: Disagreement): string => `${nm(d.a)} + ${nm(d.b)}: table ${d.table.map(seasonLabel).join(",") || "none"} [${d.tableFranchises.join("/")}] vs ledger ${d.ledger.map(seasonLabel).join(",") || "none"} [${d.ledgerFranchises.join("/")}] (${d.kind})`;
  const out: Finding[] = [];
  out.push(finding({ id: "3.table-vs-ledger", check: 3, severity: "high", kind: "review", title: "Teammate table and ledger recomputation disagree on shared seasons", count: disagree, players: [], evidence: [
    `comparable pairs ${c.comparable}, equal ${c.equal}, disagree ${disagree} (${((100 * disagree) / c.comparable).toFixed(1)}%); sample of ${c.sample.size} table pairs: ${c.sample.disagree} disagree (${(100 * c.sample.rate).toFixed(1)}%)`,
    `by kind: ${Object.entries(c.byKind).map(([k, v]) => `${k}=${v}`).join(", ")}`,
    `delta histogram (table seasons - ledger seasons): ${Object.entries(c.histogram).sort((x, y) => Number(x[0]) - Number(y[0])).map(([k, v]) => `${k}:${v}`).join(" ")}`,
    `disagreeing pairs by decade of the earliest disputed season: ${Object.entries(ex.decades).sort().map(([k, v]) => `${k}=${v}`).join(" ")}`,
    `table seasons (1970+) absent from the ledger's shared seasons: ${ex.hole} where at least one player has NO ledger row (ledger hole), ${ex.differentTeam} where both have rows on different teams (consistent with a mid-season trade or a wrong team), ${ex.sameTeamNoOverlap} other`,
    ...head(c.top, 10).map(fmt),
  ], why: "table-more means the ledger lacks a season the table has (trades). The link text then reads 'including ...' or lists fewer years than the table. ledger-more/mixed mean one source has a season the other lacks; the game uses the table for ranking and the ledger for the printed years, so a player can see years that contradict the strength of the link." }));
  const lo = ledgerOnlyDropped(inp, c);
  out.push(finding({ id: "3.ledger-only-pairs-dropped", check: 3, severity: "high", kind: "review", title: "Pairs the ledger says shared a team-season, absent from the teammate table AND from the built pack", count: lo.dropped, players: [], evidence: [`${lo.total} ledger-only pairs among players that have legacy ids; ${lo.dropped} have no edge in pack.json`, "Cause (read from pipeline/build.ts): pairs where both players have legacy ids are taken from the table only (oracleCovers), so a pair the table lacks gets no ledger fallback.", ...lo.examples.map(fmt)], why: "These real teammates get no 'Shared a roster' link and no teammate similarity credit, so a fan who guesses a known teammate sees a colder result and no teammate reason." }));
  const ig = impliedLedgerGaps(inp);
  out.push(finding({ id: "3.ledger-holes-implied", check: 3, severity: "high", kind: "review", title: "Player-seasons the teammate table implies but the ledger has no row for (ledger holes)", count: ig.holes, players: [], evidence: [`${ig.holes} player-seasons across ${ig.players} players have no ledger row though the table lists them on a roster; ${ig.wrongTeam} more have a ledger row only for a team the table does not list (traded players)`, ...ig.examples], why: "Holes shorten career-path hints, shift the debut or last year in era hints, and drop teammate links. The build only repairs one-season holes between two stints with the same franchise." }));
  const h = tableHygiene(inp);
  const bad = h.duplicates + h.badSeasons + h.unknownIds + h.selfPairs;
  out.push(finding({ id: "3.table-hygiene", check: 3, severity: bad > 0 ? "med" : "low", kind: "review", title: "Teammate table row hygiene", count: bad + h.gamesNonPositive, players: [], evidence: [`duplicates ${h.duplicates}, selfPairs ${h.selfPairs}, unknown legacy ids ${h.unknownIds} (build drops these), bad season arrays ${h.badSeasons}, games<=0 ${h.gamesNonPositive} (build drops these pairs)`, `table pairs not resolvable to a ledger id: ${c.unresolved}`], why: "Dropped pairs silently remove a teammate link that the source claimed." }));
  const ix = inexactStrongEdges(inp.pack);
  out.push(finding({ id: "3.inexact-text", check: 3, severity: "med", kind: "review", title: "Strong teammate edges whose printed years cannot match the table's season count", count: ix.inexact, players: [], evidence: [`${ix.inexact} of ${ix.strong} strong edges (3+ seasons) use 'including' wording or list fewer years`, ...ix.examples], why: "These are the pairs that read 'including Mavericks 1998-99' when the real overlap is longer." }));
  return out;
}
