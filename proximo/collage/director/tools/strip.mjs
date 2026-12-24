#!/usr/bin/env node
/**
 * Frames of a sequence on one sheet, taken with the stage clock in hand, so the same frames come out every time. Several sheets in one go: separate with `--`.
 *   node collage/qa/slot.mjs -- node collage/director/tools/strip.mjs out.png --play "open:1,g:4" [--from 2.1] [--every 0.0833] [--count 16] [--columns 8]
 *        [--size 390x844] [--cards world|cast|both] [--keyboard] [--calm] [--dock] [--scale 0.5] [--until slap] [--single folder] [-- out2.png --play ...]
 * `--from` counts real seconds from the start of the list, or from the beat named with `--until`.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import { dirname, join } from "node:path";
import { bundleLab, openLab, optionsFrom } from "./lab.mjs";

const FFMPEG = "ffmpeg";
const jobs = [[]];
for (const word of process.argv.slice(2)) { if (word === "--") jobs.push([]); else jobs.at(-1).push(word); }
const code = await bundleLab();

for (const [out, ...rest] of jobs) {
  const { option, has } = optionsFrom(rest);
  const [width, height] = option("size", "390x844").split("x").map(Number);
  const [from, every, count, columns, scale, ratio] = [["from", 0], ["every", 1 / 12], ["count", 16], ["columns", 8], ["scale", 0.5], ["ratio", 1]].map(([name, fallback]) => Number(option(name, fallback)));
  const folder = option("single", null) ?? mkdtempSync(join(os.tmpdir(), "strip-"));
  mkdirSync(folder, { recursive: true });
  mkdirSync(dirname(out), { recursive: true });
  const query = { clock: "manual", play: option("play", "open:1") };
  for (const name of ["keyboard", "calm", "dock"]) if (has(name)) query[name] = "1";
  for (const name of ["cards", "top", "bottom", "left", "right"]) if (has(name)) query[name] = option(name);
  const { browser, page, trouble } = await openLab({ width, height, ratio, query, code });
  try {
    const beat = option("until", null);
    if (beat) await page.evaluate(async (wanted) => { for (let i = 0; i < 1200 && !(window.__stage.stage.probe().beats ?? []).some((told) => told.beat === wanted); i++) await window.__stage.advance(1000 / 60); }, beat);
    if (from > 0) await page.evaluate((ms) => window.__stage.advance(ms), from * 1000);
    const facts = [];
    for (let i = 0; i < count; i++) {
      if (i > 0) await page.evaluate((ms) => window.__stage.advance(ms), every * 1000);
      facts.push(await page.evaluate(() => { const { rate, now } = window.__stage.facts(); return [now.toFixed(2), rate.toFixed(2)]; }));
      await page.screenshot({ path: join(folder, `${String(i).padStart(3, "0")}.png`) });
    }
    execFileSync(FFMPEG, ["-v", "error", "-y", "-framerate", "1", "-i", join(folder, "%03d.png"), "-vf", `scale=iw*${scale}:-2:flags=lanczos,tile=${columns}x${Math.ceil(count / columns)}:padding=4:color=white`, "-frames:v", "1", out]);
    process.stdout.write(`${out}\n  time@rate ${facts.map(([now, rate]) => (rate === "1.00" ? now : `${now}@${rate}`)).join(" ")}\n  ${trouble().join("\n  ") || "no trouble"}\n`);
  } finally {
    await browser.close();
    if (!has("single")) rmSync(folder, { recursive: true, force: true });
  }
}
