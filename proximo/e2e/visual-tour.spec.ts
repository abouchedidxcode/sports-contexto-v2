import { expect, test } from "./fixtures";
import { PRIMARY, answersFor, dailyRef, decoys, guessOther, nextPlayer, roundReady, skipHowTo, solve, startDaily } from "./lineup-helpers";

/**
 * Design review tour, not a regression test: walks every main screen and saves a screenshot per viewport.
 * Run with TOUR=1 (and TOUR_DIR to choose the folder). Skipped in the normal suite.
 */
const DIR = process.env["TOUR_DIR"] ?? "/tmp/proximo-tour";
const VIEWPORTS = [
  { name: "desk1440", width: 1440, height: 900 },
  { name: "desk1280", width: 1280, height: 800 },
  { name: "tab820", width: 820, height: 1180 },
  { name: "phone390", width: 390, height: 844 },
  { name: "phone360", width: 360, height: 740 },
] as const;

test.skip(!process.env["TOUR"], "design tour runs only with TOUR=1");
test.describe.configure({ mode: "serial" });

for (const vp of VIEWPORTS) {
  test(`tour ${vp.name}`, async ({ page, browserName }, info) => {
    test.skip(info.project.name !== "desktop" || browserName !== "chromium", "one project is enough");
    test.setTimeout(180_000);
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const shot = async (tag: string, full = false): Promise<void> => { await page.waitForTimeout(450); await page.screenshot({ path: `${DIR}/${vp.name}-${tag}.png`, fullPage: full }); };
    await skipHowTo(page);
    await page.goto("/");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(page.getByRole("button", { name: PRIMARY })).toBeEnabled();
    await page.waitForTimeout(400);
    await shot("01-title");
    const answers = await answersFor(page, await dailyRef(page));
    await startDaily(page);
    await shot("02-round1-empty");
    for (const name of decoys(answers[0]!, 3)) await guessOther(page, name);
    await shot("03-round1-guesses");
    await shot("03b-round1-full", true);
    await solve(page, answers[0]!);
    await page.waitForTimeout(500);
    await shot("04-found");
    await nextPlayer(page, 1);
    for (let round = 2; round <= 3; round++) {
      await solve(page, answers[round - 1]!);
      await nextPlayer(page, round);
    }
    await roundReady(page, 4);
    const hint = page.getByRole("button", { name: /Hint now|Reveal/ }).first();
    if (await hint.isVisible()) await hint.click();
    await guessOther(page, decoys(answers[3]!, 1)[0]!);
    await shot("05-round4-hint");
    for (let round = 4; round <= 7; round++) {
      await solve(page, answers[round - 1]!);
      await nextPlayer(page, round);
    }
    await expect(page.getByRole("region", { name: "Final results" })).toBeVisible();
    await page.waitForTimeout(1200);
    await shot("06-final");
    await shot("06b-final-full", true);
  });
}

for (const vp of [VIEWPORTS[0], VIEWPORTS[3]]) {
  test(`tour dialogs ${vp.name}`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one project is enough");
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const dialog = page.getByRole("dialog", { name: "How to play" });
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${DIR}/${vp.name}-07-howto.png` });
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /menu/i }).first().click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${DIR}/${vp.name}-08-menu.png` });
    await page.getByRole("menuitem", { name: /Stats/ }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${DIR}/${vp.name}-09-stats.png` });
  });
}
