import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { PASSED_JERSEY, CURRENT_JERSEY } from "../components/arcade/chipColors";
import { teamPalette } from "../components/arcade/teamColors";
import { DECOYS, PRIMARY, answersFor, dailyRef, guessOther, roundReady, skipHowTo, solve } from "./lineup-helpers";

const SHOTS = process.env["KB_SHOT_DIR"];
const SIZES = [{ width: 390, height: 844 }, { width: 390, height: 760 }, { width: 360, height: 640 }, { width: 320, height: 568 }] as const;
type Size = { width: number; height: number };
const shot = async (page: Page, name: string): Promise<void> => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/trophy-${name}.png` }); };
const rgbOf = (hex: string): string => { const v = hex.replace("#", ""); return `rgb(${parseInt(v.slice(0, 2), 16)}, ${parseInt(v.slice(2, 4), 16)}, ${parseInt(v.slice(4, 6), 16)})`; };
const keyboard = (page: Page): ReturnType<Page["getByRole"]> => page.getByRole("group", { name: "On-screen keyboard" });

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
const shiftScore = (page: Page): Promise<number> => page.evaluate(() => (window as unknown as { __cls: number }).__cls);

async function open(page: Page, size: Size): Promise<void> {
  await skipHowTo(page);
  await page.setViewportSize(size);
  await page.goto("/?kb=custom");
  await expect(page.getByRole("button", { name: PRIMARY })).toBeEnabled();
}
async function startDaily(page: Page): Promise<string[]> {
  await page.getByRole("button", { name: /^(Play|Continue)( Connected 7|: player \d of 7)$/ }).click();
  await roundReady(page, 1);
  return answersFor(page, await dailyRef(page));
}
const nextPlayer = async (page: Page, round: number): Promise<void> => {
  await page.getByRole("button", { name: round < 7 ? "Next player" : "See your chain", exact: true }).click();
  if (round < 7) await roundReady(page, round + 1);
};
const shell = (page: Page): Promise<{ header: number | null; chips: number | null; band: number | null; scrollY: number; horizontal: boolean }> => page.evaluate(() => {
  const top = (selector: string): number | null => { const el = document.querySelector(selector); return el ? Math.round(el.getBoundingClientRect().top * 10) / 10 : null; };
  return { header: top(".masthead"), chips: top(".board-row"), band: top(".mystery.strip"), scrollY: window.scrollY, horizontal: document.documentElement.scrollWidth > window.innerWidth };
});

test.describe("compact shell", () => {
  test.beforeEach(async ({}, testInfo) => { test.skip(testInfo.project.name !== "mobile", "touch layout only"); });

  test("every screen keeps the header, chips and status band in place and the page never scrolls; layout shift stays under budget", async ({ page }) => {
    test.setTimeout(240_000);
    /* Warm the HTTP cache (fonts, scripts, search index) so a cold server cannot make the first paint look like a layout shift. */
    const warm = await page.context().newPage();
    await warm.goto("/?kb=custom");
    await warm.waitForLoadState("networkidle");
    await warm.close();
    await installShiftObserver(page);
    await open(page, SIZES[1]);
    const title = await shell(page);
    expect(title.scrollY).toBe(0);
    await shot(page, "title-390x760");
    await page.getByRole("button", { name: "How to play" }).first().click();
    await expect(page.locator("dialog[open]")).toBeVisible();
    expect((await shell(page)).scrollY).toBe(0);
    await shot(page, "howto-390x760");
    await page.keyboard.press("Escape");
    const answers = await startDaily(page);
    const base = await shell(page);
    expect(base.header, "the header is where it was on the title screen").toBeCloseTo(title.header!, 0);
    const same = async (label: string): Promise<void> => {
      const now = await shell(page);
      expect(now.scrollY, `${label}: page scroll`).toBe(0);
      expect(now.horizontal, `${label}: overflow`).toBe(false);
      for (const key of ["header", "chips", "band"] as const) expect(Math.abs((now[key] ?? -1) - base[key]!), `${label}: ${key} y`).toBeLessThanOrEqual(1);
    };
    const decoys = DECOYS.filter((name) => !answers.includes(name));
    await same("round 1");
    await guessOther(page, decoys[0]!);
    await same("first guess");
    await page.locator(".hints-reveal .hint-btn").click();
    await expect(page.locator(".band-line")).toContainText("2 hints");
    await same("hint revealed");
    await page.getByRole("button", { name: /^(Stuck\? Pass this player|Pass)$/ }).click();
    await expect(page.locator("dialog.pass-dialog[open]")).toBeVisible();
    await same("pass dialog open");
    await page.getByRole("button", { name: "Keep playing" }).click();
    await expect(page.locator("dialog.pass-dialog[open]")).toHaveCount(0);
    await same("pass cancelled");
    await page.getByRole("button", { name: "Menu" }).click();
    await same("menu open");
    await page.keyboard.press("Escape");
    await solve(page, answers[0]!);
    await same("player found");
    await page.locator(".bnode.solved .bnode-btn").first().click();
    await expect(page.locator("dialog[open]")).toBeVisible();
    await same("review modal");
    await page.keyboard.press("Escape");
    await nextPlayer(page, 1);
    await same("round 2");
    await solve(page, answers[1]!);
    await same("round 2 found");
    await nextPlayer(page, 2);
    const before = await shiftScore(page);
    await page.reload();
    await expect(page.getByRole("button", { name: PRIMARY })).toBeEnabled();
    expect((await shell(page)).header).toBeCloseTo(title.header!, 0);
    await page.getByRole("button", { name: /^Continue: player \d of 7$/ }).click();
    await roundReady(page, 3);
    await same("after reload");
    const afterReload = await shiftScore(page);
    for (let round = 3; round <= 7; round++) {
      await solve(page, answers[round - 1]!);
      await same(`round ${round} found`);
      await nextPlayer(page, round);
      if (round < 7) await same(`round ${round + 1}`);
    }
    await expect(page.getByRole("region", { name: "Final results" })).toBeVisible();
    await same("final results");
    await shot(page, "final-390x760");
    await page.getByRole("button", { name: /^Stats$/ }).click();
    await expect(page.locator("dialog[open]")).toBeVisible();
    await same("stats");
    const total = before + afterReload;
    console.log(`CLS before reload=${before.toFixed(4)} after reload=${afterReload.toFixed(4)} total=${total.toFixed(4)}`);
    if (total > 0.02) console.log("SHIFTS", JSON.stringify(await page.evaluate(() => (window as unknown as { __shifts: string[] }).__shifts)));
    expect(total, "cumulative layout shift without input").toBeLessThanOrEqual(0.02);
  });

  for (const size of [SIZES[1], SIZES[2]]) {
    test(`the found card is one compact card with Next player pinned at the bottom at ${size.width}x${size.height}`, async ({ page }) => {
      test.setTimeout(90_000);
      await open(page, size);
      const answers = await startDaily(page);
      const tag = `${size.width}x${size.height}`;
      await solve(page, answers[0]!);
      await nextPlayer(page, 1);
      await solve(page, answers[1]!);
      const card = page.locator(".found-card");
      const height = await card.evaluate((el) => el.getBoundingClientRect().height);
      console.log(`FOUND ${tag} card=${height.toFixed(1)}`);
      expect(height, "the found card is at most 200px tall").toBeLessThanOrEqual(200);
      await expect(page.locator(".found-kicker")).toHaveText(/^(SWISH|BUCKET|WORKED IT|LATE CLOCK) · \d+ guess(?:es)?$/);
      await expect(page.locator(".found-line")).toHaveText(answers[1]!);
      await expect(page.locator(".found-points")).toHaveText(/^\+\d[\d,]* pts$/);
      await expect(page.locator(".found-break")).toHaveText(/\.$/);
      const trophy = await page.locator(".found-trophy svg").evaluate((svg) => ({ height: svg.getBoundingClientRect().height, gold: [...svg.querySelectorAll("path, stop")].some((el) => (el.getAttribute("fill") ?? el.getAttribute("stop-color") ?? "").toLowerCase() === "#ffd62e") }));
      expect(trophy.height, "a gold trophy of about 40px").toBeGreaterThanOrEqual(36);
      expect(trophy.height).toBeLessThanOrEqual(44);
      expect(trophy.gold).toBe(true);
      await expect(page.locator(".found-link")).toHaveText(/^Linked to /);
      await expect(page.locator(".found-next .clue-line")).toContainText(/\(Player\s\d\)/);
      await expect(page.locator(".tally, .stars, .reveal")).toHaveCount(0);
      const button = page.getByRole("button", { name: "Next player" });
      const box = (await button.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      const region = (await page.locator(".screen").boundingBox())!;
      expect(Math.abs(box.y + box.height - (region.y + region.height)), "Next player is pinned to the bottom of the content region").toBeLessThanOrEqual(2);
      await shot(page, `round-clear-${tag}`);
      const more = page.locator(".found-more").first();
      await more.click();
      await expect(more).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator(".found-details")).toContainText(/[a-z]{4,}/);
      expect((await shell(page)).scrollY).toBe(0);
    });
  }

  test("the found card names the shot-clock tier behind the points (D45)", async ({ page }) => {
    test.setTimeout(150_000);
    await open(page, SIZES[1]);
    const answers = await startDaily(page);
    const decoys = DECOYS.filter((name) => !answers.includes(name));
    const card = async (): Promise<{ shown: number; kicker: string; text: string }> => page.evaluate(() => ({
      shown: Number((document.querySelector(".found-points")!.textContent ?? "").replace(/[^\d]/g, "")),
      kicker: document.querySelector(".found-kicker")!.textContent ?? "",
      text: document.querySelector(".found-break")!.textContent ?? "",
    }));
    await solve(page, answers[0]!);
    expect(await card()).toEqual({ shown: 220, kicker: "SWISH · 1 guess", text: "Before the first clock." });
    await nextPlayer(page, 1);
    await guessOther(page, decoys[0]!);
    await solve(page, answers[1]!);
    expect(await card(), "an extra guess costs nothing on its own").toEqual({ shown: 220, kicker: "SWISH · 2 guesses", text: "Before the first clock." });
    await nextPlayer(page, 2);
    await page.locator(".hints-reveal .hint-btn").click();
    await expect(page.locator(".band-line")).toContainText("2 hints");
    await solve(page, answers[2]!);
    expect(await card()).toEqual({ shown: 130, kicker: "BUCKET · 1 guess", text: "One clock, one look." });
    await shot(page, "found-card-extra-390x760");
  });

  test("the clue says it is about the mystery player", async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, SIZES[1]);
    const answers = await startDaily(page);
    for (let round = 1; round <= 3; round++) {
      await solve(page, answers[round - 1]!);
      await nextPlayer(page, round);
      await expect(page.locator(".carry .sec-label")).toHaveText("The mystery player");
      const lines = await page.locator(".clue-line").innerText();
      expect(lines, "every line names the earlier player's round").toMatch(/\(Player\s\d\)/i);
      expect(lines, "no line leads with Player N").not.toMatch(/^Player \d/im);
    }
    await guessOther(page, DECOYS.find((name) => !answers.includes(name))!);
    await shot(page, "clue-r4-390x760");
  });

  for (const size of SIZES) {
    test(`the pass confirmation is a dialog that is always fully visible at ${size.width}x${size.height}`, async ({ page }) => {
      test.setTimeout(120_000);
      await open(page, size);
      const answers = await startDaily(page);
      const tag = `${size.width}x${size.height}`;
      for (let round = 1; round <= 3; round++) { await solve(page, answers[round - 1]!); await nextPlayer(page, round); }
      for (const name of DECOYS.filter((n) => !answers.includes(n)).slice(0, 5)) await guessOther(page, name);
      const base = await shell(page);
      await page.getByRole("combobox").click();
      await expect(keyboard(page)).toBeVisible();
      await page.getByRole("button", { name: /^(Stuck\? Pass this player|Pass)$/ }).evaluate((el) => (el as HTMLButtonElement).click());
      const dialog = page.locator("dialog.pass-dialog");
      await expect(dialog).toHaveAttribute("open", "");
      await expect(dialog).toHaveAttribute("aria-modal", "true");
      await expect(keyboard(page), "the dock folds while the dialog is open").toHaveCount(0);
      const fits = await page.evaluate(() => {
        const out: Record<string, { inside: boolean; topmost: boolean; height: number }> = {};
        for (const name of ["Keep playing", "Yes, reveal"]) {
          const button = [...document.querySelectorAll("dialog.pass-dialog button")].find((b) => b.textContent === name)!;
          const r = button.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          out[name] = { inside: r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight, topmost: hit === button, height: r.height };
        }
        return out;
      });
      for (const [name, result] of Object.entries(fits)) {
        expect(result.inside, `${name} is inside the viewport`).toBe(true);
        expect(result.topmost, `${name} is not covered by anything`).toBe(true);
        expect(result.height, `${name} is at least 44px`).toBeGreaterThanOrEqual(44);
      }
      const now = await shell(page);
      for (const key of ["header", "chips", "band"] as const) expect(Math.abs((now[key] ?? -1) - base[key]!), `${key} does not move`).toBeLessThanOrEqual(1);
      if (size.width === 390 && size.height === 760 || size.width === 320) await shot(page, `pass-dialog-${tag}`);
      for (let i = 0; i < 6; i++) { await page.keyboard.press("Tab"); expect(await page.evaluate(() => document.activeElement?.closest("dialog.pass-dialog") !== null), "focus stays in the dialog").toBe(true); }
      await page.keyboard.press("Escape");
      await expect(dialog).not.toHaveAttribute("open", "");
      await page.getByRole("button", { name: /^(Stuck\? Pass this player|Pass)$/ }).evaluate((el) => (el as HTMLButtonElement).click());
      await expect(dialog).toHaveAttribute("open", "");
      await page.mouse.click(2, 2);
      await expect(dialog).not.toHaveAttribute("open", "");
      await page.getByRole("button", { name: /^(Stuck\? Pass this player|Pass)$/ }).evaluate((el) => (el as HTMLButtonElement).click());
      await page.getByRole("button", { name: "Yes, reveal" }).click();
      await expect(page.locator(".found-kicker")).toHaveText("Passed");
      await expect(page.locator(".found-trophy")).toHaveCount(0);
      await expect(page.locator(".found-points")).toHaveText("+0 pts");
      await expect(page.locator(".band-title")).toContainText("Passed");
    });
  }

  test("keyboard haptics are a setting: on by default, buzz once per key, off persists", async ({ page }) => {
    await page.addInitScript(() => {
      const holder = window as unknown as { __buzz: number[][] };
      holder.__buzz = [];
      Object.defineProperty(navigator, "vibrate", { configurable: true, value: (pattern: number): boolean => { holder.__buzz.push([pattern]); return true; } });
    });
    const buzzes = (): Promise<number> => page.evaluate(() => (window as unknown as { __buzz: number[][] }).__buzz.length);
    await open(page, SIZES[1]);
    await startDaily(page);
    await page.getByRole("combobox").click();
    await expect(keyboard(page)).toBeVisible();
    expect(await buzzes()).toBe(0);
    await keyboard(page).getByRole("button", { name: "a", exact: true }).click();
    expect(await buzzes(), "one buzz per key press when on").toBe(1);
    await page.getByRole("button", { name: "Done, hide the on-screen keyboard" }).click();
    await page.getByRole("button", { name: "Menu" }).click();
    await shot(page, "menu-haptics-390x760");
    const toggle = page.getByRole("menuitemcheckbox", { name: /Keyboard haptics/ });
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(await page.evaluate(() => window.localStorage.getItem("proximo:v5:haptics"))).toBe("off");
    await page.reload();
    await page.getByRole("button", { name: /^(Play|Continue)( Connected 7|: player \d of 7)$/ }).click();
    await roundReady(page, 1);
    await page.getByRole("combobox").click();
    await keyboard(page).getByRole("button", { name: "b", exact: true }).click();
    expect(await buzzes(), "no buzz when off, and the choice survived a reload").toBe(0);
    await page.getByRole("button", { name: "Done, hide the on-screen keyboard" }).click();
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("menuitemcheckbox", { name: /Keyboard haptics/ }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("combobox").click();
    await keyboard(page).getByRole("button", { name: "c", exact: true }).click();
    expect(await buzzes()).toBe(1);
  });

  test("jersey colours tie the chips, the found card, the clue and the result strip together", async ({ page }) => {
    test.setTimeout(240_000);
    const franchises: string[] = [];
    page.on("response", async (response) => {
      if (!response.url().includes("/api/guess") || !response.ok()) return;
      const body = (await response.json().catch(() => null)) as { solved?: boolean; answer?: { franchise?: string } } | null;
      if (body?.solved && body.answer?.franchise) franchises.push(body.answer.franchise);
    });
    await open(page, SIZES[1]);
    const answers = await startDaily(page);
    await shot(page, "r1-start-390x760");
    const chips = (): Promise<{ fill: string; digit: string; jersey: string; ratio: number }[]> => page.evaluate(() => {
      const lum = (css: string): number => { const [r, g, b] = (css.match(/\d+(?:\.\d+)?/g) ?? ["0", "0", "0"]).slice(0, 3).map((v) => { const c = parseFloat(v) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
      return [...document.querySelectorAll(".bnode.solved")].map((li) => {
        const after = getComputedStyle(li.querySelector(".bnode-btn")!, "::after");
        const [hi, lo] = [lum(after.backgroundColor), lum(after.color)].sort((x, y) => y - x);
        return { fill: after.backgroundColor, digit: after.color, jersey: getComputedStyle(li).getPropertyValue("--jersey").trim(), ratio: (hi! + 0.05) / (lo! + 0.05) };
      });
    });
    for (let round = 1; round <= 2; round++) { await solve(page, answers[round - 1]!); if (round === 1) await nextPlayer(page, 1); }
    const done = await chips();
    expect(done).toHaveLength(2);
    done.forEach((chip, i) => {
      expect(chip.fill, `chip ${i + 1} is filled with the round's jersey colour`).toBe(rgbOf(teamPalette(franchises[i]!)[0]));
      expect(chip.ratio, `chip ${i + 1} digit contrast`).toBeGreaterThanOrEqual(3);
    });
    const found = await page.evaluate(() => {
      const svg = document.querySelector(".found-jersey svg")!;
      const dots = [...document.querySelectorAll(".linked-dot")].map((el) => getComputedStyle(el).backgroundColor);
      return { height: svg.getBoundingClientRect().height, fills: [...svg.querySelectorAll("path")].map((p) => p.getAttribute("fill")), dots, next: !!document.querySelector(".found-next .next-chip"), nextClue: !!document.querySelector(".found-next .jersey-dot svg") };
    });
    expect(found.height, "the small jersey beside the name").toBeGreaterThanOrEqual(18);
    expect(found.height).toBeLessThanOrEqual(26);
    expect(found.fills).toContain(teamPalette(franchises[1]!)[0]);
    expect(found.dots, "the linked player's dot is that player's chip colour").toEqual([rgbOf(teamPalette(franchises[0]!)[0])]);
    expect(found.next).toBe(true);
    expect(found.nextClue).toBe(true);
    expect(await page.locator(".found-card").evaluate((el) => el.getBoundingClientRect().height)).toBeLessThanOrEqual(200);
    await shot(page, "found-card-390x760");
    await nextPlayer(page, 2);
    const live = await page.evaluate(() => {
      const current = document.querySelector(".bnode.current .bnode-btn")!;
      const ring = getComputedStyle(current, "::after");
      const accent = getComputedStyle(current, "::before");
      const bar = getComputedStyle(document.querySelector(".carry")!, "::before");
      const future = getComputedStyle(document.querySelector(".bnode.locked .bnode-btn")!, "::after");
      const name = document.querySelector(".clue-name")!;
      const dot = document.querySelector(".jersey-dot svg")!.getBoundingClientRect();
      return { ring: ring.borderTopColor, ringWidth: ring.borderTopWidth, accent: accent.backgroundColor, accentSize: [accent.width, accent.height], bar: bar.backgroundColor, barWidth: bar.width, future: future.backgroundColor, name: getComputedStyle(name).color, dotHeight: dot.height };
    });
    expect(live.ring, "the current chip keeps its white outline").toBe("rgb(255, 255, 255)");
    expect(live.accent).toBe(rgbOf(CURRENT_JERSEY));
    expect(live.accentSize).toEqual(["14px", "3px"]);
    expect(live.bar, "clue accent bar is the current jersey colour").toBe(rgbOf(CURRENT_JERSEY));
    expect(live.barWidth).toBe("3px");
    expect(live.future, "future chips stay dim").toBe("rgba(0, 0, 0, 0)");
    expect(live.dotHeight, "the clue jersey is a glyph, not a speck").toBeGreaterThanOrEqual(13);
    const nameColor = live.name;
    const ratio = await page.evaluate((css) => {
      const lum = (c: string): number => { const [r, g, b] = (c.match(/\d+(?:\.\d+)?/g) ?? ["0", "0", "0"]).slice(0, 3).map((v) => { const x = parseFloat(v) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
      const [hi, lo] = [lum(css), lum("rgb(17, 36, 107)")].sort((x, y) => y - x);
      return (hi! + 0.05) / (lo! + 0.05);
    }, nameColor);
    expect(ratio, "the earlier player's name holds 4.5:1 on the clue card").toBeGreaterThanOrEqual(4.5);
    for (let round = 3; round <= 7; round++) {
      await roundReady(page, round);
      if (round === 4) { await guessOther(page, DECOYS.find((name) => !answers.includes(name))!); await shot(page, "clue-r4-390x760"); }
      await solve(page, answers[round - 1]!);
      await nextPlayer(page, round);
    }
    const strip = await page.locator(".result-strip .rchip").evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor));
    expect(strip).toHaveLength(7);
    strip.forEach((fill, i) => expect(fill).toBe(rgbOf(teamPalette(franchises[i]!)[0])));
    await expect(page.locator(".final-card-wrap .found-trophy svg")).toBeVisible();
    await expect(page.locator(".final-card-wrap .found-points")).toHaveText(/^[\d,]+ pts$/);
    await shot(page, "final-390x760");
    expect(PASSED_JERSEY).toBe("#8a96c8");
  });

  for (const size of [SIZES[2], SIZES[3]]) {
    test(`a long reason wraps onto two lines instead of being cut off at ${size.width}x${size.height}`, async ({ page }) => {
      test.setTimeout(90_000);
      const long = "Played for the Bulls and then for the Lakers";
      await page.route("**/api/guess", async (route) => {
        const response = await route.fetch();
        const body = (await response.json()) as { solved?: boolean; reasons?: { kind: string; text: string }[] };
        if (!body.solved) body.reasons = [{ kind: "link", text: long }];
        await route.fulfill({ response, json: body });
      });
      await open(page, size);
      const answers = await startDaily(page);
      const decoys = DECOYS.filter((name) => !answers.includes(name));
      await guessOther(page, decoys[0]!);
      await guessOther(page, decoys[1]!);
      const measure = (selector: string): Promise<{ text: string; lines: number; fits: boolean; inside: boolean }> => page.evaluate((sel) => {
        const el = document.querySelector<HTMLElement>(sel)!;
        const row = el.closest("li")!.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
        return { text: el.innerText, lines: Math.round(box.height / lineHeight), fits: el.scrollWidth <= el.clientWidth + 1, inside: box.left >= row.left - 1 && box.right <= row.right + 1 };
      }, selector);
      const latest = await measure(".feed .row.is-latest .why");
      expect(latest.text, "no truncation on the latest row").toBe(long);
      expect(latest.lines, "at most two lines").toBeLessThanOrEqual(2);
      expect(latest.fits && latest.inside).toBe(true);
      expect(await page.locator(".feed .row.is-latest .row-btn").evaluate((el) => el.getBoundingClientRect().height), "the latest row reserves two lines").toBeGreaterThanOrEqual(size.height <= 600 ? 48 : 60);
      const other = page.locator(".feed .row:not(.is-latest) .row-btn").first();
      await other.click();
      const expanded = await measure(".feed .row.open:not(.is-latest) .why");
      expect(expanded.text).toBe(long);
      expect(expanded.lines).toBeLessThanOrEqual(2);
      expect(expanded.fits && expanded.inside).toBe(true);
      expect((await shell(page)).horizontal, "no horizontal overflow").toBe(false);
      if (size.width === 360) await shot(page, "long-reason-360x640");
    });
  }

  test("key terms in clues and reasons stand out and keep their contrast", async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, SIZES[1]);
    const answers = await startDaily(page);
    for (let round = 1; round <= 3; round++) { await solve(page, answers[round - 1]!); if (round < 3) await nextPlayer(page, round); }
    await expect(page.locator(".found-next .term-strong").first()).toBeVisible();
    await nextPlayer(page, 3);
    const decoys = DECOYS.filter((name) => !answers.includes(name));
    await guessOther(page, decoys[0]!);
    const look = await page.evaluate(() => {
      const lum = (c: string): number => { const [r, g, b] = (c.match(/\d+(?:\.\d+)?/g) ?? ["0", "0", "0"]).slice(0, 3).map((v) => { const x = parseFloat(v) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
      const ratio = (fg: string, bg: string): number => { const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x); return (hi! + 0.05) / (lo! + 0.05); };
      const panel = getComputedStyle(document.querySelector(".carry")!).backgroundColor;
      const strong = document.querySelector(".clue-line .term-strong")!;
      const weak = document.querySelector(".clue-line .term-weak")!;
      const ref = document.querySelector(".clue-line .clue-ref")!;
      const name = document.querySelector(".clue-line .clue-name")!;
      return {
        strongWeight: getComputedStyle(strong).fontWeight, weakWeight: getComputedStyle(weak).fontWeight,
        strongContrast: ratio(getComputedStyle(strong).color, panel), weakContrast: ratio(getComputedStyle(weak).color, panel), nameContrast: ratio(getComputedStyle(name).color, panel), refContrast: ratio(getComputedStyle(ref).color, panel),
        refTransform: getComputedStyle(ref).textTransform, refSize: getComputedStyle(ref).fontSize, strongText: strong.textContent, weakText: weak.textContent,
        brighter: lum(getComputedStyle(strong).color) > lum(getComputedStyle(weak).color),
      };
    });
    expect(look.strongWeight).toBe("700");
    expect(Number(look.weakWeight)).toBeLessThan(700);
    expect(look.brighter, "the fact is brighter than its connector").toBe(true);
    for (const [label, value] of Object.entries({ strong: look.strongContrast, weak: look.weakContrast, name: look.nameContrast, ref: look.refContrast })) expect(value, `${label} contrast`).toBeGreaterThanOrEqual(4.5);
    expect(look.refTransform).toBe("uppercase");
    expect(look.refSize).toBe("12px");
    const row = page.locator(".feed .row.is-latest .why");
    await expect(row.locator(".term-strong").first()).toBeVisible();
    await shot(page, "clue-key-terms-390x760");
  });

  test("the hint button is a filled button and revealed hints are filled rows with a number chip", async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, SIZES[1]);
    await startDaily(page);
    await shot(page, "hint-button-r1-390x760");
    const button = page.locator(".hints-reveal .hint-btn");
    expect(await button.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(42, 91, 215)");
    await button.click();
    await expect(page.locator(".hints-texts .hint.open")).toHaveCount(1);
    const row = await page.locator(".hints-texts .hint.open").evaluate((el) => ({ background: getComputedStyle(el).backgroundColor, chip: getComputedStyle(el.querySelector(".hint-n")!).backgroundColor, chipText: el.querySelector(".hint-n")!.textContent }));
    expect(row.background).toBe("rgb(17, 36, 107)");
    expect(row.chip).toBe("rgb(42, 91, 215)");
    expect(row.chipText).toMatch(/^\d$/);
    await shot(page, "hint-revealed-390x760");
  });

  test("the haptics setting only exists with the custom keyboard", async ({ page }) => {
    await skipHowTo(page);
    await page.setViewportSize(SIZES[1]);
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(page.getByRole("menuitemcheckbox", { name: /Keyboard haptics/ })).toHaveCount(0);
    await expect(page.getByRole("menuitemcheckbox", { name: /Sound/ })).toBeVisible();
  });

  test("the status band says how you are playing, live", async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, SIZES[1]);
    const answers = await startDaily(page);
    const line = page.locator(".band-line");
    await expect(line).toHaveText("Best -- · 0 guesses · 1 hint");
    const decoys = DECOYS.filter((name) => !answers.includes(name));
    await guessOther(page, decoys[0]!);
    await expect(line).toHaveText(/^Best #[\d,]+ · 1 guess · 1 hint$/);
    await guessOther(page, decoys[1]!);
    await expect(line).toHaveText(/^Best #[\d,]+ · 2 guesses · 1 hint$/);
    await page.locator(".hints-reveal .hint-btn").click();
    await expect(line).toHaveText(/^Best #[\d,]+ · 2 guesses · 2 hints$/);
    await expect(page.locator(".band-title")).toContainText("Warm-up");
    await expect(page.locator(".band-name")).toBeVisible();
    expect(await line.evaluate((el) => getComputedStyle(el).fontSize)).toBe("12px");
    if (SHOTS) await page.locator(".hud").screenshot({ path: `${SHOTS}/shell-status-band.png` });
    await page.setViewportSize({ width: 320, height: 568 });
    await expect(page.locator(".band-name"), "the band name gives way on the narrowest screens").toBeHidden();
  });
});
