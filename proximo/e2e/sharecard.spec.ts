import { expect, test } from "./fixtures";
import fs from "node:fs";
import { PRIMARY, answersFor, dailyRef, roundReady, skipHowTo, solve } from "./lineup-helpers";

const SHOTS = process.env["KB_SHOT_DIR"];

test.describe("share card and link preview", () => {
  test.beforeEach(async ({}, testInfo) => { test.skip(testInfo.project.name !== "mobile", "one project is enough"); });

  test("the story image is a 1080x1920 PNG made after a finished game", async ({ page }) => {
    test.setTimeout(150_000);
    await skipHowTo(page);
    await page.setViewportSize({ width: 390, height: 760 });
    await page.goto("/?kb=custom");
    await expect(page.getByRole("button", { name: PRIMARY })).toBeEnabled();
    await page.getByRole("button", { name: /^(Play|Continue)( Connected 7|: player \d of 7)$/ }).click();
    await roundReady(page, 1);
    const answers = await answersFor(page, await dailyRef(page));
    for (let round = 1; round <= 7; round++) {
      if (round > 1) await roundReady(page, round);
      await solve(page, answers[round - 1]!);
      await page.getByRole("button", { name: round < 7 ? "Next player" : "See your chain", exact: true }).click();
    }
    await expect(page.getByRole("region", { name: "Final results" })).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Share image" }).click();
    const file = await download;
    const target = SHOTS ? `${SHOTS}/share-card-1080x1920.png` : await file.path();
    if (SHOTS) await file.saveAs(target);
    const bytes = fs.readFileSync(target as string);
    expect(bytes.subarray(0, 8).toString("hex"), "PNG signature").toBe("89504e470d0a1a0a");
    expect(bytes.readUInt32BE(16), "width").toBe(1080);
    expect(bytes.readUInt32BE(20), "height").toBe(1920);
    expect(bytes.length, "a real picture, not an empty canvas").toBeGreaterThan(30_000);
  });

  test("the home page carries the 1200x630 link preview", async ({ page }) => {
    await page.goto("/");
    const meta = (selector: string): Promise<string | null> => page.locator(selector).first().getAttribute("content");
    expect(await meta('meta[property="og:image"]')).toMatch(/\/images\/proximo-og\.jpg$/);
    expect(await meta('meta[property="og:image:width"]')).toBe("1200");
    expect(await meta('meta[property="og:image:height"]')).toBe("630");
    expect((await meta('meta[property="og:image:alt"]'))?.length ?? 0).toBeGreaterThan(5);
    expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");
    expect(await meta('meta[name="twitter:image"]')).toMatch(/\/images\/proximo-og\.jpg$/);
    const image = await page.request.get("/images/proximo-og.jpg");
    expect(image.ok()).toBe(true);
    expect(image.headers()["content-type"]).toContain("image/jpeg");
  });
});
