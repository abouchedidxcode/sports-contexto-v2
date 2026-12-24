import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { answersFor, axeViolations, dailyRef, hasHorizontalScroll, playAll, skipHowTo, startDaily, stubShare } from "./lineup-helpers";
import { smallTargets } from "./launch-helpers";

const HOUR = 3_600_000;
async function stubGames(page: Page, status = 200): Promise<void> {
  const start = Date.now() + HOUR;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(Date.now());
  const game = { day, start: new Date(start).toISOString(), end: new Date(start + 2.5 * HOUR).toISOString(), timeConfirmed: true, away: "DEN", home: "GSW", neutral: false, channel: "ESPN", path: "/nba/denver-nuggets-at-golden-state-warriors/" };
  await page.route("**/api/games", (route) => route.fulfill({ status, json: { games: [game] } }));
}
async function finishDaily(page: Page): Promise<void> {
  await stubShare(page);
  await skipHowTo(page);
  await startDaily(page);
  await playAll(page, await answersFor(page, await dailyRef(page)));
}

test("the daily results list the day's games and link to their pages", async ({ page }) => {
  test.setTimeout(120_000);
  await stubGames(page);
  await finishDaily(page);
  const card = page.getByRole("region", { name: "NBA games on TV today" });
  await expect(card).toBeVisible();
  await expect(card.locator('a[href^="https://watchmysports.com/nba/denver-nuggets-at-golden-state-warriors/?utm_source=proximo"]')).toBeVisible();
  expect(await hasHorizontalScroll(page)).toBe(false);
  expect(await smallTargets(page)).toEqual([]);
  expect(await axeViolations(page, "results with games")).toEqual([]);
});

test("the results screen is complete without the card when games cannot be loaded", async ({ page }) => {
  test.setTimeout(120_000);
  await stubGames(page, 500);
  await finishDaily(page);
  await expect(page.getByRole("button", { name: "Play another chain" })).toBeVisible();
  await expect(page.locator(".tv-card")).toHaveCount(0);
});
