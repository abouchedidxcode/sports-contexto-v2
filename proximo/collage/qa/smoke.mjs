/** Plays one random chain through the real cover: guesses, a hint, passes, page turns and the final score. Prints what happened. The names are in the example set and never an answer there. */
import { chromium } from "@playwright/test";

const base = process.env.COLLAGE_URL ?? "http://localhost:3310/collage";
const id = (name) => `[data-testid="${name}"]`;
const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const trouble = [];
page.on("pageerror", (error) => trouble.push(`page: ${error.message}`));
page.on("console", (message) => { if (message.type() === "error") trouble.push(`console: ${message.text()}`); });
await page.addInitScript(() => localStorage.setItem("proximo:v3:seen-howto", "true"));
await page.goto(base, { waitUntil: "networkidle" });
await page.click(id("cg-play-random"));
const guess = async (name) => { await page.fill(id("cg-input"), name); await page.locator(id("cg-suggestion")).first().click(); };
for (let round = 1; round <= 7; round++) {
  await page.waitForSelector(id("cg-round"), { timeout: 20_000 });
  if (round === 1) {
    for (const name of ["Larry Bird", "Kobe Bryant", "Magic Johnson"]) await guess(name);
    await page.waitForFunction(() => window.__collage.guesses().length >= 3 || window.__collage.screen() !== "round", null, { timeout: 20_000 });
    process.stdout.write(`guesses ${JSON.stringify(await page.evaluate(() => window.__collage.guesses()))}\n`);
    const before = await page.locator(id("cg-hint-card")).count();
    await page.click(id("cg-hint"));
    await page.waitForFunction((count) => document.querySelectorAll('[data-testid="cg-hint-card"]').length > count, before, { timeout: 10_000 });
    process.stdout.write(`hints ${before} -> ${await page.locator(id("cg-hint-card")).count()}\n`);
  }
  if (await page.locator(id("cg-pass")).count()) { await page.click(id("cg-pass")); await page.click(id("cg-pass-yes")); }
  await page.waitForSelector(id("cg-next"), { timeout: 20_000 });
  process.stdout.write(`round ${round}: ${await page.locator(id("cg-found-name")).first().innerText()}\n`);
  await page.click(id("cg-next"));
}
await page.waitForSelector(id("cg-final"), { timeout: 20_000 });
process.stdout.write(`final ${await page.locator(id("cg-final-score")).first().innerText()}\n`);
process.stdout.write(trouble.length ? `TROUBLE\n${[...new Set(trouble)].join("\n")}\n` : "no page errors\n");
await browser.close();
process.exit(trouble.length ? 1 : 0);
