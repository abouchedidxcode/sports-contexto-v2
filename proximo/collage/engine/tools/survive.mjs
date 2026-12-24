#!/usr/bin/env node
/**
 * What a stage has to live through on real phones, done to a real browser: the graphics card forgets everything, the phone is turned, React mounts
 * twice, the tab freezes, nobody touches anything, the machine is slow. Pictures before and after are compared.
 *   node collage/qa/slot.mjs -- node collage/engine/tools/survive.mjs [folder for pictures]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bundleLab, openLab } from "../../director/tools/lab.mjs";

const folder = process.argv[2] ?? "../../captures/motion/survive";
mkdirSync(folder, { recursive: true });
const results = [];
const judge = (name, good, told) => { results.push(good); process.stdout.write(`${good ? "ok  " : "NOT "} ${name.padEnd(34)} ${told}\n`); };
const PLAY = "open:4,g:300,g:80,g:12";
const code = await bundleLab();
/** The browser tells the page about a new window size only when it paints. */
const painted = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 60)))));
const openAt = (query, size = { width: 390, height: 844 }) => openLab({ ...size, query: { play: PLAY, ...query }, code });

/** Share of clearly different pixels, 0 to 1, worked out inside the page so no picture library is needed. */
const difference = (page, one, two) => page.evaluate(async ([first, second]) => {
  const read = async (data) => { const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()); const sheet = new OffscreenCanvas(image.width, image.height); const pen = sheet.getContext("2d"); pen.drawImage(image, 0, 0); return pen.getImageData(0, 0, image.width, image.height); };
  const [a, b] = [await read(first), await read(second)];
  if (a.width !== b.width || a.height !== b.height) return 1;
  let other = 0;
  for (let i = 0; i < a.data.length; i += 4) if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 60) other += 1;
  return other / (a.data.length / 4);
}, [one.toString("base64"), two.toString("base64")]);
const share = (part) => `${(part * 100).toFixed(2)} % of the picture`;

{
  const { browser, page, trouble } = await openAt({ clock: "manual" });
  const shoot = async (name) => { const picture = await page.screenshot(); writeFileSync(join(folder, `${name}.png`), picture); return picture; };
  await page.evaluate(() => window.__stage.advance(11_000));
  const before = await shoot("1-before");
  await page.evaluate(async () => {
    const lose = document.querySelector("canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
    lose.loseContext();
    await new Promise((resolve) => setTimeout(resolve, 200));
    await window.__stage.advance(100);
    lose.restoreContext();
    await new Promise((resolve) => setTimeout(resolve, 400));
    await window.__stage.advance(400);
  });
  const after = await shoot("2-card-is-back");
  const lost = await difference(page, before, after);
  judge("the graphics card forgets everything", lost < 0.05, share(lost));

  const shotNow = () => page.evaluate(() => { const { target, ...rest } = window.__stage.facts().shot; return [...target, ...Object.values(rest)]; });
  const home = await shotNow();
  await page.setViewportSize({ width: 844, height: 390 });
  await painted(page);
  await page.evaluate(() => window.__stage.advance(1_500));
  await shoot("3-turned");
  const turned = await page.evaluate(() => window.__stage.facts().frame);
  await page.setViewportSize({ width: 390, height: 844 });
  await painted(page);
  await page.evaluate(() => window.__stage.advance(1_500));
  await shoot("4-turned-back");
  /* The camera breathes, so two pictures are never the same to the pixel. Its place is. */
  const away = Math.max(...(await shotNow()).map((value, i) => Math.abs(value - home[i])));
  judge("the phone is turned and turned back", turned.width === 844 && away < 0.02, `the camera is ${away.toFixed(3)} away from where it was`);

  await page.evaluate(async (list) => { window.__lab.again(); void window.__lab.play(list); await window.__stage.advance(11_000); }, PLAY);
  const again = await difference(page, before, await shoot("5-mounted-twice"));
  judge("mounted twice on one canvas", again < 0.05, share(again));
  /* Three tidies up what died with the old context, and the browser says so. */
  const names = trouble().filter((line) => !/CONTEXT_LOST|Context Lost|Context Restored|does not belong to this context/.test(line));
  judge("without a word in the console", names.length === 0, names.slice(0, 3).join(" | ") || "silent");
  await browser.close();
}

{
  const { browser, page } = await openAt({});
  await page.waitForFunction(() => (window.__stage.stage.probe().beats ?? []).filter(({ beat }) => beat === "slap").length >= 3, null, { timeout: 30_000 });
  /* A tab in the background gets no frames, and the first one after it comes with one huge gap. A page that stands still for three seconds sees the same. */
  const slept = await page.evaluate(async () => {
    const { clock } = window.__stage.stage;
    const from = clock.now;
    for (const until = performance.now() + 3_000; performance.now() < until;);
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return clock.now - from;
  });
  judge("no frames for three seconds", slept < 0.2, `stage time went on by ${slept.toFixed(2)} s`);

  const rested = await page.waitForFunction(() => window.__stage.facts().resting, null, { timeout: 25_000 }).then(() => true, () => false);
  const rest = !rested ? 60 : await page.evaluate(async () => {
    const { info } = window.__stage.stage.screen.renderer;
    const first = info.render.frame;
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    return (info.render.frame - first) / 2;
  });
  judge("rests when nobody does anything", rest <= 14, `${rest} pictures a second`);
  const woke = await page.evaluate(async () => {
    const at = performance.now();
    window.__stage.send({ type: "throw", pick: { id: "wake", name: "wake", team: null, group: null } });
    await window.__stage.stage.loop.drawn();
    return performance.now() - at;
  });
  judge("and wakes for the next picture", woke < 40, `after ${woke.toFixed(0)} ms`);
  await browser.close();
}

{
  const { browser, page } = await openAt({ quality: "auto" });
  await page.waitForFunction(() => (window.__stage.stage.probe().beats ?? []).some(({ beat }) => beat === "opened"), null, { timeout: 30_000 });
  const levels = await page.evaluate(async () => {
    /* A machine that needs 40 ms for every picture. */
    const { screen, governor, loop } = window.__stage.stage;
    const draw = screen.draw.bind(screen);
    let slow = true;
    screen.draw = (...what) => { const until = performance.now() + (slow ? 34 : 0); while (performance.now() < until); draw(...what); };
    const seen = [governor.index];
    const watch = async (seconds) => { for (const end = performance.now() + seconds * 1000; performance.now() < end;) { loop.wake(1); await new Promise((resolve) => requestAnimationFrame(resolve)); if (seen.at(-1) !== governor.index) seen.push(governor.index); } };
    await watch(14);
    slow = false;
    await watch(4);
    return seen;
  });
  const steady = levels.every((level, i) => i === 0 || level === levels[i - 1] + 1);
  judge("a slow machine gets a lighter picture", levels.length > 2 && steady, `steps ${levels.join(" ")}, one at a time and never back and forth`);
  await browser.close();
}
process.exit(results.every(Boolean) ? 0 : 1);
