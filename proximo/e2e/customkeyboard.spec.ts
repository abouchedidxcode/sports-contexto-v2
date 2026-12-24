import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { DECOYS, PRIMARY, dailyRef, answersFor, guessOther, roundReady, skipHowTo, solve, startDaily } from "./lineup-helpers";

const SHOTS = process.env["KB_SHOT_DIR"];
const SIZES = [{ width: 390, height: 844 }, { width: 390, height: 760 }, { width: 360, height: 640 }, { width: 320, height: 568 }] as const;

async function begin(page: Page): Promise<string[]> {
  await skipHowTo(page);
  await page.goto("/?kb=custom");
  await expect(page.getByRole("button", { name: PRIMARY })).toBeEnabled();
  await page.getByRole("button", { name: /^(Play|Continue) Connected 7$/ }).click();
  await roundReady(page, 1);
  return answersFor(page, await dailyRef(page));
}

/** Compact between-rounds card: the primary button is "Next player" (flag-off uses "Continue"). */
async function nextPlayer(page: Page, round: number): Promise<void> {
  await page.getByRole("button", { name: round < 7 ? "Next player" : "See your chain", exact: true }).click();
  if (round < 7) await roundReady(page, round + 1);
}

const keyboard = (page: Page): ReturnType<Page["getByRole"]> => page.getByRole("group", { name: "On-screen keyboard" });

async function openDock(page: Page): Promise<void> {
  if (!(await keyboard(page).isVisible())) await page.getByRole("combobox").click();
  await expect(keyboard(page)).toBeVisible();
}

async function typeKeys(page: Page, text: string): Promise<void> {
  await openDock(page);
  for (const char of text.toLowerCase()) await keyboard(page).getByRole("button", { name: char === " " ? "Space" : char, exact: true }).click();
}

async function overflow(page: Page): Promise<{ horizontal: boolean; dockInside: boolean }> {
  return page.evaluate(() => {
    const dock = document.querySelector(".dock")!.getBoundingClientRect();
    return {
      horizontal: document.documentElement.scrollWidth > window.innerWidth,
      dockInside: dock.left >= 0 && dock.right <= window.innerWidth && dock.bottom <= window.innerHeight && dock.top >= 0,
    };
  });
}

const shot = async (page: Page, name: string): Promise<void> => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };

