/** A hidden, silent browser on the real page, with the few moves the checks of the interface need. Names are from the example set and never an answer here. */
import { chromium } from "@playwright/test";

export const URL_OF_GAME = process.env.COLLAGE_URL ?? "http://localhost:3310/collage";
export const id = (name) => `[data-testid="${name}"]`;
export const PHONE = { name: "phone", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
/** What an iPhone shows between Safari's bars, with the keyboard it opens. */
export const IPHONE = { name: "iphone", viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, keyboard: 264 };
export const DESKTOP = { name: "desktop", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };

/**
 * A keyboard like an iPhone's: it slides over the page without changing it, and the page hears of it only from the visual viewport.
 * It opens with the cursor in a field and closes when the field lets go. Runs inside the page, before its own scripts.
 */
const pretendKeyboard = (height) => {
  const SLIDE_MS = 250;
  const seen = new EventTarget();
  let covered = 0;
  let turn = 0;
  const read = { height: () => window.innerHeight - covered, width: () => window.innerWidth, offsetTop: () => 0, offsetLeft: () => 0, pageTop: () => 0, pageLeft: () => 0, scale: () => 1 };
  for (const [name, get] of Object.entries(read)) Object.defineProperty(seen, name, { get });
  Object.defineProperty(window, "visualViewport", { configurable: true, get: () => seen });
  const keys = document.createElement("div");
  keys.style.cssText = "position:fixed;left:0;right:0;bottom:0;height:0;z-index:2147483647;pointer-events:none;background:#d1d4db;border-top:1px solid #a9adb5;font:600 15px sans-serif;color:#5b606b;overflow:hidden;text-align:center;padding-top:20px;box-sizing:border-box";
  keys.textContent = "keyboard";
  const slide = (to) => {
    const mine = ++turn;
    const from = covered;
    const since = performance.now();
    const step = () => {
      if (mine !== turn) return;
      const share = Math.min(1, (performance.now() - since) / SLIDE_MS);
      const at = from + (to - from) * (1 - (1 - share) ** 3);
      if (!keys.isConnected) document.documentElement.append(keys);
      keys.style.height = `${at}px`;
      keys.style.display = at < 1 ? "none" : "block";
      if (share < 1) { requestAnimationFrame(step); return; }
      covered = to;
      seen.dispatchEvent(new Event("resize"));
    };
    step();
  };
  const isField = (target) => target instanceof HTMLInputElement;
  addEventListener("focusin", (event) => { if (isField(event.target)) slide(height); });
  addEventListener("focusout", (event) => { if (isField(event.target) && !isField(event.relatedTarget)) slide(0); });
};

/** Opens the game on its cover. `keyboard`: height of a pretended touch keyboard. `firstVisit`: the help page opens by itself. `trouble` collects everything the page complains about. */
export async function open({ name, keyboard, firstVisit = false, ...device }) {
  const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage(device);
  const trouble = new Set();
  page.on("pageerror", (error) => trouble.add(`page: ${(error.stack ?? error.message).split("\n").slice(0, 5).join(" <- ")}`));
  page.on("console", (message) => { if (message.type() === "error") trouble.add(`console: ${message.text()}`); });
  if (!firstVisit) await page.addInitScript(() => localStorage.setItem("proximo:v3:seen-howto", "true"));
  if (keyboard) await page.addInitScript(pretendKeyboard, keyboard);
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
