/** A hidden, silent browser on the real page, with the few moves the checks of the interface need. Names are from the example set and never an answer here. */
import { chromium } from "@playwright/test";

export const URL_OF_GAME = process.env.COLLAGE_URL ?? "http://localhost:3310/collage";
export const id = (name) => `[data-testid="${name}"]`;
export const PHONE = { name: "phone", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
export const DESKTOP = { name: "desktop", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };

/** Opens the game on its cover. `trouble` collects everything the page complains about. */
export async function open({ name, ...device }) {
  const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage(device);
  const trouble = new Set();
  page.on("pageerror", (error) => trouble.add(`page: ${(error.stack ?? error.message).split("\n").slice(0, 5).join(" <- ")}`));
  page.on("console", (message) => { if (message.type() === "error") trouble.add(`console: ${message.text()}`); });
  await page.addInitScript(() => localStorage.setItem("proximo:v3:seen-howto", "true"));
  await page.goto(URL_OF_GAME, { waitUntil: "load" });
  await page.waitForSelector(id("cg-title"));
  return { name, browser, page, trouble, touch: Boolean(device.hasTouch) };
}

/** The court is open and may be played on. */
export async function ready(page) {
  await page.waitForSelector(id("cg-round"), { timeout: 30_000 });
  await page.waitForFunction(() => window.__collage && !window.__collage.entering(), null, { timeout: 30_000 });
}

/** Types like a person, into whatever has the focus, and picks the first name. */
export async function guess(page, name) {
  await page.keyboard.type(name, { delay: 12 });
  await page.locator(id("cg-suggestion")).first().click();
}
