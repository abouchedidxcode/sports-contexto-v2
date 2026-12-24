import fs from "node:fs";
import path from "node:path";
import { checkSchedule, type HealthResult } from "./schedule-health";
import { compareRuns, parseSavedRun, renderMarkdown, renderTable, type Drift } from "./schedule-health-report";
import { Universe } from "../../engine/similarity";
import { DEFAULT_EPOCH } from "../../engine/schedule";
import type { BandFile } from "../../engine/gauntlet";
import type { Pack } from "../../engine/types";
import { todayNumber } from "../../lib/server/gauntlet";
import { DEV_SECRET } from "../validate/schedule";

/**
 * npm run schedule:health -- [--days=60] [--from-day=N] [--json] [--markdown] [--out file] [--compare file] [--allow-dev-secret]
 * Reads PROXIMO_SECRET (min 16 chars) and PROXIMO_EPOCH. Never prints the secret, a player name or an id. Exit 1 on any FAIL or drift.
 */
export interface CliIo { stdout: string[]; stderr: string[] }
export interface CliOptions { days: number; fromDay: number | null; json: boolean; markdown: boolean; out: string | null; compare: string | null; allowDev: boolean }

const flagValue = (argv: string[], name: string): string | null => {
  const eq = argv.find((a) => a.startsWith(`--${name}=`));
  if (eq) return eq.slice(name.length + 3);
  const at = argv.indexOf(`--${name}`);
  return at >= 0 ? argv[at + 1] ?? null : null;
};

export function parseArgs(argv: string[]): CliOptions {
  const days = flagValue(argv, "days");
  const from = flagValue(argv, "from-day");
  return {
    days: days === null ? 60 : Number(days), fromDay: from === null ? null : Number(from),
    json: argv.includes("--json"), markdown: argv.includes("--markdown"), out: flagValue(argv, "out"), compare: flagValue(argv, "compare"),
    allowDev: argv.includes("--allow-dev-secret"),
  };
}

function resolveSecret(env: Record<string, string | undefined>, allowDev: boolean): string | string[] {
  const secret = env["PROXIMO_SECRET"];
  if (!secret && allowDev) return DEV_SECRET;
  if (!secret || secret.length < 16) return ["PROXIMO_SECRET is required (min 16 characters)."];
  if (secret === DEV_SECRET && !allowDev) return ["Refusing to run with the public dev secret (pass --allow-dev-secret for tests)."];
  return secret;
}

export function run(argv: string[], env: Record<string, string | undefined> = process.env, root: string = path.resolve(__dirname, "../.."), now: Date = new Date()): { code: number; io: CliIo; result?: HealthResult; drift: Drift[] } {
  const io: CliIo = { stdout: [], stderr: [] };
  const fail = (code: number, message: string): { code: number; io: CliIo; drift: Drift[] } => { io.stderr.push(message); return { code, io, drift: [] }; };
  const opts = parseArgs(argv);
  if (!Number.isInteger(opts.days) || opts.days < 1 || opts.days > 400) return fail(2, "--days must be an integer from 1 to 400.");
  if (opts.fromDay !== null && !Number.isInteger(opts.fromDay)) return fail(2, "--from-day must be an integer.");
  const secret = resolveSecret(env, opts.allowDev);
  if (Array.isArray(secret)) return fail(2, secret[0] as string);
  process.env["PROXIMO_EPOCH"] = env["PROXIMO_EPOCH"] ?? DEFAULT_EPOCH;
  let previous;
  try { previous = opts.compare && fs.existsSync(opts.compare) ? parseSavedRun(fs.readFileSync(opts.compare, "utf8")) : null; } catch (e) { return fail(2, `Cannot read --compare file: ${(e as Error).message}`); }
  if (opts.compare && !previous) io.stderr.push("No previous run file found; skipping drift comparison.");
  const firstDay = Math.max(1, opts.fromDay ?? todayNumber(now));
  const universe = new Universe(JSON.parse(fs.readFileSync(path.join(root, "data/pack/pack.json"), "utf8")) as Pack);
  const bands = JSON.parse(fs.readFileSync(path.join(root, "data/pack/gauntlet-bands.json"), "utf8")) as BandFile;
  const result = checkSchedule({ universe, bands, secret, epochDay: firstDay, days: opts.days });
  const drift = previous ? compareRuns(previous, result) : [];
  if (opts.out) fs.writeFileSync(opts.out, `${JSON.stringify({ params: { epoch: process.env["PROXIMO_EPOCH"], bandsVersion: bands.version, packVersion: universe.pack.version }, ...result }, null, 2)}\n`);
  io.stdout.push(opts.json ? JSON.stringify({ ...result, drift }, null, 2) : opts.markdown ? renderMarkdown(result, drift) : renderTable(result, drift));
  return { code: result.summary.failDays > 0 || drift.length > 0 ? 1 : 0, io, result, drift };
}

if (typeof require !== "undefined" && typeof module !== "undefined" && require.main === module) {
  const { code, io } = run(process.argv.slice(2));
  if (io.stdout.length) process.stdout.write(`${io.stdout.join("\n")}\n`);
  if (io.stderr.length) process.stderr.write(`${io.stderr.join("\n")}\n`);
  process.exitCode = code;
}
