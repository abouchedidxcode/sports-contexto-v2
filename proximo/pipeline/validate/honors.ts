import { nameKey } from "../lib/text";
import { ledgerPlayers, matchEditorial, type LedgerPlayer, type Match } from "./editorialMatch";
import { finding, head, type Finding, type Inputs } from "./types";

/** Hard ceilings from general NBA history: nobody has more than these, so a larger number is a typo. */
export const CEILINGS = { allStar: 22, mvp: 6, fmvp: 6, dpoy: 4, champs: 11 };

export function seasonsPlayed(m: Match, lp: LedgerPlayer | undefined): number {
  const years = new Set<number>(lp ? [...lp.seasons] : []);
  for (const s of m.row.extraStints) for (let y = s.from; y <= s.to; y++) years.add(y);
  return years.size;
}

export function checkHonors(inp: Inputs, matches: Match[] = matchEditorial(inp), players: Map<number, LedgerPlayer> = ledgerPlayers(inp.ledger)): Finding[] {
  const out: Finding[] = [];
  const add = (id: string, sev: "high" | "med" | "low", title: string, rows: string[], why: string, structural = false): void => {
    if (rows.length) out.push(finding({ id, check: 5, severity: sev, kind: structural ? "structural" : "review", title, count: rows.length, players: [], evidence: head(rows, 14), why }));
  };
  const over: string[] = [];
  const asSeasons: string[] = [];
  const champs: string[] = [];
  const mvpAs: string[] = [];
  const dpoyAs: string[] = [];
  const fmvpChamp: string[] = [];
  const hofShort: string[] = [];
  for (const m of matches) {
    const e = m.row;
    const lp = m.ledgerId !== null ? players.get(m.ledgerId) : undefined;
    const n = `${e.names[0]} (${e.source})`;
    for (const [k, cap] of Object.entries(CEILINGS)) {
      const v = e[k as keyof typeof CEILINGS];
      if (v > cap) over.push(`${n}: ${k}=${v} exceeds ${cap}`);
    }
    const seasons = seasonsPlayed(m, lp);
    const known = lp !== undefined && m.status === "matched";
    const pre = e.debut < 1970;
    if (known && !pre && e.allStar > seasons) asSeasons.push(`${n}: AS ${e.allStar} > ${seasons} ledger seasons`);
    if (known && !pre && e.champs > seasons) champs.push(`${n}: champs ${e.champs} > ${seasons} seasons`);
    if (e.mvp > e.allStar) mvpAs.push(`${n}: MVP ${e.mvp} > AS ${e.allStar}`);
    if (e.dpoy > e.allStar + 2) dpoyAs.push(`${n}: DPOY ${e.dpoy} vs AS ${e.allStar}`);
    if (e.fmvp > e.champs) fmvpChamp.push(`${n}: FMVP ${e.fmvp} > champs ${e.champs}`);
    if (e.hof && known && seasons < 6 && e.tier !== 0) hofShort.push(`${n}: HOF with ${seasons} ledger seasons`);
  }
  add("5.ceilings", "high", "Editorial honors above all-time ceilings (almost certainly typos)", over, "A typo here surfaces as a false 'Won the NBA MVP award 9 times' hint.", true);
  add("5.as-gt-seasons", "high", "All-Star selections exceed seasons played", asSeasons, "Impossible (ABA/pre-1970 players are excluded): the hint 'Named an All-Star N times' would be wrong.");
  add("5.champs-gt-seasons", "high", "Championships exceed seasons played", champs, "Impossible: a wrong 'Won N championships' hint.");
  add("5.mvp-gt-as", "med", "MVP count exceeds All-Star count", mvpAs, "An MVP is almost always an All-Star that year.");
  add("5.dpoy-gt-as", "low", "DPOY count far above All-Star count", dpoyAs, "Possible but unusual; worth a glance.");
  add("5.fmvp-gt-champs", "med", "Finals MVP count exceeds championships", fmvpChamp, "A Finals MVP implies a title in that year.");
  add("5.hof-few-seasons", "low", "Hall of Fame with fewer than 6 ledger seasons", hofShort, "Possible for contributors or international players; check the flag.");

  const dupes = new Map<string, string[]>();
  for (const m of matches) {
    const k = `${nameKey(m.row.names[0] as string)}|${m.row.debut}`;
    dupes.set(k, [...(dupes.get(k) ?? []), m.row.source]);
  }
  add("5.duplicate-rows", "high", "Two editorial rows with the same name and debut", [...dupes].filter(([, v]) => v.length > 1).map(([k, v]) => `${k}: ${v.join(", ")}`), "Duplicate rows double-count honors or lose one silently.", true);
  const sameName = new Map<string, number[]>();
  for (const m of matches) sameName.set(nameKey(m.row.names[0] as string), [...(sameName.get(nameKey(m.row.names[0] as string)) ?? []), m.row.debut]);
  add("5.namesakes", "low", "Editorial names that appear more than once with different debuts (namesakes)", [...sameName].filter(([, v]) => v.length > 1 && new Set(v).size > 1).map(([k, v]) => `${k}: debuts ${v.join(", ")}`), "Legitimate for father/son pairs; the build disambiguates with the debut year.");

  const unmatched = matches.filter((m) => m.status !== "matched");
  const byStatus = new Map<string, Match[]>();
  for (const m of unmatched) byStatus.set(m.status, [...(byStatus.get(m.status) ?? []), m]);
  for (const [status, list] of byStatus) {
    const risky = status === "name-not-in-ledger" || status === "debut-mismatch" || status === "duplicate-claim";
    out.push(finding({ id: `5.unresolved-${status}`, check: 5, severity: risky ? "med" : "low", kind: "review", title: `Editorial rows that do not resolve to a ledger player: ${status}`, count: list.length, players: head(list.map((m) => m.row.names[0] as string), 20), evidence: list.map((m) => `${m.row.source} ${m.row.names.join("/")}: ${m.detail}`), why: status === "pre-ledger-era" || status === "after-ledger" ? "Expected: the ledger covers 1970 to the last season, so these become editorial-only records with no roster-based teammate links." : "The build creates an editorial-only record; if the player is in the ledger under another spelling or debut, they are split in two and lose their teammate links and honors." }));
  }
  const tiers = new Map<number, number>();
  for (const m of matches) tiers.set(m.row.tier, (tiers.get(m.row.tier) ?? 0) + 1);
  const tierOdd = matches.filter((m) => (m.row.tier === 1 && m.row.allStar === 0 && m.row.champs === 0 && !m.row.hof) || (m.row.tier === 3 && (m.row.mvp > 0 || m.row.fmvp > 0))).map((m) => `${m.row.names[0]} (${m.row.source}): tier ${m.row.tier}, AS ${m.row.allStar}, C ${m.row.champs}, MVP ${m.row.mvp}, HOF ${m.row.hof ? 1 : 0}`);
  out.push(finding({ id: "5.tiers", check: 5, severity: tierOdd.length ? "med" : "low", kind: "review", title: "Tier distribution and tier/honors oddities", count: tierOdd.length, players: [], evidence: [`editorial rows ${matches.length}; tiers: ${[...tiers].sort((a, b) => a[0] - b[0]).map(([t, n]) => `T${t}=${n}`).join(" ")}`, ...head(tierOdd, 14)], why: "Tier 1 is the standard daily answer; a tier-1 player with no honors, or a tier-3 MVP, shows up as an unfair or too-easy puzzle." }));
  return out;
}
