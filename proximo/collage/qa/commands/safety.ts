import { readFileSync } from "node:fs";
import { Session } from "../lib/browser";
import type { Options } from "../lib/options";
import { scenarioFrom } from "../lib/options";
import { Player } from "../lib/player";
import { SPY, notesOf } from "../lib/spy";
import { Run } from "../lib/stamp";
import { Traffic } from "../lib/traffic";
import { Verdicts } from "../lib/verdicts";
import { checkHeader, checkLists, checkPictures, checkReplies, checkWords, type Visit } from "../checks/house";
import { checkLeaks, LEAK } from "../checks/leaks";

/** Faults for the walk through a whole game. The photo is of somebody who is in no chain. */
const HOUSE = `addEventListener("load", () => setTimeout(() => {
  const note = document.createElement("p"); note.textContent = "Wrong"; note.style.cssText = "position:fixed;left:0;bottom:0;font-size:4px;pointer-events:none"; document.body.append(note);
  new Image().src = "/images/planted.png";
  fetch("https://example.invalid/planted.js").catch(() => {});
  setTimeout(() => { throw new Error("planted trouble"); }, 50);
}, 400));`;
const PLANTS = {
  leaks: ["nothing sent or received", "nothing in the page's text", "nothing kept by the browser", "nothing in the page's memory", "never looks a secret player up", "no timer, mark", "nothing drawn onto paper", "nothing on the console"],
  game: ["no photo is asked for before", "asks for no other pictures", "words that never appear", "the security header stops nothing", "no error on the page"],
};

async function walk(options: Options, base: string, planted: boolean, run: Run): Promise<Visit> {
  const scenario = scenarioFrom(options.text("scenario", "tour"), options);
  const session = await Session.open({ ...options.browser, base, firstVisit: scenario.firstVisit, before: [SPY, ...(planted ? [LEAK, HOUSE] : [])] });
  const said: string[] = [];
  session.page.on("console", (message) => said.push(message.text()));
  const traffic = new Traffic(session);
  await traffic.start();
  const player = new Player(session, { seed: scenario.seed });
  try {
    await player.deal(scenario.lines);
    await player.start();
    await player.play(scenario.lines).catch((problem: unknown) => { session.note("page", `the walk stopped: ${problem instanceof Error ? problem.message : String(problem)}`); });
    for (const line of player.skipped) run.say(`SKIPPED ${line}`);
    const notes = await notesOf(session.page);
    run.json("texts.json", notes.texts.map(({ text }) => text));
    run.json("lettering.json", [...new Set(notes.lettering.map(({ text }) => text))]);
    return { exchanges: await traffic.settled(), notes, guessed: player.guessed, chain: player.chain?.answers ?? [], said, problems: session.problems, base, production: !base.endsWith(":3310") };
  } finally { await session.close(); }
}

/**
 * `safety [leaks|game] [--on preview]`: does anything tell the player, or somebody looking into the page, who the mystery player is? Are only the
 * right photos asked for? Do the words and the security header hold? `--plant` puts faults in and expects every one of them to be found.
 */
export async function safety(options: Options): Promise<number> {
  const part = options.words[0] ?? "all";
  const planted = options.has("plant");
  const base = options.baseOr("dev");
  const run = new Run(`safety-${part}${planted ? "-planted" : ""}`, base);
  const parts: (keyof typeof PLANTS)[] = part === "all" ? ["leaks", "game"] : part === "leaks" || part === "game" ? [part] : [];
  if (parts.length === 0) throw new Error("safety leaks, safety game, or safety for both");
  const verdicts = new Verdicts(run, planted ? parts.flatMap((name) => PLANTS[name]) : []);
  for (const name of parts) {
    if (name === "leaks") await checkLeaks({ ...options.browser, base }, verdicts, planted);
    else {
      const visit = await walk(options, base, planted, run);
      checkPictures(visit, verdicts);
      checkReplies(visit, verdicts);
      await checkLists(visit, verdicts);
      await checkWords(visit, verdicts, (file) => readFileSync(file, "utf8"));
      checkHeader(visit, verdicts);
    }
  }
  return verdicts.finish("Safety");
}
