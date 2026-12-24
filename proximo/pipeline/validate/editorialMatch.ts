import { nameKey } from "../lib/text";
import type { EditorialRow } from "../lib/editorial";
import { LEDGER_FIRST_SEASON, type Inputs, type LedgerRow } from "./types";

export type MatchStatus = "matched" | "pre-ledger-era" | "after-ledger" | "name-not-in-ledger" | "debut-mismatch" | "duplicate-claim";

export interface Match {
  row: EditorialRow;
  status: MatchStatus;
  ledgerId: number | null;
  detail: string;
}

export interface LedgerPlayer { id: number; name: string; first: number; last: number; seasons: Set<number>; rows: LedgerRow[] }

export function ledgerPlayers(ledger: LedgerRow[]): Map<number, LedgerPlayer> {
  const out = new Map<number, LedgerPlayer>();
  for (const r of ledger) {
    const p = out.get(r[0]) ?? { id: r[0], name: r[1], first: r[2], last: r[2], seasons: new Set<number>(), rows: [] };
    p.first = Math.min(p.first, r[2]);
    p.last = Math.max(p.last, r[2]);
    p.seasons.add(r[2]);
    p.rows.push(r);
    out.set(r[0], p);
  }
  return out;
}

/** Mirrors the build's editorial-to-ledger join (same name index and debut rule) so unmatched rows are the ones the build also fails to attach. */
export function matchEditorial(inp: Inputs, players: Map<number, LedgerPlayer> = ledgerPlayers(inp.ledger)): Match[] {
  const legacyName = new Map(inp.legacy.filter((a) => a.nbaId).map((a) => [a.nbaId as string, a.name] as const));
  const index = new Map<string, LedgerPlayer[]>();
  const add = (n: string, p: LedgerPlayer): void => {
    const k = nameKey(n);
    const arr = index.get(k) ?? [];
    if (!arr.includes(p)) arr.push(p);
    index.set(k, arr);
  };
  for (const p of players.values()) {
    add(p.name, p);
    const ln = legacyName.get(String(p.id));
    if (ln) add(ln, p);
  }
  const claimed = new Set<number>();
  const lastNames = new Map<string, LedgerPlayer[]>();
  for (const p of players.values()) lastNames.set(nameKey(p.name).split(" ").slice(-1)[0] as string, [...(lastNames.get(nameKey(p.name).split(" ").slice(-1)[0] as string) ?? []), p]);
  return inp.editorial.map((e): Match => {
    const cands = new Map<LedgerPlayer, true>();
    for (const n of e.names) for (const p of index.get(nameKey(n)) ?? []) cands.set(p, true);
    let hit: LedgerPlayer | null = null;
    for (const p of cands.keys()) {
      const ok = Math.abs(p.first - e.debut) <= 1 || (p.first === LEDGER_FIRST_SEASON && e.debut < LEDGER_FIRST_SEASON)
        || (e.extraStints.length > 0 && p.first > e.debut && p.first - e.debut <= 12) || (cands.size === 1 && Math.abs(p.first - e.debut) <= 3);
      if (ok && !claimed.has(p.id)) { hit = p; break; }
    }
    if (hit) { claimed.add(hit.id); return { row: e, status: "matched", ledgerId: hit.id, detail: `${hit.name} (${hit.id}) ledger ${hit.first}-${hit.last}` }; }
    if (cands.size > 0) {
      const list = [...cands.keys()].map((p) => `${p.name} (${p.id}) first ${p.first}`).join("; ");
      const taken = [...cands.keys()].some((p) => claimed.has(p.id) && Math.abs(p.first - e.debut) <= 3);
      return { row: e, status: taken ? "duplicate-claim" : "debut-mismatch", ledgerId: null, detail: `editorial debut ${e.debut}; ledger candidates: ${list}` };
    }
    if (e.debut < LEDGER_FIRST_SEASON && (e.last === null || e.last < LEDGER_FIRST_SEASON)) return { row: e, status: "pre-ledger-era", ledgerId: null, detail: `debut ${e.debut}, last ${e.last ?? "blank"}: ends before the ledger starts` };
    if (e.debut > (inp.asOfSeason)) return { row: e, status: "after-ledger", ledgerId: null, detail: `debut ${e.debut} is after the ledger's last season ${inp.asOfSeason}` };
    const surname = nameKey(e.names[0] as string).split(" ").slice(-1)[0] as string;
    const near = (lastNames.get(surname) ?? []).filter((p) => Math.abs(p.first - e.debut) <= 2).map((p) => `${p.name} (${p.id}) first ${p.first}`);
    return { row: e, status: "name-not-in-ledger", ledgerId: null, detail: `debut ${e.debut}${near.length ? `; same surname and debut within 2: ${near.join("; ")}` : "; no similar ledger name"}` };
  });
}
