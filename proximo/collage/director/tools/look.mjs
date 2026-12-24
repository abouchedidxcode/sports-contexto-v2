#!/usr/bin/env node
/**
 * One look at a page: node collage/director/tools/look.mjs <path> <out folder> [--size 390x844] [--wait 1500] [--eval "js"] [--stills 0,500,1000]
 * Run it through the queue: node collage/qa/slot.mjs -- node collage/director/tools/look.mjs ...
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [path, out, ...rest] = process.argv.slice(2);
const option = (name, fallback) => { const at = rest.indexOf(`--${name}`); return at < 0 ? fallback : rest[at + 1]; };
const [width, height] = option("size", "390x844").split("x").map(Number);
const phone = width < 900;
const base = process.env.COLLAGE_ORIGIN ?? "http://localhost:3310";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: phone, isMobile: phone });
const trouble = [];
page.on("pageerror", (error) => trouble.push(`page: ${error.message}`));
page.on("console", (message) => { if (["error", "warning"].includes(message.type())) trouble.push(`${message.type()}: ${message.text()}`); });
await page.addInitScript(() => localStorage.setItem("proximo:v3:seen-howto", "true"));
await page.goto(base + path, { waitUntil: "load" });
await page.waitForFunction(() => window.__stage, null, { timeout: 30_000 });
await page.waitForTimeout(Number(option("wait", "1500")));
const script = option("eval", "");
if (script) process.stdout.write(`${JSON.stringify(await page.evaluate(script))}\n`);
let last = 0;
for (const at of option("stills", "0").split(",").map(Number)) {
  await page.waitForTimeout(at - last);
  last = at;
  await page.screenshot({ path: join(out, `${option("name", "look")}-${width}-${String(at).padStart(5, "0")}.png`) });
}
process.stdout.write(`${JSON.stringify(await page.evaluate(() => window.__stage.facts()), null, 1)}\n`);
process.stdout.write(trouble.length ? `TROUBLE\n${[...new Set(trouble)].join("\n")}\n` : "no trouble\n");
await browser.close();
