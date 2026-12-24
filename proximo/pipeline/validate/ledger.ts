import { nameKey } from "../lib/text";
import { teamNameAt } from "../../engine/franchises";
import { finding, head, LEDGER_FIRST_SEASON, seasonLabel, type Finding, type Inputs, type LedgerRow } from "./types";

export interface EraRule { from: number; to: number; absent?: [number, number] }

/**
 * Seasons in which each lineage key may legitimately have rows. franchises.json carries ids, names and team ids only (no era
 * fields), so these bounds are hand-entered general-history constants (expansion and relocation years), not a dataset.
 * Keys are LINEAGE ids: OKC holds the SuperSonics years, NOP starts with the 2002 Hornets, CHA is the 1988-2001 Hornets plus the 2004+ Bobcats/Hornets.
 */
export const FRANCHISE_ERAS: Record<string, EraRule> = {
  BKN: { from: 1976, to: 9999 }, DEN: { from: 1976, to: 9999 }, IND: { from: 1976, to: 9999 }, SAS: { from: 1976, to: 9999 },
  UTA: { from: 1974, to: 9999 }, DAL: { from: 1980, to: 9999 }, MIA: { from: 1988, to: 9999 }, MIN: { from: 1989, to: 9999 },
  ORL: { from: 1989, to: 9999 }, TOR: { from: 1995, to: 9999 }, MEM: { from: 1995, to: 9999 }, NOP: { from: 2002, to: 9999 },
  CHA: { from: 1988, to: 9999, absent: [2002, 2003] },
};

export interface LedgerIndex {
  byPlayer: Map<number, LedgerRow[]>;
  byTeamSeason: Map<string, number[]>;
}

export function indexLedger(ledger: LedgerRow[]): LedgerIndex {
  const byPlayer = new Map<number, LedgerRow[]>();
  const byTeamSeason = new Map<string, number[]>();
  for (const row of ledger) {
    byPlayer.set(row[0], [...(byPlayer.get(row[0]) ?? []), row]);
    const key = `${row[3]}|${row[2]}`;
    byTeamSeason.set(key, [...(byTeamSeason.get(key) ?? []), row[0]]);
  }
  return { byPlayer, byTeamSeason };
}

const row = (r: LedgerRow): string => `${r[1]} (${r[0]}) ${seasonLabel(r[2])} ${r[3]}`;
const ev = (rows: LedgerRow[], n = 8): string[] => head(rows, n).map(row);

export function checkLedgerIntegrity(inp: Inputs): Finding[] {
  const out: Finding[] = [];
  const codes = new Set(inp.franchises.map((f) => f.id));
  const malformed = inp.ledger.filter((r) => !Number.isInteger(r[0]) || !r[1] || !Number.isInteger(r[2]) || typeof r[3] !== "string");
  const badSeason = inp.ledger.filter((r) => r[2] < LEDGER_FIRST_SEASON || r[2] > inp.asOfSeason);
  const badCode = inp.ledger.filter((r) => !codes.has(r[3]));
  const badEra = inp.ledger.filter((r) => {
    const rule = FRANCHISE_ERAS[r[3]];
    return !!rule && (r[2] < rule.from || r[2] > rule.to || (!!rule.absent && r[2] >= rule.absent[0] && r[2] <= rule.absent[1]));
  });
  const seen = new Map<string, number>();
  const dupes: LedgerRow[] = [];
  for (const r of inp.ledger) {
    const k = `${r[0]}|${r[2]}|${r[3]}`;
    seen.set(k, (seen.get(k) ?? 0) + 1);
    if ((seen.get(k) as number) === 2) dupes.push(r);
  }
  const structural = (id: string, title: string, rows: LedgerRow[], why: string): void => {
    if (rows.length === 0) return;
    out.push(finding({ id, check: 1, severity: "high", kind: "structural", title, count: rows.length, players: [...new Set(rows.map((r) => r[1]))].slice(0, 12), evidence: ev(rows), why }));
  };
  structural("1.malformed-rows", "Ledger rows with a malformed id, name, season or franchise", malformed, "A malformed row can drop a player out of every teammate link.");
  structural("1.season-range", `Ledger rows outside ${LEDGER_FIRST_SEASON}..${inp.asOfSeason}`, badSeason, "Seasons outside the data window imply a corrupt row or a stale AS_OF constant.");
  structural("1.franchise-code", "Ledger rows whose franchise code is not in franchises.json", badCode, "Unknown codes break team names in every clue.");
  structural("1.franchise-era", "Ledger rows for a franchise key in a season it did not exist", badEra, "Players would be shown on a team that did not exist that year.");
  structural("1.duplicate-rows", "Duplicate (player, season, franchise) ledger rows", dupes, "Duplicates inflate season counts.");
  const dataCheck = inp.buildAsOfSeason !== null && inp.buildAsOfSeason !== inp.asOfSeason;
  if (dataCheck) out.push(finding({ id: "1.asof-mismatch", check: 1, severity: "high", kind: "structural", title: "pack asOfSeason differs from AS_OF_SEASON in build.ts", players: [], evidence: [`pack=${inp.asOfSeason} build.ts=${inp.buildAsOfSeason}`], why: "The pack is stale relative to the build: active flags would be wrong." }));
  const ledgerLast = Math.max(...inp.ledger.map((r) => r[2]));
  if (ledgerLast !== inp.asOfSeason) out.push(finding({ id: "1.ledger-last-season", check: 1, severity: "med", kind: "review", title: "Ledger last season differs from AS_OF_SEASON", players: [], evidence: [`ledger max season ${ledgerLast}, AS_OF ${inp.asOfSeason}`], why: "Active flags assume the ledger covers AS_OF_SEASON." }));
  out.push(...checkIds(inp));
  out.push(...checkEraNames());
  return out;
}

