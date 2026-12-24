import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { latestName,
  BASE, FORBIDDEN, answersFor, clickMenu, dailyRef, decoys, guessOther, hasHorizontalScroll, nextPlayer, pageText, pass,
  playAll, roundReady, skipHowTo, solve, startDaily, guessRows, shownHints,
} from "./lineup-helpers";

async function begin(page: Page): Promise<string[]> {
  await skipHowTo(page);
  await startDaily(page);
  return answersFor(page, await dailyRef(page));
}

test.describe("unlimited guesses", () => {
  test("27 guesses in one round never end the game, and guesses alone cost no points (D45)", async ({ page }) => {
    test.setTimeout(150_000);
    const answers = await begin(page);
    const names = decoys(answers[0]!, 34).slice(0, 26);
    expect(names.length).toBe(26);
    for (const name of names) await guessOther(page, name);
    await expect(guessRows(page)).toHaveCount(26);
    await expect(page.locator(".feed-h")).toHaveText("Earlier guesses");
    await expect(page.getByRole("combobox")).toBeEnabled();
    expect(FORBIDDEN.test(await pageText(page))).toBe(false);
    await solve(page, answers[0]!);
    await expect(page.locator(".tally .score")).toHaveText("+220");
    await expect(page.locator(".tally")).toContainText("27");
    await expect(page.locator(".points-ladder li.is-yours")).toContainText("No hints");
    await nextPlayer(page, 1);
    await roundReady(page, 2);
  });

  test("a repeated guess is blocked and does not add a row", async ({ page }) => {
    const answers = await begin(page);
    const name = decoys(answers[0]!, 1)[0]!;
    await guessOther(page, name);
    await page.getByRole("combobox").fill(name);
    await expect(page.getByRole("option").first()).toHaveAttribute("aria-disabled", "true");
    await page.getByRole("combobox").press("Enter");
    await expect(latestName(page)).toHaveText(name);
    await expect(guessRows(page)).toHaveCount(1);
  });
});

test.describe("hints and the shot clock (D45)", () => {
  test("round 1 starts with a free hint 1; Hint now drops hint 2 and moves the player down one tier", async ({ page }) => {
    const answers = await begin(page);
    await expect(shownHints(page)).toHaveCount(1);
    await expect(page.locator(".deck-card.is-1")).toContainText("Position");
    await expect(page.getByRole("group", { name: "Shot clock" })).toContainText("Worth 220 pts");
    const second = page.getByRole("button", { name: /Hint 2: Career Path/ });
    await second.click();
    await expect(shownHints(page)).toHaveCount(2);
    await expect(page.getByRole("group", { name: "Shot clock" })).toContainText("Worth 130 pts");
    await solve(page, answers[0]!);
    await expect(page.locator(".tally .score")).toHaveText("+130");
    await expect(page.locator(".points-ladder li.is-yours")).toContainText("1 hint");
  });

  test("rounds 2-7 open with the link plus era and position as free hint 1, in the same hint box as hints 2-4; the first clock hint is Career path", async ({ page }) => {
    const answers = await begin(page);
    await solve(page, answers[0]!);
    await nextPlayer(page, 1);
    await expect(page.getByRole("region", { name: "Connection to a solved player" }).first()).toBeVisible();
    await expect(page.locator(".deck-card.is-1")).toContainText(/NBA debut|Career began/);
    await expect(shownHints(page)).toHaveCount(1);
    await page.getByRole("button", { name: /Hint 2: Career Path/ }).click();
    await expect(shownHints(page)).toHaveCount(2);
    await solve(page, answers[1]!);
    await expect(page.locator(".tally .score")).toHaveText("+130");
  });
});

