import http from "node:http";
import type { AddressInfo } from "node:net";
import { Session } from "../lib/browser";
import { DEVICES, type Device } from "../lib/devices";
import { makeFilm, syncOf } from "../lib/film";
import { brightness, readFrames } from "../lib/picture";
import { proveSync, thumbnails, type Proof } from "../lib/proof";
import { Recorder } from "../lib/recorder";
import { LISTENER } from "../lib/sound";
import type { Run } from "../lib/stamp";
import { paceOf } from "../lib/timeline";
import { joined, testimony } from "../lib/witness";

/**
 * A page that knows exactly what it shows: a counter drawn as eight bits, and a white flash with a beep in the same instant, at uneven times.
 * `late` milliseconds plants a sound that comes too late, `stall` plants a frozen page.
 */
const page = (late: number, stall: number): string => `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Calibration</title><body style="margin:0;background:#000;overflow:hidden"><canvas style="width:100vw;height:100vh;display:block"></canvas><button data-testid="cg-title" style="position:fixed;left:40%;top:45%;width:20%;height:10%">go</button><script>
const canvas = document.querySelector("canvas"), pen = canvas.getContext("2d"); canvas.width = innerWidth; canvas.height = innerHeight;
let count = 0, flash = 0, stream = null, context, gain;
window.__collage = { screen: () => "title", round: () => 1, entering: () => false, pending: () => 0, guesses: () => [], clock: () => ({}), sound: () => stream, stage: () => ({ busy: false, beats: [] }) };
const beep = () => { const now = context.currentTime + ${late} / 1000; gain.gain.setValueAtTime(0.8, now); gain.gain.setValueAtTime(0, now + 0.04); };
const draw = () => { count = (count + 1) % 256; if (flash === 6) beep(); pen.fillStyle = flash > 0 ? "#fff" : "#000"; pen.fillRect(0, 0, canvas.width, canvas.height);
  const size = canvas.width / 8; for (let bit = 0; bit < 8; bit++) { pen.fillStyle = count >> (7 - bit) & 1 ? "#fff" : "#000"; pen.fillRect(bit * size, canvas.height * 0.8, size, canvas.height * 0.2); }
  if (flash > 0) flash -= 1; requestAnimationFrame(draw); };
requestAnimationFrame(draw);
document.querySelector("button").addEventListener("click", async (event) => { event.target.remove(); context = new AudioContext(); await context.resume(); const out = context.createMediaStreamDestination(); stream = out.stream;
  const tone = context.createOscillator(); tone.frequency.value = 900; gain = context.createGain(); gain.gain.value = 0; tone.connect(gain).connect(out); gain.connect(context.destination); tone.start();
  for (const at of [700, 1430, 2050, 2910, 3570]) setTimeout(() => { flash = 6; }, at);
  ${stall ? `setTimeout(() => { const end = performance.now() + ${stall}; while (performance.now() < end); }, 2400);` : ""} });
</script>`;

export interface Calibration { proof: Proof | null; uniqueFps: number; worstGapMs: number; countersInOrder: boolean; skippedCounters: number; seconds: number; slateShiftMs: number | null; film: string }

/** Films the calibration page with the real recorder and reads the finished film back. */
export async function calibrate(run: Run, name: string, device: Device = DEVICES.phone, plant: { late?: number; stall?: number } = {}): Promise<Calibration> {
  const server = http.createServer((_, reply) => { reply.setHeader("content-type", "text/html"); reply.end(page(plant.late ?? 0, plant.stall ?? 0)); }).listen(0);
  const base = `http://localhost:${(server.address() as AddressInfo).port}`;
  const session = await Session.open({ device, base, path: "/", recording: true, before: [LISTENER] });
  const recorder = new Recorder(session, run.file(`${name}.pictures`));
  try {
    await recorder.start();
    const from = Date.now();
    await session.load();
    await session.page.waitForTimeout(400);
    const { width, height } = device;
    if (device.touch) await session.page.touchscreen.tap(width / 2, height / 2); else await session.page.mouse.click(width / 2, height / 2);
    await session.page.waitForTimeout(4300);
    const sight = joined([await testimony(session.page)]);
    const to = Date.now();
    await recorder.slate();
    await recorder.stop();
    const near = recorder.frames.flatMap((frame, index) => (recorder.slates.some((slate) => frame.at > slate.at - 20 && frame.at < slate.at + 300) ? [index] : []));
    const pictures = readFrames(recorder.file, near.map((index) => recorder.frames[index] as (typeof recorder.frames)[number]));
    const light = new Map(await Promise.all(near.map(async (index, at) => [index, await brightness(pictures[at] as Buffer)] as const)));
    /* With a planted delay the correction must not hide it, so it comes from the slate alone, as in every take. */
    const sync = syncOf(recorder.frames, light, recorder.tapes, recorder.slates);
    const film = run.file(`${name}.mp4`);
    const made = await makeFilm({ pictures: recorder.file, frames: recorder.frames, from, to, tapes: recorder.tapes, shiftMs: sync?.shiftMs ?? 0, out: film, note: "calibration", width: width * device.scale, height: height * device.scale });
    const counters = (await thumbnails(film, 8, "iw:ih*0.2:0:ih*0.8")).map((picture) => { let value = 0; for (let bit = 0; bit < 8; bit++) value = value * 2 + ((picture[4 * 8 + bit] ?? 0) > 128 ? 1 : 0); return value; });
    const steps = counters.slice(1).map((value, index) => (value - (counters[index] as number) + 256) % 256).slice(60);
    const pace = paceOf(sight.frames, from, to);
    return {
      proof: await proveSync(film), uniqueFps: Number((made.fresh / made.seconds).toFixed(1)), worstGapMs: pace.worstMs, countersInOrder: steps.every((step) => step < 128), skippedCounters: steps.filter((step) => step > 1 && step < 128).reduce((sum, step) => sum + step - 1, 0),
      seconds: made.seconds, slateShiftMs: sync?.shiftMs ?? null, film,
    };
  } finally { await session.close(); server.close(); }
}
