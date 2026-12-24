#!/usr/bin/env node
/**
 * Browser and render queue for a shared machine. Usage: node collage/qa/slot.mjs [--minutes 4] -- <command> [args]
 * At most SLOTS jobs run at once, first come first served. The time limit covers the job, not the wait.
 */
import { spawn } from "node:child_process";
import { mkdirSync, openSync, closeSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SLOTS = Number(process.env.COLLAGE_SLOTS ?? 4);
const HOME = join(tmpdir(), "proximo-collage-slots");
const split = process.argv.indexOf("--");
const flags = process.argv.slice(2, split);
const [command, ...args] = process.argv.slice(split + 1);
if (split < 0 || !command) { process.stderr.write("usage: slot.mjs [--minutes n] -- command args\n"); process.exit(2); }
const minutes = Number(flags[flags.indexOf("--minutes") + 1]) || 4;

mkdirSync(HOME, { recursive: true });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const ticket = join(HOME, `wait-${String(Date.now()).padStart(15, "0")}-${process.pid}`);
writeFileSync(ticket, String(process.pid));
const sweep = () => { for (const name of readdirSync(HOME)) { const file = join(HOME, name); try { if (!alive(Number(readFileSync(file, "utf8")))) rmSync(file, { force: true }); } catch { /* another job removed it */ } } };
const first = () => readdirSync(HOME).filter((name) => name.startsWith("wait-")).sort()[0];
let held = null;
const release = () => { rmSync(ticket, { force: true }); if (held) rmSync(held, { force: true }); held = null; };
process.on("exit", release);
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => process.exit(130));

const started = Date.now();
while (!held) {
  sweep();
  if (first() === ticket.split("/").pop()) {
    for (let slot = 0; slot < SLOTS && !held; slot++) {
      const file = join(HOME, `slot-${slot}`);
      try { const handle = openSync(file, "wx"); writeFileSync(handle, String(process.pid)); closeSync(handle); held = file; } catch { /* taken */ }
    }
  }
  if (!held) await new Promise((resolve) => setTimeout(resolve, 400));
}
rmSync(ticket, { force: true });
const waited = Math.round((Date.now() - started) / 1000);
if (waited > 5) process.stderr.write(`[slot] waited ${waited}s\n`);
const child = spawn(command, args, { stdio: "inherit", detached: true });
const timer = setTimeout(() => { process.stderr.write(`[slot] stopped after ${minutes} minutes\n`); try { process.kill(-child.pid, "SIGKILL"); } catch { /* already gone */ } }, minutes * 60_000);
child.on("exit", (code) => { clearTimeout(timer); try { process.kill(-child.pid, "SIGKILL"); } catch { /* no strays */ } process.exit(code ?? 1); });
