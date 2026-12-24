/** Stills of the real page: cover, a round with guesses, the found card. stills.mjs <out folder> [phone|desktop] [url] */
import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/package.json");
const { chromium } = require("@playwright/test");
const [out, size = "phone", base = "http://localhost:3310/collage"] = process.argv.slice(2);
const id = (name) => `[data-testid="${name}"]`;
const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const phone = size === "phone";
const page = await browser.newPage(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const trouble = [];
page.on("pageerror", (error) => trouble.push(`page: ${error.message}`));
page.on("console", (message) => { if (message.type() === "error") trouble.push(`console: ${message.text().slice(0, 300)}`); });
await page.addInitScript(() => localStorage.setItem("proximo:v3:seen-howto", "true"));
let shot = 0;
const still = async (name) => { await page.screenshot({ path: `${out}/${size}-${++shot}-${name}.png` }); };
await page.goto(base, { waitUntil: "networkidle" });
await page.waitForTimeout(2500); await still("cover");
await page.click(id("cg-play-random"));
await page.waitForSelector(id("cg-round"), { timeout: 20000 });
await page.waitForTimeout(3500); await still("open");
for (const name of ["Larry Bird", "Kobe Bryant", "Magic Johnson", "Dirk Nowitzki", "Dennis Rodman"]) {
  if (!(await page.locator(id("cg-input")).count())) break;
  await page.fill(id("cg-input"), name);
  await page.locator(id("cg-suggestion")).first().click({ timeout: 8000 });
  await page.waitForTimeout(1800);
}
await page.waitForTimeout(1500); await still("guesses");
if (await page.locator(id("cg-pass")).count()) { await page.click(id("cg-pass")); await page.click(id("cg-pass-yes")); }
await page.waitForTimeout(1200); await still("reveal");
await page.waitForSelector(id("cg-next"), { timeout: 20000 });
await page.waitForTimeout(2500); await still("found");
await page.click(id("cg-next")); await page.waitForTimeout(700); await still("turning");
await page.waitForTimeout(3500); await still("round2");
process.stdout.write(trouble.length ? `TROUBLE\n${[...new Set(trouble)].join("\n")}\n` : "no page errors\n");
await browser.close();
