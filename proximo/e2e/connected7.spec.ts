import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  SHOT_DIR, answersFor, axeViolations, carryOf, dailyRef, decoys, guessOther, newRandomRef, nextPlayer, openMenu, pass, walkApi,
  pick, playRound, roundReady, skipHowTo, solve, startDaily, stubShare, toTitleViaMenu, type Ref, guessRows, shownHints,
} from "./lineup-helpers";

async function begin(page: Page): Promise<string[]> {
  await skipHowTo(page);
  await startDaily(page);
  return answersFor(page, await dailyRef(page));
}

const rowNames = (page: Page): Promise<string[]> => page.locator(".latest-row .nm, .feed .row .nm").evaluateAll((els) => els.map((el) => (el.firstChild?.textContent ?? "").trim()));

test.describe("guess history", () => {
  test("the latest guess is pinned on top and never repeated in the earlier guesses, with no LATEST tag; row count equals guesses; stable across reload", async ({ page }) => {
    const answers = await begin(page);
    const names = decoys(answers[0]!, 4);
    for (const [i, name] of names.entries()) {
      await guessOther(page, name);
      await expect(guessRows(page)).toHaveCount(i + 1);
      await expect(page.locator(".feed .row.is-latest")).toHaveCount(0);
      await expect(page.locator(".latest-row .row.is-latest .nm")).toContainText(name);
      await expect(page.locator(".latest-tag")).toHaveCount(0);
      expect((await rowNames(page)).filter((n) => n === name)).toHaveLength(1);
    }
    const before = await page.locator(".feed ol").innerText();
    await page.reload();
    await page.getByRole("button", { name: /^Continue: player \d of 7$/ }).click();
    await roundReady(page, 1);
    await expect(guessRows(page)).toHaveCount(4);
    expect(await page.locator(".feed ol").innerText()).toBe(before);
    await expect(page.locator(".latest-row .nm")).toContainText(names[3]!);
  });

  test("Closest and Newest sort the earlier guesses", async ({ page }) => {
    const answers = await begin(page);
    const names = decoys(answers[0]!, 5);
    for (const name of names) await guessOther(page, name);
    const ranks = async (): Promise<number[]> => (await page.locator(".feed .row .rk").allInnerTexts()).map((t) => Number(t.replace(/[#,]/g, "")));
    const closest = page.getByRole("button", { name: "Closest", exact: true });
    const newest = page.getByRole("button", { name: "Newest", exact: true });
    await expect(closest).toHaveAttribute("aria-pressed", "true");
    const byRank = await ranks();
    expect(byRank).toEqual([...byRank].sort((a, b) => a - b));
    await newest.click();
    await expect(newest).toHaveAttribute("aria-pressed", "true");
    expect(await rowNames(page), "the pinned row, then the rest from newest to oldest").toEqual([...names].reverse());
    await closest.click();
    expect(await ranks()).toEqual(byRank);
  });
});

test.describe("the connection between rounds", () => {
  test("rounds 2-7 show The connection on first paint, naming a solved player, matching Next up on the clear screen", async ({ page }) => {
    test.setTimeout(150_000);
    const answers = await begin(page);
    await expect(page.locator(".deck-card.is-1")).toContainText("Position");
    await expect(shownHints(page)).toHaveCount(1);
    for (let round = 1; round <= 7; round++) {
      if (round > 1) {
        const card = page.locator("section.carry");
        await expect(card).toContainText("The connection");
        await expect(guessRows(page)).toHaveCount(0);
        await expect(shownHints(page)).toHaveCount(1);
        await expect(page.locator(".deck-card.is-1")).toContainText("Position");
        const text = await card.innerText();
        expect(answers.slice(0, round - 1).some((name) => text.includes(name)), `round ${round} card "${text}" names a solved player`).toBe(true);
        expect(text).not.toContain(answers[round - 1]!);
      }
      await solve(page, answers[round - 1]!);
      if (round === 7) break;
      const nextUp = (await page.locator(".nextup li > .sr-only").allTextContents()).map((t) => t.replace(/^(The next player\s+|And also\s+)(was (?=teammates))?/i, "").toLowerCase().replace(/\s+/g, " ").trim());
      expect(nextUp.length).toBeGreaterThan(0);
      await expect(page.locator(".nextup")).toContainText(`Next up: player ${round + 1} of 7`);
      await nextPlayer(page, round);
      const carry = await page.locator("section.carry .carry-links li").evaluateAll((els) => els.map((li) => (li.querySelector(".carry-text")?.textContent ?? "").replace(li.querySelector(".carry-who")?.textContent ?? "", "").toLowerCase().replace(/\s+/g, " ").trim()));
      expect(carry).toEqual(nextUp);
    }
    await expect(page.locator(".clear")).not.toContainText("Next up");
    await expect(page.getByRole("button", { name: "See your chain", exact: true })).toBeVisible();
  });
});

test.describe("chain board and review", () => {
  test("solved nodes are marked and open a review listing the guesses", async ({ page }) => {
    const answers = await begin(page);
    const board = page.locator("ol[aria-label='Your chain']");
    const nodes = board.locator(".bnode-btn");
    await expect(nodes).toHaveCount(7);
    await expect(board.locator("button:not([disabled])")).toHaveCount(0);
    const names = decoys(answers[0]!, 2);
    for (const name of names) await guessOther(page, name);
    await solve(page, answers[0]!);
    await expect(board.locator("button:not([disabled])")).toHaveCount(1);
    await nextPlayer(page, 1);
    await expect(board.locator("li.bnode.solved")).toHaveCount(1);
    await expect(board.locator("li.bnode.current")).toHaveCount(1);
    await expect(board.locator("li.bnode.locked")).toHaveCount(5);
    await expect(nodes.first()).toBeEnabled();
    await expect(nodes.nth(1)).toBeDisabled();
    await expect(page.locator(".trail")).toContainText(answers[0]!);
    await nodes.first().click();
    const dialog = page.getByRole("dialog", { name: "Player 1 review" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(answers[0]!);
    await expect(dialog).toContainText("Your guesses (3)");
    for (const name of names) await expect(dialog.locator(".review-guesses")).toContainText(name);
    await expect(dialog.locator(".review-guesses li")).toHaveCount(3);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("a passed node is marked passed and reviewable", async ({ page }) => {
    const answers = await begin(page);
    await pass(page);
    await nextPlayer(page, 1);
    await expect(page.locator("li.bnode.passed")).toHaveCount(1);
    await page.locator(".bnode-btn").first().click();
    const dialog = page.getByRole("dialog", { name: "Player 1 review" });
    await expect(dialog).toContainText(answers[0]!);
    await expect(dialog).toContainText("Passed (0 points)");
  });
});

test.describe("title primary button", () => {
  test("Play -> Continue after one guess -> Play another chain after finishing", async ({ page }) => {
    test.setTimeout(150_000);
    await skipHowTo(page);
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Play Connected 7", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Play Connected 7", exact: true }).click();
    await roundReady(page, 1);
    const answers = await answersFor(page, await dailyRef(page));
    await guessOther(page, decoys(answers[0]!, 1)[0]!);
    await toTitleViaMenu(page);
    await expect(page.getByRole("button", { name: /^Continue: player \d of 7$/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Play Connected 7", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: /^Continue: player \d of 7$/ }).click();
    await solve(page, answers[0]!);
    await nextPlayer(page, 1);
    for (let round = 2; round <= 7; round++) {
      await playRound(page, round, answers[round - 1]!);
      await nextPlayer(page, round);
    }
    await page.getByRole("button", { name: "Back to title" }).click();
    await expect(page.getByRole("button", { name: "Play another chain", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "View today's results" })).toBeVisible();
    await page.getByRole("button", { name: "Play another chain", exact: true }).click();
    await roundReady(page, 1);
    await expect(page.locator(".hud-title")).toHaveText("Random");
    await expect(page.locator(".hud-now")).toContainText("Warm-up");
    const ref = await page.evaluate(() => (JSON.parse(window.localStorage.getItem("proximo:v3:practice-info") as string) as { info: { ref: Ref } }).info.ref);
    const random = await answersFor(page, ref);
    await guessOther(page, decoys(random[0]!, 1)[0]!);
    await toTitleViaMenu(page);
    await expect(page.getByRole("button", { name: "Continue random chain", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Play another chain" })).toHaveCount(0);
  });
});

test.describe("play screen order", () => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    test(`hint box, then answer area, then history: nothing hidden at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const answers = await begin(page);
      const parts: [string, string][] = [["status", ".hud-now"], ["hints", ".play .deck"], ["clock", ".play .shot-clock"], ["search", ".play input[role=combobox]"], ["pass", ".play .passbar"], ["reveal", ".play .hints-reveal"], ["latest", ".play .latest-row"], ["history", ".play .feed"]];
      const order = async (): Promise<string[]> => page.evaluate((list) => {
        const found = list.map(([name, sel]) => ({ name, el: document.querySelector(sel!) })).filter((p): p is { name: string; el: Element } => p.el !== null);
        found.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        return found.map((p) => p.name);
      }, parts);
      const hidden = async (): Promise<string[]> => page.evaluate((list) => list.map(([, sel]) => sel!).filter((sel) => { const el = document.querySelector(sel); if (!el) return false; const r = el.getBoundingClientRect(); return r.width === 0 || r.height === 0 || getComputedStyle(el).display === "none" || getComputedStyle(el).visibility === "hidden"; }), parts);
      const expected = ["status", "hints", "clock", "search", "pass", "reveal"];
      expect(await order()).toEqual(expected);
      expect(await hidden()).toEqual([]);
      for (const name of decoys(answers[0]!, 2)) await guessOther(page, name);
      expect(await order()).toEqual([...expected, "latest", "history"]);
      expect(await hidden()).toEqual([]);
      const lefts = await page.evaluate(() => [...new Set(Array.from(document.querySelectorAll(".play > :not(.sr-only)")).map((el) => Math.round(el.getBoundingClientRect().left)))]);
      expect(lefts.length, `play blocks line up in ${viewport.width >= 1000 ? "two columns" : "one column"}: ${lefts.join(", ")}`).toBe(viewport.width >= 1000 ? 2 : 1);
      await solve(page, answers[0]!);
      await nextPlayer(page, 1);
      expect(await order()).toEqual(expected);
      expect(await hidden()).toEqual([]);
    });
  }
});

test.describe("static mystery jersey", () => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`the mystery card does not animate during play (${reducedMotion})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await begin(page);
      await page.waitForTimeout(1500);
      const mystery = page.locator(".hud");
      const first = await mystery.screenshot();
      await page.waitForTimeout(3000);
      const second = await mystery.screenshot();
      expect(first.equals(second), "mystery element pixels changed over 3 seconds").toBe(true);
      expect(await mystery.locator(".reel-track").count()).toBe(0);
    });
  }

  test("the title screen has the jersey reel", async ({ page }) => {
    await skipHowTo(page);
    await page.goto("/");
    await expect(page.locator(".reel-track").first()).toBeAttached();
    expect(await page.locator(".reel-track").count()).toBeGreaterThanOrEqual(7);
  });
});

test.describe("chain validity through the API", () => {
  test("each round's carry names an earlier answer and never leaks the round's own name", async ({ page }) => {
    test.setTimeout(120_000);
    const daily = await dailyRef(page);
    const refs: Ref[] = [];
    const today = daily.n ?? 1;
    for (let n = Math.max(1, today - 2); n <= today; n++) refs.push({ mode: "daily", n });
    refs.push(await newRandomRef(page), await newRandomRef(page));
    expect(refs.length).toBeGreaterThanOrEqual(3);
    const noise = new Set(["jr", "sr", "ii", "iii", "iv", "the", "of", "van", "de", "la"]);
    for (const ref of refs) {
      const { answers, proofs } = await walkApi(page, ref);
      expect(new Set(answers).size, `distinct answers ${JSON.stringify(ref)}`).toBe(7);
      for (let round = 1; round <= 7; round++) {
        const carry = await carryOf(page, ref, round, proofs[round - 1]);
        const label = `${ref.mode}:${ref.n ?? "random"} round ${round}`;
        expect(carry.round).toBe(round);
        if (round === 1) {
          expect(carry.links, label).toHaveLength(0);
          expect(carry.context.length, label).toBeGreaterThan(5);
          continue;
        }
        expect(carry.links.length, `${label} has a connection`).toBeGreaterThan(0);
        for (const link of carry.links) {
          expect(link.withRound, label).toBeLessThan(round);
          expect(link.withName, `${label} anchor`).toBe(answers[link.withRound - 1]);
          const words = answers[round - 1]!.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 3 && !noise.has(w));
          const text = link.text.toLowerCase();
          for (const word of words) expect(new RegExp(`\\b${word}\\b`).test(text), `${label}: link "${link.text}" contains "${word}" from the answer`).toBe(false);
        }
        expect(carry.context, label).not.toContain(answers[round - 1]!);
      }
    }
  });

  test("a solved guess response includes links and next", async ({ page }) => {
    const ref = await dailyRef(page);
    const { answers, proofs } = await walkApi(page, ref);
    const search = (await (await page.request.get("/data/search-index.json")).json()) as { items: { id: string; n: string }[] };
    const item = search.items.find((entry) => entry.n === answers[1]);
    expect(item).toBeTruthy();
    const res = await page.request.post("/api/guess", { data: { ref, round: 2, guessId: item!.id, proof: proofs[1] } });
    const body = (await res.json()) as { solved: boolean; answer: { links: unknown[]; next: { round: number } | null } };
    expect(body.solved).toBe(true);
    expect(body.answer.links.length).toBeGreaterThan(0);
    expect(body.answer.next?.round).toBe(3);
  });
});

test.describe("progress gating", () => {
  test("later rounds are refused without the proof from the round before", async ({ page }) => {
    const ref = await dailyRef(page);
    const open = await page.request.post("/api/reveal", { data: { ref, round: 1 } });
    expect(open.ok()).toBeTruthy();
    const first = (await open.json()) as { proof?: string };
    expect(first.proof, "a pass hands out the next proof").toBeTruthy();
    for (const [path, extra] of [["/api/reveal", {}], ["/api/carry", {}], ["/api/hint", { level: 2 }], ["/api/guess", { guessId: "stephen-curry" }]] as const) {
      for (const round of [2, 7]) {
        const res = await page.request.post(path, { data: { ref, round, ...extra } });
        expect(res.status(), `${path} round ${round} without proof`).toBe(403);
        expect(await res.json()).toEqual({ error: "progress-required" });
      }
    }
    const next = await page.request.post("/api/reveal", { data: { ref, round: 2, proof: first.proof } });
    expect(next.ok(), "the proof opens round 2").toBeTruthy();
    const skip = await page.request.post("/api/reveal", { data: { ref, round: 3, proof: first.proof } });
    expect(skip.status(), "the same proof does not open round 3").toBe(403);
  });
});

test.describe("touch keyboard layout", () => {
  test.beforeEach(async ({}, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "touch layout only");
  });

  test("after a guess the input is not pinned under the keyboard and nothing is hidden", async ({ page }) => {
    const answers = await begin(page);
    await roundReady(page, 1);
    await guessOther(page, decoys(answers[0]!, 1)[0]!);
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-kbfocus", "1");
    await expect(html).not.toHaveAttribute("data-kb", /.+/);
    expect(await page.locator(".dock").evaluate((el) => getComputedStyle(el).position)).toBe("static");
    await expect.poll(async () => { const box = (await page.locator(".dock").boundingBox())!; return box.y + box.height; }, { message: "the input sits above a half-height keyboard" }).toBeLessThan(560);
    await expect(page.locator(".latest-row")).toBeVisible();
    await page.getByRole("combobox").blur();
    await expect(html).not.toHaveAttribute("data-kbfocus", /.+/);
    /* The answer area keeps the field with the clock and the actions, so it stays in place rather than pinning to the bottom. */
    expect(await page.locator(".dock").evaluate((el) => getComputedStyle(el).position)).toBe("static");
  });

  test("the field stays editable and focused while a guess is checked, so the phone keyboard never gets stuck", async ({ page }) => {
    const answers = await begin(page);
    await roundReady(page, 1);
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route("**/api/guess", async (route) => { await held; await route.continue(); });
    const input = page.getByRole("combobox");
    await input.click();
    await input.fill(decoys(answers[0]!, 1)[0]!.split(" ")[1]!);
    await page.getByRole("option").first().click();
    await expect(page.locator(".pending")).toHaveText(/Checking/);
    expect(await input.evaluate((el) => (el as HTMLInputElement).readOnly), "a read-only field makes iOS drop the keyboard").toBe(false);
    await expect(input).toBeFocused();
    await input.pressSequentially("cur");
    release();
    await expect(page.locator(".pending")).toHaveCount(0);
    await expect(input).toHaveValue("cur");
    await expect(input).toBeFocused();
  });
});

test.describe("screenshots and accessibility", () => {
  test.beforeEach(async ({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "viewport sizes are set explicitly; run once");
  });

  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    const tag = `${viewport.width}x${viewport.height}`;
    test(`axe wcag2a/aa and screenshots at ${tag}`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize(viewport);
      await stubShare(page);
      const found: string[] = [];
      const shot = async (screen: string): Promise<void> => {
        await page.waitForTimeout(900);
        await page.screenshot({ path: `${SHOT_DIR}/e2e-${screen}-${tag}.png` });
        found.push(...(await axeViolations(page, `${screen}@${tag}`)));
      };
      await page.goto("/");
      const dialog = page.getByRole("dialog", { name: "How to play" });
      await expect(dialog).toBeVisible();
      await shot("howto-slide1");
      await dialog.getByRole("button", { name: "Next", exact: true }).click();
      await dialog.getByRole("button", { name: "Next", exact: true }).click();
      await shot("howto-slide3");
      await dialog.getByRole("button", { name: "Skip" }).click();
      await expect(page.getByRole("button", { name: "Play Connected 7" })).toBeEnabled();
      await shot("title");
      await openMenu(page);
      await shot("menu-open");
      await page.getByRole("menuitem", { name: "Stats", exact: true }).click();
      await shot("stats");
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Play Connected 7" }).click();
      await roundReady(page, 1);
      const answers = await answersFor(page, await dailyRef(page));
      await shot("round1-empty");
      await page.getByRole("button", { name: /Hint 2/ }).click();
      for (const name of decoys(answers[0]!, 3)) await guessOther(page, name);
      await shot("round1-guesses");
      await page.getByRole("combobox").fill("Giannis");
      await expect(page.getByRole("option").first()).toBeVisible();
      await shot("round1-suggestions");
      await page.getByRole("combobox").fill("");
      await page.getByRole("button", { name: /^(Stuck\? Pass this player|Pass)$/ }).click();
      await shot("round1-pass-confirm");
      await page.getByRole("button", { name: "Keep playing" }).click();
      await pick(page, answers[0]!);
      await expect(page.locator(".reveal-name")).toBeVisible();
      await shot("round-clear");
      await nextPlayer(page, 1);
      await shot("round2-connection");
      await openMenu(page);
      await shot("menu-open-play");
      await page.keyboard.press("Escape");
      await page.locator(".bnode-btn:not([disabled])").first().click();
      await expect(page.getByRole("dialog", { name: "Player 1 review" })).toBeVisible();
      await shot("review");
      await page.keyboard.press("Escape");
      await guessOther(page, decoys(answers[1]!, 1)[0]!);
      await page.getByRole("button", { name: /^(Stuck\? Pass this player|Pass)$/ }).click();
      await page.getByRole("button", { name: "Yes, reveal" }).click();
      await expect(page.locator("section.clear[aria-label='Player passed']")).toBeVisible();
      await shot("round-clear-passed");
      await nextPlayer(page, 2);
      for (let round = 3; round <= 7; round++) {
        await playRound(page, round, answers[round - 1]!);
        if (round === 3) await shot("round3-clear");
        await nextPlayer(page, round);
      }
      await expect(page.getByRole("region", { name: "Final results" })).toBeVisible();
      await shot("final");
      expect(found, found.join("\n")).toEqual([]);
    });
  }
});

