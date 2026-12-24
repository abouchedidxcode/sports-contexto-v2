import path from "node:path";
import { checkActive, scanCurrentClaims } from "./validate/active";
import { checkAliases, checkFamily } from "./validate/aliases";
import { matchEditorial, ledgerPlayers } from "./validate/editorialMatch";
import { checkHonors } from "./validate/honors";
import { checkLedgerIntegrity, checkRosterSizes } from "./validate/ledger";
import { loadInputs } from "./validate/load";
import { renderReport, summarize } from "./validate/report";
import { buildSchedule, checkSchedule, todayDay } from "./validate/schedule";
import { checkSpans } from "./validate/spans";
import { checkTeammates } from "./validate/teammates";
import { testerSections } from "./validate/testers";
import { etDate } from "../engine/schedule";
import fs from "node:fs";
import type { Finding } from "./validate/types";

/**
 * npm run data:validate  [--today=YYYY-MM-DD] [--days=14] [--write]
 * Local files only (no network). Exit code 1 only when a high-severity STRUCTURAL finding exists; review items never fail the run.
 * --write refreshes docs/data/VALIDATION_REPORT.md and docs/data/validation-findings.json.
 */
function main(): number {
  const root = path.resolve(__dirname, "..");
  const arg = (name: string): string | undefined => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
  if (process.argv.includes("--write") && process.env["PROXIMO_SECRET"]) {
    process.stderr.write("Refusing --write with PROXIMO_SECRET set: the report would list the real upcoming daily answers. Run without --write, or unset the secret.\n");
    return 2;
  }
  const inp = loadInputs(root);
  const players = ledgerPlayers(inp.ledger);
  const matches = matchEditorial(inp, players);
  const today = arg("today") ?? etDate(new Date());
  const days = Number(arg("days") ?? 14);
  const schedule = buildSchedule(inp, root, todayDay(today), days);
  const testers = testerSections(inp);
  const claims = scanCurrentClaims(root);
  const findings: Finding[] = [
    ...checkLedgerIntegrity(inp), ...checkRosterSizes(inp), ...checkTeammates(inp), ...checkSpans(inp, matches, players),
    ...checkHonors(inp, matches, players), ...checkFamily(inp), ...checkAliases(inp), ...checkActive(inp, claims),
    ...checkSchedule(schedule), ...testers.findings,
  ];
  const summary = summarize(findings);
  const report = renderReport({ findings, summary, schedule, testers: testers.sections, today, inputs: inp });
  if (process.argv.includes("--write")) {
    fs.mkdirSync(path.join(root, "docs/data"), { recursive: true });
    fs.writeFileSync(path.join(root, "docs/data/VALIDATION_REPORT.md"), report.markdown);
    fs.writeFileSync(path.join(root, "docs/data/validation-findings.json"), `${JSON.stringify(report.json, null, 2)}\n`);
  }
  process.stdout.write(`${report.console}\n`);
  return findings.some((f) => f.kind === "structural" && f.severity === "high") ? 1 : 0;
}

process.exitCode = main();
