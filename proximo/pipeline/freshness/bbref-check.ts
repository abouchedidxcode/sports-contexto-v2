import fs from "node:fs";
import path from "node:path";
import { BBR_ORIGIN, USER_AGENT, candidateIds, isAllowedUrl, isBlockPage, isBlockStatus, mapTeamCode, parsePlayerPage, playerUrl, robotsAllowsPlayers, verifyIdentity } from "./bbref";
import { buildCandidates, editorialDir, unconfirmedAnswers, idsPath, knownUrl, nextBatchPath, selectOrder, SIDECAR_RE, type Candidate } from "./bbref-select";

/**
 * npm run freshness:check -- [--max-pages=150] [--delay-ms=7000] [--dry-run] [--out=file] [--today=YYYY-MM-DD] [--full-audit] [--record-unchanged] [--unconfirmed]
 * Exit codes: 0 done, 3 blocked (a partial batch is still written), 2 usage error.
 * Writes only a pipeline/editorial/verified-current-teams.batchN.tsv and appends to pipeline/editorial/bbref-ids.tsv.
 */
export interface FetchResult { status: number; body: string }
export type Fetcher = (url: string) => Promise<FetchResult>;
export interface CheckOptions { maxPages: number; delayMs: number; dryRun: boolean; out: string | null; today: string; fullAudit: boolean; recordUnchanged: boolean; unconfirmed?: boolean }
export interface CheckDeps { fetcher: Fetcher; sleep: (ms: number) => Promise<void>; root: string }
export interface Row { name: string; team: string; status: string; source: string; accessed: string }
export interface Moved { name: string; from: string; to: string; source: string }

export const MIN_DELAY_MS = 6000;
const FETCH_TIMEOUT_MS = 20_000;
const MAX_CONSECUTIVE_ERRORS = 3;

export function parseArgs(argv: string[], now: Date = new Date()): CheckOptions | string {
  const value = (name: string): string | null => argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
  const fullAudit = argv.includes("--full-audit");
  const maxPages = Number(value("max-pages") ?? (fullAudit ? 400 : 150));
  const delayMs = Number(value("delay-ms") ?? 7000);
  const today = value("today") ?? now.toISOString().slice(0, 10);
  if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 400) return "--max-pages must be an integer from 1 to 400.";
  if (!Number.isFinite(delayMs) || delayMs < MIN_DELAY_MS) return `--delay-ms must be at least ${MIN_DELAY_MS}.`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) return "--today must be YYYY-MM-DD.";
  const known = new Set(["max-pages", "delay-ms", "out", "today", "dry-run", "full-audit", "record-unchanged", "unconfirmed"]);
  const unknown = argv.find((a) => !a.startsWith("--") || !known.has(a.slice(2).split("=")[0] as string));
  if (unknown) return `Unknown argument ${unknown}.`;
  return { maxPages, delayMs, dryRun: argv.includes("--dry-run"), out: value("out"), today, fullAudit, recordUnchanged: fullAudit || argv.includes("--record-unchanged"), unconfirmed: argv.includes("--unconfirmed") };
}

export const realFetcher: Fetcher = async (url) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "text/html,text/plain;q=0.9" }, redirect: "manual", signal: controller.signal });
    return { status: response.status, body: await response.text() };
  } finally {
    clearTimeout(timer);
  }
};

export class Blocked extends Error {}

/** `body` is the verified page HTML, so a second collector (profile-check.ts) can parse more fields without refetching. */
export type Resolution = { kind: "page"; id: string; url: string; team: string | null; unknownCode: string | null; body: string } | { kind: "mismatch"; url: string } | { kind: "error"; url: string };

export async function resolvePlayer(candidate: Pick<Candidate, "player" | "cachedId" | "lastRow">, deps: Pick<CheckDeps, "fetcher" | "sleep">, opts: Pick<CheckOptions, "maxPages" | "delayMs">, budget: { pages: number; errors: number }): Promise<Resolution | null> {
  const known = knownUrl(candidate);
  const ids = [...new Set([...(candidate.cachedId ? [candidate.cachedId] : []), ...(known ? [known.split("/").pop()?.replace(".html", "") ?? ""] : []), ...candidateIds(candidate.player.name)])].filter(Boolean);
  let lastUrl = "";
  for (const id of ids) {
    const url = playerUrl(id);
    if (!url || !isAllowedUrl(url)) continue;
    if (budget.pages >= opts.maxPages) return null;
    await deps.sleep(opts.delayMs);
    budget.pages += 1;
    lastUrl = url;
    let result;
    try { result = await deps.fetcher(url); } catch { result = { status: 0, body: "" }; }
    if (isBlockStatus(result.status) || (result.status === 200 && isBlockPage(result.body))) throw new Blocked(`${url} returned ${result.status || "an empty or challenge page"}`);
    if (result.status === 404) { budget.errors = 0; continue; }
    if (result.status !== 200) {
      budget.errors += 1;
      if (budget.errors >= MAX_CONSECUTIVE_ERRORS) throw new Blocked(`${MAX_CONSECUTIVE_ERRORS} consecutive errors, last ${result.status || "network failure or timeout"} for ${url}`);
      return { kind: "error", url };
    }
    budget.errors = 0;
    const page = parsePlayerPage(result.body);
    if (!verifyIdentity(page, candidate.player).ok) continue;
    if (page.teamCode === null) return { kind: "page", id, url, team: null, unknownCode: null, body: result.body };
    const mapped = mapTeamCode(page.teamCode);
    return mapped.status === "ok" ? { kind: "page", id, url, team: mapped.franchise, unknownCode: null, body: result.body } : { kind: "page", id, url, team: null, unknownCode: mapped.code, body: result.body };
  }
  return lastUrl ? { kind: "mismatch", url: lastUrl } : { kind: "mismatch", url: "" };
}

