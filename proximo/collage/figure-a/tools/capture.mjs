/** Saves lab sheets. Usage: node collage/qa/slot.mjs -- node collage/figure-a/tools/capture.mjs <out folder> <sheet[?extra=1]> [more sheets] */
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [out, ...sheets] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--headless=new", "--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
page.on("console", (message) => { if (message.type() === "error" || message.type() === "warning") process.stderr.write(`${message.type()}: ${message.text().slice(0, 1800)}\n`); });
page.on("pageerror", (error) => process.stderr.write(`page: ${error.message}\n`));
let bad = 0;
for (const sheet of sheets) {
  const [name, extra = ""] = sheet.split("?");
  await page.goto(`${process.env.COLLAGE_LAB ?? "http://localhost:3310/collage/lab/figure-a"}?sheet=${name}&${extra}`, { waitUntil: "domcontentloaded" });
  try { await page.waitForFunction(() => window.__figureA?.ready === true, null, { timeout: Number(process.env.WAIT ?? 25_000) }); } catch { process.stderr.write(`${name}: never got ready\n`); bad++; continue; }
  const { error, png, facts } = await page.evaluate(() => ({ error: window.__figureA.error, png: window.__figureA.png(), facts: window.__figureA.facts ?? null }));
  if (error) { process.stderr.write(`${name}: ${error}\n`); bad++; }
  const file = join(out, `${name}${extra ? `-${extra.replace(/[^a-z0-9.-]+/gi, "_")}` : ""}.png`);
  writeFileSync(file, Buffer.from(png.split(",")[1], "base64"));
  if (facts) writeFileSync(file.replace(/\.png$/, ".json"), JSON.stringify(facts, null, 1));
  process.stdout.write(`${file}\n`);
}
await browser.close();
process.exit(bad ? 1 : 0);
