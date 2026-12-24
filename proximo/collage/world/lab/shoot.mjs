#!/usr/bin/env node
/**
 * Many looks at the world in one browser job. The clock is moved by hand, so the same list gives the same pictures.
 * node collage/qa/slot.mjs -- node collage/world/lab/shoot.mjs <out folder> <size[,size]> '<json list>'
 * With more than one size the pictures end in -phone and -wide.
 * Every entry: { "name": "a", "do": "js, sees __world and __stage", "ms": 500 }. `strip` instead of `ms` takes a picture every 1/n second: { "strip": [1900, 12] }.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [out, sizes = "390x844", list = "[]", query = ""] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const origin = process.env.COLLAGE_ORIGIN ?? "http://localhost:3310";
const all = sizes.split(",");

async function look(size) {
  const [width, height] = size.split("x").map(Number);
  const phone = width < 900;
  const ending = all.length > 1 ? (phone ? "-phone" : "-wide") : "";
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone });
  const trouble = [];
  page.on("pageerror", (error) => trouble.push(`page: ${error.message}`));
  page.on("console", (message) => { if (["error", "warning"].includes(message.type())) trouble.push(`${message.type()}: ${message.text().slice(0, 1500)}`); });
  await page.goto(`${origin}/collage/lab/world?clock=manual${query}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__stage && window.__world, null, { timeout: 60_000 });
  await page.addStyleTag({ content: "[data-lab-buttons], nextjs-portal { display: none !important }" });
  await page.evaluate(() => window.__stage.advance(200));
  await page.waitForTimeout(600);
  const picture = (name) => page.screenshot({ path: join(out, `${name}${ending}.png`) });
  for (const step of JSON.parse(list)) {
    const answer = await page.evaluate((code) => { const result = new Function("__world", "__stage", `return (${code || "null"})`)(window.__world, window.__stage); return result instanceof Promise ? null : result ?? null; }, step.do ?? "");
    if (answer !== null) process.stdout.write(`${step.name}: ${JSON.stringify(answer)}\n`);
    if (step.strip) {
      const [total, rate] = step.strip;
      await page.evaluate(() => window.__stage.advance(1));
      for (let i = 0, at = 0; at <= total; i++, at = Math.round((i * 1000) / rate)) {
        if (i > 0) await page.evaluate((ms) => window.__stage.advance(ms), Math.round((i * 1000) / rate) - Math.round(((i - 1) * 1000) / rate));
        await picture(`${step.name}-${String(at).padStart(4, "0")}`);
      }
    } else {
      await page.evaluate((ms) => window.__stage.advance(ms), step.ms ?? 100);
      await picture(step.name);
    }
  }
  const facts = await page.evaluate(() => window.__stage.facts());
  process.stdout.write(`${size}: calls ${facts.drawCalls} triangles ${facts.triangles} textures ${facts.textures} troubles ${JSON.stringify(facts.troubles).slice(0, 1200)}\n`);
  process.stdout.write(trouble.length ? `TROUBLE\n${[...new Set(trouble)].join("\n").slice(0, 3000)}\n` : "no trouble\n");
  await page.close();
}

try { for (const size of all) await look(size); } finally { await browser.close(); }
