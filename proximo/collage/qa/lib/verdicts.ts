import type { Run } from "./stamp";

export interface Verdict {
  /** The rule, written as what must be true. */
  what: string;
  passed: boolean;
  /** What was seen, with numbers. */
  detail: string;
  /** Lines for the report only. */
  evidence?: string[];
  /** Not a rule but something worth reading. Never makes a run fail. */
  note?: boolean;
}

/**
 * The results of one command. With `--plant` the faults were put there on purpose, so every rule named in `planted` has to be broken: a check that
 * stays green on a planted fault cannot be trusted on a real one.
 */
export class Verdicts {
  readonly all: Verdict[] = [];
  constructor(private readonly run: Run, private readonly planted: readonly string[] = []) {}

  add(what: string, passed: boolean, detail: string, evidence: string[] = []): void { this.push({ what, passed, detail, evidence }); }
  note(what: string, detail: string, evidence: string[] = []): void { this.push({ what, passed: true, detail, evidence, note: true }); }

  private push(verdict: Verdict): void {
    this.all.push(verdict);
    this.run.say(this.line(verdict));
    for (const line of (verdict.passed && !verdict.note ? [] : verdict.evidence ?? []).slice(0, 8)) this.run.say(`        ${line.slice(0, 260)}`);
  }

  private expected(verdict: Verdict): boolean { return this.planted.some((part) => verdict.what.includes(part)); }
  private line(verdict: Verdict): string {
    const mark = verdict.note ? "note   " : this.expected(verdict) ? (verdict.passed ? "MISSED " : "caught ") : verdict.passed ? "pass   " : "NOT YET";
    return `${mark} ${verdict.what}: ${verdict.detail}`;
  }

  /** Writes the report and returns the exit code. */
  finish(title: string, more: string[] = []): number {
    const bad = this.all.filter((verdict) => !verdict.note && (this.expected(verdict) ? verdict.passed : !verdict.passed));
    const unseen = this.planted.filter((part) => !this.all.some((verdict) => verdict.what.includes(part)));
    for (const part of unseen) this.run.say(`MISSED  no check looked for "${part}"`);
    this.run.json("verdicts.json", this.all);
    this.run.text("report.md", [`# ${title}`, "", this.run.caption, "", ...(this.planted.length ? ["Faults were planted on purpose in this run, to see whether the checks notice them.", ""] : []),
      ...this.all.flatMap((verdict) => [`- ${this.line(verdict).replace(/\s+/, " ")}`, ...(verdict.evidence ?? []).slice(0, 60).map((line) => `  - ${line}`)]), "", ...more, ""].join("\n"));
    const rules = this.all.filter((verdict) => !verdict.note).length;
    this.run.say(this.planted.length ? `${this.planted.length - unseen.length - this.all.filter((verdict) => this.expected(verdict) && verdict.passed).length} of ${this.planted.length} planted faults caught` : `${rules - bad.length} of ${rules} rules hold`);
    this.run.say(`open ${this.run.file("report.md")}`);
    return bad.length + unseen.length > 0 ? 1 : 0;
  }
}
