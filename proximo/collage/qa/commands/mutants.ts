import { spawnSync } from "node:child_process";
import type { Change } from "../mutant.config";
import type { Options } from "../lib/options";
import { APP } from "../lib/stamp";

interface Mutant extends Change { what: string; tests: string }

const GATE = "tests/collage/app-gate.test.ts";
const SHOW = "tests/collage/app-show.test.ts";
const GAME = "tests/collage/app-game.test.ts";
const PROXY = "tests/collage/app-stage-proxy.test.ts";
const convert = "collage/app/convert.ts";
const show = "collage/app/useShow.ts";
const game = "collage/app/useGame.ts";
const proxy = "collage/app/stageProxy.ts";

/** One small mistake each, of the kind somebody makes while changing the glue. The tests have to notice every one. */
const MUTANTS: readonly Mutant[] = [
  { what: "the interface gets a rank before the cut-out has landed", file: convert, from: ".slice(0, shown.guesses)", to: "", tests: GATE },
  { what: "the interface gets a hint before it is pinned up", file: convert, from: "hints: round.hints.slice(0, shown.hints)", to: "hints: round.hints", tests: GATE },
  { what: "the interface gets the answer before the name is uncovered", file: convert, from: "    answer: null,\n    points: 0,", to: "    answer: round.answer,\n    points: 0,", tests: GATE },
  { what: "the interface learns that it is solved before the stage has shown it", file: convert, from: "    status: \"playing\",\n    answer: null,", to: "    status: round.status,\n    answer: null,", tests: GATE },
  { what: "the next round's clue names the answer too early", file: convert, from: "    nextCarry: null,", to: "    nextCarry: round.nextCarry,", tests: GATE },
  { what: "a beat of the last round moves this one", file: show, from: "        if (!still()) return;\n", to: "", tests: SHOW },
  { what: "a late landing takes a later one back", file: show, from: "guesses: Math.max(now.guesses, count)", to: "guesses: count", tests: SHOW },
  { what: "a name in the air is not put back when the request does not go through", file: show, from: "for (const pick of pendingRef.current) stage.send({ type: \"return\", pick });\n    setPicks([]);", to: "setPicks([]);", tests: SHOW },
  { what: "a saved game is played again from the start", file: show, from: "guesses: round.guesses.length, hints: round.hints.length, ended };\n      setShown({ guesses: round.guesses.length,", to: "guesses: 0, hints: 0, ended: false };\n      setShown({ guesses: 0,", tests: SHOW },
  { what: "a second name picked in a hurry replaces the first", file: game, from: "queue.current.push(id);", to: "queue.current = [id];", tests: GAME },
  { what: "the same name can be asked for twice", file: game, from: "guessed.has(id) || ", to: "", tests: GAME },
  { what: "the clock runs on behind a question or a page", file: game, from: " && !asking && !covered && !entering", to: "", tests: GAME },
  { what: "a guess does not top the clock up", file: game, from: "    reboundSeconds: SHOT_CLOCK_REBOUND_SECONDS,\n", to: "", tests: GAME },
  { what: "a hint of the clock looks like one that was asked for", file: game, from: "hintSource.current = \"clock\"; sound", to: "hintSource.current = \"player\"; sound", tests: GAME },
  { what: "the game waits for a stage that never answers", file: proxy, from: "return { shown: within(beats.shown, SHOWN_LIMIT_MS), done: within(beats.done, DONE_LIMIT_MS) };\n    } catch", to: "return beats;\n    } catch", tests: PROXY },
  { what: "events sent before the stage has loaded are lost", file: proxy, from: "waiting.push({ event, shown, done });", to: "", tests: PROXY },
];

/** Runs tests against source files that are changed in memory only. True when every test passes. */
export function testsPass(changes: readonly Change[], tests: readonly string[]): { passed: boolean; told: string } {
  const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "collage/qa/mutant.config.ts", ...tests], { cwd: APP, encoding: "utf8", env: { ...process.env, COLLAGE_CHANGES: JSON.stringify(changes), NO_COLOR: "1" } });
  return { passed: run.status === 0, told: `${run.stdout}${run.stderr}` };
}

/** `mutants`: do the unit tests of the glue notice sixteen small mistakes? No file is changed. */
export async function mutants(_options: Options): Promise<number> {
  const sound = testsPass([], [GATE, SHOW, GAME, PROXY]);
  if (!sound.passed) { process.stdout.write(`the tests do not pass as they are, so nothing can be proven\n${sound.told.slice(-3000)}\n`); return 1; }
  let missed = 0;
  for (const { what, tests, ...change } of MUTANTS) {
    const { passed, told } = testsPass([change], [tests]);
    /* A file that does not even compile fails every test, and that would prove nothing. */
    const stale = told.includes("NO SUCH PLACE") || (!passed && !/Tests\s+\d+ failed/.test(told));
    if (passed || stale) missed += 1;
    process.stdout.write(`${stale ? "OUT OF DATE" : passed ? "MISSED" : "caught"} ${what}${stale ? " (the line it changes is gone or no longer compiles, update collage/qa/commands/mutants.ts)" : ""}\n`);
  }
  process.stdout.write(`${MUTANTS.length - missed} of ${MUTANTS.length} planted mistakes caught\n`);
  return missed > 0 ? 1 : 0;
}
