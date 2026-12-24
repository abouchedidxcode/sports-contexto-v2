import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import { APP } from "./stamp";
import type { EngineName } from "./engines";

/** One reading of a page's processes, in bytes. `page` runs the game, `card` talks to the graphics card for it. */
export interface Reading { at: number; page: number; card: number }
export interface Processes { page: number; card: number }

const list = (): { pid: number; parent: number; command: string }[] => execFileSync("ps", ["-axo", "pid=,ppid=,command="], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }).split("\n").flatMap((line) => {
  const found = /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(line);
  return found ? [{ pid: Number(found[1]), parent: Number(found[2]), command: found[3] as string }] : [];
});

/**
 * The processes behind the browser this process started. Safari's engine has the system start its helpers, so they are no children of ours: they are
 * the ones of the same build that came right after it. If another Safari run started in between, this says so instead of guessing.
 */
export function processesOf(engine: EngineName): Processes {
  const all = list();
  const family = new Set([process.pid]);
  for (let grew = true; grew;) { grew = false; for (const item of all) if (family.has(item.parent) && !family.has(item.pid)) { family.add(item.pid); grew = true; } }
  if (engine === "chrome") {
    const mine = all.filter(({ pid }) => family.has(pid));
    const page = mine.filter(({ command }) => command.includes("--type=renderer") && !command.includes("--extension-process")).sort((one, two) => two.pid - one.pid)[0];
    const card = mine.find(({ command }) => command.includes("--type=gpu-process"));
    if (!page || !card) throw new Error("the page's processes were not found");
    return { page: page.pid, card: card.pid };
  }
  const host = all.filter(({ pid, command }) => family.has(pid) && /webkit-\d+\/Playwright\.app\/Contents\/MacOS\/Playwright/.test(command)).sort((one, two) => two.pid - one.pid)[0];
  if (!host) throw new Error("Safari's engine is not running");
  const hosts = all.filter(({ command }) => /^\S*webkit-\d+\/Playwright\.app\/Contents\/MacOS\/Playwright/.test(command)).map(({ pid }) => pid);
  const next = Math.min(...hosts.filter((pid) => pid > host.pid), Number.POSITIVE_INFINITY);
  const helpers = (kind: string): number[] => all.filter(({ pid, command }) => pid > host.pid && pid < next && command.includes(`webkit-`) && command.includes(`com.apple.WebKit.${kind}`)).map(({ pid }) => pid);
  const page = helpers("WebContent");
  const card = helpers("GPU");
  if (page.length === 0 || card.length === 0) throw new Error("another run of Safari's engine started at the same moment, so its processes cannot be told apart. Run it again.");
  return { page: page[page.length - 1] as number, card: card[0] as number };
}

/** Reads the memory of a page's processes all the time, from outside, without the page noticing. */
export class Scales {
  readonly readings: Reading[] = [];
  private readonly child: ChildProcess;

  constructor(readonly processes: Processes, everyMs = 250) {
    this.child = spawn("python3", [path.join(APP, "collage/qa/lib/footprint.py"), String(everyMs), String(processes.page), String(processes.card)], { stdio: ["pipe", "pipe", "inherit"] });
    let rest = "";
    this.child.stdout?.on("data", (chunk: Buffer) => {
      const lines = (rest + chunk.toString()).split("\n");
      rest = lines.pop() ?? "";
      for (const line of lines) {
        const { at, ...sizes } = JSON.parse(line) as Record<string, number>;
        const page = sizes[String(processes.page)];
        if (at !== undefined && page !== undefined) this.readings.push({ at, page, card: sizes[String(processes.card)] ?? 0 });
      }
    });
  }

  get last(): Reading | null { return this.readings[this.readings.length - 1] ?? null; }
  stop(): void { this.child.stdin?.end(); this.child.kill(); }
}

export const megabytes = (bytes: number): number => Number((bytes / 1_048_576).toFixed(1));
