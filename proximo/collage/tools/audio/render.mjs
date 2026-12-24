/**
 * Renders reels through the real engine in a muted browser, faster than real time, and writes wav files.
 *
 *   node collage/qa/slot.mjs -- node collage/tools/audio/render.mjs <folder> <reel>[=player,player] [<reel> ...]
 *
 * With players after the reel only those of the band are heard: music=piano,bass
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [folder, ...names] = process.argv.slice(2);
if (!folder || names.length === 0) { process.stderr.write("usage: render.mjs <folder> <reel> [<reel> ...]\n"); process.exit(2); }
const address = process.env.COLLAGE_SOUND_LAB ?? "http://localhost:3310/collage/lab/sound";

function wav(samples, rate) {
  const head = Buffer.alloc(44);
  head.write("RIFF", 0); head.writeUInt32LE(36 + samples.length, 4); head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 6, 28); head.writeUInt16LE(6, 32); head.writeUInt16LE(24, 34);
  head.write("data", 36); head.writeUInt32LE(samples.length, 40);
  return Buffer.concat([head, samples]);
}

const browser = await chromium.launch({ headless: true, args: ["--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
let trouble = 0;
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => { trouble += 1; process.stderr.write(`page: ${error.message}\n`); });
  page.on("console", (message) => { if (message.type() === "error") process.stderr.write(`console: ${message.text()}\n`); });
  await page.goto(address, { waitUntil: "load" });
  await page.waitForFunction(() => window.__soundLab !== undefined, null, { timeout: 60_000 });
  mkdirSync(folder, { recursive: true });
  for (const wanted of names) {
    const [reel, players = ""] = wanted.split("=");
    const only = players ? players.split(",") : [];
    const name = only.length ? `${reel}-${only[0]}` : reel;
    const began = Date.now();
    const { rate, audio, cues, seconds } = await page.evaluate(([one, heard]) => window.__soundLab.render(one, 7, heard), [reel, only]);
    writeFileSync(join(folder, `${name}.wav`), wav(Buffer.from(audio, "base64"), rate));
    writeFileSync(join(folder, `${name}.cues.json`), JSON.stringify(cues));
    process.stdout.write(`${name}: ${seconds.toFixed(1)} s rendered in ${((Date.now() - began) / 1000).toFixed(1)} s\n`);
  }
} finally {
  await browser.close();
}
process.exit(trouble ? 1 : 0);
