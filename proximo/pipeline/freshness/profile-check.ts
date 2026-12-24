import fs from "node:fs";
import path from "node:path";
import { nameKey } from "../lib/text";
import { appendIds, assertRobotsAllow, Blocked, MIN_DELAY_MS, realFetcher, resolvePlayer, type CheckDeps } from "./bbref-check";
import { idsPath, loadIds, loadPackPlayers, editorialDir, type PackPlayer } from "./bbref-select";
import { parseProfile, type ParsedProfile } from "./profile-parse";

/**
 * npm run freshness:profiles -- [--max-pages=150] [--delay-ms=7000] [--dry-run] [--today=YYYY-MM-DD]
 * Collects height, weight, birth date, draft and career per-game averages from Basketball-Reference player pages for the
 * answer-pool players that have no row yet (owner-approved, docs/DATA_FRESHNESS.md). Same politeness and block handling as freshness:check.
 * Exit codes: 0 done, 3 blocked (rows already collected are still written), 2 usage error.
 * Writes only pipeline/editorial/bbref-profiles.tsv (append-only) and appends verified ids to pipeline/editorial/bbref-ids.tsv.
 */
/** A pack player with its slug id (the pack file carries it; the freshness PackPlayer type does not). */
export type ProfileTarget = PackPlayer & { id: string };
export interface ProfileOptions { maxPages: number; delayMs: number; dryRun: boolean; today: string }
export interface ProfileRow {
  name: string; bbrefId: string; heightIn: number | null; weightLb: number | null; born: string | null;
  draftYear: number | null; draftRound: number | "U" | null; draftPick: number | null;
  ppg: number | null; rpg: number | null; apg: number | null; games: number | null; source: string; accessed: string;
}

export const PROFILE_FILE = "bbref-profiles.tsv";
export const PROFILE_COLUMNS = "name|bbrefId|heightIn|weightLb|born|draftYear|draftRound|draftPick|ppg|rpg|apg|games|source|accessed";
const HEADER_NOTE = "# Player profile facts collected from Basketball-Reference player pages (owner-approved source, answer-pool players only) by npm run freshness:profiles. Append-only: a re-check appends a newer row and the reader takes the last row per name. heightIn is total inches (6-11 is 83), weightLb an integer, born YYYY-MM-DD; draftRound U with an empty year and pick means undrafted (the page shows no Draft line); ppg, rpg, apg and games are CAREER regular-season values from the Career row of the per-game table. An empty cell means the page did not show it. Details: docs/DATA_FRESHNESS.md";

export function parseProfileArgs(argv: string[], now: Date = new Date()): ProfileOptions | string {
  const value = (name: string): string | null => argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
  const maxPages = Number(value("max-pages") ?? 150);
  const delayMs = Number(value("delay-ms") ?? 7000);
  const today = value("today") ?? now.toISOString().slice(0, 10);
  if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 400) return "--max-pages must be an integer from 1 to 400.";
  if (!Number.isFinite(delayMs) || delayMs < MIN_DELAY_MS) return `--delay-ms must be at least ${MIN_DELAY_MS}.`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) return "--today must be YYYY-MM-DD.";
  const known = new Set(["max-pages", "delay-ms", "today", "dry-run"]);
  const unknown = argv.find((a) => !a.startsWith("--") || !known.has(a.slice(2).split("=")[0] as string));
  if (unknown) return `Unknown argument ${unknown}.`;
  return { maxPages, delayMs, dryRun: argv.includes("--dry-run"), today };
}

export const profilesPath = (root: string): string => path.join(editorialDir(root), PROFILE_FILE);

const cell = (value: number | string | null): string => (value === null ? "" : String(value));
const fixed = (value: number | null): string => (value === null ? "" : value.toFixed(1));

export function rowLine(row: ProfileRow): string {
  return [row.name, row.bbrefId, cell(row.heightIn), cell(row.weightLb), cell(row.born), cell(row.draftYear), cell(row.draftRound), cell(row.draftPick),
    fixed(row.ppg), fixed(row.rpg), fixed(row.apg), cell(row.games), row.source, row.accessed].join("|");
}

const toNumber = (text: string | undefined): number | null => (text !== undefined && text !== "" && Number.isFinite(Number(text)) ? Number(text) : null);

export function parseRowLine(line: string): ProfileRow | null {
  const c = line.split("|").map((part) => part.trim());
  if (c.length < 14 || !c[0]) return null;
  const round = c[6] === "U" ? "U" : toNumber(c[6]);
  return { name: c[0], bbrefId: c[1] ?? "", heightIn: toNumber(c[2]), weightLb: toNumber(c[3]), born: c[4] || null, draftYear: toNumber(c[5]), draftRound: round,
    draftPick: toNumber(c[7]), ppg: toNumber(c[8]), rpg: toNumber(c[9]), apg: toNumber(c[10]), games: toNumber(c[11]), source: c[12] ?? "", accessed: c[13] ?? "" };
}

/** All rows in file order (a later row for the same name is newer). */
export function loadProfileRows(root: string): ProfileRow[] {
  const file = profilesPath(root);
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").filter((l) => l.trim() !== "" && !l.startsWith("#")).map(parseRowLine).filter((r): r is ProfileRow => r !== null);
}

export function appendProfileRows(root: string, rows: ProfileRow[]): void {
  const file = profilesPath(root);
  if (!fs.existsSync(file)) fs.writeFileSync(file, `# ${PROFILE_COLUMNS}\n${HEADER_NOTE}\n`);
  fs.appendFileSync(file, `${rows.map(rowLine).join("\n")}\n`);
}

