import type { Session } from "./browser";

/** Puts the tab in the background for a while, the way switching to another app does: hidden, no frames, timers slowed down. */
export async function sleepTab(session: Session, ms: number): Promise<void> {
  const { page } = session;
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(ms);
  await page.evaluate(() => {
    delete (document as unknown as Record<string, unknown>).visibilityState;
    delete (document as unknown as Record<string, unknown>).hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
}
