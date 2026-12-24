#!/usr/bin/env node
/**
 * Looks at the crowd in the real arenas with the stage clock in hand, so the same frames come out every time. Needs no dev server.
 *
 *   node collage/qa/slot.mjs -- node collage/crowd/tools/shoot.mjs <out.png> [--rounds 4] [--size 390x844] [--settle 5000]
 *        [--do "js"] [--after 0] [--every 83.34] [--count 1] [--clip x,y,w,h] [--columns 6] [--scale 1] [--lab world|crowd] [--query "&view=close"] [-- out2.png ...]
 *
 * `--do` runs once when the arena stands, `--after` milliseconds later the first of `--count` frames is taken. Clip is in page pixels, scale in device pixels.
 */
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { openLab } from "./alone.mjs";

const jobs = [[]];
for (const word of process.argv.slice(2)) { if (word === "--") jobs.push([]); else jobs.at(-1).push(word); }
const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  for (const [out, ...rest] of jobs) {
    const option = (name, fallback) => { const at = rest.indexOf(`--${name}`); return at < 0 ? fallback : rest[at + 1]; };
    const [width, height] = option("size", "390x844").split("x").map(Number);
    const [settle, after, every, count, columns, scale] = [["settle", 5000], ["after", 0], ["every", 1000 / 12], ["count", 1], ["columns", 6], ["scale", 1]].map(([name, fallback]) => Number(option(name, fallback)));
    const clip = option("clip", null)?.split(",").map(Number);
    const phone = width < 900;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: phone, isMobile: phone });
    const trouble = new Set();
    page.on("pageerror", (error) => trouble.add(error.message.slice(0, 600)));
    page.on("console", (message) => { if (message.type() === "error") trouble.add(message.text().slice(0, 600)); });
    const shots = [];
    let facts = {};
    for (const round of option("rounds", "4").split(",")) {
      await openLab(page, option("lab", "world"), `clock=manual&bare=1&round=${round}${option("query", "")}`);
      await page.waitForFunction(() => window.__stage, null, { timeout: 40_000 });
      await page.addStyleTag({ content: "[data-lab-buttons], nav { display: none !important }" });
      for (let gone = 0; gone < settle; gone += 500) { await page.evaluate(() => window.__stage.advance(500)); await page.waitForTimeout(60); }
      const wish = option("do", null);
      if (wish) await page.evaluate(wish);
      if (after > 0) await page.evaluate((ms) => window.__stage.advance(ms), after);
      for (let i = 0; i < count; i++) {
        if (i > 0) await page.evaluate((ms) => window.__stage.advance(ms), every);
        shots.push(await page.screenshot(clip ? { clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3] } } : {}));
      }
      facts = await page.evaluate(() => { const { drawCalls, triangles, textures, programs } = window.__stage.facts(); return { drawCalls, triangles, textures, programs }; });
    }
    const first = await sharp(shots[0]).metadata();
    const [wide, high] = [Math.round(first.width * scale), Math.round(first.height * scale)];
    const across = Math.min(columns, shots.length);
    const tiles = await Promise.all(shots.map(async (shot, i) => ({ input: await sharp(shot).resize(wide, high, { kernel: "lanczos3" }).toBuffer(), left: (i % across) * (wide + 4), top: Math.floor(i / across) * (high + 4) })));
    mkdirSync(dirname(out), { recursive: true });
    await sharp({ create: { width: across * (wide + 4) - 4, height: Math.ceil(shots.length / across) * (high + 4) - 4, channels: 3, background: "#ffffff" } }).composite(tiles).png().toFile(out);
    process.stdout.write(`${out}  ${JSON.stringify(facts)}\n  ${[...trouble].join("\n  ") || "no trouble"}\n`);
    await page.close();
  }
} finally {
  await browser.close();
}
