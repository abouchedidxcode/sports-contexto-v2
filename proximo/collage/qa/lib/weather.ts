import type { Page, Route } from "@playwright/test";
import type { Replies } from "./script";

/** The four requests the puzzle is made of. Everything else always goes through. */
const GAME = /\/api\/(guess|hint|carry|reveal)$/;

/** What goes wrong between the page and the server, on purpose. Works in both engines. */
export class Weather {
  /** What was done to which request, for the report. */
  readonly log: string[] = [];
  private late = 0;
  private readonly spoiled: (number | "cut")[] = [];
  private ready = false;

  constructor(private readonly page: Page) {}

  async become(replies: Replies): Promise<void> {
    if (!this.ready) { this.ready = true; await this.page.route(GAME, (route) => this.meet(route)); }
    if (replies.how === "late") this.late = replies.ms;
    else if (replies.how === "refused") this.spoiled.push(...new Array<number>(replies.times).fill(replies.status));
    else if (replies.how === "cut") this.spoiled.push(...new Array<"cut">(replies.times).fill("cut"));
    else { this.late = 0; this.spoiled.length = 0; }
  }

  private async meet(route: Route): Promise<void> {
    const name = new URL(route.request().url()).pathname.replace("/api/", "");
    const fault = this.spoiled.shift();
    if (this.late > 0) await new Promise((resolve) => setTimeout(resolve, this.late));
    this.log.push(`${name}: ${fault === "cut" ? "no connection" : fault ? `refused with ${fault}` : this.late > 0 ? `${this.late} ms late` : "answered"}`);
    /* A page that has gone in the meantime needs no answer. */
    await (fault === "cut" ? route.abort("internetdisconnected") : fault ? route.fulfill({ status: fault, contentType: "application/json", body: JSON.stringify({ error: "slow-down" }) }) : route.continue()).catch(() => undefined);
  }
}

/** Takes the graphics card away from the page for a while, as phones do when they need it elsewhere. */
export async function blackout(page: Page, ms: number): Promise<void> {
  const lost = await page.evaluate(() => {
    const canvas = [...document.querySelectorAll("canvas")].find((item) => item.getContext("webgl2") !== null);
    const loss = canvas?.getContext("webgl2")?.getExtension("WEBGL_lose_context") ?? null;
    if (!loss) return false;
    (window as unknown as { __blackout?: WEBGL_lose_context }).__blackout = loss;
    loss.loseContext();
    return true;
  });
  if (!lost) throw new Error("the page has no graphics to take away");
  await page.waitForTimeout(ms);
  await page.evaluate(() => (window as unknown as { __blackout?: WEBGL_lose_context }).__blackout?.restoreContext());
}