/** Answer-pool players (tier 1, then 2, then 3, each in the pool file's own order) that have no profile row yet. */
export function selectProfileTargets(root: string): { all: ProfileTarget[]; pending: ProfileTarget[] } {
  const pools = JSON.parse(fs.readFileSync(path.join(root, "data/pack/answer-pools.json"), "utf8")) as { tiers: Record<string, string[]> };
  const byId = new Map((loadPackPlayers(root) as ProfileTarget[]).map((p) => [p.id, p]));
  const seen = new Set<string>();
  const all: ProfileTarget[] = [];
  for (const tier of Object.keys(pools.tiers).sort((a, b) => Number(a) - Number(b))) {
    for (const slug of pools.tiers[tier] ?? []) {
      const player = byId.get(slug);
      if (player && !seen.has(slug)) { seen.add(slug); all.push(player); }
    }
  }
  const done = new Set(loadProfileRows(root).map((r) => nameKey(r.name)));
  return { all, pending: all.filter((p) => !done.has(nameKey(p.name))) };
}

export function toRow(player: PackPlayer, id: string, url: string, profile: ParsedProfile, today: string): ProfileRow {
  return { name: player.name, bbrefId: id, heightIn: profile.heightIn, weightLb: profile.weightLb, born: profile.born, draftYear: profile.draftYear,
    draftRound: profile.draftRound, draftPick: profile.draftPick, ppg: profile.ppg, rpg: profile.rpg, apg: profile.apg, games: profile.games, source: url, accessed: today };
}

export interface ProfileSummary { fetched: number; rows: ProfileRow[]; unmatched: string[]; errors: string[]; stopped: string | null; remaining: number; total: number }

export function renderProfileSummary(summary: ProfileSummary, opts: ProfileOptions): string {
  const lines = [`## Profile collection ${opts.today}`, "", `Pages fetched: ${summary.fetched} of ${opts.maxPages}. Rows appended: ${summary.rows.length}. Answer-pool players still without a row: ${summary.remaining} of ${summary.total}.`];
  if (summary.stopped) lines.push("", `**Blocked: ${summary.stopped}.** The run stopped immediately.`);
  const list = (title: string, items: string[]): void => { if (items.length) lines.push("", `### ${title} (${items.length})`, ...items.map((i) => `- ${i}`)); };
  list("Identity not verified (add an id to bbref-ids.tsv by hand)", summary.unmatched);
  list("Skipped after an error", summary.errors);
  const sparse = summary.rows.filter((r) => [r.heightIn, r.weightLb, r.born, r.ppg, r.games].some((v) => v === null)).map((r) => r.name);
  list("Rows with an empty field", sparse);
  return `${lines.join("\n")}\n`;
}

export async function runProfiles(opts: ProfileOptions, deps: CheckDeps): Promise<{ code: number; stdout: string; summary: ProfileSummary }> {
  const { all, pending } = selectProfileTargets(deps.root);
  const summary: ProfileSummary = { fetched: 0, rows: [], unmatched: [], errors: [], stopped: null, remaining: pending.length, total: all.length };
  if (opts.dryRun) {
    const listed = pending.slice(0, opts.maxPages);
    const text = [`Dry run: ${pending.length} of ${all.length} answer-pool players have no profile row. Would check up to ${listed.length} (cap ${opts.maxPages} pages).`, ...listed.map((p, i) => `${i + 1}. ${p.name} [tier ${p.tier}]`), ""].join("\n");
    return { code: 0, stdout: text, summary };
  }
  const cachedIds = loadIds(deps.root);
  const budget = { pages: 0, errors: 0 };
  const newIds: string[] = [];
  try {
    await assertRobotsAllow(deps, opts.delayMs);
    for (const player of pending) {
      if (budget.pages >= opts.maxPages) break;
      const key = nameKey(player.name);
      const resolved = await resolvePlayer({ player, cachedId: cachedIds.get(key)?.id ?? null, lastRow: null }, deps, opts, budget);
      if (resolved === null) break;
      if (resolved.kind === "error") { summary.errors.push(`${player.name} (${resolved.url})`); continue; }
      if (resolved.kind === "mismatch") { summary.unmatched.push(`${player.name} (last tried ${resolved.url || "none"})`); continue; }
      if (cachedIds.get(key)?.id !== resolved.id) newIds.push(`${player.name}|${resolved.id}|${opts.today}`);
      summary.rows.push(toRow(player, resolved.id, resolved.url, parseProfile(resolved.body), opts.today));
    }
  } catch (error) {
    if (!(error instanceof Blocked)) throw error;
    summary.stopped = error.message;
  }
  summary.fetched = budget.pages;
  summary.remaining = pending.length - summary.rows.length;
  if (summary.rows.length > 0) appendProfileRows(deps.root, summary.rows);
  if (newIds.length > 0 && fs.existsSync(path.dirname(idsPath(deps.root)))) appendIds(deps.root, newIds);
  return { code: summary.stopped ? 3 : 0, stdout: renderProfileSummary(summary, opts), summary };
}

if (typeof require !== "undefined" && typeof module !== "undefined" && require.main === module) {
  const opts = parseProfileArgs(process.argv.slice(2));
  if (typeof opts === "string") {
    process.stderr.write(`${opts}\n`);
    process.exitCode = 2;
  } else {
    runProfiles(opts, { fetcher: realFetcher, sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)), root: path.resolve(__dirname, "../..") }).then((result) => {
      process.stdout.write(result.stdout);
      process.exitCode = result.code;
    }, (error: Error) => {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 1;
    });
  }
}