test.describe("shot clock running (D45)", () => {
  test.use({ freezeShotClock: false });
  test("each expiry drops the next hint on its own, and the clock rests once every hint is showing", async ({ page }) => {
    test.setTimeout(90_000);
    await page.clock.install();
    const answers = await begin(page);
    const clock = page.getByRole("group", { name: "Shot clock" });
    await expect(shownHints(page)).toHaveCount(1);
    await page.clock.runFor(25_000);
    await expect(shownHints(page)).toHaveCount(2);
    await expect(clock).toContainText("Worth 130 pts");
    for (let shown = 2; shown <= 3; shown++) {
      await page.clock.runFor(25_000);
      await expect(shownHints(page)).toHaveCount(shown + 1);
    }
    await expect(clock).toContainText("Every hint is showing");
    expect(FORBIDDEN.test(await pageText(page))).toBe(false);
    await solve(page, answers[0]!);
    await expect(page.locator(".tally .score")).toHaveText("+40");
    await expect(page.locator(".points-ladder li.is-yours")).toContainText("3 hints");
  });

  test("a guess is an offensive rebound: the clock goes back up to 14, never down (D48)", async ({ page }) => {
    test.setTimeout(90_000);
    await page.clock.install();
    const answers = await begin(page);
    await page.clock.runFor(20_000); // 4 seconds left
    await guessOther(page, decoys(answers[0]!, 1)[0]!);
    await page.clock.runFor(12_000); // without the rebound the hint would have dropped 8 seconds ago
    await expect(shownHints(page)).toHaveCount(1);
    await page.clock.runFor(3_000); // 14 seconds after the guess
    await expect(shownHints(page)).toHaveCount(2);
    await guessOther(page, decoys(answers[0]!, 2)[1]!); // 23 left after the new hint: the rebound must not cut it to 14
    await page.clock.runFor(16_000);
    await expect(shownHints(page)).toHaveCount(2);
  });

  test("the clock stops while the pass dialog is open", async ({ page }) => {
    await page.clock.install();
    await begin(page);
    await page.getByRole("button", { name: /^(Stuck\? Pass this player|Pass)$/ }).click();
    await page.clock.runFor(30_000);
    await page.getByRole("button", { name: "Keep playing" }).click();
    await expect(shownHints(page)).toHaveCount(1);
  });
});

test.describe("pass", () => {
  test("passing gives 0 points, reveals the player and moves on", async ({ page }) => {
    const answers = await begin(page);
    await page.getByRole("button", { name: /^(Stuck\? Pass this player|Pass)$/ }).click();
    await expect(page.getByText("Pass this player for 0 points?")).toBeVisible();
    await page.getByRole("button", { name: "Keep playing" }).click();
    await expect(page.getByRole("combobox")).toBeVisible();
    await pass(page);
    const clear = page.locator("section.clear[aria-label='Player passed']");
    await expect(clear.locator(".reveal-name")).toHaveText(answers[0]!);
    await expect(clear.locator(".tally .score")).toHaveText("+0");
    await expect(clear.locator(".points-ladder li.is-yours")).toHaveCount(0);
    await expect(clear.locator(".nextup")).toContainText("Next up: player 2 of 7");
    await expect(page.getByLabel("Scoreboard").locator(".score")).toHaveText("0");
    await nextPlayer(page, 1);
    await expect(page.locator(".hud-now")).toContainText("Player 2 of 7 · Easy");
    await solve(page, answers[1]!);
    await expect(page.locator(".tally .score")).toHaveText(`+${BASE[1]}`);
  });

  test("passing every player still ends on a final screen with 0", async ({ page }) => {
    test.setTimeout(120_000);
    await begin(page);
    for (let round = 1; round <= 7; round++) {
      await roundReady(page, round);
      await pass(page);
      await expect(page.locator(".reveal-name")).toBeVisible();
      await nextPlayer(page, round);
    }
    const final = page.getByRole("region", { name: "Final results" });
    await expect(final.locator(".big-score")).toHaveText("0");
    await expect(final.locator(".grade")).toContainText("BENCH");
    await expect(final.getByRole("button", { name: /^(Share score|Copy score)$/ })).toBeVisible();
    await expect(final.locator("ol.net > li")).toHaveCount(7);
    expect(FORBIDDEN.test(await pageText(page))).toBe(false);
  });
});

