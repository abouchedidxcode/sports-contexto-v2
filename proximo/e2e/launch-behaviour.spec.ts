import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { roundPoints } from "../engine/scoring";
import { latestName, FORBIDDEN, answersFor, dailyRef, decoys, guessOther, nextPlayer, pageText, pass, pick, playRound, roundReady, skipHowTo, solve, startDaily, guessRows } from "./lineup-helpers";
import { EVIDENCE_DIR } from "./launch-helpers";
import fs from "node:fs";

test.beforeEach(async ({}, testInfo) => { test.skip(testInfo.project.name !== "desktop", "explicit viewport; run once in the desktop project"); });

async function begin(page: Page): Promise<string[]> {
  await skipHowTo(page);
  await startDaily(page);
  return answersFor(page, await dailyRef(page));
}
const resume = async (page: Page): Promise<void> => {
  await page.reload();
  await page.getByRole("button", { name: /^(Play Connected 7|Continue: player \d of 7)$/ }).click();
};
const focusLabel = (page: Page): Promise<string> => page.evaluate(() => {
  const el = document.activeElement as HTMLElement | null;
  if (!el || el === document.body) return "BODY";
  return `${el.tagName.toLowerCase()}:${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40)}`;
});

test.describe("keyboard-only play", () => {
  test("a whole chain can be played with the keyboard; focus order is logical and never lost", async ({ page }) => {
    test.setTimeout(240_000);
    const notes: string[] = [];
    await skipHowTo(page);
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Play Connected 7" })).toBeEnabled();
    const stops: string[] = [];
    for (let i = 0; i < 6; i++) { await page.keyboard.press("Tab"); stops.push(await focusLabel(page)); }
    notes.push(`title tab order: ${stops.join(" > ")}`);
    expect(stops.some((s) => /Play Connected 7/.test(s)), `tab stops: ${stops.join(" > ")}`).toBe(true);
    let guard = 0;
    while (!(await focusLabel(page)).includes("Play Connected 7") && guard++ < 10) await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await roundReady(page, 1);
    const answers = await answersFor(page, await dailyRef(page));
    const typeAndPick = async (name: string): Promise<void> => {
      await page.getByRole("combobox").focus();
      await page.keyboard.type(name, { delay: 5 });
      const options = page.getByRole("option");
      await expect(options.first().locator(".nm")).toBeVisible();
      const names = await options.locator(".nm").allTextContents();
      const at = names.indexOf(name);
      expect(at, `${name} is among the suggestions ${names.join(", ")}`).toBeGreaterThanOrEqual(0);
      for (let i = 0; i < at; i++) await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
    };
    for (let round = 1; round <= 7; round++) {
      await roundReady(page, round);
      if (round === 1) {
        const order: string[] = [];
        await page.getByRole("combobox").focus();
        for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); const label = await focusLabel(page); if (label === "BODY") break; order.push(label); }
        notes.push(`round 1 tab order after the search box (until focus leaves the page): ${order.join(" > ")}`);
        expect(order.some((label) => /:Pass$|Pass (this )?player/.test(label)), `the Pass control is reachable by keyboard: ${order.join(" > ")}`).toBe(true);
        await page.getByRole("combobox").focus();
        await typeAndPick(decoys(answers[0]!, 1)[0]!);
        await expect(latestName(page)).toHaveText(decoys(answers[0]!, 1)[0]!);
      }
      await typeAndPick(answers[round - 1]!);
      await expect(page.locator(".reveal-name")).toHaveText(answers[round - 1]!);
      notes.push(`round ${round} clear: focus on ${await focusLabel(page)}`);
      for (let i = 0; i < 12 && !(await focusLabel(page)).includes(round < 7 ? "Continue" : "See your chain"); i++) await page.keyboard.press("Tab");
      expect(await focusLabel(page)).toContain(round < 7 ? "Continue" : "See your chain");
      await page.keyboard.press("Enter");
    }
    await expect(page.getByRole("region", { name: "Final results" })).toBeVisible();
    notes.push(`final: focus on ${await focusLabel(page)}`);
    fs.writeFileSync(`${EVIDENCE_DIR}/keyboard-notes.json`, JSON.stringify(notes, null, 1));
  });

  test("Escape closes the menu and returns focus to the Menu button; the How to dialog traps and restores focus", async ({ page }) => {
    await skipHowTo(page);
    await page.goto("/");
    const menu = page.getByRole("button", { name: "Menu", exact: true });
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    expect(await focusLabel(page)).toBe("button:Menu");
    await page.getByRole("button", { name: "How to play" }).focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "How to play" });
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 8; i++) { await page.keyboard.press("Tab"); expect(await page.evaluate(() => document.activeElement === document.body || document.activeElement?.closest("dialog") != null), "focus moved to a page element behind the modal").toBe(true); }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    expect(await focusLabel(page)).toContain("How to play");
  });
});