/** Waits, fetches /robots.txt and throws Blocked on a block response or when /players/ is disallowed. */
export async function assertRobotsAllow(deps: Pick<CheckDeps, "fetcher" | "sleep">, delayMs: number): Promise<void> {
  await deps.sleep(delayMs);
  const robots = await deps.fetcher(`${BBR_ORIGIN}/robots.txt`);
  if (isBlockStatus(robots.status) || (robots.status === 200 && isBlockPage(robots.body))) throw new Blocked("robots.txt returned a block response");
  if (robots.status === 200) {
    const verdict = robotsAllowsPlayers(robots.body);
    if (!verdict.allowed) throw new Blocked(`robots.txt disallows /players/ (${verdict.rule})`);
  }
}

const norm = (status: string, team: string): string => (status === "none" || status === "mismatch-id" ? status : `team:${team}`);

/** Decide the sidecar row for a fresh result. Returns null when nothing changed (unless unchanged rows are requested). */
export function decideRow(candidate: Candidate, team: string | null, status: "team" | "none" | "mismatch-id", url: string, today: string, recordUnchanged: boolean): Row | null {
  const base = { name: candidate.player.name, source: url, accessed: today };
  let row: Row;
  if (status === "none") row = { ...base, team: "-", status: "none" };
  else if (status === "mismatch-id") row = { ...base, team: "-", status: "mismatch-id" };
  else if (team !== candidate.ledgerTeam) row = { ...base, team: team as string, status: "moved" };
  // The build only reads "moved" rows, so a player who came back to the ledger team needs a moved row to replace an older one.
  else row = { ...base, team: team as string, status: candidate.currentTeam !== null && candidate.currentTeam !== team ? "moved" : "same" };
  const prev = candidate.lastRow;
  if (prev && norm(prev.status, prev.team) === norm(row.status, row.team) && !recordUnchanged) return null;
  return row;
}

export const rowLine = (row: Row): string => `${row.name}|${row.team}|${row.status}|${row.source}|${row.accessed}`;

export interface Summary { fetched: number; rows: Row[]; moved: Moved[]; none: Row[]; mismatch: Row[]; unknownTeams: string[]; errors: string[]; stopped: string | null; remaining: number; checkedPlayers: number }

export function renderSummary(summary: Summary, opts: CheckOptions, batchFile: string | null): string {
  const lines = [`## Data freshness check ${opts.today}`, "", `Pages fetched: ${summary.fetched} of ${opts.maxPages}. Players checked: ${summary.checkedPlayers}. Rows written: ${summary.rows.length}${batchFile ? ` to ${path.basename(batchFile)}` : ""}.`];
  if (summary.stopped) lines.push("", `**Blocked: ${summary.stopped}.** The run stopped immediately.`);
  const list = (title: string, items: string[]): void => { lines.push("", `### ${title} (${items.length})`, ...(items.length ? items : ["None."]).map((i) => (i === "None." ? i : `- ${i}`))); };
  list("Moved", summary.moved.map((m) => `${m.name}: ${m.from} to ${m.to} (${m.source})`));
  list("None (no current team on the page)", summary.none.map((r) => `${r.name} (${r.source})`));
  list("Mismatch-id (needs an id in bbref-ids.tsv)", summary.mismatch.map((r) => `${r.name} (last tried ${r.source || "none"})`));
  if (summary.unknownTeams.length) list("Unknown team code (not recorded)", summary.unknownTeams);
  if (summary.errors.length) list("Skipped after an error", summary.errors);
  lines.push("", `Unchecked remaining (active players never checked): ${summary.remaining}`);
  return `${lines.join("\n")}\n`;
}

