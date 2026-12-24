import { existsSync } from "node:fs";
import path from "node:path";
import type { Session } from "../lib/browser";
import { DEVICE_NAMES, deviceNamed } from "../lib/devices";
import { NO_SAFARI, safariPath } from "../lib/engines";
import { scenarioFrom, type Options } from "../lib/options";
import { grid, sideBySide, type Cell } from "../lib/picture";
import { reactionLine } from "../lib/reaction";
import { PROJECT, Run } from "../lib/stamp";
import { play, type Take } from "../lib/take";

/** One picture of the page as it is at this moment, at the device's own sharpness. */
export async function photograph(session: Session, file: string): Promise<void> {
  await session.page.screenshot({ path: file, scale: "device", caret: "initial", animations: "allow" });
}

const told = (run: Run, take: Take): number => {
  run.say(`  ${reactionLine(take.sight)}`);
  for (const line of take.player.skipped) run.say(`  SKIPPED ${line}`);
  if (take.stopped) run.say(`  STOPPED EARLY at ${take.stopped}`);
  for (const problem of take.problems) run.say(`  TROUBLE ${problem}`);
  return take.stopped || take.problems.length > 0 ? 1 : 0;
};

/** `stills <preset|steps> [--devices phone,desktop|all] [--engine safari]`: a picture at every `still` of the scenario, on every device asked for. */
export async function stills(options: Options): Promise<number> {
  const scenario = scenarioFrom(options.words[0] ?? "tour", options);
  const browser = options.browser;
  if (browser.engine === "safari" && !safariPath()) { process.stdout.write(`${NO_SAFARI}\n`); return 0; }
  const names = options.has("all") || options.text("devices", "") === "all" ? DEVICE_NAMES.filter((name) => name !== "iphone") : (options.maybe("devices")?.split(",") ?? [browser.device.name]);
  const run = new Run(`stills-${scenario.name}-${browser.engine ?? "chrome"}`, options.base);
  let bad = 0;
  for (const name of names) {
    const device = deviceNamed(name);
    const cells: Cell[] = [];
    const take = await play(run, scenario, { ...browser, device }, { still: async (session, title) => { const file = run.file(`${name}-${String(cells.length + 1).padStart(2, "0")}-${title}.png`); await photograph(session, file); cells.push({ picture: file, label: title }); } });
    if (take.stopped) { const file = run.file(`${name}-where-it-stopped.png`); await photograph(take.session, file).then(() => cells.push({ picture: file, label: "where it stopped", warn: true }), () => undefined); }
    await take.session.close();
    run.say(`${name}: ${cells.length} pictures`);
    bad += told(run, take);
    const wide = device.width > device.height;
    if (cells.length > 0) await grid(cells, run.file(`${name}-sheet.png`), { columns: wide ? 3 : 6, cellWidth: wide ? 640 : 300, title: `${scenario.name} · ${name} ${device.width}x${device.height} at ${device.scale}x · ${browser.engine ?? "chrome"}`, foot: run.caption });
  }
  run.say(`open ${path.relative(process.cwd(), run.folder)}`);
  return bad > 0 ? 1 : 0;
}

/** `play <preset|steps>`: only plays it and tells what went wrong. Runs in Safari's engine too. */
export async function justPlay(options: Options): Promise<number> {
  const scenario = scenarioFrom(options.words[0] ?? "passer", options);
  const browser = options.browser;
  if (browser.engine === "safari" && !safariPath()) { process.stdout.write(`${NO_SAFARI}\n`); return 0; }
  const run = new Run(`play-${scenario.name}-${browser.device.name}-${browser.engine ?? "chrome"}`, options.base);
  const take = await play(run, scenario, browser);
  if (take.stopped) await photograph(take.session, run.file("where-it-stopped.png")).catch(() => undefined);
  await take.session.close();
  run.json("moments.json", take.moments);
  run.json("guesses.json", take.player.guessed);
  run.say(`${take.player.guessed.length} names given, ${take.moments.filter((moment) => moment.name.endsWith(".card")).length} rounds finished${take.moments.some((moment) => moment.name.startsWith("final")) ? ", final score reached" : ""}`);
  const bad = told(run, take);
  run.say(bad ? "see the lines above" : "no trouble");
  return bad;
}

const APPROVED = {
  phone: [
    { round: 2, file: "mockups/round5/magcollage-a-phone.png" }, { round: 3, file: "mockups/round5/magcollage-b-phone.png" }, { round: 4, file: "mockups/round4/magcollage-phone.png" },
  ],
  desktop: [{ round: 4, file: "mockups/round4/magcollage-desktop.png" }],
} as const;

/** `board`: the approved pictures beside our game in the same state: same colours, #510, #6 and #2 standing, one hint, clock at 14. */
export async function board(options: Options): Promise<number> {
  const scenario = scenarioFrom("approved", options);
  const run = new Run("board", options.base);
  let bad = 0;
  for (const name of (options.text("devices", "phone,desktop").split(",") as ("phone" | "desktop")[])) {
    const ours = new Map<string, string>();
    const take = await play(run, scenario, { ...options.browser, device: deviceNamed(name) }, { still: async (session, title) => { const file = run.file(`${name}-${title}.png`); await photograph(session, file); ours.set(title, file); } });
    if (take.stopped) await photograph(take.session, run.file(`${name}-where-it-stopped.png`)).catch(() => undefined);
    await take.session.close();
    bad += told(run, take);
    for (const { round, file } of APPROVED[name] ?? []) {
      const approved = path.join(PROJECT, file);
      const mine = ours.get(`approved-round-${round}`);
      if (!mine || !existsSync(approved)) { run.say(`${name} round ${round}: ${mine ? "the approved picture is missing" : "our picture is missing"}`); bad += 1; continue; }
      const out = run.file(`board-${name}-round-${round}.png`);
      await sideBySide([{ picture: approved, label: "approved" }, { picture: mine, label: "ours, running" }], out, name === "phone" ? 1688 : 1100, `${name}, round ${round}: #510, #6 and #2 standing, one hint, clock at 14`, run.caption);
      run.say(`board ${path.relative(process.cwd(), out)}`);
    }
  }
  return bad > 0 ? 1 : 0;
}