test.describe("resume", () => {
  test("reloading mid-round keeps guesses, hints, the carry card and score", async ({ page }) => {
    const answers = await begin(page);
    await solve(page, answers[0]!);
    await nextPlayer(page, 1);
    await expect(page.locator(".carry")).toContainText("The connection");
    const carryText = await page.locator(".carry").innerText();
    const names = decoys(answers[1]!, 3);
    for (const name of names) await guessOther(page, name);
    await page.getByRole("button", { name: /Hint 2/ }).click();
    await expect(shownHints(page)).toHaveCount(2);
    const hintText = await page.locator(".deck-card.is-2").innerText();
    await page.reload();
    await page.getByRole("button", { name: /^Continue: player \d of 7$/ }).click();
    await roundReady(page, 2);
    await expect(page.locator(".carry")).toHaveText(carryText, { useInnerText: true });
    await expect(latestName(page)).toHaveText(names[2]!);
    await expect(guessRows(page)).toHaveCount(3);
    await expect(shownHints(page)).toHaveCount(2);
    await expect(page.locator(".deck-card.is-2")).toHaveText(hintText, { useInnerText: true });
    await solve(page, answers[1]!);
    await expect(page.locator(".points-ladder li.is-yours")).toContainText("1 hint");
    await expect(page.locator(".tally")).toContainText("4");
  });

  test("reloading mid round 1 keeps the free clue", async ({ page }) => {
    const answers = await begin(page);
    await guessOther(page, decoys(answers[0]!, 1)[0]!);
    await page.reload();
    await page.getByRole("button", { name: /^Continue: player \d of 7$/ }).click();
    await roundReady(page, 1);
    await expect(page.locator(".deck-card.is-1")).toContainText("Position");
    await expect(guessRows(page)).toHaveCount(1);
  });

  test("reloading after a cleared round resumes on the clear screen, then the next player with the score", async ({ page }) => {
    const answers = await begin(page);
    await solve(page, answers[0]!);
    await nextPlayer(page, 1);
    await expect(page.locator(".carry")).toContainText("The connection");
    const carryText = await page.locator(".carry").innerText();
    await page.reload();
    await page.getByRole("button", { name: /^Continue: player \d of 7$/ }).click();
    await roundReady(page, 2);
    await expect(page.locator(".carry")).toHaveText(carryText, { useInnerText: true });
    await expect(page.getByLabel("Scoreboard").locator(".score")).toHaveText("220");
    await expect(page.locator(".hud-now")).toContainText("Player 2 of 7 · Easy");
  });

  test("reloading on a cleared round shows the round-clear screen again", async ({ page }) => {
    const answers = await begin(page);
    await solve(page, answers[0]!);
    await page.reload();
    await page.getByRole("button", { name: /^Continue: player \d of 7$/ }).click();
    await expect(page.locator(".reveal-name")).toHaveText(answers[0]!);
    await expect(page.locator(".tally .score")).toHaveText("+220");
    await expect(page.locator(".nextup")).toContainText("Next up: player 2 of 7");
  });
});

