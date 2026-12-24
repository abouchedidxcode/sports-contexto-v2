/** Pass all seven players on the real page and look at the end, the menu, the help and the stats. finale.mjs <out> [phone|desktop] [url] */
import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/package.json");
const { chromium } = require("@playwright/test");
const [out, size = "phone", base = "http://localhost:3320/collage"] = process.argv.slice(2);
const id = (name) => `[data-testid="${name}"]`;
const phone = size === "phone";
const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const trouble = [];
page.on("pageerror", (error) => trouble.push(`page: ${error.message}`));
page.on("console", (message) => { if (message.type() === "error") trouble.push(`console: ${message.text().slice(0, 300)}`); });
let shot = 0;
const still = async (name) => { await page.screenshot({ path: `${out}/${size}-${String(++shot).padStart(2, "0")}-${name}.png` }); };
await page.goto(base, { waitUntil: "networkidle" });
await page.waitForTimeout(2500);
const ids = async () => page.evaluate(() => [...document.querySelectorAll("[data-testid]")].filter((node) => node.getClientRects().length > 0).map((node) => node.getAttribute("data-testid")));
console.log("cover", (await ids()).join(" "));
await still("howto-1");
await page.click(id("cg-howto-next")); await page.waitForTimeout(700); await still("howto-2");
await page.click(id("cg-howto-next")); await page.waitForTimeout(700); await still("howto-3");
await page.keyboard.press("Escape"); await page.waitForTimeout(700);
console.log("closed with Escape:", await page.evaluate(() => [...document.querySelectorAll("dialog")].every((node) => !node.open)));
await page.click(id("cg-menu")); await page.waitForTimeout(900); await still("menu");
if (await page.locator(id("cg-stats")).count()) { await page.click(id("cg-stats")); await page.waitForTimeout(900); await still("stats"); }
await page.keyboard.press("Escape"); await page.waitForTimeout(500); await page.keyboard.press("Escape"); await page.waitForTimeout(500);
await page.click(id("cg-play-random"));
for (let round = 1; round <= 7; round += 1) {
  await page.waitForSelector(id("cg-pass"), { timeout: 30000 });
  await page.waitForTimeout(500);
  if (round === 1) { await page.waitForTimeout(1500); }
  await page.click(id("cg-pass")); 
  if (round === 1) { await page.waitForTimeout(500); await still("ask"); }
  await page.click(id("cg-pass-yes"));
  await page.waitForSelector(id("cg-next"), { timeout: 30000 });
  await page.waitForTimeout(700);
  if (round === 7) await still("last-card");
  await page.click(id("cg-next"));
}
await page.waitForTimeout(1200); await still("final-early");
await page.waitForTimeout(4500); await still("final");
console.log("final", (await ids()).join(" "));
const full = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 900));
console.log(full);
process.stdout.write(trouble.length ? `TROUBLE\n${[...new Set(trouble)].join("\n")}\n` : "no page errors\n");
await browser.close();