export async function runCheck(opts: CheckOptions, deps: CheckDeps): Promise<{ code: number; stdout: string; summary: Summary }> {
  const candidates = buildCandidates(deps.root);
  const order = selectOrder(opts.unconfirmed ? unconfirmedAnswers(deps.root, candidates) : candidates);
  const summary: Summary = { fetched: 0, rows: [], moved: [], none: [], mismatch: [], unknownTeams: [], errors: [], stopped: null, remaining: 0, checkedPlayers: 0 };
  const neverChecked = (): number => order.filter((c) => c.group === "never-checked").length;
  if (opts.dryRun) {
    const listed = order.slice(0, opts.maxPages);
    const text = [`Dry run: would check ${listed.length} of ${order.length} active players (cap ${opts.maxPages} pages, each player needs at least one).`, ...listed.map((c, i) => `${i + 1}. ${c.player.name} [${c.group}${c.lastRow ? `, last ${c.lastRow.status} ${c.accessed ?? ""}` : c.accessed ? `, evidence ${c.accessed}` : ""}]`), ""].join("\n");
    summary.remaining = neverChecked();
    return { code: 0, stdout: text, summary };
  }
  const batchFile = opts.out ? path.resolve(opts.out) : nextBatchPath(deps.root);
  const relative = path.relative(editorialDir(deps.root), batchFile);
  if (relative.includes(path.sep) || relative.startsWith("..") || !SIDECAR_RE.test(relative)) return { code: 2, stdout: "--out must be a pipeline/editorial/verified-current-teams*.tsv file.\n", summary };
  const budget = { pages: 0, errors: 0 };
  const newIds: string[] = [];
  const idsByKey = new Map(order.map((c) => [c.key, c.cachedId]));
  const checkedNever = new Set<string>();
  try {
    await assertRobotsAllow(deps, opts.delayMs);
    for (const candidate of order) {
      if (budget.pages >= opts.maxPages) break;
      const resolved = await resolvePlayer(candidate, deps, opts, budget);
      if (resolved === null) break;
      summary.checkedPlayers += 1;
      if (candidate.group === "never-checked") checkedNever.add(candidate.key);
      if (resolved.kind === "error") { summary.errors.push(`${candidate.player.name} (${resolved.url})`); continue; }
      let row: Row | null;
      if (resolved.kind === "mismatch") row = decideRow(candidate, null, "mismatch-id", resolved.url, opts.today, opts.recordUnchanged);
      else if (resolved.unknownCode) { summary.unknownTeams.push(`${candidate.player.name}: ${resolved.unknownCode} (${resolved.url})`); row = null; }
      else row = decideRow(candidate, resolved.team, resolved.team === null ? "none" : "team", resolved.url, opts.today, opts.recordUnchanged);
      if (resolved.kind === "page" && idsByKey.get(candidate.key) !== resolved.id) newIds.push(`${candidate.player.name}|${resolved.id}|${opts.today}`);
      if (!row) continue;
      summary.rows.push(row);
      if (row.status === "moved") summary.moved.push({ name: row.name, from: candidate.currentTeam ?? candidate.ledgerTeam, to: row.team, source: row.source });
      else if (row.status === "none") summary.none.push(row);
      else if (row.status === "mismatch-id") summary.mismatch.push(row);
    }
  } catch (error) {
    if (!(error instanceof Blocked)) throw error;
    summary.stopped = error.message;
  }
  summary.fetched = budget.pages;
  summary.remaining = neverChecked() - checkedNever.size;
  if (summary.rows.length > 0) writeBatch(batchFile, opts.today, summary.rows);
  if (newIds.length > 0) appendIds(deps.root, newIds);
  return { code: summary.stopped ? 3 : 0, stdout: renderSummary(summary, opts, summary.rows.length ? batchFile : null), summary };
}

function writeBatch(file: string, today: string, rows: Row[]): void {
  const header = [
    "# name|team|status|source|accessed",
    `# ${path.basename(file, ".tsv").replace("verified-current-teams.", "")} BBR current-team audit by npm run freshness:check, accessed ${today}. Owner-approved Basketball-Reference player pages only; one snapshot in time. Rows here override earlier files for the same name (files load in sorted order). Status: moved = BBR Team header differs from ledger last franchise; same = matches ledger; none = BBR lists no current team (team column "-"); mismatch-id = no candidate BBR id matched the player, team not recorded. Only rows whose status changed or that were newly checked are written. Details: docs/DATA_FRESHNESS.md`,
  ];
  fs.writeFileSync(file, `${[...header, ...rows.map(rowLine)].join("\n")}\n`);
}

export function appendIds(root: string, lines: string[]): void {
  const file = idsPath(root);
  if (!fs.existsSync(file)) fs.writeFileSync(file, "# name|bbrefId|verifiedOn\n");
  fs.appendFileSync(file, `${lines.join("\n")}\n`);
}

if (typeof require !== "undefined" && typeof module !== "undefined" && require.main === module) {
  const opts = parseArgs(process.argv.slice(2));
  if (typeof opts === "string") {
    process.stderr.write(`${opts}\n`);
    process.exitCode = 2;
  } else {
    runCheck(opts, { fetcher: realFetcher, sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)), root: path.resolve(__dirname, "../..") }).then((result) => {
      process.stdout.write(result.stdout);
      process.exitCode = result.code;
    }, (error: Error) => {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 1;
    });
  }
}
