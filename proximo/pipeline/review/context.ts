import fs from "node:fs";
import path from "node:path";
import { Universe } from "../../engine/similarity";
import type { Pack, Player } from "../../engine/types";
import { parseEditorial, type EditorialRow } from "../lib/editorial";
import { nameKey } from "../lib/text";
import { normalizeCollege } from "../lib/college";

export const ROOT = path.resolve(__dirname, "../..");
export const AS_OF = 2025;

interface LegacyAthlete { legacyId: string; collegeRaw: string | null; nationalityRaw: string | null }
type LedgerRow = [number, string, number, string, string | null, number | null];

export interface Joined { row: EditorialRow; player: Player; idx: number }

export interface Context {
  u: Universe;
  rows: EditorialRow[];
  joined: Joined[];
  unjoined: EditorialRow[];
  ledgerKeys: Map<string, Set<string>>;
  ledgerGroup: Map<string, string>;
  legacyCollege: Map<string, string | null>;
  legacyFamily: Set<string>;
  sameCollegePartners: Map<number, number>;
}

const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8")) as T;
const GROUP_BY_LEDGER: Record<string, string> = { G: "G", "G-F": "G", "F-G": "F", F: "F", "F-C": "F", "C-F": "C", C: "C" };

export function buildContext(): Context {
  const u = new Universe(readJson<Pack>("data/pack/pack.json"));
  const rows = parseEditorial(path.join(ROOT, "pipeline/editorial"));
  const ledgerKeys = new Map<string, Set<string>>();
  const votes = new Map<string, Record<string, number>>();
  for (const [nbaId, , season, fr, pos] of readJson<LedgerRow[]>("data/raw/ledger.json")) {
    const id = String(nbaId);
    const set = ledgerKeys.get(id) ?? new Set<string>();
    set.add(`${season}|${fr}`);
    ledgerKeys.set(id, set);
    if (pos) { const v = votes.get(id) ?? {}; v[pos] = (v[pos] ?? 0) + 1; votes.set(id, v); }
  }
  const ledgerGroup = new Map<string, string>();
  for (const [id, v] of votes) {
    const modal = Object.entries(v).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (modal) ledgerGroup.set(id, GROUP_BY_LEDGER[modal] ?? "F");
  }
  const legacyCollege = new Map<string, string | null>();
  for (const a of readJson<LegacyAthlete[]>("data/raw/legacy-athletes.json")) legacyCollege.set(a.legacyId, normalizeCollege(a.collegeRaw));
  const legacyFamily = new Set(readJson<[string, string, string][]>("data/raw/family.json").map(([a, b]) => [a, b].sort().join("|")));

  const used = new Set<number>();
  const joined: Joined[] = [];
  const unjoined: EditorialRow[] = [];
  const byKey = new Map<string, number[]>();
  u.players.forEach((p, i) => {
    const k = nameKey(p.name.replace(/ \(\d{4}\)$/, ""));
    byKey.set(k, [...(byKey.get(k) ?? []), i]);
  });
  for (const row of rows) {
    const cands = row.names.flatMap((n) => byKey.get(nameKey(n)) ?? []).filter((i) => !used.has(i) && (u.players[i] as Player).honors.known);
    const exact = cands.filter((i) => {
      const h = (u.players[i] as Player).honors;
      return h.champs === row.champs && h.mvp === row.mvp && h.allStar === row.allStar && h.fmvp === row.fmvp && h.dpoy === row.dpoy;
    });
    const pool = exact.length > 0 ? exact : cands;
    const best = [...pool].sort((a, b) => Math.abs((u.players[a] as Player).debut - row.debut) - Math.abs((u.players[b] as Player).debut - row.debut))[0];
    if (best === undefined) { unjoined.push(row); continue; }
    used.add(best);
    joined.push({ row, player: u.players[best] as Player, idx: best });
  }
  const sameCollegePartners = new Map<number, number>();
  const byCollege = new Map<string, number[]>();
  u.players.forEach((p, i) => { if (p.college && p.guessable) byCollege.set(p.college, [...(byCollege.get(p.college) ?? []), i]); });
  for (const members of byCollege.values()) for (const i of members) {
    const a = u.players[i] as Player;
    sameCollegePartners.set(i, members.filter((j) => j !== i && Math.abs((u.players[j] as Player).debut - a.debut) <= 15).length);
  }
  return { u, rows, joined, unjoined, ledgerKeys, ledgerGroup, legacyCollege, legacyFamily, sameCollegePartners };
}
