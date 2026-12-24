import { ledgerPlayers, matchEditorial, type LedgerPlayer, type Match } from "./editorialMatch";
import { finding, head, LEDGER_FIRST_SEASON, seasonLabel, type Finding, type Inputs } from "./types";

import fs from "node:fs";
import path from "node:path";

/** Names whose span was corrected on purpose from Basketball-Reference (pipeline/editorial/verified-years.tsv). */
function verifiedSpanNames(): Set<string> {
  const file = path.resolve(__dirname, "../editorial/verified-years.tsv");
  if (!fs.existsSync(file)) return new Set();
  return new Set(fs.readFileSync(file, "utf8").split("\n").filter((l) => l.trim() !== "" && !l.startsWith("#")).map((l) => (l.split("|")[0] ?? "").trim()));
}

const ABA_ERA_NBA = ["BKN", "DEN", "IND", "SAS"];

export function checkSpans(inp: Inputs, matches: Match[] = matchEditorial(inp), players: Map<number, LedgerPlayer> = ledgerPlayers(inp.ledger)): Finding[] {
  const out: Finding[] = [];
  const byNba = new Map(inp.pack.players.filter((p) => p.nbaId).map((p) => [p.nbaId as string, p] as const));
  const bad: string[] = [];
  const verified = verifiedSpanNames();
  for (const lp of players.values()) {
    const p = byNba.get(String(lp.id));
    if (!p || verified.has(p.name)) continue;
    if (p.debut > lp.first || p.last < lp.last) bad.push(`${lp.name}: pack ${p.debut}-${p.last}, ledger ${lp.first}-${lp.last}`);
  }
  if (bad.length) out.push(finding({ id: "4.pack-vs-ledger-span", check: 4, severity: "high", kind: "structural", title: "Pack debut/last narrower than the player's ledger seasons", count: bad.length, players: head(bad.map((b) => b.split(":")[0] as string), 12), evidence: head(bad, 10), why: "The pack must contain every ledger season; narrower spans change era hints and ranking." }));

  const debutOff: string[] = [];
  const lastOff: string[] = [];
  const contradict: string[] = [];
  const redundant: string[] = [];
  const filled: string[] = [];
  const outsideSpan: string[] = [];
  const selfOverlap: string[] = [];
  let atEdge = 0;
  for (const m of matches) {
    const e = m.row;
    if (m.status !== "matched" || m.ledgerId === null) continue;
    const lp = players.get(m.ledgerId) as LedgerPlayer;
    const abaEra = e.extraStints.some((x) => x.franchise.startsWith("ABA-")) || (e.debut < 1976 && lp.first === 1976);
    if (lp.first > LEDGER_FIRST_SEASON && Math.abs(lp.first - e.debut) > 1 && !abaEra) debutOff.push(`${e.names[0]} (${e.source}): editorial debut ${e.debut}, ledger first ${lp.first}`);
    if (e.last !== null && e.last !== lp.last && !(lp.last === inp.asOfSeason && e.last > lp.last)) lastOff.push(`${e.names[0]} (${e.source}): editorial last ${e.last}, ledger last ${lp.last}`);
    const yearFr = new Map<number, string>();
    for (const s of e.extraStints) for (let y = s.from; y <= s.to; y++) {
      if (yearFr.has(y) && yearFr.get(y) !== s.franchise) selfOverlap.push(`${e.names[0]} (${e.source}): ${seasonLabel(y)} on ${yearFr.get(y)} and ${s.franchise}`);
      yearFr.set(y, s.franchise);
      if (y < e.debut || (e.last !== null && y > e.last)) outsideSpan.push(`${e.names[0]} (${e.source}): stint ${s.franchise} ${y} outside editorial ${e.debut}-${e.last ?? "?"}`);
      const cannotKnow = y < LEDGER_FIRST_SEASON || s.franchise.startsWith("ABA-") || (ABA_ERA_NBA.includes(s.franchise) && y <= 1975);
      if (cannotKnow) continue;
      const ledgerFr = lp.rows.filter((r) => r[2] === y).map((r) => r[3]);
      if (ledgerFr.length === 0) filled.push(`${e.names[0]}: ${seasonLabel(y)} ${s.franchise} (ledger has no row)`);
      else if (ledgerFr.includes(s.franchise)) redundant.push(`${e.names[0]}: ${seasonLabel(y)} ${s.franchise}`);
      else { if (y === s.from || y === s.to) atEdge += 1; contradict.push(`${e.names[0]} (${e.source}): editorial ${s.franchise} ${seasonLabel(y)} vs ledger ${ledgerFr.join("+")}`); }
    }
  }
  const add = (id: string, sev: "high" | "med" | "low", title: string, rows: string[], why: string): void => {
    if (rows.length) out.push(finding({ id, check: 4, severity: sev, kind: "review", title, count: rows.length, players: [], evidence: head(rows, 12), why }));
  };
  add("4.editorial-debut-vs-ledger", "med", "Editorial debut is earlier than the ledger's first season by more than 1 (ABA-era players excluded)", debutOff, "The pack uses the LEDGER first season, so the era hint can say 'debuted in the 2000s' for a player whose editorial debut is earlier; either the ledger has a hole or the editorial year is off.");
  add("4.editorial-last-vs-ledger", "low", "Editorial 'last' differs from the ledger's last season", lastOff, "Mostly an off-by-one (end year vs start year). The build uses the ledger's last season, so this is dead data, but it shows editorial years are not all in the README's start-year convention.");
  add("4.stint-contradicts-ledger", "med", "Editorial extra stint names a different franchise than the ledger for the same season (the build ignores the editorial stint)", contradict.length ? [`${atEdge} of ${contradict.length} sit on the first or last year of an editorial range (typical of an end-year off-by-one)`, ...contradict] : [], "The ledger wins in the build, so the editorial claim is dead data (or the ledger is wrong for that season). Confirm before trusting either.");
  add("4.stint-redundant", "low", "Editorial extra stints that repeat what the ledger already has", redundant, "Harmless; indicates editorial rows that could be trimmed.");
  add("4.stint-fills-ledger-gap", "low", "Editorial extra stints that fill seasons the ledger has no row for", filled, "These add teammate links the ledger cannot verify.");
  add("4.stint-outside-span", "med", "Editorial stint years outside the row's own debut..last", outsideSpan, "Internal inconsistency in a hand-written row.");
  add("4.stint-self-overlap", "low", "Editorial stints putting a player on two franchises in one season", selfOverlap, "Often a real mid-season trade year, sometimes an off-by-one; creates teammate links on both teams.");

  const holes: string[] = [];
  let holeSeasons = 0;
  for (const lp of players.values()) {
    const missing: number[] = [];
    for (let y = lp.first; y <= lp.last; y++) if (!lp.seasons.has(y)) missing.push(y);
    if (missing.length) { holeSeasons += missing.length; holes.push(`${lp.name}: ledger ${lp.first}-${lp.last}, missing ${missing.map(seasonLabel).join(", ")}`); }
  }
  if (holes.length) out.push(finding({ id: "4.ledger-internal-holes", check: 4, severity: "med", kind: "review", title: "Ledger players with missing seasons inside their own first..last span", count: holes.length, players: [], evidence: [`${holes.length} of ${players.size} ledger players, ${holeSeasons} missing player-seasons (the build fills only one-season holes between two stints with the same franchise)`, ...head(holes.sort((a, b) => b.length - a.length), 12), "holes longer than ~10 seasons may be two different people merged under one ledger id"], why: "Some are real (injury, overseas) and some are missing rows; the teammate table cross-check (3.ledger-holes-implied) shows many are missing rows." }));
  const gaps: string[] = [];
  for (const p of inp.pack.players) {
    const ys = [...new Set(p.stints.filter(([, f]) => !f.startsWith("ABA-")).map(([s]) => s))].sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) if ((ys[i] as number) - (ys[i - 1] as number) > 4) gaps.push(`${p.name}: no seasons ${(ys[i - 1] as number) + 1}-${(ys[i] as number) - 1} (${(ys[i] as number) - (ys[i - 1] as number) - 1} missing)`);
  }
  add("4.career-gaps", "low", "Players with a gap of more than 3 missing seasons between NBA stints", gaps, "Many are real (overseas, injury, retirement and return). Check any famous name against the roster ledger before treating it as a hole.");
  return out;
}
