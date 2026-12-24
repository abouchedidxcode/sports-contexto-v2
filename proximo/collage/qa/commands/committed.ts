import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Options } from "../lib/options";
import { APP } from "../lib/stamp";

/**
 * `committed [commit]`: does the commit compile by itself, without the files that only exist on this disk? The preview is built from the commit, so
 * one import of a file somebody has not committed yet stops it for everybody. Takes about twenty seconds, needs no browser.
 */
export async function committed(options: Options): Promise<number> {
  const commit = execFileSync("git", ["rev-parse", "--short=10", options.words[0] ?? "HEAD"], { cwd: APP, encoding: "utf8" }).trim();
  const folder = mkdtempSync(path.join(os.tmpdir(), "bench-commit-"));
  try {
    execFileSync("sh", ["-c", `git -C "$0" archive ${commit} proximo | tar -x -C "$1"`, path.resolve(APP, ".."), folder]);
    const app = path.join(folder, "proximo");
    symlinkSync(path.join(APP, "node_modules"), path.join(app, "node_modules"));
    /* Next writes this file itself and git ignores it. Without it no picture can be imported. */
    writeFileSync(path.join(app, "next-env.d.ts"), '/// <reference types="next" />\n/// <reference types="next/image-types/global" />\n');
    let told = "";
    try { execFileSync("npx", ["tsc", "--noEmit", "-p", "."], { cwd: app, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }); } catch (problem) { told = String((problem as { stdout?: string }).stdout ?? problem); }
    const lines = told.split("\n").filter((line) => /error TS/.test(line));
    const missing = [...new Set(lines.flatMap((line) => { const found = /^(\S+?)\(\d+.*Cannot find module '([^']+)'/.exec(line); return found ? [`${found[1]} wants ${found[2]}`] : []; }))];
    for (const line of missing) process.stdout.write(`not committed: ${line}\n`);
    for (const line of lines.filter((text) => !/Cannot find module/.test(text)).slice(0, 20)) process.stdout.write(`${line}\n`);
    process.stdout.write(lines.length === 0 ? `${commit} compiles by itself\n` : `${commit} does NOT compile by itself: ${lines.length} errors\n`);
    return lines.length === 0 ? 0 : 1;
  } finally { rmSync(folder, { recursive: true, force: true }); }
}
