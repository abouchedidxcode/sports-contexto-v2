#!/usr/bin/env node
/**
 * The test bench, one line each. `node collage/qa/bench.mjs help` lists everything, collage/qa/README.md explains it.
 * Takes its own place in the queue, so it never needs slot.mjs in front of it.
 */
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const app = join(here, "../..");
const [command = "help", ...rest] = process.argv.slice(2);

/** Minutes a command may take, and the lane it belongs in. Commands that are not listed do not open a browser. */
const JOBS = {
  play: { minutes: 5 }, record: { minutes: 7 }, latest: { minutes: 10 }, stills: { minutes: 6 }, board: { minutes: 6 }, safety: { minutes: 12 }, everyone: { minutes: 12 }, firstopen: { minutes: 8 }, parity: { minutes: 8 },
  figures: { minutes: 6 }, moves: { minutes: 6 }, selftest: { minutes: 12 }, soak: { minutes: 45 }, memory: { minutes: 8 }, numbers: { minutes: 12, quiet: true }, bytes: { minutes: 6 }, heavy: { minutes: 5 },
};
const job = JOBS[command];
const quiet = (job?.quiet || rest.includes("--quiet")) && !rest.includes("--busy");
const lane = job && !process.env.COLLAGE_IN_SLOT ? [join(here, "slot.mjs"), "--minutes", String(job.minutes), ...(quiet ? ["--quiet"] : []), "--", process.execPath] : [];
const child = spawn(process.execPath, [...lane, join(app, "node_modules/tsx/dist/cli.mjs"), join(here, "cli.ts"), command, ...rest], { cwd: app, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 1));
