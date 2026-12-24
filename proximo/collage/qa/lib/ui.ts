import type { Page } from "@playwright/test";
import type { TestId } from "../../contract";

export const at = (id: TestId | string): string => `[data-testid="${id}"]`;

export interface Spot { x: number; y: number; width: number; height: number }

/** Where an element is and what a finger would really touch there. */
interface Reach { box: Spot | null; blockedBy: string | null; disabled: boolean }

const reach = (page: Page, selector: string, text: string | null): Promise<Reach> => page.evaluate(({ selector: query, text: wanted }) => {
  const flat = (words: string): string => words.replace(/\s+/g, "").toLowerCase();
  const shown = [...document.querySelectorAll<HTMLElement>(query)].filter((node) => (!wanted || flat(`${node.textContent ?? ""}|${node.getAttribute("aria-label") ?? ""}`).includes(flat(wanted))) && node.getClientRects().length > 0);
  const node = shown.find((item) => { const { left, top, right, bottom } = item.getBoundingClientRect(); return right > 0 && bottom > 0 && left < innerWidth && top < innerHeight; }) ?? shown[0];
  if (!node) return { box: null, blockedBy: null, disabled: false };
  let box = node.getBoundingClientRect();
  const middle = (): { x: number; y: number } => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
  if (middle().x < 0 || middle().y < 0 || middle().x > innerWidth || middle().y > innerHeight) { node.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }); box = node.getBoundingClientRect(); }
  const top = document.elementFromPoint(middle().x, middle().y);
  const label = top?.closest("label");
  const mine = top !== null && (node.contains(top) || (label instanceof HTMLLabelElement && label.control === node));
  const name = (item: Element): string => `<${item.tagName.toLowerCase()}${item.getAttribute("data-testid") ? ` ${item.getAttribute("data-testid")}` : ""}${typeof item.className === "string" && item.className ? ` class="${item.className.slice(0, 60)}"` : ""}>`;
  const disabled = (node instanceof HTMLButtonElement || node instanceof HTMLInputElement) && node.disabled;
  return { box: { x: box.left, y: box.top, width: box.width, height: box.height }, blockedBy: mine ? null : top ? name(top) : "the edge of the window", disabled };
}, { selector, text });

export interface PressOptions {
  /** Only an element with these words. */
  text?: string;
  timeout?: number;
}

/**
 * A finger or a mouse, not a script: waits until the element can be seen and is on top where it is touched, then sends a real press there. It never
 * waits for things to stop moving, because a player does not either.
 */
export const press = (page: Page, id: TestId | string, touch: boolean, options: PressOptions = {}): Promise<number> => pressAt(page, at(id), touch, options);

/** The same for things without a test id. */
export async function pressAt(page: Page, selector: string, touch: boolean, { text, timeout = 15_000 }: PressOptions = {}): Promise<number> {
  const until = Date.now() + timeout;
  let last: Reach = { box: null, blockedBy: null, disabled: false };
  while (Date.now() < until) {
    last = await reach(page, selector, text ?? null);
    if (last.box && last.blockedBy === null && !last.disabled) {
      const x = last.box.x + last.box.width / 2;
      const y = last.box.y + last.box.height / 2;
      const sent = Date.now();
      if (touch) await page.touchscreen.tap(x, y);
      else { await page.mouse.move(x, y, { steps: 4 }); await page.mouse.down(); await page.mouse.up(); }
      return sent;
    }
    await page.waitForTimeout(30);
  }
  const why = !last.box ? "is not on screen" : last.disabled ? "is switched off" : `is covered by ${last.blockedBy}`;
  throw new Error(`${selector.replace(/^\[data-testid="(.+)"\]$/, "$1")}${text ? ` "${text}"` : ""} cannot be pressed: it ${why} after ${timeout / 1000} s`);
}

export const visible = (page: Page, id: TestId | string): Promise<boolean> => page.evaluate((selector) => [...document.querySelectorAll<HTMLElement>(selector)].some((node) => node.getClientRects().length > 0 && getComputedStyle(node).visibility !== "hidden"), at(id));

export async function appears(page: Page, id: TestId | string, timeout = 20_000): Promise<void> {
  await page.locator(at(id)).filter({ visible: true }).first().waitFor({ state: "visible", timeout });
}

/** Letters at a person's pace. Phones get every letter as key and text, like the keyboards of both kinds of phone. */
export async function type(page: Page, text: string, msPerLetter = 85): Promise<void> {
  for (const letter of text) {
    await page.keyboard.press(letter === " " ? "Space" : letter).catch(() => page.keyboard.insertText(letter));
    if (msPerLetter > 0) await page.waitForTimeout(msPerLetter * (0.75 + Math.random() * 0.5));
  }
}
