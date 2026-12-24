import fs from "node:fs";
import path from "node:path";
import { teamNameAt } from "../../engine/franchises";
import type { Player } from "../../engine/types";
import { finding, head, seasonLabel, type Finding, type Inputs } from "./types";

export interface ReviewRow {
  id: string; name: string; guessable: boolean; tier: number; stature: number;
  lastTeams: string[]; seasonsWithLastTeam: number; age: number | null; flags: string[]; path: string;
}

/** Contiguous run of seasons ending at the player's last season on `franchise`. */
function tenure(p: Player, franchise: string): number {
  const ys = new Set(p.stints.filter(([, f]) => f === franchise).map(([s]) => s));
  let n = 0;
  for (let y = p.last; ys.has(y); y--) n += 1;
  return n;
}

export function reviewList(inp: Inputs): ReviewRow[] {
  const ages = new Map<string, number>();
  for (const r of inp.ledger) if (r[2] === inp.asOfSeason && r[5] !== null) ages.set(String(r[0]), r[5]);
  const rows: ReviewRow[] = [];
  for (const p of inp.pack.players) {
    if (!p.active) continue;
    const lastTeams = [...new Set(p.stints.filter(([s]) => s === p.last).map(([, f]) => f))];
    const primary = lastTeams[0] ?? "";
    const seasons = tenure(p, primary);
    const age = p.nbaId ? ages.get(p.nbaId) ?? null : null;
    const distinctTeams = new Set(p.stints.map(([, f]) => f)).size;
    const flags: string[] = [];
    if (age !== null && age >= 35) flags.push(`age ${age} in ${seasonLabel(inp.asOfSeason)}: retirement or signing news may postdate the data`);
    if (seasons === 1 && distinctTeams > 1) flags.push("first season with this team: a later move may not be in the data");
    if (seasons === 1 && distinctTeams === 1 && p.debut === inp.asOfSeason) flags.push("2025-26 rookie: second-year team changes not in the data");
    if (p.stints.length > 0 && p.debut < inp.asOfSeason - 12 && p.stature >= 40) flags.push("veteran star: offseason contract or trade news likely");
    const path = [...new Set(p.stints.map(([s, f]) => `${teamNameAt(f, s)}`))].join(" > ");
    rows.push({ id: p.id, name: p.name, guessable: p.guessable, tier: p.tier, stature: p.stature, lastTeams: lastTeams.map((f) => teamNameAt(f, p.last)), seasonsWithLastTeam: seasons, age, flags, path });
  }
  return rows.sort((a, b) => Number(b.guessable) - Number(a.guessable) || b.flags.length - a.flags.length || b.stature - a.stature || (a.id < b.id ? -1 : 1));
}

export interface TextClaim { file: string; line: number; text: string }

const CLAIM = /\b(currently|current team|current season|still active|latest data|present\b|now plays|plays for|is a free agent|signed with)|["'`]now["'`]/i;

/** Source lines in app code that assert something current. Comments are skipped; string literals and template text are kept. */
export function scanCurrentClaims(root: string, dirs: string[] = ["engine", "lib", "components", "app"]): TextClaim[] {
  const out: TextClaim[] = [];
  const walk = (dir: string): void => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { if (!["node_modules", "eval", "__tests__"].includes(entry.name)) walk(full); continue; }
      if (!/\.(ts|tsx)$/.test(entry.name) || /\.test\./.test(entry.name)) continue;
      fs.readFileSync(full, "utf8").split("\n").forEach((line, i) => {
        const t = line.trim();
        if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) return;
        if (CLAIM.test(t) && /["'`]/.test(t)) out.push({ file: path.relative(root, full), line: i + 1, text: t.slice(0, 200) });
      });
    }
  };
  for (const d of dirs) walk(path.join(root, d));
  return out;
}

export function checkActive(inp: Inputs, claims: TextClaim[]): Finding[] {
  const out: Finding[] = [];
  const wrongFlag = inp.pack.players.filter((p) => p.active !== (p.last >= inp.asOfSeason));
  if (wrongFlag.length) out.push(finding({ id: "7.active-flag", check: 7, severity: "high", kind: "structural", title: "active flag disagrees with last >= AS_OF_SEASON", count: wrongFlag.length, players: head(wrongFlag.map((p) => p.name), 12), evidence: head(wrongFlag.map((p) => `${p.name}: last ${p.last}, active ${p.active}`), 10), why: "Wrong 'still active' era hints." }));
  const rows = reviewList(inp);
  const guess = rows.filter((r) => r.guessable);
  const flagged = guess.filter((r) => r.flags.length > 0);
  out.push(finding({ id: "7.active-review", check: 7, severity: "high", kind: "review", title: "REVIEW LIST: active players whose most recent ledger team may be stale (not asserted wrong)", count: guess.length, players: head(flagged.map((r) => r.name), 20), evidence: [
    `${rows.length} players have last >= ${inp.asOfSeason} (${guess.length} guessable); ${flagged.length} guessable ones carry at least one risk flag`,
    `The ledger ends with the ${seasonLabel(inp.asOfSeason)} season. 2026 offseason moves, retirements and the 2026 rookie class are not in the data, so every active player's last team is a snapshot that may have changed after my training cutoff.`,
    ...head(flagged.map((r) => `${r.name} [${r.lastTeams.join("/")}, ${r.seasonsWithLastTeam} season(s) there${r.age !== null ? `, age ${r.age}` : ""}] ${r.flags.join("; ")}`), 25),
  ], why: "Answer cards print 'debut-present' and 'still active', and career-path hints end with the last team. A player who moved or retired this offseason shows stale facts on a day-one puzzle." }));
  const editorial = inp.pack.players.filter((p) => p.active && p.honors.known && p.tier > 0);
  const top = [...editorial].sort((a, b) => b.stature - a.stature).slice(0, 15).map((p) => `${p.name}: AS ${p.honors.allStar}, MVP ${p.honors.mvp}, FMVP ${p.honors.fmvp}, DPOY ${p.honors.dpoy}, champs ${p.honors.champs}`);
  out.push(finding({ id: "7.honors-currency", check: 7, severity: "high", kind: "review", title: "Editorial honors for active players are a snapshot (the expansion file says 'through 2024-25'); 2025-26 awards, selections and titles are not in the data", count: editorial.length, players: [], evidence: [`${editorial.length} active players with editorial honors; none can be dated past the file header`, ...top], why: "Hints say 'Named an All-Star N times' or 'Won N championships as a player' for active stars; a 2025-26 selection or title would make the number one too low on opening day." }));
  out.push(finding({ id: "7.current-claims", check: 7, severity: "med", kind: "review", title: "Places where app text makes a current/'present'/'still active' claim", count: claims.length, players: [], evidence: claims.map((c) => `${c.file}:${c.line}  ${c.text}`), why: "Each is a statement about now that is only as fresh as the 2025-26 ledger." }));
  return out;
}