function checkIds(inp: Inputs): Finding[] {
  const out: Finding[] = [];
  const packIds = new Set(inp.pack.players.map((p) => p.nbaId).filter((v): v is string => v !== null));
  const packByKey = new Set(inp.pack.players.map((p) => `${nameKey(p.name.replace(/ \(\d{4}\)$/, ""))}|${p.debut}`));
  const idx = indexLedger(inp.ledger);
  const unresolved: LedgerRow[] = [];
  const names = new Map<number, Set<string>>();
  for (const [id, rows] of idx.byPlayer) {
    names.set(id, new Set(rows.map((r) => r[1])));
    const first = Math.min(...rows.map((r) => r[2]));
    const alt = [...(names.get(id) as Set<string>)].some((n) => packByKey.has(`${nameKey(n)}|${first}`));
    if (!packIds.has(String(id)) && !alt) unresolved.push(rows[0] as LedgerRow);
  }
  if (unresolved.length) out.push(finding({ id: "1.id-unresolved", check: 1, severity: "high", kind: "structural", title: "Ledger player ids with no pack player", count: unresolved.length, players: head(unresolved.map((r) => r[1]), 12), evidence: ev(unresolved), why: "Those players cannot be guessed or linked." }));
  const multiName = [...names].filter(([, s]) => s.size > 1);
  if (multiName.length) out.push(finding({ id: "1.id-multiname", check: 1, severity: "med", kind: "review", title: "One ledger id with several names", count: multiName.length, players: head(multiName.map(([, s]) => [...s].join(" / ")), 12), evidence: head(multiName.map(([id, s]) => `${id}: ${[...s].join(" / ")}`), 8), why: "Name drift can split one player into two." }));
  const legacyIds = new Set(inp.legacy.map((a) => a.nbaId).filter((v): v is string => v !== null));
  const noLegacy = [...idx.byPlayer].filter(([id]) => !legacyIds.has(String(id)));
  out.push(finding({ id: "1.ledger-without-legacy", check: 1, severity: "low", kind: "review", title: "Ledger players with no legacy athlete record (no oracle teammate rows, no aliases from legacy)", count: noLegacy.length, players: head(noLegacy.map(([, r]) => (r[0] as LedgerRow)[1]), 12), evidence: [`${noLegacy.length} of ${idx.byPlayer.size} ledger ids`], why: "For these players the teammate links come only from the ledger, which undercounts mid-season trades." }));
  return out;
}

