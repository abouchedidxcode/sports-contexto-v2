import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Folders everything else is found from. The bench works from any working directory. */
export const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const PROJECT = path.resolve(APP, "../..");
export const CAPTURES = path.join(PROJECT, "captures", "bench");

const git = (...args: string[]): string => {
  try { return execFileSync("git", args, { cwd: APP, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trimEnd(); } catch { return ""; }
};

/** Files that decide what /collage looks, sounds and plays like. Notes and test files do not. */
const COUNTS = /^(collage\/(?!docs|qa|tools)|app\/|components\/|lib\/|engine\/|data\/|public\/|package\.json|next\.config\.ts)/;

export interface Stamp {
  name: string;
  /** Where the page came from: this working tree on the development server, or the commit of a finished build. */
  server: string;
  started: string;
  command: string;
  commit: string;
  subject: string;
  /** True when every file that ends up in the game is committed as it was used. */
  clean: boolean;
  /** Uncommitted files that end up in the game. */
  changed: string[];
  /** Fingerprint of the game's source as it was on disk, so two runs on a moving tree can be told apart. */
  source: string;
  machine: { chip: string; cores: number; memoryGb: number; load: number };
}

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) return ["docs", "qa", "tools", "lab"].includes(entry.name) ? [] : sourceFiles(full);
    return /\.(ts|tsx|css|json)$/.test(entry.name) ? [full] : [];
  });
}

export function sourcePrint(root: string = APP): string {
  const hash = createHash("sha256");
  for (const file of [path.join(root, "collage"), path.join(root, "app/collage")].flatMap(sourceFiles).sort()) hash.update(path.relative(root, file)).update(readFileSync(file));
  return hash.digest("hex").slice(0, 12);
}

/** The production preview (PROJECT/preview) keeps the commit it was built from in a file. */
function serverOf(base: string): { name: string; commit: string | null } {
  const port = new URL(base).port;
  const kept = path.join(PROJECT, "preview", "live");
  const commit = port === "3320" && existsSync(kept) ? readFileSync(kept, "utf8").trim() : null;
  return { name: commit ? `production build of ${commit}` : port === "3310" ? "development server, files as they are on disk" : base, commit };
}

export function takeStamp(name: string, base = "http://localhost:3310"): Stamp {
  const server = serverOf(base);
  const changed = server.commit ? [] : git("status", "--porcelain", "--untracked-files=all", "--", ".")
    .split("\n").filter(Boolean).map((line) => line.slice(3).replace(/^"|"$/g, "").replace(/^proximo\//, "")).filter((file) => COUNTS.test(file));
  return {
    name, server: server.name, started: new Date().toISOString(), command: process.argv.slice(2).join(" "),
    commit: git("rev-parse", "--short=10", server.commit ?? "HEAD"), subject: git("log", "-1", "--format=%s", server.commit ?? "HEAD"), clean: changed.length === 0, changed, source: server.commit ? "as committed" : sourcePrint(),
    machine: { chip: os.cpus()[0]?.model ?? "unknown", cores: os.cpus().length, memoryGb: Math.round(os.totalmem() / 2 ** 30), load: Number(os.loadavg()[0]?.toFixed(1)) },
  };
}

const two = (value: number): string => String(value).padStart(2, "0");
const clockName = (now: Date): string => `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`;

/** A new, stamped folder for one run. Nothing is ever written into an older one. */
export class Run {
  readonly folder: string;
  readonly stamp: Stamp;
  private readonly lines: string[] = [];

  constructor(name: string, base?: string) {
    this.stamp = takeStamp(name, base);
    this.folder = path.join(CAPTURES, `${clockName(new Date())}-${name.replace(/[^a-z0-9.-]+/gi, "-").toLowerCase()}`);
    mkdirSync(this.folder, { recursive: true });
    this.json("stamp.json", this.stamp);
    this.say(`run ${path.relative(PROJECT, this.folder)}`);
    this.say(`${this.stamp.server}`);
    this.say(`commit ${this.stamp.commit} ${this.stamp.clean ? "clean" : `plus ${this.stamp.changed.length} uncommitted game files`} · source ${this.stamp.source} · machine load ${this.stamp.machine.load} on ${this.stamp.machine.cores} cores`);
  }

  file(...parts: string[]): string {
    const full = path.join(this.folder, ...parts);
    mkdirSync(path.dirname(full), { recursive: true });
    return full;
  }

  json(name: string, value: unknown): string { const full = this.file(name); writeFileSync(full, `${JSON.stringify(value, null, 1)}\n`); return full; }
  text(name: string, value: string): string { const full = this.file(name); writeFileSync(full, value); return full; }

  /** Progress for the person running it, kept in the folder too. */
  say(line: string): void {
    this.lines.push(line);
    process.stdout.write(`${line}\n`);
    writeFileSync(path.join(this.folder, "log.txt"), `${this.lines.join("\n")}\n`);
  }

  /** True when somebody saved a game file while this ran on the development server, so the run is not one single version. */
  get moved(): boolean { return this.stamp.source !== "as committed" && sourcePrint() !== this.stamp.source; }

  /** One line for the corner of a picture. */
  get caption(): string {
    const { commit, clean, changed, source, started, server } = this.stamp;
    return `${server.startsWith("production") ? "production build " : ""}${commit}${clean ? "" : ` +${changed.length} uncommitted`} · source ${source} · ${started.slice(0, 16).replace("T", " ")} UTC`;
  }
}

/** The newest run folder whose name contains `part`. */
export function latestRun(part: string): string | null {
  const found = readdirSync(CAPTURES).filter((name) => name.includes(part) && statSync(path.join(CAPTURES, name)).isDirectory()).sort();
  const last = found[found.length - 1];
  return last ? path.join(CAPTURES, last) : null;
}
