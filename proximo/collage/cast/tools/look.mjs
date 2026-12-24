#!/usr/bin/env node
/**
 * Pictures and strips of the cast lab. Run through the queue:
 *   node collage/qa/slot.mjs -- node collage/cast/tools/look.mjs <out folder> <name> "<query>" [--size 390x844] [--ratio 2] [--wait 600] [--strip 0,83,166] [--do "js"]
 * With --strip the clock is stepped by hand, so the frames are exact. Several looks in one job: separate them with "---".
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const jobs = process.argv.slice(2).join("\u0000").split("\u0000---\u0000").map((job) => job.split("\u0000"));
const base = process.env.COLLAGE_ORIGIN ?? "http://localhost:3310";
const browser = await chromium.launch({ headless: true, args: ["--headless=new", "--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
let failed = false;
try {
  for (const [out, name, query, ...rest] of jobs) {
    const option = (flag, fallback) => { const at = rest.indexOf(`--${flag}`); return at < 0 ? fallback : rest[at + 1]; };
    const [width, height] = option("size", "390x844").split("x").map(Number);
    const strip = option("strip", "");
    mkdirSync(out, { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(option("ratio", "2")) });
    const trouble = new Map();
    const note = (text) => trouble.set(text, (trouble.get(text) ?? 0) + 1);
    page.on("pageerror", (error) => note(`page: ${error.message}`));
    page.on("console", (message) => { if (["error", "warning"].includes(message.type())) note(`${message.type()}: ${message.text()}`); });
    /* A face index made by hand, for as long as the real one is being built. */
    const faces = process.env.COLLAGE_TEST_FACES;
    if (faces) await page.route("**/collage/faces/faces.json", (route) => route.fulfill({ path: faces, contentType: "application/json" }));
    const path = option("path", "/collage/lab/cast");
    /* An error tells where it came from. */
    await page.addInitScript(() => { const tell = console.error; console.error = (...words) => tell(...words, String(new Error().stack).split("\n").slice(2, 12).map((line) => line.trim().replace(/\(?https?:.*\/(.*)\)?$/, "$1")).join(" < ")); });
    await page.goto(`${base}${path}?bare=1&${query}${strip ? "&clock=manual" : ""}`, { waitUntil: "load" });
    await page.waitForFunction(() => document.body.dataset.ready === "1", null, { timeout: 45_000 }).catch(() => note("never ready"));
    if (strip) await page.evaluate((ms) => window.__stage.advance(ms), Number(option("wait", "600"))); else await page.waitForTimeout(Number(option("wait", "600")));
    const script = option("do", "");
    if (script) { const told = await page.evaluate(script); if (told !== undefined && told !== null) process.stdout.write(`${name}: ${JSON.stringify(told)}\n`); }
    let last = 0;
    for (const at of strip ? strip.split(",").map(Number) : [0]) {
      if (at > last) await page.evaluate((ms) => window.__stage.advance(ms), at - last);
      last = Math.max(last, at);
      await page.screenshot({ path: join(out, strip ? `${name}-${String(at).padStart(5, "0")}.png` : `${name}.png`) });
    }
    const facts = await page.evaluate(() => { const { drawCalls, triangles, textures, programs, fps, worstFrameMs, troubles } = window.__stage?.facts() ?? {}; return { drawCalls, triangles, textures, programs, fps, worstFrameMs, troubles }; });
    process.stdout.write(`${name}: ${JSON.stringify(facts)}\n`);
    for (const [text, count] of trouble) { failed = true; process.stdout.write(`${name}: ${count}x ${text.slice(0, 1400)}\n`); }
    await page.close();
  }
} finally { await browser.close(); }
process.exitCode = failed ? 1 : 0;
