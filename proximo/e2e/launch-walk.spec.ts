import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { PLAYER_MAX, SHOT_TIERS, roundPoints } from "../engine/scoring";
import { FORBIDDEN, answersFor, dailyRef, decoys, guessOther, nextPlayer, openMenu, pageText, playRound, roundReady, solve, stubShare } from "./lineup-helpers";
import { inspect, saveFindings, type Finding } from "./launch-helpers";

const VIEWPORTS = [
  { width: 1280, height: 800 }, { width: 390, height: 844 }, { width: 320, height: 568 }, { width: 844, height: 390 },
] as const;
const SUFFIX = /^(Jr\.?|Sr\.?|II|III|IV|\(\d{4}\))$/;

async function checkScoreSlide(page: Page): Promise<void> {
  const dialog = page.getByRole("dialog", { name: "How to play" });
  await expect(dialog.getByRole("heading", { level: 2 })).toHaveText("Score and share");
  const text = (await dialog.innerText()).toLowerCase();
  expect(text).toContain(`up to ${PLAYER_MAX}`);
  const example = await dialog.locator(".ht-score .num").allInnerTexts();
  expect(example).toEqual([`+${SHOT_TIERS[0]?.points}`, `+${SHOT_TIERS[2]?.points}`]);
  expect(text).toContain("great night");
  expect(await page.getByRole("dialog").innerText()).toContain("New chain daily");
}

