import { expect, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

export const TITLES = ["WARM-UP", "EASY", "MEDIUM", "TOUGH", "HARD", "EXPERT", "FINAL BOSS"] as const;
/** Per-player maximum (a SWISH, D45): the same for all seven. */
export const BASE = [220, 220, 220, 220, 220, 220, 220] as const;
export const FORBIDDEN = /\b(wrong|invalid|failed|incorrect)\b|game over/i;
export const SHOT_DIR = process.env["SHOT_DIR"] ?? "/home/user/sports-contexto/proximo/docs/launch-readiness/shots";

/** Real, well-known players used for "close but not it" guesses. Any entry equal to the answer is skipped. */
export const DECOYS = [
  "LeBron James", "Stephen Curry", "Kevin Durant", "Michael Jordan", "Kobe Bryant", "Tim Duncan", "Larry Bird", "Magic Johnson",
  "Dirk Nowitzki", "Allen Iverson", "Dwyane Wade", "Chris Paul", "James Harden", "Kawhi Leonard", "Jayson Tatum", "Damian Lillard",
  "Russell Westbrook", "Anthony Davis", "Klay Thompson", "Draymond Green", "Kyrie Irving", "Paul Pierce", "Kevin Garnett",
  "Charles Barkley", "Karl Malone", "John Stockton", "Scottie Pippen", "Hakeem Olajuwon", "Patrick Ewing", "David Robinson",
  "Steve Nash", "Vince Carter", "Tracy McGrady", "Dennis Rodman",
] as const;

export interface Ref { mode: "daily" | "practice"; n?: number; token?: string }

/** Marks the How to dialog as already seen so it does not cover the screen. Call before the first goto. */
export async function skipHowTo(page: Page): Promise<void> {
  await page.addInitScript(() => { try { window.localStorage.setItem("proximo:v3:seen-howto", "true"); } catch { /* ignore */ } });
}

/** Replaces navigator.share with a recorder so the share text can be asserted. */
export async function stubShare(page: Page): Promise<void> {
  await page.addInitScript(() => {
    (window as unknown as { __shared: string[] }).__shared = [];
    Object.defineProperty(navigator, "share", { configurable: true, value: async (data: { text?: string }): Promise<void> => { (window as unknown as { __shared: string[] }).__shared.push(data.text ?? ""); } });
  });
}

export async function dailyRef(page: Page): Promise<Ref> {
  const res = await page.request.get("/api/gauntlet");
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { ref: Ref }).ref;
}

/** Reveals rounds in order the way a client does: each round needs the proof returned by the one before. proofs[i] opens round i + 1. */
export async function walkApi(page: Page, ref: Ref): Promise<{ answers: string[]; proofs: (string | undefined)[] }> {
  const answers: string[] = [];
  const proofs: (string | undefined)[] = [];
  let proof: string | undefined;
  for (let round = 1; round <= 7; round++) {
    const res = await page.request.post("/api/reveal", { data: { ref, round, ...(proof ? { proof } : {}) } });
    expect(res.ok(), `reveal round ${round}`).toBeTruthy();
    const body = (await res.json()) as { answer: { name: string }; proof?: string };
    answers.push(body.answer.name);
    proofs.push(proof);
    proof = body.proof;
  }
  return { answers, proofs };
}

export async function answersFor(page: Page, ref: Ref): Promise<string[]> {
  return (await walkApi(page, ref)).answers;
}

export const PRIMARY = /^(Play Connected 7|Continue: player \d of 7|Play another chain|Continue random chain)$/;

export async function openTitle(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.getByRole("button", { name: PRIMARY })).toBeEnabled();
}

export async function startDaily(page: Page): Promise<void> {
  await openTitle(page);
  await page.getByRole("button", { name: /^(Play|Continue) Connected 7$/ }).click();
  await roundReady(page, 1);
}

export async function practiceRef(page: Page): Promise<Ref> {
  let ref: Ref | null = null;
  await expect.poll(async () => {
    ref = await page.evaluate(() => {
      const raw = window.localStorage.getItem("proximo:v3:practice-info");
      return raw ? (JSON.parse(raw) as { info: { ref: Ref } }).info.ref : null;
    });
    return ref !== null;
  }).toBe(true);
  return ref as unknown as Ref;
}

/** From the title screen: starts a random chain and returns its ref. */
export async function startRandom(page: Page): Promise<Ref> {
  await page.getByRole("button", { name: "Play a random chain" }).click();
  await roundReady(page, 1);
  return practiceRef(page);
}

export async function newRandomRef(page: Page): Promise<Ref> {
  const res = await page.request.post("/api/gauntlet/practice", { data: {} });
  expect(res.ok()).toBeTruthy();
  return ((await res.json()) as { ref: Ref }).ref;
}

export async function carryOf(page: Page, ref: Ref, round: number, proof?: string): Promise<CarryBody> {
  const res = await page.request.post("/api/carry", { data: { ref, round, ...(proof ? { proof } : {}) } });
  expect(res.ok(), `carry round ${round}`).toBeTruthy();
  return ((await res.json()) as { carry: CarryBody }).carry;
}

export interface CarryBody { round: number; context: string; links: { kind: string; text: string; withRound: number; withName: string }[] }

