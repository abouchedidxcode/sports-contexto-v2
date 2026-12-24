#!/usr/bin/env node
/**
 * Runs the crowd's photo studio in a hidden browser. Everybody in the stands is made by the code in `collage/crowd/studio`, nothing is loaded from anywhere.
 *
 *   node collage/qa/slot.mjs -- node collage/crowd/tools/bake.mjs                          prints the sheet the game loads
 *   node collage/qa/slot.mjs -- node collage/crowd/tools/bake.mjs --look heads <out.png> '{"from":0,"count":14}'   a contact sheet to look at, also `bodies` and `guests`
 */
import { build } from "esbuild";
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const HERE = dirname(fileURLToPath(import.meta.url));
const FLAGS = ["--headless=new", "--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
const [mode, kind, out, given = "{}"] = process.argv.slice(2);

const bundle = await build({ entryPoints: [join(HERE, "../studio/main.ts")], bundle: true, write: false, format: "iife", target: "es2022", logLevel: "error" });
const browser = await chromium.launch({ args: FLAGS });
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => process.stderr.write(`${error.message.slice(0, 4000)}\n`));
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const started = Date.now();
  if (mode === "--look") {
    const looks = given.startsWith("[") ? JSON.parse(given) : [JSON.parse(given)];
    for (const [i, options] of looks.entries()) {
      const picture = await page.evaluate(([name, wanted]) => window.studio[name](wanted), [kind, options]);
      const file = resolve(looks.length > 1 ? out.replace(/\.png$/, `-${i}.png`) : out);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(picture.split(",")[1], "base64"));
      process.stdout.write(`${file}  ${Date.now() - started} ms\n`);
    }
  } else {
    const made = await page.evaluate(() => window.studio.sheet());
    const table = JSON.parse(made.table);
    const file = join(HERE, "../print/crowd.webp");
    await sharp(Buffer.from(made.grey, "base64"), { raw: { width: table.width, height: table.height, channels: 1 } }).webp({ quality: 76, effort: 6, smartSubsample: false }).toFile(file);
    writeFileSync(join(HERE, "../print/crowd.json"), JSON.stringify(table));
    process.stdout.write(`${table.width}x${table.height}, ${Math.round(made.filled * 100)}% used, ${table.cells.length / 12} pictures, ${Math.round(statSync(file).size / 1024)} kB, ${Math.round(made.table.length / 1024)} kB table, ${Date.now() - started} ms\n`);
  }
} finally {
  await browser.close();
}
