import fs from "node:fs";
import { expect, test } from "./fixtures";
import {
  BASE, TITLES, answersFor, clickMenu, dailyRef, decoys, guessOther, newRandomRef, nextPlayer, openMenu, openTitle, pick, playAll,
  playRound, practiceRef, roundReady, skipHowTo, solve, startDaily, startRandom, stubShare, toTitleViaMenu,
} from "./lineup-helpers";

const TOTAL = BASE.reduce((a, b) => a + b, 0);

test.describe("title screen, header and How to", () => {
  test("title shows one adaptive primary button, How to play and a quiet random chain", async ({ page }) => {
    await skipHowTo(page);
    await openTitle(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Guess the NBA player. Connect the seven.");
    await expect(page.getByRole("button", { name: "Play Connected 7", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "How to play", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Play a random chain" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Unlimited play|Practice/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "View today's results" })).toHaveCount(0);
    await expect(page.locator("header.masthead").getByRole("button", { name: /Proximo Hoops/ })).toBeVisible();
    await expect(page.locator("header.masthead")).toContainText("Hoops");
    await expect(page.getByText(/Streak \d/)).toHaveCount(0);
    await expect(page.locator(".reel-track").first()).toBeAttached();
  });

  test("the streak shows only when it is above zero", async ({ page }) => {
    await skipHowTo(page);
    await page.addInitScript(() => {
      window.localStorage.setItem("proximo:v3:stats", JSON.stringify({ completed: 2, streak: 2, bestStreak: 2, lastCompletedDaily: 100000, bestScore: 3000, totalScore: 6000, grades: { STARTER: 2 } }));
    });
    await openTitle(page);
    await expect(page.getByText("Streak 2")).toBeVisible();
  });

  test("header Menu is on every screen; items open and close it; Title screen only on play screens", async ({ page }) => {
    await skipHowTo(page);
    await openTitle(page);
    const header = page.locator("header.masthead");
    const menu = header.getByRole("button", { name: "Menu", exact: true });
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("menuitem", { name: "How to", exact: true })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Stats", exact: true })).toBeVisible();
    await expect(page.getByRole("menuitemcheckbox", { name: /Sound: (on|off)/ })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Title screen" })).toHaveCount(0);
    await menu.click();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await openMenu(page);
    await page.getByRole("menuitem", { name: "Stats", exact: true }).click();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Play Connected 7" }).click();
    await roundReady(page, 1);
    await expect(menu).toBeVisible();
    await menu.click();
    await expect(page.getByRole("menuitem", { name: "Title screen", exact: true })).toBeVisible();
    await menu.click();
    const answers = await answersFor(page, await dailyRef(page));
    await pick(page, answers[0]!);
    await expect(page.locator(".reveal-name")).toBeVisible();
    await expect(menu).toBeVisible();
    await toTitleViaMenu(page);
    await expect(page.getByRole("button", { name: /^Continue: player \d of 7$/ })).toBeVisible();
    await playAllFromTitle(page, answers);
    await expect(menu).toBeVisible();
  });

  test("first visit shows a dismissable three-slide How to that stays closed after reload", async ({ page }) => {
    await page.goto("/");
    const dialog = page.getByRole("dialog", { name: "How to play" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("1/3");
    await dialog.getByRole("button", { name: "Skip" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("button", { name: "Play Connected 7" })).toBeEnabled();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("How to tutorial: Next, Back, Skip and Play", async ({ page }) => {
    await skipHowTo(page);
    await openTitle(page);
    await page.getByRole("button", { name: "How to play", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "How to play" });
    const titles = ["Guess the mystery players", "Use the clues", "Score and share"];
    await expect(dialog.getByRole("button", { name: "Back" })).toHaveCount(0);
    for (let slide = 0; slide < 3; slide++) {
      await expect(dialog).toContainText(`${slide + 1}/3`);
      await expect(dialog.getByRole("heading", { level: 2 })).toHaveText(titles[slide]!);
      if (slide < 2) await dialog.getByRole("button", { name: "Next", exact: true }).click();
    }
    await expect(dialog.getByRole("button", { name: "Next", exact: true })).toHaveCount(0);
    await dialog.getByRole("button", { name: "Back" }).click();
    await expect(dialog).toContainText("2/3");
    await dialog.getByRole("button", { name: "Next", exact: true }).click();
    await dialog.getByRole("button", { name: "Play", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator(".deck-card.is-1")).toContainText("Position");
    // Reopening from the title starts again at slide 1; Skip closes at any slide.
    await openTitle(page);
    await page.getByRole("button", { name: "How to play", exact: true }).click();
    await expect(dialog).toContainText("1/3");
    await dialog.getByRole("button", { name: "Next", exact: true }).click();
    await dialog.getByRole("button", { name: "Skip" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("How to closes with Escape and reopens from the Menu; Stats opens", async ({ page }) => {
    await skipHowTo(page);
    await openTitle(page);
    await clickMenu(page, "How to");
    await expect(page.getByRole("dialog", { name: "How to play" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await clickMenu(page, "Stats");
    const stats = page.getByRole("dialog", { name: "Your stats" });
    await expect(stats).toContainText("Chains");
    await expect(stats).toContainText("Daily chains only. Random chains do not count.");
    await stats.getByRole("button", { name: "Close Your stats" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

async function playAllFromTitle(page: import("@playwright/test").Page, answers: string[]): Promise<void> {
  await page.getByRole("button", { name: /^Continue: player \d of 7$/ }).click();
  await expect(page.locator(".reveal-name")).toHaveText(answers[0]!);
  await nextPlayer(page, 1);
  await playAll(page, answers, 2);
}

test.describe("full chain", () => {
  test("seven rounds to the final results with correct answers", async ({ page }) => {
    test.setTimeout(150_000);
    const events: string[] = [];
    page.on("request", (request) => {
      if (request.method() !== "POST" || !request.url().endsWith("/api/event")) return;
      const name = (request.postDataJSON() as { name?: string } | null)?.name;
      if (name) events.push(name);
    });
    await skipHowTo(page);
    await stubShare(page);
    await startDaily(page);
    const answers = await answersFor(page, await dailyRef(page));
    expect(new Set(answers).size).toBe(7);
    let running = 0;
    for (let round = 1; round <= 7; round++) {
      await roundReady(page, round);
      await expect(page.getByRole("region", { name: `Mystery player ${round} of 7` })).toContainText(`Player ${round} of 7`);
      await expect(page.locator(".hud-now")).toContainText(`Player ${round} of 7 · ${TITLES[round - 1]![0]}${TITLES[round - 1]!.slice(1).toLowerCase()}`);
      await expect(page.getByLabel("Scoreboard").locator(".score")).toHaveText(running.toLocaleString("en-US"));
      await pick(page, answers[round - 1]!);
      await expect(page.locator(".reveal-name")).toHaveText(answers[round - 1]!);
      await expect(page.locator("section.clear[aria-label='Player found']")).toBeVisible();
      await expect(page.locator(".tally .score")).toHaveText(`+${BASE[round - 1]!.toLocaleString("en-US")}`);
      await expect(page.locator(".points-ladder li.is-yours")).toContainText("No hints");
      running += BASE[round - 1]!;
      await expect(page.getByLabel("Scoreboard").locator(".score")).toHaveText(running.toLocaleString("en-US"));
      await nextPlayer(page, round);
    }
    const final = page.getByRole("region", { name: "Final results" });
    await expect(final).toBeVisible();
    await expect(final.locator(".big-score")).toHaveAttribute("aria-label", `${TOTAL.toLocaleString("en-US")} points`);
    await expect(final.locator(".big-score")).toHaveText(TOTAL.toLocaleString("en-US"));
    await expect(final.locator(".grade")).toContainText("MVP");
    await expect(final).toContainText("Over 1,000");
    await expect(final).toContainText("Daily streak 1");
    await expect(final).toContainText("A new daily chain unlocks at midnight Eastern.");
    const net = final.locator("ol.net > li");
    await expect(net).toHaveCount(7);
    /* v3.0: the per-player breakdown lives in the chain list (number, level, how it was found, points). */
    for (let round = 1; round <= 7; round++) {
      await expect(net.nth(round - 1).locator(".net-n")).toHaveText(String(round));
      await expect(net.nth(round - 1).locator(".net-meta")).toContainText(TITLES[round - 1]!);
    }
    for (let round = 1; round <= 7; round++) await expect(net.nth(round - 1)).toContainText(answers[round - 1]!);
    for (let round = 2; round <= 7; round++) await expect(net.nth(round - 1).locator(".net-link").first()).toBeVisible();
    await expect(final.getByRole("button", { name: "Play another chain" })).toBeVisible();
    await expect(final.getByRole("button", { name: "Back to title" })).toBeVisible();
    await expect(final.locator("pre.share-text")).toContainText("PROXIMO HOOPS");
    await final.getByRole("button", { name: "Share score", exact: true }).click();
    const shared = await page.evaluate(() => (window as unknown as { __shared: string[] }).__shared);
    expect(shared).toHaveLength(1);
    expect(shared[0]).toMatch(/PROXIMO HOOPS #\d+ · DAILY CHAIN/);
    expect(shared[0]).toContain(`${TOTAL.toLocaleString("en-US")} PTS · MVP`);
    for (const name of answers) expect(shared[0]).not.toContain(name);
    await expect(final.getByRole("button", { name: "Share image", exact: true })).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent("download"), final.getByRole("button", { name: "Share image", exact: true }).click()]);
    expect(download.suggestedFilename()).toMatch(/^proximo-hoops-\d+\.png$/);
    const png = fs.readFileSync((await download.path()) as string);
    expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
    await expect(page.getByRole("status").filter({ hasText: "Saved. Post it to your story." })).toBeVisible();
    if (process.env["STORY_SHOT"]) fs.copyFileSync((await download.path()) as string, process.env["STORY_SHOT"]);
    if (process.env["FINAL_SHOT"]) await final.locator(".sharebox").screenshot({ path: process.env["FINAL_SHOT"] });
    await page.reload();
    await expect(page.getByRole("button", { name: "Play another chain" })).toBeVisible();
    expect(events.filter((name) => name === "gauntlet_complete")).toHaveLength(1);
    expect(events.filter((name) => name === "gauntlet_start")).toHaveLength(1);
    await clickMenu(page, "Stats");
    const stats = page.getByRole("dialog", { name: "Your stats" });
    await expect(stats).toContainText("Chains");
    await expect(stats.locator(".stat-grid div").first().locator("b")).toHaveText("1");
    await expect(stats).toContainText(`${TOTAL.toLocaleString("en-US")}`);
    await expect(stats).toContainText("MVP x1");
  });

  test("a finished daily chain: title offers Play another chain and results; stays finished after reload", async ({ page }) => {
    test.setTimeout(150_000);
    await skipHowTo(page);
    await startDaily(page);
    await playAll(page, await answersFor(page, await dailyRef(page)));
    await page.reload();
    await expect(page.getByRole("button", { name: "Play another chain", exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: "View today's results" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Play a random chain" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Unlimited play|Practice/ })).toHaveCount(0);
    await expect(page.getByText("Streak 1")).toBeVisible();
    await expect(page.getByText(new RegExp(`You finished today's chain with ${TOTAL.toLocaleString("en-US")} pts`))).toBeVisible();
    await page.getByRole("button", { name: "View today's results" }).click();
    await expect(page.getByRole("region", { name: "Final results" })).toBeVisible();
  });
});

test.describe("random chain", () => {
  test("a random chain runs fully and never changes daily stats", async ({ page }) => {
    test.setTimeout(150_000);
    await skipHowTo(page);
    await openTitle(page);
    const seeded = { completed: 3, streak: 2, bestStreak: 2, lastCompletedDaily: 1, bestScore: 3100, totalScore: 8000, grades: { "ALL-NBA": 2, STARTER: 1 } };
    await page.evaluate((stats) => window.localStorage.setItem("proximo:v3:stats", JSON.stringify(stats)), seeded);
    await page.reload();
    const ref = await startRandom(page);
    expect(ref.mode).toBe("practice");
    await expect(page.locator(".hud-title")).toHaveText("Random");
    await expect(page.locator(".hud-now")).toContainText("Warm-up");
    await playAll(page, await answersFor(page, ref));
    const final = page.getByRole("region", { name: "Final results" });
    await expect(final.locator(".big-score")).toHaveText(TOTAL.toLocaleString("en-US"));
    await expect(final).not.toContainText("A new daily chain");
    await expect(final).not.toContainText("daily streak");
    const after = await page.evaluate(() => window.localStorage.getItem("proximo:v3:stats"));
    expect(JSON.parse(after as string)).toEqual(seeded);
    expect(await page.evaluate(() => window.localStorage.getItem("proximo:v3:recorded"))).toBeNull();
    await clickMenu(page, "Stats");
    const stats = page.getByRole("dialog", { name: "Your stats" });
    await expect(stats.locator(".stat-grid div").first().locator("b")).toHaveText("3");
    await expect(stats).toContainText("Random chains do not count");
    await stats.getByRole("button", { name: "Close Your stats" }).click();
    await final.getByRole("button", { name: "Play another chain" }).click();
    await roundReady(page, 1);
    await expect(page.locator(".hud-title")).toHaveText("Random");
    await expect(page.locator(".hud-now")).toContainText("Warm-up");
  });

  test("an unfinished random chain can be continued from the title", async ({ page }) => {
    await skipHowTo(page);
    await openTitle(page);
    const ref = await startRandom(page);
    const answers = await answersFor(page, ref);
    await guessOther(page, decoys(answers[0]!, 1)[0]!);
    await toTitleViaMenu(page);
    await page.reload();
    await expect(page.getByRole("button", { name: "Continue random chain" }).first()).toBeVisible();
    await page.getByRole("button", { name: "Continue random chain" }).first().click();
    await expect(page.getByLabel("Latest guess")).toBeVisible();
    expect((await practiceRef(page)).token).toBe(ref.token);
  });

  test("API: new random chains are distinct", async ({ page }) => {
    const first = await newRandomRef(page);
    const second = await newRandomRef(page);
    expect(first.token).not.toBe(second.token);
  });
});

test.describe("layout at small widths", () => {
  test("320px wide has no horizontal scroll on any screen", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 320, height: 640 });
    await skipHowTo(page);
    const overflowing: string[] = [];
    const overflow = async (label: string): Promise<void> => {
      const wide = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
      if (wide.scroll > wide.client + 1) overflowing.push(`${label}: scrollWidth ${wide.scroll} vs ${wide.client}`);
    };
    await openTitle(page);
    await overflow("title");
    await clickMenu(page, "How to");
    for (let step = 1; step <= 3; step++) {
      await overflow(`how to step ${step}`);
      if (step < 3) await page.getByRole("dialog").getByRole("button", { name: "Next", exact: true }).click();
    }
    await page.keyboard.press("Escape");
    await openMenu(page);
    await overflow("menu open");
    await page.getByRole("menuitem", { name: "Stats", exact: true }).click();
    await overflow("stats");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Play Connected 7" }).click();
    await roundReady(page, 1);
    await overflow("round empty");
    const answers = await answersFor(page, await dailyRef(page));
    await page.getByRole("button", { name: /Hint 2/ }).click();
    for (const name of decoys(answers[0]!, 6)) await guessOther(page, name);
    await overflow("round with guesses and hint");
    await page.getByRole("combobox").fill("Giannis");
    await expect(page.getByRole("option").first()).toBeVisible();
    await overflow("suggestions open");
    await page.getByRole("combobox").fill("");
    await solve(page, answers[0]!);
    await overflow("round clear");
    await nextPlayer(page, 1);
    await overflow("round 2 (connection card)");
    await page.locator(".bnode-btn:not([disabled])").first().click();
    await overflow("review dialog");
    await page.keyboard.press("Escape");
    for (let round = 2; round <= 7; round++) {
      await playRound(page, round, answers[round - 1]!);
      await nextPlayer(page, round);
    }
    await overflow("final");
    expect(overflowing, overflowing.join("\n")).toEqual([]);
  });
});
