import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { answersFor, dailyRef, decoys, guessOther, nextPlayer, pass, skipHowTo, solve, startDaily, guessRows } from "./lineup-helpers";
import { ZONE_LABEL } from "../lib/shared/types";

async function begin(page: Page): Promise<string[]> {
  await skipHowTo(page);
  await startDaily(page);
  return answersFor(page, await dailyRef(page));
}

test.describe("what the default screen explains", () => {
  test.beforeEach(({ browserName }, info) => { void browserName; test.skip(info.project.name !== "desktop", "the default shell runs in the desktop project"); });

  test("Pass says what it costs before it does anything", async ({ page }) => {
    await begin(page);
    await page.getByRole("button", { name: "Pass", exact: true }).click();
    await expect(page.locator(".passbar")).toContainText("Pass this player for 0 points?");
    await expect(page.getByRole("button", { name: "Keep playing" })).toBeFocused();
  });

  test("the clock says what the player is worth and what the countdown is for; Reveal names the next hint and its cost", async ({ page }) => {
    await begin(page);
    const clock = page.getByRole("group", { name: "Shot clock" });
    await expect(clock).toContainText("Worth 220 pts");
    await expect(clock).toContainText("Next hint drops at 0");
    await expect(page.locator(".reveal-named")).toHaveText(/Reveal Teams\s*−\s*90 pts/);
  });

  test("each new guess is pinned above the earlier ones as the same small row, never a zone name, a LATEST tag or the pool size", async ({ page }) => {
    const answers = await begin(page);
    const zoneNames = Object.entries(ZONE_LABEL).filter(([zone]) => zone !== "target").map(([, label]) => label.toLowerCase());
    for (const [i, name] of decoys(answers[0]!, 3).entries()) {
      await guessOther(page, name);
      await expect(page.locator(".feed .row"), "the list holds only the guesses before it").toHaveCount(i);
      const text = (await page.locator(".latest-row").innerText()).toLowerCase();
      expect(text).not.toMatch(/\bof [\d,]{3,}\b|latest/);
      for (const zone of zoneNames) expect(text, zone).not.toContain(zone);
    }
    await expect(page.locator(".latest")).toHaveCount(0);
    const pinned = await page.locator(".latest-row .row").evaluate((el) => el.getBoundingClientRect().height);
    expect(pinned, "the pinned row is a history-sized row, not a card").toBeLessThanOrEqual(80);
  });

  test("the play screen drops the duplicates: no Closest cell in the scorebug, no difficulty dots, no zone label on history rows", async ({ page }) => {
    const answers = await begin(page);
    for (const name of decoys(answers[0]!, 2)) await guessOther(page, name);
    await expect(page.locator(".hud-cell.right")).toBeHidden();
    await expect(page.locator(".ladder")).toHaveCount(0);
    const label = await page.locator(".feed .row .zl").first().evaluate((el) => { const box = el.getBoundingClientRect(); return { width: box.width, height: box.height }; });
    expect(label.width, "the zone label stays for screen readers but takes no visible space").toBeLessThanOrEqual(1);
  });

  test("the between-rounds screen lays out all four point outcomes and lights the one that was earned", async ({ page }) => {
    const answers = await begin(page);
    await solve(page, answers[0]!);
    const tiers = page.locator(".points-ladder li");
    await expect(tiers).toHaveCount(4);
    expect(await tiers.locator(".num").allInnerTexts()).toEqual(["220", "130", "80", "40"]);
    await expect(page.locator(".points-ladder li.is-yours")).toHaveCount(1);
    await expect(page.locator(".points-ladder li.is-yours")).toContainText("220");
    await expect(page.locator(".points-ladder li.is-yours")).toContainText("No hints");
    await expect(page.locator(".points-ladder .you-tag")).toHaveText("You");
    await expect(page.locator(".points-note, .clear-break")).toHaveCount(0);
    await nextPlayer(page, 1);
  });

  test("after a pass no outcome is lit, because a pass scores nothing", async ({ page }) => {
    await begin(page);
    await pass(page);
    await expect(page.locator(".points-ladder li")).toHaveCount(4);
    await expect(page.locator(".points-ladder li.is-yours")).toHaveCount(0);
    await expect(page.locator(".tally .score")).toHaveText("+0");
  });

  test("on a phone, four-digit ranks fit their box and every name in the history lines up", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const answers = await begin(page);
    for (const name of decoys(answers[0]!, 8)) await guessOther(page, name);
    const rows = await guessRows(page).evaluateAll((els) => els.map((row) => {
      const rank = row.querySelector(".rk") as HTMLElement;
      return { fits: rank.scrollWidth <= rank.clientWidth + 1, left: Math.round((row.querySelector(".nm") as HTMLElement).getBoundingClientRect().left) };
    }));
    expect(rows.every((row) => row.fits), "a rank spills out of its box").toBe(true);
    expect(new Set(rows.map((row) => row.left)).size, "names start at different positions").toBe(1);
  });
});
