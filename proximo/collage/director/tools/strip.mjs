#!/usr/bin/env node
/**
 * Frames of a sequence on one sheet, taken with the stage clock in hand, so the same frames come out every time.
 *   node collage/qa/slot.mjs -- node collage/director/tools/strip.mjs <out.png> --play "open:1,g:4" [--from 2.1] [--every 0.0833] [--count 16] [--columns 8] [--size 390x844] [--real] [--scale 0.5]
 * `--from` counts seconds of real time from the start of the list. `--single` also writes every frame as its own file next to the sheet.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import { dirname, join } from "node:path";
import { chromium } from "@playwright/test";

const [out, ...rest] = process.argv.slice(2);
const option = (name, fallback) => { const at = rest.indexOf(`--${name}`); return at < 0 ? fallback : rest[at + 1]; };
const has = (name) => rest.includes(`--${name}`);
const [width, height] = option("size", "390x844").split("x").map(Number);
const [from, every, count, columns, scale] = [["from", 0], ["every", 1 / 12], ["count", 16], ["columns", 8], ["scale", 0.5]].map(([name, fallback]) => Number(option(name, fallback)));
const base = process.env.COLLAGE_ORIGIN ?? "http://localhost:3310";
const folder = mkdtempSync(join(os.tmpdir(), "strip-"));
mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const trouble = [];
  page.on("pageerror", (error) => trouble.push(`page: ${error.message}`));
  page.on("console", (message) => { if (message.type() === "error") trouble.push(message.text()); });
  const query = new URLSearchParams({ clock: "manual", bare: "1", play: option("play", "open:1"), ...(has("real") ? { real: "1" } : {}), ...(has("keyboard") ? { keyboard: "1" } : {}), ...(has("calm") ? { calm: "1" } : {}) });
  await page.goto(`${base}/collage/lab/motion?${query}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__stage, null, { timeout: 60_000 });
  await page.evaluate((ms) => window.__stage.advance(ms), from * 1000);
  const facts = [];
  for (let i = 0; i < count; i++) {
    if (i > 0) await page.evaluate((ms) => window.__stage.advance(ms), every * 1000);
    facts.push(await page.evaluate(() => { const { rate, now } = window.__stage.facts(); return [now.toFixed(2), rate.toFixed(2)]; }));
    await page.screenshot({ path: join(folder, `${String(i).padStart(3, "0")}.png`) });
  }
  const rows = Math.ceil(count / columns);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", "1", "-i", join(folder, "%03d.png"), "-vf", `scale=iw*${scale}:-2:flags=lanczos,tile=${columns}x${rows}:padding=4:color=white`, "-frames:v", "1", out]);
  process.stdout.write(`${out}\nstage time and rate: ${facts.map((pair) => pair.join("@")).join("  ")}\n`);
  process.stdout.write(trouble.length ? `TROUBLE\n${[...new Set(trouble)].join("\n")}\n` : "no trouble\n");
} finally {
  await browser.close();
  rmSync(folder, { recursive: true, force: true });
}