for (const viewport of VIEWPORTS) {
  const tag = `${viewport.width}x${viewport.height}`;
  test.describe(`launch walk ${tag}`, () => {
    test.use({ viewport, isMobile: viewport.width < 900, hasTouch: viewport.width < 900 });
    test.beforeEach(async ({}, testInfo) => { test.skip(testInfo.project.name !== "desktop", "explicit viewports; run once in the desktop project"); });

    test("title -> How to (3 slides) -> full chain -> final screen -> Play another chain", async ({ page }) => {
      test.setTimeout(300_000);
      const findings: Finding[] = [];
      const runtime: string[] = [];
      page.on("pageerror", (error) => runtime.push(`pageerror: ${error.message}`));
      page.on("console", (message) => { if (message.type() === "error") runtime.push(`console: ${message.text()}`); });
      page.on("response", (response) => { if (response.status() >= 400) runtime.push(`http ${response.status()} ${response.url()}`); });
      await stubShare(page);
      await page.goto("/");
      const dialog = page.getByRole("dialog", { name: "How to play" });
      await expect(dialog).toBeVisible();
      const titles: string[] = [];
      for (let slide = 1; slide <= 3; slide++) {
        titles.push(await dialog.getByRole("heading", { level: 2 }).innerText());
        if (slide === 3) await checkScoreSlide(page);
        await inspect(page, `howto-slide${slide}`, findings, { shotTag: tag });
        if (slide < 3) await dialog.getByRole("button", { name: "Next", exact: true }).click();
      }
      expect(titles).toHaveLength(3);
      await dialog.getByRole("button", { name: "Play", exact: true }).click();
      await roundReady(page, 1);
      await page.getByRole("button", { name: /back to the title screen/ }).click();
      await expect(page.getByRole("button", { name: "Play Connected 7" })).toBeEnabled();
      await inspect(page, "title", findings, { shotTag: tag });
      await openMenu(page);
      await inspect(page, "menu", findings);
      await page.getByRole("menuitem", { name: "Stats", exact: true }).click();
      await inspect(page, "stats", findings);
      await page.keyboard.press("Escape");

      const ref = await dailyRef(page);
      const answers = await answersFor(page, ref);
      await page.getByRole("button", { name: "Play Connected 7" }).click();
      await roundReady(page, 1);
      await inspect(page, "round1-empty", findings, { shotTag: tag });
      await page.getByRole("button", { name: /Hint 2/ }).click();
      for (const name of decoys(answers[0]!, 3)) await guessOther(page, name);
      await inspect(page, "round1-guesses", findings, { shotTag: tag });
      await page.getByRole("combobox").fill("Gian");
      await expect(page.getByRole("option").first()).toBeVisible();
      await inspect(page, "round1-suggestions", findings);
      await page.getByRole("combobox").fill("");
      await solve(page, answers[0]!);
      await inspect(page, "round1-clear", findings, { shotTag: tag });
      await nextPlayer(page, 1);
      await inspect(page, "round2-connection", findings, { shotTag: tag });
      await page.locator(".bnode-btn:not([disabled])").first().click();
      await expect(page.getByRole("dialog", { name: "Player 1 review" })).toBeVisible();
      await inspect(page, "review", findings);
      await page.keyboard.press("Escape");
      await playRound(page, 2, answers[1]!);
      await nextPlayer(page, 2);

      // The Score slide's SWISH example must match a real round: player 3 found on guess 4, before any clock hint.
      await roundReady(page, 3);
      for (const name of decoys(answers[2]!, 3)) await guessOther(page, name);
      await solve(page, answers[2]!);
      await expect(page.locator(".tally .score")).toHaveText(`+${roundPoints("solved", 0)}`);
      await nextPlayer(page, 3);
      for (let round = 4; round <= 7; round++) { await playRound(page, round, answers[round - 1]!); await nextPlayer(page, round); }

      const final = page.getByRole("region", { name: "Final results" });
      await expect(final).toBeVisible();
      const nodes = final.locator("figure.network .net-node");
      await expect(nodes).toHaveCount(7);
      const labels = await final.locator("figure.network .net-name").allTextContents();
      expect(labels).toHaveLength(7);
      labels.forEach((label, index) => {
        const words = answers[index]!.replace(/\([^)]*\)/g, " ").replace(/[.,]/g, " ").split(/\s+/).filter((w) => w !== "" && !/^(jr|sr|ii|iii|iv|v)$/i.test(w));
        const last = words[words.length - 1] ?? "";
        const expected = last.length > 9 ? `${last.slice(0, 8)}.` : last;
        if (SUFFIX.test(label)) findings.push({ screen: "final-network", kind: "bad-surname-label", detail: `node ${index + 1} shows "${label}" for ${answers[index]}` });
        expect(label).toBe(expected);
      });
      const linkItems = await final.locator(".net-link").count();
      const aria = await final.locator("figure.network svg[role=img]").getAttribute("aria-label");
      expect(aria).toBe(`${linkItems} links connect your 7 players`);
      await inspect(page, "final", findings, { shotTag: tag });
      await expect(final.getByRole("img", { name: /score card/ })).toHaveCount(0);
      await final.getByRole("button", { name: "Share score", exact: true }).click();
      const shared = await page.evaluate(() => (window as unknown as { __shared: string[] }).__shared);
      expect(shared).toHaveLength(1);
      expect(shared[0]).toContain(`${linkItems} links`);
      for (const name of answers) {
        expect(shared[0], `share text names ${name}`).not.toContain(name);
        const surname = name.split(" ").slice(-1)[0]!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        expect(shared[0], `share text contains surname of ${name}`).not.toMatch(new RegExp(`\\b${surname}\\b`, "i"));
      }
      expect(FORBIDDEN.test(await pageText(page))).toBe(false);
      await final.getByRole("button", { name: "Play another chain" }).click();
      await roundReady(page, 1);
      await inspect(page, "random-round1", findings, { shotTag: tag });
      saveFindings(tag, findings);
      expect(runtime.filter((line) => !/favicon/.test(line)), runtime.join("\n")).toEqual([]);
      expect(findings.filter((f) => f.kind === "horizontal-scroll"), "horizontal scroll").toEqual([]);
      expect(findings.filter((f) => f.kind === "axe").map((f) => f.detail), "axe wcag2a/aa").toEqual([]);
      test.info().annotations.push({ type: "advisory", description: `${findings.filter((f) => f.kind === "tap-target<44").length} tap targets under 44px, ${findings.filter((f) => f.kind === "text<12px").length} text runs under 12px, ${findings.filter((f) => f.kind === "bad-surname-label").length} bad surname labels (see ux-${tag}.json)` });
    });
  });
}
