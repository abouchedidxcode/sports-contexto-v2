#!/usr/bin/env node
/**
 * Pictures of the specimen sheet, headless and silent. Run it through the queue:
 *   node collage/qa/slot.mjs -- node collage/tools/draw/look.mjs <out folder> [--show edges,tape] [--palette cover] [--width 1240] [--scale 2] [--name x] [--wait 0]
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [out, ...rest] = process.argv.slice(2);
const option = (name, fallback) => { const at = rest.indexOf(`--${name}`); return at < 0 ? fallback : rest[at + 1]; };
const base = process.env.COLLAGE_ORIGIN ?? "http://localhost:3310";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: Number(option("width", "1240")), height: 900 }, deviceScaleFactor: Number(option("scale", "2")) });
const trouble = new Set();
page.on("pageerror", (error) => trouble.add(`page: ${error.message}`));
page.on("console", (message) => { if (["error", "warning"].includes(message.type())) trouble.add(`${message.type()}: ${message.text()}`); });
for (const palette of option("palette", "cover").split(",")) {
  await page.goto(`${base}/collage/lab/draw?show=${option("show", "")}&palette=${palette}`, { waitUntil: "load", timeout: 90_000 });
  await page.waitForFunction(() => window.__drawBusy === 0, null, { timeout: 60_000 }).catch(() => trouble.add("sheets never finished"));
  await page.waitForTimeout(Number(option("wait", "150")));
  for (const sheet of await page.locator("[data-sheet]").all()) {
    const name = await sheet.getAttribute("data-sheet");
    await sheet.screenshot({ path: join(out, `${option("name", "") ? `${option("name", "")}-` : ""}${name}${palette === "cover" ? "" : `-${palette}`}.png`) });
  }
}
process.stdout.write(trouble.size ? `TROUBLE\n${[...trouble].join("\n")}\n` : "no trouble\n");
await browser.close();
