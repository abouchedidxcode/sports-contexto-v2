/** Saves strips of moves as pictures: node collage/qa/slot.mjs -- node collage/moves/tools/strips.mjs <folder> <job.json or inline JSON list>. Each job is the options of `window.__moves.strip` plus `file`. */
import { chromium } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [folder, list] = process.argv.slice(2);
const jobs = JSON.parse(existsSync(list) ? readFileSync(list, "utf8") : list);
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--headless=new", "--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1400 } });
page.on("pageerror", (error) => process.stdout.write(`page: ${error.message}\n`));
page.on("console", (message) => { if (message.type() === "error" || message.type() === "warning") process.stdout.write(`${message.type()}: ${message.text().slice(0, 400)}\n`); });
await page.goto(process.env.MOVES_URL ?? "http://localhost:3310/collage/lab/moves?bare=1", { waitUntil: "load" });
await page.waitForFunction(() => window.__moves?.ready, null, { timeout: 60_000 });
for (const { file, ...options } of jobs) {
  const size = await page.evaluate((ask) => window.__moves.strip(ask), options);
  await page.setViewportSize({ width: Math.max(320, Math.ceil(size.width)), height: Math.max(200, Math.ceil(size.height)) });
  await page.evaluate((ask) => window.__moves.strip(ask), options);
  await page.screenshot({ path: join(folder, `${file}.png`), clip: { x: 0, y: 0, width: size.width, height: size.height } });
  process.stdout.write(`${file} ${size.width}x${size.height}\n`);
}
await browser.close();