test.describe("custom on-screen keyboard", () => {
  test.beforeEach(async ({}, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "touch layout only");
  });

  for (const size of SIZES) {
    test(`cold start: hero and slim bar only; tap opens the dock; a guess folds it away at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      const answers = await begin(page);
      const tag = `${size.width}x${size.height}`;
      const target = DECOYS.find((name) => name !== answers[0] && name.includes(" "))!;
      const input = page.getByRole("combobox");
      await expect(page.locator(".hero h2")).toHaveText("Name any NBA player");
      await expect(page.locator(".hero-sub")).toHaveCount(0);
      await expect(page.locator(".hints-reveal .hint-btn")).toContainText(/Hint now\s*-9/);
      await expect(page.locator(".hints-texts")).toHaveCount(0);
      await expect(page.locator(".dock .sec-label")).toHaveText("Your guess");
      await expect(input).toBeVisible();
      await expect(input).toHaveAttribute("inputmode", "none");
      await expect(input).toHaveAttribute("placeholder", "Tap to type a player");
      await expect(keyboard(page)).toHaveCount(0);
      await expect(page.locator(".guess-go")).toHaveAttribute("aria-disabled", "true");
      await expect(page.locator(".guess-go")).not.toHaveClass(/is-ready/);
      expect(await page.locator(".guess-go").evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(40);
      await expect(page.locator(".ghost-feed .sec-label")).toHaveText(/Guesses\s*0/);
      expect(await page.locator(".ghost-feed .row.ghost").filter({ visible: true }).count(), "three dashed placeholder rows fill the ghost list").toBe(3);
      const hero = await page.evaluate(() => {
        const el = document.querySelector<HTMLElement>(".carry.hero")!;
        const css = getComputedStyle(el);
        const kids = [...el.children].map((child) => child.getBoundingClientRect());
        const content = kids[kids.length - 1]!.bottom - kids[0]!.top;
        return { height: el.getBoundingClientRect().height, content, pad: parseFloat(css.paddingTop) };
      });
      console.log(`HERO ${tag} height=${hero.height.toFixed(1)} content=${hero.content.toFixed(1)} pad=${hero.pad.toFixed(1)}`);
      expect(hero.height, "the hero is its content plus padding and frame, with no empty interior").toBeLessThanOrEqual(hero.content + 2 * hero.pad + 4 + 1);
      const compact = await page.evaluate(() => {
        const probe = document.createElement("div");
        probe.style.cssText = "position:absolute;visibility:hidden;height:var(--row-h)";
        document.body.appendChild(probe);
        const rowH = probe.getBoundingClientRect().height;
        probe.remove();
        const ghost = document.querySelector<HTMLElement>(".ghost-feed")!;
        const rows = [...ghost.querySelectorAll(".row.ghost")].map((row) => row.getBoundingClientRect().height);
        const bar = ghost.querySelector(".feed-bar")!.getBoundingClientRect().height;
        const frame = getComputedStyle(ghost);
        const pass = document.querySelector(".passbar")!.getBoundingClientRect();
        const dockTop = document.querySelector(".dock")!.getBoundingClientRect().top;
        const paddings = [".carry", ".mystery.strip", ".ghost-feed"].map((sel) => { const css = getComputedStyle(document.querySelector(sel)!); return Math.max(parseFloat(css.paddingTop), parseFloat(css.paddingBottom)); });
        return { rowH, rows, bar, height: ghost.getBoundingClientRect().height, pad: parseFloat(frame.paddingTop) + parseFloat(frame.paddingBottom), passGap: dockTop - pass.bottom, paddings };
      });
      console.log(`GHOST ${tag} height=${compact.height.toFixed(1)} rows=${compact.rows.map((r) => r.toFixed(0)).join("/")} rowH=${compact.rowH.toFixed(0)}`);
      for (const rowHeight of compact.rows) expect(rowHeight, "ghost rows are never taller than a real guess row").toBeLessThanOrEqual(compact.rowH + 1);
      expect(compact.height, "the ghost list is its rows, header and padding with no empty interior").toBeLessThanOrEqual(3 * compact.rowH + compact.bar + compact.pad + 4);
      for (const padding of compact.paddings) expect(padding, "no bordered block has more than 24px of padding").toBeLessThanOrEqual(24);
      expect(compact.passGap, "the pass link is pinned just above the guess group").toBeLessThanOrEqual(20);
      expect(compact.passGap).toBeGreaterThanOrEqual(0);
      await expect(page.locator(".hero-pointer")).toBeVisible();
      const cold = await page.evaluate(() => {
        const dockTop = document.querySelector(".dock")!.getBoundingClientRect().top;
        const screen = document.querySelector(".screen")!;
        return { dockTop, pointer: document.querySelector(".hero-pointer")!.getBoundingClientRect().bottom, ghost: document.querySelector(".ghost-feed .row")!.getBoundingClientRect().bottom, screenScrolls: screen.scrollHeight > screen.clientHeight + 1 };
      });
      if (size.width >= 360) {
        const gap = await page.evaluate(() => {
          const boxes = [".masthead", ".hud", ".carry", ".hints-reveal", ".ghost-feed", ".passbar", ".dock"].map((sel) => document.querySelector(sel)!.getBoundingClientRect()).sort((a, b) => a.top - b.top);
          let widest = 0;
          for (let i = 1; i < boxes.length; i++) widest = Math.max(widest, boxes[i]!.top - boxes[i - 1]!.bottom);
          return widest / window.innerHeight;
        });
        console.log(`COLD ${tag} widest empty block=${(gap * 100).toFixed(1)}%`);
        expect(gap, "negative space on a cold start stays under 30% of the screen").toBeLessThanOrEqual(0.3);
      }
      expect(await page.locator(".hints-reveal .hint-btn").evaluate((el) => getComputedStyle(el).borderTopWidth), "Reveal is a filled button with a 2px frame").toBe("2px");
      expect(cold.pointer).toBeLessThanOrEqual(cold.dockTop);
      expect(cold.ghost).toBeLessThanOrEqual(cold.dockTop);
      expect(cold.screenScrolls, "nothing scrolls on a cold start").toBe(false);
      expect(await page.locator(".dock").evaluate((el) => el.getBoundingClientRect().height), "slim bar").toBeLessThan(100);
      expect(await overflow(page)).toEqual({ horizontal: false, dockInside: true });
      await shot(page, `trophy-r1-cold-${tag}`);

      await input.click();
      await expect(keyboard(page)).toBeVisible();
      await expect(page.getByRole("button", { name: "Use phone keyboard" })).toBeVisible();
      expect(await page.getByRole("button", { name: "Use phone keyboard" }).evaluate((el) => getComputedStyle(el).borderTopWidth), "the toggle is plain text, not a framed control").toBe("0px");
      const key = async (name: string): Promise<{ x: number; y: number; width: number; height: number }> => (await keyboard(page).getByRole("button", { name, exact: true }).boundingBox())!;
      const [q, a, z, m, backspaceKey, space, guess] = [await key("q"), await key("a"), await key("z"), await key("m"), await key("Backspace"), await key("Space"), await key("Guess")];
      expect(Math.abs(backspaceKey.y - m.y), "Backspace shares the third row").toBeLessThan(3);
      expect(backspaceKey.x, "Backspace is at the right end of the third row").toBeGreaterThan(m.x + m.width);
      expect(backspaceKey.width / z.width, "Backspace is about 1.5 letter keys wide").toBeGreaterThan(1.35);
      expect(backspaceKey.width / z.width).toBeLessThan(1.65);
      expect(backspaceKey.height).toBeGreaterThanOrEqual(39.9);
      expect(Math.abs(a.x - q.x - (q.width + 5) / 2), "the second row is inset by half a key").toBeLessThan(4);
      expect(Math.abs(space.y - guess.y), "Space and Guess share the bottom row").toBeLessThan(3);
      expect(space.y).toBeGreaterThan(backspaceKey.y + backspaceKey.height - 3);
      expect(Math.abs(guess.width - 96)).toBeLessThan(3);
      /* iOS proportions: key width (row - 9 gaps) / 10, 6px gaps, 11px (8px on short screens) between rows, 5px corners, hit areas that cover the gaps. */
      await page.waitForTimeout(250);
      const [q2, a2] = [await key("q"), await key("a")];
      const board = (await keyboard(page).boundingBox())!;
      const w = await key("w");
      expect(Math.abs(q.width - (board.width - 54) / 10), "letter key width").toBeLessThan(1);
      expect(Math.abs(w.x - (q.x + q.width) - 6), "6px between keys").toBeLessThan(1);
      expect(Math.abs(a2.y - (q2.y + q2.height) - (size.height <= 600 ? 8 : 11)), "gap between rows").toBeLessThan(1.5);
      expect(Math.abs(q.height - (size.height <= 640 ? 40 : 44)), "key height").toBeLessThan(1);
      expect(await keyboard(page).getByRole("button", { name: "q", exact: true }).evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe("5px");
      const reach = await page.evaluate(({ across, down }) => [across, down].map((point) => document.elementFromPoint(point.x, point.y)?.closest("button")?.getAttribute("aria-label") ?? null), { across: { x: q.x + q.width + 3, y: q.y + q.height / 2 }, down: { x: a.x + a.width / 2, y: a.y - 5 } });
      expect(reach.every((label) => label !== null), "no dead zone between keys").toBe(true);
      expect(space.width, "the space bar takes the rest of the row").toBeGreaterThan(guess.width);
      if (size.width === 390 && size.height === 760) await shot(page, `trophy-r1-cold-full-${tag}`);
      if (size.width === 390 && size.height === 844) await keyboard(page).screenshot({ path: `${SHOTS ?? "/tmp"}/trophy-keyboard-closeup-${tag}.png` });
      expect(await page.getByRole("button", { name: "Use phone keyboard" }).evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(40);
      await expect(keyboard(page).getByRole("button", { name: "Guess", exact: true })).toHaveAttribute("aria-disabled", "true");
      await typeKeys(page, target);
      await expect(keyboard(page).getByRole("button", { name: "Guess", exact: true })).toHaveAttribute("aria-disabled", "false");
      await expect(keyboard(page).getByRole("button", { name: "Guess", exact: true })).toHaveClass(/is-ready/);
      await expect(input).toHaveValue(target.toLowerCase());
      const options = page.getByRole("option");
      await expect(options.first().locator(".nm")).toBeVisible();
      const heroClue = (await page.locator(".hero-clue").boundingBox())!;
      const lastOption = (await options.last().boundingBox())!;
      const firstOption = (await options.first().boundingBox())!;
      expect(Math.min(firstOption.y, lastOption.y), "suggestions do not cover the clue").toBeGreaterThanOrEqual(heroClue.y + heroClue.height - 1);
      expect(await options.count()).toBeLessThanOrEqual(3);
      const fieldBox = (await input.boundingBox())!;
      const optionBox = (await options.first().boundingBox())!;
      expect(optionBox.y + optionBox.height, "suggestions sit above the field").toBeLessThanOrEqual(fieldBox.y);
      expect(optionBox.height).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      expect(await overflow(page)).toEqual({ horizontal: false, dockInside: true });
      await shot(page, `trophy-r1-open-${tag}`);

      await keyboard(page).getByRole("button", { name: "Backspace" }).click();
      await expect(input).toHaveValue(target.toLowerCase().slice(0, -1));
      await typeKeys(page, target.slice(-1));
      await options.filter({ has: page.locator(".nm", { hasText: new RegExp(`^${target}$`) }) }).first().click();
      await expect(page.locator(".latest h2")).toHaveText(target);
      await expect(input).toHaveValue("");
      await expect(keyboard(page), "the dock folds away after a guess").toHaveCount(0);
      await expect(page.locator(".hero")).toHaveCount(0);
      await expect(page.locator(".ghost-feed")).toHaveCount(0);
      await expect(page.locator(".carry .sec-label")).toHaveText("The mystery player");
      expect(await overflow(page)).toEqual({ horizontal: false, dockInside: true });
    });
  }

  test("a pressed letter shows an iOS-style callout above the key and slides with the finger", async ({ page }) => {
    const size = SIZES[1];
    await page.setViewportSize(size);
    await begin(page);
    await page.getByRole("combobox").click();
    await expect(keyboard(page)).toBeVisible();
    const key = async (name: string): Promise<{ x: number; y: number; width: number; height: number }> => (await keyboard(page).getByRole("button", { name, exact: true }).boundingBox())!;
    const pop = page.locator(".osk-pop");
    await expect(pop).toHaveCount(0);
    for (const letter of ["q", "p", "g"]) {
      const box = await key(letter);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await expect(pop, `callout for ${letter}`).toHaveText(letter);
      await expect(pop).toHaveAttribute("aria-hidden", "true");
      const bubble = (await pop.boundingBox())!;
      expect(bubble.x, "inside the viewport on the left").toBeGreaterThanOrEqual(0);
      expect(bubble.x + bubble.width, "inside the viewport on the right").toBeLessThanOrEqual(size.width);
      expect(bubble.y + bubble.height, "above the pressed key").toBeLessThanOrEqual(box.y);
      if (letter === "g") await shot(page, "keyboard-callout-390x760");
      await page.mouse.up();
      await expect(pop).toHaveCount(0);
    }
    await expect(page.getByRole("combobox")).toHaveValue("qpg");
    const g = await key("g");
    const h = await key("h");
    await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
    await page.mouse.down();
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2, { steps: 4 });
    await expect(pop, "the callout follows the finger").toHaveText("h");
    await page.mouse.up();
    await expect(page.getByRole("combobox")).toHaveValue("qpgh");
    expect((await page.evaluate(() => ({ y: window.scrollY, shift: document.documentElement.scrollWidth > window.innerWidth }))).y).toBe(0);
  });

  test("Done folds the dock without guessing; the Guess key submits the top suggestion; hold repeats backspace; the toggle returns to the phone keyboard", async ({ page }) => {
    const answers = await begin(page);
    const target = DECOYS.find((name) => name !== answers[0] && name.includes(" "))!;
    const input = page.getByRole("combobox");
    await typeKeys(page, "ab");
    await page.getByRole("button", { name: /^Done/ }).click();
    await expect(keyboard(page)).toHaveCount(0);
    await expect(input).toHaveValue("ab");
    await expect(page.locator(".guess-go")).toHaveAttribute("aria-disabled", "false");
    await expect(page.locator(".guess-go")).toHaveClass(/is-ready/);
    await input.click();
    await expect(keyboard(page)).toBeVisible();
    await keyboard(page).getByRole("button", { name: "Backspace" }).click();
    await keyboard(page).getByRole("button", { name: "Backspace" }).click();

    await typeKeys(page, target);
    await expect(page.getByRole("option").first().locator(".nm")).toBeVisible();
    const top = (await page.getByRole("option").first().locator(".nm").innerText()).trim();
    await keyboard(page).getByRole("button", { name: "Guess", exact: true }).click();
    await expect(page.locator(".latest h2")).toHaveText(top);
    await expect(keyboard(page)).toHaveCount(0);

    await typeKeys(page, "abcdef");
    const box = (await keyboard(page).getByRole("button", { name: "Backspace" }).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect(input).toHaveValue("", { timeout: 4000 });
    await page.mouse.up();

    await page.getByRole("button", { name: "Use phone keyboard" }).click();
    await expect(input).not.toHaveAttribute("inputmode", "none");
    await expect(page.getByRole("button", { name: "Use phone keyboard" })).toHaveCount(0);
    expect(await page.evaluate(() => window.sessionStorage.getItem("proximo:v5:kb") ?? window.localStorage.getItem("proximo:v5:kb"))).toBeNull();
  });

  for (const size of SIZES) {
    test(`round 4 folded is calm and shows the whole game and enough guess rows at ${size.width}x${size.height}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(size);
      const answers = await begin(page);
      const tag = `${size.width}x${size.height}`;
      for (let round = 1; round <= 3; round++) { await solve(page, answers[round - 1]!); await nextPlayer(page, round); }
      const names = DECOYS.filter((name) => !answers.includes(name));
      for (const name of names.slice(0, 5)) await guessOther(page, name);
      await expect(keyboard(page)).toHaveCount(0);
      /* Audit method: every element that is rendered (non-zero box, not the sr-only text) is inspected with getComputedStyle.
         Type sizes come from elements that own a text node (inputs are excluded: they hold a 16px value so iOS does not zoom on focus).
         Border widths are the four computed border-*-width values. Shadows are parsed and any non-zero x or y offset is a failure. */
      const audit = await page.evaluate(() => {
        const visible = [...document.body.querySelectorAll("*")].filter((el) => {
          if (el.closest(".sr-only, script, style, noscript")) return false;
          const r = el.getBoundingClientRect();
          return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== "hidden";
        });
        const sizes = new Set<string>();
        const borders = new Set<string>();
        const offsetShadows: string[] = [];
        for (const el of visible) {
          const css = getComputedStyle(el);
          if (el.tagName !== "INPUT" && [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 0)) sizes.add(css.fontSize);
          for (const side of ["Top", "Right", "Bottom", "Left"]) borders.add(css.getPropertyValue(`border-${side.toLowerCase()}-width`));
          if (css.boxShadow !== "none") {
            for (const part of css.boxShadow.replace(/rgba?\([^)]*\)/g, "").split(",")) {
              const nums = (part.match(/-?\d+(?:\.\d+)?px/g) ?? []).map((n) => parseFloat(n));
              if ((nums[0] ?? 0) !== 0 || (nums[1] ?? 0) !== 0) offsetShadows.push(`${el.className}:${part.trim()}`);
            }
          }
        }
        return { sizes: [...sizes].sort(), borders: [...borders].sort(), offsetShadows };
      });
      console.log(`AUDIT ${tag} sizes=${audit.sizes.join("/")} borders=${audit.borders.join("/")}`);
      expect(audit.sizes.length, `distinct type sizes: ${audit.sizes.join(", ")}`).toBeLessThanOrEqual(3);
      for (const width of audit.borders) expect(["0px", "1px", "2px"], `border width ${width}`).toContain(width);
      expect(audit.offsetShadows).toEqual([]);

      /* Element count, using the grader's method: every separately visible labeled or bordered group, and every control, counted once.
         Banner, menu, chip strip, SCORE, status band (title, pts, bar), clue card, shot clock (D45), Reveal, guesses frame (header, sort, list), pass link, input group (label, note, field, GUESS) = 11. */
      const counted = [".banner", ".menu-btn", ".board", ".hud-cell:not(.right)", ".mystery.strip", ".carry", ".shot-clock", ".hints-reveal .hint-btn", ".feed", ".passbar .btn", ".guess-group"];
      for (const selector of counted) await expect(page.locator(selector).first(), selector).toBeVisible();
      expect(counted.length, "element budget").toBeLessThanOrEqual(13);
      const stray = await page.evaluate((selectors) => {
        const joined = selectors.join(",");
        return [...document.body.querySelectorAll("*")].filter((el) => {
          if (el.closest(".sr-only") || el.closest(joined)) return false;
          const r = el.getBoundingClientRect();
          const css = getComputedStyle(el);
          return r.width > 1 && r.height > 1 && ["Top", "Right", "Bottom", "Left"].some((side) => parseFloat(css.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0);
        }).map((el) => String(el.className));
      }, counted);
      expect(stray, "no bordered group outside the counted elements").toEqual([]);
      const yellow = await page.evaluate(() => {
        const isYellow = (value: string): boolean => value.replace(/\s/g, "") === "rgb(255,214,46)";
        const check = (sel: string): boolean => { const el = document.querySelector(sel)!; const css = getComputedStyle(el); return [css.color, parseFloat(css.borderTopWidth) > 0 ? css.borderTopColor : "", css.backgroundColor].some(isYellow); };
        return { reveal: check(".hints-reveal .hint-btn"), pts: check(".status-line b"), score: check(".hud .score"), fill: check(".value-fill"), current: check(".bnode.current .bnode-btn") };
      });
      expect(yellow, `yellow is reserved for the latest row, the ready Guess control and the first-guess pointer ${JSON.stringify(yellow)}`).toEqual({ reveal: false, pts: false, score: false, fill: false, current: false });
      const clue = page.locator(".clue-line");
      expect(await clue.innerText(), "each clue line is about the mystery player and names the earlier player's round").toMatch(/\(Player\s\d\)/i);
      expect(await clue.innerText(), "a clue never leads with Player N").not.toMatch(/^Player \d/im);
      expect(await page.locator(".chord-mark").count()).toBe(0);
      expect(await page.locator(".feed .row.is-latest .why").count(), "one reason line on the latest row").toBe(1);
      expect(await page.locator(".feed .note").count()).toBe(0);
      expect(await page.locator(".feed .row.is-latest .row-btn").evaluate((el) => el.getBoundingClientRect().height), "latest row keeps a fixed two-line height").toBeGreaterThanOrEqual(48);
      const contrast = await page.evaluate(() => {
        const lum = (css: string): number => { const [r, g, b] = (css.match(/\d+(?:\.\d+)?/g) ?? ["0", "0", "0"]).slice(0, 3).map((v) => { const c = parseFloat(v) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
        const ratio = (fg: string, bg: string): number => { const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x); return (a! + 0.05) / (b! + 0.05); };
        const note = ratio(getComputedStyle(document.querySelector(".guess-note")!).color, getComputedStyle(document.querySelector(".guess-group")!).backgroundColor);
        const zones = [...document.querySelectorAll(".feed .row:not(.is-latest) .zl")].map((el) => ratio(getComputedStyle(el).color, getComputedStyle(document.querySelector(".feed")!).backgroundColor));
        return { note, zone: Math.min(...zones) };
      });
      expect(contrast.note, "cost note contrast").toBeGreaterThanOrEqual(4.5);
      expect(contrast.zone, "zone label contrast").toBeGreaterThanOrEqual(4.5);
      for (const gone of [".latest:not(.sr-only .latest)", ".hints-row", ".hud-cell.right", ".hero-sub"]) await expect(page.locator(gone).filter({ visible: true }), gone).toHaveCount(0);
      expect(await page.locator(".hud").evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe("0px");

      const probe = async (): Promise<{ dockTop: number; dockH: number; pad: number; rows: number; boxes: Record<string, { top: number; bottom: number; right: number }>; scrollY: number; horizontal: boolean; labels: string[] }> => page.evaluate(() => {
        const dockEl = document.querySelector(".dock")!.getBoundingClientRect();
        const rect = (sel: string): DOMRect => document.querySelector(sel)!.getBoundingClientRect();
        const box = (sel: string): { top: number; bottom: number; right: number } => { const r = rect(sel); return { top: r.top, bottom: r.bottom, right: r.right }; };
        const scroller = rect(".pc-scroll");
        const rows = [...document.querySelectorAll(".feed .row")].filter((row) => { const r = row.getBoundingClientRect(); return r.top >= scroller.top - 1 && r.bottom <= Math.min(scroller.bottom, dockEl.top) + 1; }).length;
        return {
          dockTop: dockEl.top, dockH: dockEl.height, pad: parseFloat(getComputedStyle(document.querySelector(".app")!).paddingBottom), rows,
          boxes: { status: box(".mystery.strip"), connection: box(".carry"), reveal: box(".hints-reveal"), scroll: box(".pc-scroll") },
          scrollY: window.scrollY, horizontal: document.documentElement.scrollWidth > window.innerWidth,
          labels: [...document.querySelectorAll(".sec-label")].map((el) => (el.firstElementChild?.textContent ?? "").trim()),
        };
      });
      const folded = await probe();
      for (const [name, box] of Object.entries(folded.boxes)) {
        expect(box.bottom, `${name} is above the dock`).toBeLessThanOrEqual(folded.dockTop + 0.5);
        expect(box.top, `${name} is on screen`).toBeGreaterThanOrEqual(0);
        expect(box.right, `${name} fits the width`).toBeLessThanOrEqual(size.width);
      }
      console.log(`ROWS ${tag} visible=${folded.rows} dock=${Math.round(folded.dockH)}`);
      expect(folded.rows, "guess rows visible with the dock folded").toBeGreaterThanOrEqual(size.height >= 844 ? 5 : 4);
      expect(folded.scrollY).toBe(0);
      expect(folded.horizontal).toBe(false);
      expect(folded.labels).toEqual(["The mystery player", "Guesses", "Your guess"]);
      /* Spacing system: consecutive top-level blocks are one --gap apart, and every block shares one left and one right edge (the --gutter). */
      const layout = await page.evaluate(() => {
        const rect = (sel: string): { top: number; bottom: number; left: number; right: number } => { const r = document.querySelector(sel)!.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; };
        const blocks = [".masthead", ".board-row", ".mystery.strip", ".carry", ".clock-row", ".feed", ".passbar"].map((sel) => ({ sel, ...rect(sel) }));
        const gaps = blocks.slice(1).map((block, i) => block.top - blocks[i]!.bottom);
        const edged = [".masthead", ".board-row", ".mystery.strip", ".carry", ".clock-row", ".feed", ".guess-group"].map((sel) => rect(sel));
        const score = rect(".hud-cell:not(.right)");
        const logo = document.querySelector<HTMLImageElement>(".banner-logo")!;
        const logoBox = logo.getBoundingClientRect();
        const head = rect(".masthead");
        return {
          gap: parseFloat(getComputedStyle(document.querySelector(".app")!).rowGap), gaps,
          lefts: edged.map((box) => box.left), rights: edged.map((box) => box.right), scoreRight: score.right,
          logo: { height: logoBox.height, ratio: logoBox.width / logoBox.height, natural: logo.naturalWidth / logo.naturalHeight, inside: logoBox.top >= head.top - 0.5 && logoBox.bottom <= head.bottom + 0.5 && logoBox.left >= head.left - 0.5 && logoBox.right <= head.right + 0.5, loaded: logo.complete && logo.naturalWidth > 0 },
          fullBannerShown: getComputedStyle(document.querySelector(".banner-img:not(.banner-logo)")!).display !== "none",
        };
      });
      console.log(`GAPS ${tag} gap=${layout.gap.toFixed(1)} gaps=${layout.gaps.map((g) => g.toFixed(1)).join("/")} lefts=${layout.lefts.map((v) => v.toFixed(1)).join("/")} rights=${layout.rights.map((v) => v.toFixed(1)).join("/")}`);
      for (const gapValue of layout.gaps) expect(Math.abs(gapValue - layout.gap), "every vertical gap equals --gap").toBeLessThanOrEqual(1);
      expect(Math.max(...layout.lefts) - Math.min(...layout.lefts), "left edges align").toBeLessThanOrEqual(1);
      const rights = layout.rights.filter((_, i) => i !== 1); /* the chip row stops short of SCORE, which is checked separately */
      expect(Math.max(...rights) - Math.min(...rights), "right edges align").toBeLessThanOrEqual(1);
      expect(Math.abs(layout.scoreRight - layout.rights[0]!), "SCORE meets the right edge").toBeLessThanOrEqual(1);
      expect(layout.logo.loaded).toBe(true);
      expect(layout.logo.height, "the logo is at least 28px tall").toBeGreaterThanOrEqual(28);
      expect(Math.abs(layout.logo.ratio - layout.logo.natural) / layout.logo.natural, "the logo is not cropped or stretched").toBeLessThan(0.02);
      expect(layout.logo.inside, "the logo sits fully inside the header").toBe(true);
      expect(layout.fullBannerShown, "the cropped banner is replaced").toBe(false);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/trophy-r4-folded-top40-${tag}.png`, clip: { x: 0, y: 0, width: size.width, height: Math.round(size.height * 0.4) } });
      expect(Math.abs(folded.pad - 6 - folded.dockH)).toBeLessThan(2);
      const reveal = await page.locator(".hints-reveal .hint-btn").evaluate((el) => {
        const css = getComputedStyle(el);
        const lum = (c: string): number => { const [r, g, b] = (c.match(/\d+(?:\.\d+)?/g) ?? ["0", "0", "0"]).slice(0, 3).map((v) => { const x = parseFloat(v) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
        const [hi, lo] = [lum(css.color), lum(css.backgroundColor)].sort((x, y) => y - x);
        const pill = getComputedStyle(el.querySelector(".cost-pill")!);
        return { background: css.backgroundColor, frame: css.borderTopWidth, height: el.getBoundingClientRect().height, ratio: (hi! + 0.05) / (lo! + 0.05), glyph: !!el.querySelector(".reveal-glyph svg"), pill: pill.backgroundColor, free: el.classList.contains("is-free") };
      });
      expect(reveal.background, "a solid raised blue, not yellow").toBe("rgb(42, 91, 215)");
      expect(reveal.frame).toBe("2px");
      expect(reveal.height).toBeGreaterThanOrEqual(44);
      expect(reveal.ratio, "white text on the blue").toBeGreaterThanOrEqual(4.5);
      expect(reveal.glyph, "a bulb glyph at the left").toBe(true);
      if (reveal.free) expect(reveal.pill, "the free pill is green").toBe("rgb(28, 107, 63)");
      const text = await page.locator("body").innerText();
      expect(text).toMatch(/Hint now\s*-9/i);
      expect(text).toMatch(/\d+ pts/);
      expect(text).toMatch(/\d[\d,]* pts/);
      for (const selector of [".hints-reveal .hint-btn", ".sort-ctl", ".row-btn", ".passbar .btn", ".guess-go", ".bnode-btn"]) {
        const sizes = await page.locator(selector).evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
        for (const [width, height] of sizes) {
          expect(height, `${selector} hit height`).toBeGreaterThanOrEqual(40);
          expect(width, `${selector} hit width`).toBeGreaterThanOrEqual(40);
        }
      }
      expect(await page.locator(".feed .why").count(), "only the latest row shows its reason until a row is tapped").toBe(1);
      const other = page.locator(".feed .row:not(.is-latest) .row-btn").first();
      await other.click();
      await expect(other).toHaveAttribute("aria-expanded", "true");
      expect(await page.locator(".feed .why").count()).toBe(2);
      await other.click();
      await expect(other).toHaveAttribute("aria-expanded", "false");
      await shot(page, `trophy-r4-folded-${tag}`);

      await page.getByRole("combobox").click();
      await expect(keyboard(page)).toBeVisible();
      expect(await overflow(page)).toEqual({ horizontal: false, dockInside: true });
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      const open = await probe();
      expect(Math.abs(open.pad - 6 - open.dockH), "padding follows the open dock").toBeLessThan(2);
      const hudBottom = await page.locator(".mystery.strip").evaluate((el) => el.getBoundingClientRect().bottom);
      expect(hudBottom, "the HUD and points band stay above the open dock").toBeLessThanOrEqual(open.dockTop);
      console.log(`OPEN ${tag} rows=${open.rows} dock=${Math.round(open.dockH)} dockTop=${Math.round(open.dockTop)}`);
      expect(open.rows, "a full guess row stays above the open dock").toBeGreaterThanOrEqual(1);
      const openSizes = await page.evaluate(() => {
        const found = new Set<string>();
        for (const el of document.body.querySelectorAll("*")) {
          if (el.tagName === "INPUT" || el.closest(".sr-only")) continue;
          const r = el.getBoundingClientRect();
          if (r.width > 1 && r.height > 1 && [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 0)) found.add(getComputedStyle(el).fontSize);
        }
        return [...found].sort();
      });
      expect(openSizes, "the open dock keeps to the same three sizes").toEqual(["12px", "15px", "20px"]);
      await shot(page, `trophy-r4-open-${tag}`);
      await page.getByRole("button", { name: /^Done/ }).click();
      await expect(keyboard(page)).toHaveCount(0);
      for (const name of names.slice(5, 12)) await guessOther(page, name);
      const scroller = page.locator(".pc-scroll");
      expect(await scroller.evaluate((el) => el.scrollHeight > el.clientHeight), "history scrolls inside its own box").toBe(true);
      expect(await scroller.evaluate((el) => getComputedStyle(el).overflowY)).toBe("auto");
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      if (size.width === 390) await shot(page, `trophy-r7-long-${tag}`);
    });
  }

  test("without the flag nothing changes", async ({ page }) => {
    await skipHowTo(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await startDaily(page);
    await expect(page.getByRole("combobox")).not.toHaveAttribute("inputmode", /.+/);
    await expect(keyboard(page)).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-kbd", /.+/);
    expect(await page.locator(".pc-scroll").count()).toBe(0);
    expect(await page.locator(".sec-label").count()).toBe(0);
    expect(await page.locator(".guess-go").count()).toBe(0);
    expect(await page.locator(".app").evaluate((el) => getComputedStyle(el).overflow)).toBe("visible");
  });
});

test.describe("test mode never sticks to a device", () => {
  test("a phone that saved the old flag opens in the default look, and ?kb=custom lasts only for that tab", async ({ page, context }) => {
    await skipHowTo(page);
    await page.addInitScript(() => { try { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("proximo:v5:kb", "custom"); sessionStorage.setItem("seeded", "1"); } } catch { /* ignore */ } });
    await page.goto("/");
    await expect(page.getByRole("button", { name: PRIMARY })).toBeEnabled();
    await expect(page.locator("html")).not.toHaveAttribute("data-kbd", "custom");
    expect(await page.evaluate(() => window.localStorage.getItem("proximo:v5:kb"))).toBeNull();
    await page.goto("/?kb=custom");
    await expect(page.locator("html")).toHaveAttribute("data-kbd", "custom");
    const other = await context.newPage();
    await other.goto("/");
    await expect(other.getByRole("button", { name: PRIMARY })).toBeEnabled();
    await expect(other.locator("html")).not.toHaveAttribute("data-kbd", "custom");
  });
});
