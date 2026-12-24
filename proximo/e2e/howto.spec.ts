import type { Browser, Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { openMenu } from "./lineup-helpers";

const SEEN_KEY = "proximo:v3:seen-howto";
const MODES = [{ name: "default layout", query: "" }, { name: "compact (?kb=custom)", query: "?kb=custom" }] as const;
const SIZES = [{ width: 390, height: 760 }, { width: 360, height: 640 }, { width: 320, height: 568 }] as const;
const TITLES = ["Guess the mystery players", "Use the clues", "Score and share"];

const SHOTS = process.env["KB_SHOT_DIR"];
const dialogOf = (page: Page): Locator => page.getByRole("dialog", { name: "How to play" });
const heading = (page: Page): Locator => dialogOf(page).getByRole("heading", { level: 2 });
const nextButton = (page: Page): Locator => dialogOf(page).getByRole("button", { name: "Next", exact: true });

async function installShiftObserver(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const holder = window as unknown as { __cls: number; __shifts: string[] };
    holder.__cls = 0;
    holder.__shifts = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean; sources?: { node: Node | null }[] }[]) {
        if (entry.hadRecentInput) continue;
        holder.__cls += entry.value;
        holder.__shifts.push(`${entry.value.toFixed(4)} ${(entry.sources ?? []).map((source) => (source.node instanceof Element ? `${source.node.tagName}.${String(source.node.className).slice(0, 40)}` : "?")).join(",")}`);
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
}
const shifts = (page: Page): Promise<{ total: number; list: string[] }> => page.evaluate(() => {
  const holder = window as unknown as { __cls: number; __shifts: string[] };
  return { total: holder.__cls, list: holder.__shifts };
});
/** Warms the HTTP cache from a separate browser context so the measured page still sees a first run. */
const warm = async (browser: Browser, baseURL: string | undefined, query: string): Promise<void> => {
  const context = await browser.newContext({ baseURL });
  const other = await context.newPage();
  await other.goto(`/${query}`);
  await other.waitForLoadState("networkidle");
  await context.close();
};

/** Fires a one-finger horizontal swipe on the slide area. */
async function swipe(page: Page, from: number, to: number): Promise<void> {
  await page.evaluate(([startX, endX]) => {
    const target = document.querySelector(".howto-slides") as HTMLElement;
    const touch = (x: number): Touch => new Touch({ identifier: 1, target, clientX: x, clientY: 300 });
    const fire = (type: string, x: number): void => { target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === "touchend" ? [] : [touch(x)], changedTouches: [touch(x)] })); };
    fire("touchstart", startX as number);
    fire("touchend", endX as number);
  }, [from, to]);
}

