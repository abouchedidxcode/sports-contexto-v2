#!/usr/bin/env node
/**
 * Browser and render queue for a shared machine. At most four jobs run at once, first come first served.
 *
 *   node collage/qa/slot.mjs [--minutes 4] -- <command> [args]            an ordinary job. The time limit covers the job, not the wait.
 *   node collage/qa/slot.mjs --quiet [--patience 3] -- <command> [args]   a timing run: nothing else from the queue runs beside it.
 *   node collage/qa/slot.mjs --who                                        who runs and who waits.
 *
 * The quiet lane looks for a moment without jobs. When `patience` minutes brought none it takes its place in the line, lets the running jobs end
 * and lets no new one start. Then it gives the rest of the machine up to 45 seconds to calm down. From there it writes processor, graphics and
 * load once a second to the file named in COLLAGE_QUIET_LOG, so the numbers can say how quiet it really was.
 */
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, closeSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";

const SLOTS = Number(process.env.COLLAGE_SLOTS ?? 4);
const HOME = process.env.COLLAGE_QUEUE_DIR ?? join(os.tmpdir(), "proximo-collage-slots");
const CALM = { processor: 35, graphics: 25, seconds: 3, patience: Number(process.env.COLLAGE_CALM_SECONDS ?? 45) };

const split = process.argv.indexOf("--");
const flags = process.argv.slice(2, split < 0 ? undefined : split);
const [command, ...args] = split < 0 ? [] : process.argv.slice(split + 1);
const numberAfter = (flag, otherwise) => { const value = Number(flags[flags.indexOf(flag) + 1]); return flags.includes(flag) && Number.isFinite(value) ? value : otherwise; };
const minutes = numberAfter("--minutes", 4);
const quiet = flags.includes("--quiet");
const say = (line) => process.stderr.write(`[slot] ${line}\n`);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

mkdirSync(HOME, { recursive: true });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const holder = (name) => { try { return Number(readFileSync(join(HOME, name), "utf8")); } catch { return 0; } };
/** Forgets jobs that were killed before they could tidy up. */
const sweep = () => { for (const name of readdirSync(HOME)) if (!alive(holder(name))) rmSync(join(HOME, name), { force: true }); };
const firstInLine = () => readdirSync(HOME).filter((name) => name.startsWith("wait-")).sort()[0];

if (flags.includes("--who")) {
  sweep();
  const told = (pid) => { try { return execFileSync("ps", ["-o", "etime=,command=", "-p", String(pid)], { encoding: "utf8" }).trim().replace(/\s+/g, " ").replace(/ .*? -- /, "  ").slice(0, 200); } catch { return "ended"; } };
  for (const name of readdirSync(HOME).sort()) process.stdout.write(`${name.startsWith("wait-") ? "waits" : name.padEnd(6)}  ${told(holder(name))}\n`);
  process.exit(0);
}
if (!command) { process.stderr.write("usage: slot.mjs [--minutes n] [--quiet [--patience n]] -- command args   or   slot.mjs --who\n"); process.exit(2); }

const held = new Set();
const release = (name) => { rmSync(join(HOME, name), { force: true }); held.delete(name); };
const take = (name) => {
  try { const handle = openSync(join(HOME, name), "wx"); writeFileSync(handle, String(process.pid)); closeSync(handle); held.add(name); return true; } catch { return false; }
};
process.on("exit", () => { for (const name of [...held]) release(name); });
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => process.exit(130));

const arrived = Date.now();
const ticket = `wait-${String(arrived).padStart(15, "0")}-${process.pid}`;
const everySlot = Array.from({ length: Math.max(SLOTS, 6) }, (_, slot) => `slot-${slot}`);

async function ordinary() {
  take(ticket);
  for (;;) {
    sweep();
    if (firstInLine() === ticket && everySlot.slice(0, SLOTS).some(take)) break;
    await sleep(400);
  }
  release(ticket);
}

