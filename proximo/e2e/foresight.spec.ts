import { expect, test } from "./fixtures";
import { answersFor, dailyRef, guessOther, nextPlayer, skipHowTo, solve, startDaily } from "./lineup-helpers";

/** Foresight (D50): guess a later player at least two spots early and earn +100 when you find him. Never shown live. */
test.describe("Foresight", () => {
  test("gives a heads-up when the round ends, then +100 when you find that player; never the next player, never live", async ({ page }) => {
    test.setTimeout(150_000);
    await skipHowTo(page);
    const answers = await (async () => { await startDaily(page); return answersFor(page, await dailyRef(page)); })();
    await guessOther(page, answers[3]!);
    await guessOther(page, answers[1]!);
    await expect(page.locator("body")).not.toContainText(/foresight/i);
    for (let round = 1; round <= 7; round++) {
      await solve(page, answers[round - 1]!);
      const strip = page.locator(".foresight-strip");
      const tier = async (): Promise<number> => Number(await page.locator(".points-ladder li.is-yours .num").innerText());
      if (round === 1) {
        await expect(strip).toHaveCount(1);
        await expect(strip).toHaveText(/^\s*Foresight\s*One of your guesses appears later on\.\s*$/);
        for (const name of answers) await expect(strip).not.toContainText(name);
        await expect(page.locator(".tally .score")).toHaveText(`+${await tier()}`);
      } else if (round === 4) {
        await expect(strip).toContainText("You called this one back on player 1.");
        await expect(strip).toContainText("+100");
        await expect(page.locator(".tally .score")).toHaveText(`+${(await tier()) + 100}`);
      } else {
        await expect(strip).toHaveCount(0);
      }
      await nextPlayer(page, round);
    }
    const rows = page.getByRole("list", { name: "How your seven players connect" }).locator("li");
    await expect(rows.nth(3)).toContainText("Foresight +100");
    await expect(rows.nth(0)).not.toContainText("Foresight");
    await expect(page.locator(".net").locator("text=Foresight")).toHaveCount(1);
  });
});