/** Era display names that contradict general franchise history (display only; lineage ids stay modern). */
function checkEraNames(): Finding[] {
  const bad: string[] = [];
  for (let s = 1972; s <= 1984; s++) if (teamNameAt("SAC", s) !== "Kings") bad.push(`SAC ${seasonLabel(s)} renders as "${teamNameAt("SAC", s)}"`);
  if (bad.length === 0) return [];
  return [finding({ id: "1.era-name-sac", check: 1, severity: "med", kind: "review", title: "teamNameAt labels the 1972-1984 Kansas City franchise 'Royals' (it was the Kings)", count: bad.length, players: [], evidence: head(bad, 4), why: "Link text such as 'Royals 1975-79' would name a team that did not exist then. The Royals name applies to the Cincinnati years (to 1971-72). Historical naming only; confirm before changing engine/franchises.ts." })];
}

export interface RosterStat { key: string; team: string; season: number; count: number }

export function rosterSizes(ledger: LedgerRow[]): RosterStat[] {
  const counts = new Map<string, number>();
  for (const r of ledger) counts.set(`${r[3]}|${r[2]}`, (counts.get(`${r[3]}|${r[2]}`) ?? 0) + 1);
  return [...counts].map(([key, count]) => { const [team, season] = key.split("|") as [string, string]; return { key, team, season: Number(season), count }; });
}

export const median = (v: number[]): number => { const s = [...v].sort((a, b) => a - b); return s.length ? (s[Math.floor((s.length - 1) / 2)] as number + (s[Math.floor(s.length / 2)] as number)) / 2 : 0; };

export function checkRosterSizes(inp: Inputs): Finding[] {
  const stats = rosterSizes(inp.ledger);
  const out: Finding[] = [];
  const flagged = stats.filter((s) => s.count < 11 || s.count > 24).sort((a, b) => a.count - b.count);
  out.push(finding({ id: "2.roster-bounds", check: 2, severity: "med", kind: "review", title: "Team-seasons with fewer than 11 or more than 24 ledger rows", count: flagged.length, players: [], evidence: head(flagged.map((s) => `${s.team} ${seasonLabel(s.season)}: ${s.count} rows`), 20), why: "Undercounts mean missing teammate links and 'including ...' wording." }));
  const bySeason = new Map<number, number[]>();
  for (const s of stats) bySeason.set(s.season, [...(bySeason.get(s.season) ?? []), s.count]);
  const med = [...bySeason].sort((a, b) => a[0] - b[0]).map(([season, c]) => ({ season, median: median(c), teams: c.length }));
  const modern = median(med.filter((m) => m.season >= 2003).map((m) => m.median));
  const low = med.filter((m) => m.season < 2002 && m.season >= 1996 && m.median <= modern - 2);
  out.push(finding({ id: "2.era-undercount", check: 2, severity: "high", kind: "review", title: "Systematically thin ledger rosters in 1996-2001 (median per team-season well under the 2003+ median)", count: low.length, players: [], evidence: [`2003+ median rows per team-season: ${modern}`, ...low.map((m) => `${seasonLabel(m.season)}: median ${m.median} across ${m.teams} teams`)], why: "Roster-only teammate links for these seasons miss players who were traded mid-season or signed late. It touches the 1997-2000 Mavericks windows the testers flagged." }));
  const multi = [...indexLedger(inp.ledger).byPlayer.values()].flatMap((rows) => { const by = new Map<number, Set<string>>(); rows.forEach((r) => by.set(r[2], (by.get(r[2]) ?? new Set()).add(r[3]))); return [...by].filter(([, s]) => s.size > 1).map(([season, s]) => `${(rows[0] as LedgerRow)[1]} ${seasonLabel(season)}: ${[...s].join("+")}`); });
  out.push(finding({ id: "2.single-team-per-season", check: 2, severity: "high", kind: "review", title: "The ledger records one franchise per player-season, so traded players show only one team", count: multi.length, players: [], evidence: [`player-seasons with 2+ franchises in the ledger: ${multi.length} of ${new Set(inp.ledger.map((r) => `${r[0]}|${r[2]}`)).size}`, ...multi], why: "In a normal NBA season dozens of players are traded. Their other teammates are missing from the ledger, so roster-only links and link-text years undercount." }));
  return out;
}
