import { committed } from "./commands/committed";
import { figures, moves } from "./commands/figures";
import { memory, soak } from "./commands/memory";
import { heavy } from "./commands/heavy";
import { mutants } from "./commands/mutants";
import { latest, record } from "./commands/record";
import { safety } from "./commands/safety";
import { selftest } from "./commands/selftest";
import { board, justPlay, stills } from "./commands/stills";
import { sheetOf, stripOf } from "./commands/strips";
import { Options } from "./lib/options";

const COMMANDS: Record<string, (options: Options) => Promise<number>> = { board, committed, figures, heavy, latest, memory, moves, mutants, play: justPlay, record, safety, selftest, sheet: sheetOf, soak, stills, strip: stripOf };

const HELP = `node collage/qa/bench.mjs <command> [what] [--device phone|small|large|tablet|wide|desktop] [--on dev|preview|<address>]
See collage/qa/README.md.
`;

async function main(): Promise<number> {
  const [command = "help", ...rest] = process.argv.slice(2);
  const run = COMMANDS[command];
  if (!run) { process.stdout.write(HELP); return command === "help" ? 0 : 2; }
  return run(new Options(rest));
}

main().then((code) => process.exit(code), (problem: unknown) => {
  process.stderr.write(`${problem instanceof Error ? problem.stack ?? problem.message : String(problem)}\n`);
  process.exit(1);
});
