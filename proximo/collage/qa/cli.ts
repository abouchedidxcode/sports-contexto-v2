import { record } from "./commands/record";
import { selftest } from "./commands/selftest";
import { Options } from "./lib/options";

const COMMANDS: Record<string, (options: Options) => Promise<number>> = { record, selftest };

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