test.describe("copy and secrecy", () => {
  test("no forbidden words on any screen", async ({ page }) => {
    test.setTimeout(150_000);
    await skipHowTo(page);
    const checked: string[] = [];
    const check = async (label: string): Promise<void> => {
      const text = await pageText(page);
      const hit = text.match(FORBIDDEN);
      expect(hit, `${label} contains "${hit?.[0]}"`).toBeNull();
      checked.push(label);
    };
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Play Connected 7" })).toBeEnabled();
    await check("title");
    await clickMenu(page, "How to");
    for (let step = 1; step <= 3; step++) {
      await check(`how to ${step}`);
      if (step < 3) await page.getByRole("dialog").getByRole("button", { name: "Next", exact: true }).click();
    }
    await page.keyboard.press("Escape");
    await clickMenu(page, "Stats");
    await check("stats");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Play Connected 7" }).click();
    const answers = await answersFor(page, await dailyRef(page));
    await roundReady(page, 1);
    await check("round empty");
    await page.getByRole("combobox").fill("zzzzqq");
    await check("no match list");
    await page.getByRole("combobox").press("Enter");
    await check("search miss note");
    await page.getByRole("combobox").fill("");
    await page.getByRole("button", { name: /Hint 2/ }).click();
    for (const name of decoys(answers[0]!, 6)) await guessOther(page, name);
    await check("round with guesses and hint");
    await page.getByRole("button", { name: /^(Stuck\? Pass this player|Pass)$/ }).click();
    await check("pass confirm");
    await page.getByRole("button", { name: "Yes, reveal" }).click();
    await expect(page.locator(".reveal-name")).toBeVisible();
    await check("round clear passed");
    await nextPlayer(page, 1);
    await check("round 2 connection");
    await solve(page, answers[1]!);
    await check("round clear solved");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await roundReady(page, 3);
    await page.locator(".bnode-btn:not([disabled])").first().click();
    await check("review dialog");
    await page.keyboard.press("Escape");
    for (let round = 3; round <= 7; round++) {
      await solve(page, answers[round - 1]!);
      await nextPlayer(page, round);
    }
    await expect(page.getByRole("region", { name: "Final results" })).toBeVisible();
    await check("final");
    expect(checked.length).toBeGreaterThan(12);
  });

  test("the answer never appears in the DOM, storage or API responses before solve or reveal", async ({ page }) => {
    test.setTimeout(90_000);
    await skipHowTo(page);
    const bodies: string[] = [];
    page.on("response", (res) => {
      if (!res.url().includes("/api/")) return;
      void res.text().then((text) => bodies.push(`${res.request().method()} ${res.url()} ${text}`)).catch(() => undefined);
    });
    await startDaily(page);
    const answers = await answersFor(page, await dailyRef(page));
    const answer = answers[0]!;
    for (const name of decoys(answer, 8)) await guessOther(page, name);
    for (const level of [2, 3, 4]) {
      await page.getByRole("button", { name: new RegExp(`Hint ${level}`) }).click();
      await expect(shownHints(page)).toHaveCount(level); // the clock hints plus the free first one
    }
    const html = await page.content();
    expect(html).not.toContain(answer);
    expect(await page.evaluate(() => document.body.innerText)).not.toContain(answer);
    expect(await page.evaluate(() => JSON.stringify(window.localStorage))).not.toContain(answer);
    await expect.poll(() => bodies.length).toBeGreaterThan(10);
    for (const body of bodies) {
      if (body.includes("/api/reveal")) continue;
      expect(body, "API response before solve").not.toContain(answer);
      expect(body).not.toContain(`"answer"`);
    }
  });
});

test.describe("layout", () => {
  test("390x844: the search input stays on screen after the first guess", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const answers = await begin(page);
    const box = page.getByRole("combobox");
    for (const [i, name] of decoys(answers[0]!, 3).entries()) {
      await guessOther(page, name);
      const rect = await box.boundingBox();
      expect(rect, `input box after guess ${i + 1}`).not.toBeNull();
      expect(rect!.y, `input top after guess ${i + 1}`).toBeGreaterThanOrEqual(0);
      expect(rect!.y + rect!.height, `input bottom after guess ${i + 1}`).toBeLessThanOrEqual(844);
      expect(await hasHorizontalScroll(page)).toBe(false);
    }
    await page.getByRole("button", { name: /Hint 2/ }).click();
    const rect = await box.boundingBox();
    expect(rect!.y + rect!.height).toBeLessThanOrEqual(844);
  });

  test("320px: no horizontal scroll on the play screen and a full final screen", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 320, height: 568 });
    await skipHowTo(page);
    await startDaily(page);
    expect(await hasHorizontalScroll(page)).toBe(false);
    await playAll(page, await answersFor(page, await dailyRef(page)));
    expect(await hasHorizontalScroll(page)).toBe(false);
  });
});
