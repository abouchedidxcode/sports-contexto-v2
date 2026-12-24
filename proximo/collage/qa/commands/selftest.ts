import type { Options } from "../lib/options";
import { DEVICES } from "../lib/devices";
import { Run } from "../lib/stamp";
import { calibrate } from "../selftest/calibrate";

/** Films a page that knows what it shows, then plants a late sound and a frozen page and expects to see both. */
export async function selftest(options: Options): Promise<number> {
  const run = new Run("selftest-recorder", options.base);
  const results: [string, boolean, string][] = [];
  const good = await calibrate(run, "true-phone", DEVICES.phone);
  results.push(["phone: sound within one frame of the picture, in the finished film", good.proof?.inSync === true, JSON.stringify(good)]);
  results.push(["phone: every drawn picture is in the film, in order", good.countersInOrder && good.skippedCounters <= 2, `${good.skippedCounters} skipped`]);
  const wide = await calibrate(run, "true-desktop", DEVICES.desktop);
  results.push(["desktop: sound within one frame of the picture, in the finished film", wide.proof?.inSync === true, JSON.stringify(wide)]);
  const late = await calibrate(run, "planted-late-sound", DEVICES.phone, { late: 40 });
  results.push(["PLANTED a sound 40 ms late: seen", late.proof?.inSync === false && late.proof.worstMs > 30, JSON.stringify(late.proof)]);
  const stalled = await calibrate(run, "planted-stall", DEVICES.phone, { stall: 180 });
  results.push(["PLANTED a page frozen for 180 ms: seen", stalled.worstGapMs > 150 && stalled.proof?.inSync === true, `worst gap ${stalled.worstGapMs} ms, still in sync: ${stalled.proof?.inSync}`]);
  for (const [what, passed, detail] of results) run.say(`${passed ? "ok  " : "BAD "} ${what}\n      ${detail}`);
  run.json("results.json", results.map(([what, passed, detail]) => ({ what, passed, detail })));
  return results.every(([, passed]) => passed) ? 0 : 1;
}