/** Holds every slot, so jobs started with an older copy of this file stand back as well. */
async function alone() {
  const patience = numberAfter("--patience", 3) * 60_000;
  for (;;) {
    sweep();
    const inLine = held.has(ticket) || (Date.now() - arrived >= patience && take(ticket));
    const mayTake = inLine ? firstInLine() === ticket : readdirSync(HOME).length === 0;
    if (mayTake && (held.has("quiet") || take("quiet"))) {
      for (const name of everySlot) if (!held.has(name)) take(name);
      if (everySlot.every((name) => held.has(name))) break;
      if (!inLine) for (const name of [...held]) release(name);
    }
    await sleep(300 + Math.random() * 200);
  }
  if (held.has(ticket)) release(ticket);
}

const ticks = () => os.cpus().reduce((sum, { times }) => ({ idle: sum.idle + times.idle, all: sum.all + times.user + times.nice + times.sys + times.idle + times.irq }), { idle: 0, all: 0 });
let before = ticks();
function measure() {
  const now = ticks();
  const processor = now.all > before.all ? 100 * (1 - (now.idle - before.idle) / (now.all - before.all)) : 0;
  before = now;
  let graphics = null;
  try { graphics = Number(/"Device Utilization %"=(\d+)/.exec(execFileSync("ioreg", ["-r", "-d", "1", "-w", "0", "-c", "IOAccelerator"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }))?.[1] ?? NaN); } catch { /* not a Mac */ }
  return { processor: Number(processor.toFixed(1)), graphics: Number.isFinite(graphics) ? graphics : null, load: Number(os.loadavg()[0].toFixed(2)) };
}
const mean = (list, key) => (list.length ? Math.round(list.reduce((sum, item) => sum + (item[key] ?? 0), 0) / list.length) : 0);

/** Waits for the rest of the machine, never for long. Returns what others were using at the end of the wait. */
async function calmDown() {
  const last = [];
  for (let second = 0; second < CALM.patience; second++) {
    before = ticks();
    await sleep(1000);
    last.push(measure());
    const recent = last.slice(-CALM.seconds);
    if (recent.length === CALM.seconds && recent.every((sample) => sample.processor < CALM.processor && (sample.graphics ?? 0) < CALM.graphics)) return { calm: true, recent };
  }
  return { calm: false, recent: last.slice(-CALM.seconds) };
}

const nested = process.env.COLLAGE_IN_SLOT;
const env = { ...process.env, COLLAGE_IN_SLOT: nested ?? (quiet ? "quiet" : "1") };
let log = null;
if (nested) {
  if (quiet && nested !== "quiet") say("asked for the quiet lane inside an ordinary job: other jobs may run beside this one");
} else {
  await (quiet ? alone() : ordinary());
  const waited = Math.round((Date.now() - arrived) / 1000);
  if (waited > 5) say(`waited ${waited}s`);
}
if (quiet && nested !== "1") {
  const { calm, recent } = await calmDown();
  if (!calm) say(`the machine never got quiet: others use ${mean(recent, "processor")} % of the processor and ${mean(recent, "graphics")} % of the graphics`);
  log = env.COLLAGE_QUIET_LOG ??= join(os.tmpdir(), `proximo-collage-quiet-${process.pid}.jsonl`);
  writeFileSync(log, `${recent.map((sample) => JSON.stringify({ when: "before", calm, ...sample })).join("\n")}\n`);
}

const child = spawn(command, args, { stdio: "inherit", detached: true, env });
const watch = log ? setInterval(() => appendFileSync(log, `${JSON.stringify({ when: "during", ...measure() })}\n`), 1000) : null;
const stopAll = () => { try { process.kill(-child.pid, "SIGKILL"); } catch { /* already gone */ } };
const timer = setTimeout(() => { say(`stopped after ${minutes} minutes`); stopAll(); }, minutes * 60_000);
process.on("exit", stopAll);
child.on("error", (problem) => { say(`could not start ${command}: ${problem.message}`); process.exit(127); });
child.on("exit", (code) => { clearTimeout(timer); if (watch) clearInterval(watch); process.exit(code ?? 1); });
