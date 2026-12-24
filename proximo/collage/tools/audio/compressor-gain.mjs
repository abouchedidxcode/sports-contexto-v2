/**
 * How much gain of its own a browser's compressor adds. The desk and the pressing take it back, so they need the number.
 *
 *   node collage/tools/audio/compressor-gain.mjs '{"threshold":-9,"knee":6,"ratio":14,"attack":0.0015,"release":0.11}' ...
 *
 * Prints [level in, level out] in dB for a steady tone. The gain of a very quiet one is the number.
 */
import { chromium } from "@playwright/test";

const settings = process.argv.slice(2).map((text) => JSON.parse(text));
const browser = await chromium.launch({ headless: true, args: ["--mute-audio"] });
try {
  const page = await browser.newPage();
  await page.goto("about:blank");
  for (const one of settings) {
    const steps = await page.evaluate(async (given) => {
      const out = [];
      for (const level of [-60, -30, -20, -12, -6, 0, 6]) {
        const context = new OfflineAudioContext(1, 48000, 48000);
        const tone = new OscillatorNode(context, { frequency: 440 });
        const press = new DynamicsCompressorNode(context, given);
        tone.connect(new GainNode(context, { gain: 10 ** (level / 20) })).connect(press).connect(context.destination);
        tone.start();
        const samples = (await context.startRendering()).getChannelData(0).slice(24000);
        const top = samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
        out.push([level, Number((20 * Math.log10(top)).toFixed(2))]);
      }
      return out;
    }, one);
    process.stdout.write(`${JSON.stringify(one)}\n  gain ${(steps[0][1] - steps[0][0]).toFixed(2)} dB   ${steps.map((step) => step.join(" -> ")).join("   ")}\n`);
  }
} finally {
  await browser.close();
}