for (const mode of MODES) {
  test.describe(`How to play, three slides: ${mode.name}`, () => {
    test("opens on the first run with three dots, remembers it was seen, and stays closed after a reload", async ({ page }) => {
      await page.goto(`/${mode.query}`);
      const dialog = dialogOf(page);
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute("aria-modal", "true");
      expect(await dialog.evaluate((el) => el.getAttribute("role"))).toBe("dialog");
      await expect(dialog.getByRole("group", { name: "Slides" }).getByRole("button")).toHaveCount(3);
      await expect(heading(page)).toHaveText(TITLES[0]!);
      expect(await page.evaluate((key) => window.localStorage.getItem(key), SEEN_KEY)).toBe("true");
      await dialog.getByRole("button", { name: "Skip" }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.reload();
      await expect(page.getByRole("button", { name: "Play Connected 7" })).toBeEnabled();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    test("Next, Back, the dots and arrow keys move between slides; the last slide offers Play", async ({ page }) => {
      await page.goto(`/${mode.query}`);
      const dialog = dialogOf(page);
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Back" })).toHaveCount(0);
      await nextButton(page).click();
      await expect(heading(page)).toHaveText(TITLES[1]!);
      await dialog.getByRole("button", { name: "Back" }).click();
      await expect(heading(page)).toHaveText(TITLES[0]!);
      await dialog.getByRole("button", { name: /Go to slide 3/ }).click();
      await expect(heading(page)).toHaveText(TITLES[2]!);
      await expect(nextButton(page)).toHaveCount(0);
      await expect(dialog.getByRole("button", { name: "Play", exact: true })).toBeVisible();
      await page.keyboard.press("ArrowLeft");
      await expect(heading(page)).toHaveText(TITLES[1]!);
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      await expect(heading(page), "the last slide is the end").toHaveText(TITLES[2]!);
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowLeft");
      await expect(heading(page), "the first slide is the start").toHaveText(TITLES[0]!);
    });

    test("Escape closes it and focus returns to the control that opened it; the menu reopens it at slide 1", async ({ page }) => {
      await page.addInitScript((key) => window.localStorage.setItem(key, "true"), SEEN_KEY);
      await page.goto(`/${mode.query}`);
      await expect(page.getByRole("button", { name: "Play Connected 7" })).toBeEnabled();
      await page.getByRole("button", { name: "How to play", exact: true }).focus();
      await page.keyboard.press("Enter");
      await expect(dialogOf(page)).toBeVisible();
      await nextButton(page).click();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "How to play", exact: true })).toBeFocused();
      await openMenu(page);
      await page.getByRole("menuitem", { name: "How to" }).click();
      await expect(dialogOf(page)).toBeVisible();
      await expect(heading(page)).toHaveText(TITLES[0]!);
    });

    test("keyboard focus stays inside the dialog and starts on the primary button", async ({ page }) => {
      await page.goto(`/${mode.query}`);
      await expect(dialogOf(page)).toBeVisible();
      await expect(nextButton(page)).toBeFocused();
      for (let i = 0; i < 9; i++) {
        await page.keyboard.press("Tab");
        expect(await page.evaluate(() => document.activeElement?.closest("dialog") != null), "focus left the dialog").toBe(true);
      }
    });

    test("slide 1 points at proximity and clues; slide 3 says what hints cost and when the next chain comes", async ({ page }) => {
      await page.goto(`/${mode.query}`);
      await expect(dialogOf(page)).toBeVisible();
      await expect(dialogOf(page).locator(".howto-slide.on .ht-note")).toHaveText("Use player proximity and clues to guide your next guess.");
      await expect(dialogOf(page).locator(".ht-tag")).toHaveCount(0);
      expect(await dialogOf(page).locator(".howto-slide.on .ht-note").evaluate((el) => getComputedStyle(el).textWrap), "the note fills the slide width instead of balancing into a narrow column").not.toBe("balance");
      await nextButton(page).click();
      await nextButton(page).click();
      await expect(dialogOf(page).locator(".howto-slide.on")).toContainText("Up to 220 points per player");
      await expect(dialogOf(page).locator(".howto-slide.on")).toContainText("Fewer hints. More points.");
      await expect(dialogOf(page).locator(".howto-slide.on .ht-note")).toHaveText("New chain daily. Same for everyone.");
    });

    test("nothing in the dialog animates in a loop", async ({ page }) => {
      await page.goto(`/${mode.query}`);
      await expect(dialogOf(page)).toBeVisible();
      for (let slide = 0; slide < 3; slide++) {
        const running = await page.evaluate(() => Array.from(document.querySelector("dialog.howto")?.querySelectorAll("*") ?? []).flatMap((el) => el.getAnimations()).length);
        expect(running, `slide ${slide + 1}: running animations`).toBe(0);
        if (slide < 2) await nextButton(page).click();
      }
    });

    for (const size of SIZES) {
      test(`every slide fits without scrolling at ${size.width}x${size.height}, with 40px dots and 44px buttons`, async ({ page }) => {
        await page.setViewportSize(size);
        await page.goto(`/${mode.query}`);
        const dialog = dialogOf(page);
        await expect(dialog).toBeVisible();
        for (let slide = 1; slide <= 3; slide++) {
          const fit = await page.evaluate(() => {
            const sheet = document.querySelector(".howto-sheet") as HTMLElement;
            const box = sheet.getBoundingClientRect();
            const overflowing = Array.from(sheet.querySelectorAll<HTMLElement>("*")).filter((el) => {
              const rect = el.getBoundingClientRect();
              return rect.width > 0 && getComputedStyle(el).visibility !== "hidden" && (rect.right > box.right + 0.5 || rect.left < box.left - 0.5 || rect.bottom > box.bottom + 0.5);
            }).map((el) => el.className || el.tagName);
            return { scrolls: sheet.scrollHeight > sheet.clientHeight + 1, inView: box.top >= 0 && box.bottom <= window.innerHeight && box.left >= 0 && box.right <= window.innerWidth, overflowing, pageX: document.documentElement.scrollWidth > window.innerWidth };
          });
          const wanted = (size.width === 390 && size.height === 760) || (size.width === 320 && slide === 3);
          if (SHOTS && wanted) await page.screenshot({ path: `${SHOTS}/howto-${mode.query ? "compact" : "default"}-slide${slide}-${size.width}x${size.height}.png` });
          expect(fit.scrolls, `slide ${slide}: the sheet scrolls`).toBe(false);
          expect(fit.inView, `slide ${slide}: the sheet leaves the viewport`).toBe(true);
          expect(fit.overflowing, `slide ${slide}: content pokes out of the sheet`).toEqual([]);
          expect(fit.pageX, `slide ${slide}: page scrolls sideways`).toBe(false);
          for (const dot of await dialog.getByRole("group", { name: "Slides" }).getByRole("button").all()) {
            const box = await dot.boundingBox();
            expect(Math.min(box?.width ?? 0, box?.height ?? 0), `slide ${slide}: dot tap target`).toBeGreaterThanOrEqual(40);
          }
          for (const name of ["Skip", slide === 3 ? "Play" : "Next"]) {
            const box = await dialog.getByRole("button", { name, exact: true }).boundingBox();
            expect(Math.min(box?.width ?? 0, box?.height ?? 0), `slide ${slide}: ${name} tap target`).toBeGreaterThanOrEqual(44);
          }
          if (slide < 3) await nextButton(page).click();
        }
      });
    }

    test("opening, paging and closing add no layout shift (CLS 0)", async ({ page, browser, baseURL }, testInfo) => {
      await warm(browser, baseURL, mode.query);
      await installShiftObserver(page);
      await page.setViewportSize({ width: 390, height: 760 });
      await page.goto(`/${mode.query}`);
      await expect(dialogOf(page)).toBeVisible();
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(600);
      const before = await shifts(page);
      await nextButton(page).click();
      await nextButton(page).click();
      await dialogOf(page).getByRole("button", { name: "Play", exact: true }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.waitForTimeout(400);
      const after = await shifts(page);
      expect(after.total - before.total, after.list.slice(before.list.length).join(" | ")).toBe(0);
      if (testInfo.project.name === "mobile") expect(after.total, `page total: ${after.list.join(" | ")}`).toBe(0);
    });
  });
}

test.describe("How to play: touch", () => {
  test.beforeEach(async ({}, testInfo) => { test.skip(testInfo.project.name !== "mobile", "touch only"); });
  for (const mode of MODES) {
    test(`swiping left and right changes slides (${mode.name})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 760 });
      await page.goto(`/${mode.query}`);
      await expect(dialogOf(page)).toBeVisible();
      await swipe(page, 300, 80);
      await expect(heading(page)).toHaveText(TITLES[1]!);
      await swipe(page, 300, 80);
      await expect(heading(page)).toHaveText(TITLES[2]!);
      await swipe(page, 80, 300);
      await expect(heading(page)).toHaveText(TITLES[1]!);
      await swipe(page, 200, 215);
      await expect(heading(page), "a tiny drag is not a swipe").toHaveText(TITLES[1]!);
    });
  }
});
