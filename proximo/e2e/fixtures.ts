import { expect, test as base } from "@playwright/test";

/**
 * Specs import `test` from here. The shot clock (D45) counts with Date.now, so by default Date.now is frozen at page load and
 * the clock never drops a hint on its own: scripted rounds that take longer than 24 seconds keep the scores they assert.
 * A spec that exercises the clock sets `test.use({ freezeShotClock: false })` and drives time with page.clock.
 */
export const test = base.extend<{ freezeShotClock: boolean }>({
  freezeShotClock: [true, { option: true }],
  page: async ({ page, freezeShotClock }, use) => {
    if (freezeShotClock) await page.addInitScript(() => { const frozen = Date.now(); Date.now = (): number => frozen; });
    await use(page);
  },
});
export { expect };