/** The round screen is showing for this round (there is no intro screen any more). */
export async function roundReady(page: Page, round: number): Promise<void> {
  await expect(page.getByRole("region", { name: `Mystery player ${round} of 7` })).toBeVisible();
  await expect(page.getByRole("combobox")).toBeVisible();
}

/** Types a full name and picks it (Enter when it is the top suggestion, otherwise a click on the exact match). */
export async function pick(page: Page, name: string): Promise<void> {
  const box = page.getByRole("combobox");
  // SearchBox closes its list 120 ms after a blur, so a fill straight after clicking another control can lose the list (QA finding, see docs/launch-readiness). Let a pending blur timer fire first.
  await box.focus();
  await page.waitForTimeout(160);
  await box.fill(name);
  const options = page.getByRole("option");
  await expect(options.first().locator(".nm")).toBeVisible();
  const top = (await options.first().locator(".nm").innerText()).trim();
  if (top === name) await box.press("Enter");
  else await options.filter({ has: page.locator(".nm", { hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) }) }).first().click();
}

/** The newest guess's name: the pinned row in the default layout, the (screen-reader) latest card in the compact one. */
export const latestName = (page: Page): Locator => page.locator(".latest-row .nm, .latest h2").first();

/** Every guess row, the pinned latest one first: the list under it holds only the earlier guesses. */
export const guessRows = (page: Page): Locator => page.locator(".latest-row .row, .feed .row");

/** The hints on show in the hint box, the free first one included. */
export const shownHints = (page: Page): Locator => page.locator(".deck-card");

/** A guess that is not the answer: waits for the ranked result to appear. */
export async function guessOther(page: Page, name: string): Promise<void> {
  await pick(page, name);
  await expect(latestName(page)).toHaveText(name);
  await expect(page.getByRole("combobox")).toBeEnabled();
}

export function decoys(answer: string, count: number): string[] {
  return DECOYS.filter((name) => name !== answer).slice(0, count);
}

/** Types the right answer and waits for the round-clear screen. */
export async function solve(page: Page, name: string): Promise<void> {
  await pick(page, name);
  await expect(page.locator(".reveal-name")).toHaveText(name);
}

/** Plays one round to the round-clear screen with a single correct guess. */
export async function playRound(page: Page, round: number, name: string): Promise<void> {
  await roundReady(page, round);
  await solve(page, name);
  await expect(page.locator(".tally .score")).toHaveText(`+${BASE[round - 1]!.toLocaleString("en-US")}`);
}

export async function pass(page: Page): Promise<void> {
  await page.getByRole("button", { name: /^(Stuck\? Pass this player|Pass)$/ }).click();
  await page.getByRole("button", { name: "Yes, reveal" }).click();
  await expect(page.locator("section.clear[aria-label='Player passed']")).toBeVisible();
}

export async function nextPlayer(page: Page, round: number): Promise<void> {
  await page.getByRole("button", { name: round < 7 ? "Continue" : "See your chain", exact: true }).click();
  if (round < 7) await roundReady(page, round + 1);
}

/** Solves all seven players in order with one guess each and lands on the final screen. */
export async function playAll(page: Page, answers: string[], from = 1): Promise<void> {
  for (let round = from; round <= 7; round++) {
    await playRound(page, round, answers[round - 1]!);
    await nextPlayer(page, round);
  }
  await expect(page.getByRole("region", { name: "Final results" })).toBeVisible();
}

/** Returns to the title screen through the header Menu. */
export async function toTitleViaMenu(page: Page): Promise<void> {
  await openMenu(page);
  await page.getByRole("menuitem", { name: "Title screen", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Guess the NBA player. Connect the seven.");
}

export async function openMenu(page: Page): Promise<void> {
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  if ((await menu.getAttribute("aria-expanded")) !== "true") await menu.click();
  await expect(page.getByRole("menu")).toBeVisible();
}

/** Visible text plus accessible names of the whole page (closed dialogs are not rendered). */
export async function pageText(page: Page): Promise<string> {
  return page.evaluate(() => {
    const attrs = Array.from(document.querySelectorAll("[aria-label],[title],[placeholder],[alt]")).map((el) => ["aria-label", "title", "placeholder", "alt"].map((a) => el.getAttribute(a) ?? "").join(" "));
    return `${document.body.innerText}\n${attrs.join("\n")}`;
  });
}

export async function hasHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
}

/** axe-core wcag2a/wcag2aa scan after animations settle. Returns readable violation lines. */
export async function axeViolations(page: Page, label: string): Promise<string[]> {
  await page.waitForTimeout(1200);
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  return result.violations.map((v) => `${label}: [${v.id}/${v.impact}] ${v.help} => ${v.nodes.slice(0, 6).map((n) => `${n.target.join(" ")} (${(n.any[0]?.message ?? n.all[0]?.message ?? n.none[0]?.message ?? "").slice(0, 140)})`).join(" | ")}`);
}

/** Opens the header Menu (if closed) and activates one of its items: "How to", "Stats" or "Sound". */
export async function clickMenu(page: Page, name: "How to" | "Stats"): Promise<void> {
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  if ((await menu.getAttribute("aria-expanded")) !== "true") await menu.click();
  await page.getByRole("menuitem", { name, exact: true }).click();
}