test.describe("reduced motion", () => {
  const infinite = (page: Page): Promise<string[]> => page.evaluate(() => document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations === Infinity).map((a) => (a as CSSAnimation).animationName ?? "?"));

  test("title reel stops under prefers-reduced-motion; play screens never run an infinite animation", async ({ page }) => {
    await skipHowTo(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Play Connected 7" })).toBeEnabled();
    expect(await infinite(page), "reduced motion: infinite animations on the title").toEqual([]);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.reload();
    await expect(page.getByRole("button", { name: "Play Connected 7" })).toBeEnabled();
    await page.getByRole("button", { name: "Play Connected 7" }).click();
    await roundReady(page, 1);
    await page.waitForTimeout(1000);
    expect(await infinite(page), "default motion: infinite animations during play").toEqual([]);
  });
});

test.describe("long rounds, pass and resume", () => {
  test("30 guesses are accepted, the latest is in the history exactly once after reload, and the round is still solvable at the floor", async ({ page }) => {
    test.setTimeout(240_000);
    const answers = await begin(page);
    const names = decoys(answers[0]!, 34).slice(0, 30);
    expect(names).toHaveLength(30);
    for (const name of names) await guessOther(page, name);
    await resume(page);
    await roundReady(page, 1);
    await expect(guessRows(page)).toHaveCount(30);
    await expect(latestName(page)).toHaveText(names[29]!);
    await expect(guessRows(page).filter({ hasText: names[29]! })).toHaveCount(1);
    await solve(page, answers[0]!);
    await expect(page.locator(".tally .score")).toHaveText(`+${roundPoints("solved", 0)}`);
    expect(FORBIDDEN.test(await pageText(page))).toBe(false);
  });

  test("resume after reload at every phase: fresh round, mid-round, cleared, passed, final, random chain", async ({ page }) => {
    test.setTimeout(240_000);
    const answers = await begin(page);
    const score = (): Promise<string> => page.getByLabel("Scoreboard").locator(".score").innerText();
    await resume(page);
    await roundReady(page, 1);
    await expect(page.locator(".deck-card.is-1")).toContainText("Position");
    await guessOther(page, decoys(answers[0]!, 1)[0]!);
    await resume(page);
    await roundReady(page, 1);
    await expect(guessRows(page)).toHaveCount(1);
    await solve(page, answers[0]!);
    await resume(page);
    await expect(page.locator(".reveal-name")).toHaveText(answers[0]!);
    await nextPlayer(page, 1);
    const before = await score();
    await resume(page);
    await roundReady(page, 2);
    expect(await score()).toBe(before);
    await guessOther(page, decoys(answers[1]!, 1)[0]!);
    await pass(page);
    await resume(page);
    await expect(page.locator("section.clear[aria-label='Player passed']")).toBeVisible();
    expect(await page.locator(".tally .score").innerText()).toBe("+0");
    await nextPlayer(page, 2);
    for (let round = 3; round <= 7; round++) { await playRound(page, round, answers[round - 1]!); await nextPlayer(page, round); }
    const final = page.getByRole("region", { name: "Final results" });
    await expect(final).toBeVisible();
    const finalScore = await final.locator(".big-score").getAttribute("aria-label");
    await page.reload();
    await page.getByRole("button", { name: "View today's results" }).click();
    await expect(final.locator(".big-score")).toHaveAttribute("aria-label", finalScore ?? "");
    await page.reload();
    await page.getByRole("button", { name: "Play another chain" }).click();
    await roundReady(page, 1);
    await guessOther(page, "LeBron James");
    await page.reload();
    await page.getByRole("button", { name: "Continue random chain" }).click();
    await roundReady(page, 1);
    await expect(guessRows(page)).toHaveCount(1);
    await pick(page, "Stephen Curry");
    await expect(guessRows(page)).toHaveCount(2);
  });
});


test.describe("server pushback and offline", () => {
  test("a 429 and a dropped connection give calm copy, keep the typed guess list intact, and play continues afterwards", async ({ page }) => {
    const answers = await begin(page);
    const [first, second] = decoys(answers[0]!, 2) as [string, string];
    await guessOther(page, first);
    await page.route("**/api/guess", (route) => route.fulfill({ status: 429, contentType: "application/json", headers: { "Retry-After": "30" }, body: JSON.stringify({ error: "slow-down" }) }));
    await pick(page, second);
    await expect(page.getByText("Too many requests in a short time. Wait a few seconds and try again.")).toBeVisible();
    await expect(guessRows(page)).toHaveCount(1);
    expect(FORBIDDEN.test(await pageText(page))).toBe(false);
    await page.unroute("**/api/guess");
    await page.route("**/api/guess", (route) => route.abort("connectionreset"));
    await pick(page, second);
    await expect(page.getByText(/Could not .*progress is saved on this device/)).toBeVisible();
    expect(FORBIDDEN.test(await pageText(page))).toBe(false);
    await page.unroute("**/api/guess");
    await guessOther(page, second);
    await expect(guessRows(page)).toHaveCount(2);
  });
});
