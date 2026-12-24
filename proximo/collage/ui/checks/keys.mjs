/**
 * The keyboard gives and takes like in the current game: letters typed right after the help page are kept, Enter after Escape still guesses, arrows stop at both ends,
 * and a page on its way out never holds the game up. node collage/qa/slot.mjs -- node collage/ui/checks/keys.mjs
 */
import { DESKTOP, id, open, ready } from "./player.mjs";

const faults = [];
const expect = (what, seen, wanted) => { if (JSON.stringify(seen) !== JSON.stringify(wanted)) faults.push(`${what}: ${JSON.stringify(seen)} instead of ${JSON.stringify(wanted)}`); };
const { browser, page, trouble } = await open({ ...DESKTOP, firstVisit: true });
await page.waitForSelector(id("cg-howto"));
expect("the help page is read first", await page.evaluate(() => document.activeElement?.tagName), "H2");
for (let i = 0; i < 3; i++) { await page.click(id("cg-howto-next")); await page.waitForTimeout(i < 2 ? 320 : 0); }
await page.waitForSelector(id("cg-input"));
await page.keyboard.type("larry bird", { delay: 8 });
expect("typed at once after the help page", await page.inputValue(id("cg-input")), "larry bird");
await ready(page);
const active = () => page.evaluate(() => [...document.querySelectorAll('[data-testid="cg-suggestion"]')].findIndex((row) => row.getAttribute("aria-selected") === "true"));
await page.fill(id("cg-input"), "john");
await page.waitForTimeout(100);
await page.keyboard.press("ArrowDown");
expect("arrow down on the lowest name", await active(), 0);
for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowUp");
expect("arrow up past the highest name", await active(), await page.locator(id("cg-suggestion")).count() - 1);
await page.fill(id("cg-input"), "larry bird");
await page.waitForTimeout(100);
await page.keyboard.press("Escape");
expect("escape closes the names", await page.locator(id("cg-suggestion")).count(), 0);
await page.keyboard.press("Enter");
await page.waitForFunction(() => window.__collage.guesses().length === 1, null, { timeout: 8000 }).catch(() => faults.push("enter after escape: nobody was guessed"));
await page.click(id("cg-menu"));
await page.waitForTimeout(500);
const before = await page.evaluate(() => document.querySelector('[data-testid="cg-clock"]').textContent);
await page.waitForTimeout(2300);
expect("the clock waits while the menu is open", await page.evaluate(() => document.querySelector('[data-testid="cg-clock"]').textContent), before);
await page.keyboard.press("Escape");
await page.waitForTimeout(400);
expect("nothing stays open", await page.locator(".cg-sheet:visible").count(), 0);
await browser.close();
faults.push(...trouble);
process.stdout.write(faults.length ? `${faults.join("\n")}\n` : "the keys do what they do today\n");
process.exit(faults.length ? 1 : 0);
