import { beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkSchedule, sanitizeProblem, type HealthResult } from "@/pipeline/freshness/schedule-health";
import { compareRuns, renderMarkdown, renderTable } from "@/pipeline/freshness/schedule-health-report";
import { run } from "@/pipeline/freshness/schedule-health-cli";
import { DEV_SECRET } from "@/pipeline/validate/schedule";
import { loadUniverse } from "@/engine/load";
import type { BandFile } from "@/engine/gauntlet";
import type { Player } from "@/engine/types";

const root = process.cwd();
const universe = loadUniverse(root);
const bands = JSON.parse(fs.readFileSync(path.join(root, "data/pack/gauntlet-bands.json"), "utf8")) as BandFile;
const check = (secret: string, days = 60): HealthResult => checkSchedule({ universe, bands, secret, epochDay: 1, days });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "schedule-health-"));

let first: HealthResult;
beforeAll(() => { first = check(DEV_SECRET); }, 120_000);

describe("schedule health", () => {
  it("every one of 60 days is healthy on the committed pack", () => {
    expect(first.days).toHaveLength(60);
    expect(first.days.filter((d) => !d.ok).map((d) => [d.day, d.issues])).toEqual([]);
    expect(first.summary).toMatchObject({ okDays: 60, failDays: 0, issues: 0, nameLeaks: 0, roundsOutOfRange: 0, repeatsInWindow: 0 });
    for (const d of first.days) {
      expect(d.rounds).toHaveLength(7);
      expect(d.chainHash).toMatch(/^[0-9a-f]{10}$/);
      d.rounds.forEach((r) => { expect(r.hintCount).toBe(4); expect(r.guessable).toBe(true); expect(r.carryOk).toBe(true); expect(r.linkKind === null).toBe(r.round === 1); });
    }
  });
  it("hashes are stable across runs and change with the secret", () => {
    const again = check(DEV_SECRET);
    expect(again.days.map((d) => d.chainHash)).toEqual(first.days.map((d) => d.chainHash));
    expect(again.driftKey).toBe(first.driftKey);
    const other = check("a-different-secret-for-the-test", 5);
    expect(other.days.map((d) => d.chainHash)).not.toEqual(first.days.slice(0, 5).map((d) => d.chainHash));
  });
  it("drift comparison catches a modified hash and ignores days outside the overlap", () => {
    const saved = { days: first.days.map((d) => ({ day: d.day, chainHash: d.chainHash })) };
    expect(compareRuns(saved, first)).toEqual([]);
    const tampered = { days: saved.days.map((d) => (d.day === 7 ? { ...d, chainHash: "0000000000" } : d)) };
    expect(compareRuns(tampered, first)).toEqual([{ day: 7, previous: "0000000000", current: first.days[6]?.chainHash }]);
    expect(compareRuns({ days: [{ day: 999, chainHash: "x" }] }, first)).toEqual([]);
  });
  it("sanitizes problem texts that carry an id", () => {
    expect(sanitizeProblem("unknown player some-id")).toBe("unknown player");
    expect(sanitizeProblem("duplicate player")).toBe("duplicate player");
  });
  it("output never contains a player name or id", () => {
    const outFile = path.join(tmp, "out.json");
    const cli = run(["--allow-dev-secret", "--from-day=1", "--days=60", "--json", `--out=${outFile}`], { PROXIMO_EPOCH: "2026-10-19" }, root);
    expect(cli.code).toBe(0);
    const outputs = [cli.io.stdout.join("\n"), fs.readFileSync(outFile, "utf8"), renderMarkdown(first, []), renderTable(first, []), JSON.stringify(first)].map((text) => text.toLowerCase());
    for (const player of universe.players as Player[]) {
      const name = player.name.toLowerCase();
      const idPattern = new RegExp(`(^|[^a-z0-9-])${player.id.replace(/[^a-z0-9-]/g, "")}([^a-z0-9-]|$)`);
      for (const text of outputs) {
        if (text.includes(name)) throw new Error("a player name appeared in the output");
        if (idPattern.test(text)) throw new Error("a player id appeared in the output");
        if (player.nbaId && text.includes(`"${player.nbaId}"`)) throw new Error("an nba id appeared in the output");
      }
    }
  });
});

describe("schedule health CLI", () => {
  it("refuses a missing, short or public dev secret without the flag", () => {
    expect(run([], {}, root).code).toBe(2);
    expect(run([], { PROXIMO_SECRET: "short" }, root).code).toBe(2);
    expect(run([], { PROXIMO_SECRET: DEV_SECRET }, root).code).toBe(2);
  });
  it("--out then --compare passes on identical data and exits 1 on drift", () => {
    const file = path.join(tmp, "prev.json");
    const args = ["--allow-dev-secret", "--from-day=1", "--days=3"];
    expect(run([...args, `--out=${file}`], {}, root).code).toBe(0);
    expect(run([...args, `--compare=${file}`], {}, root).code).toBe(0);
    const saved = JSON.parse(fs.readFileSync(file, "utf8")) as { days: { chainHash: string }[] };
    (saved.days[1] as { chainHash: string }).chainHash = "ffffffffff";
    fs.writeFileSync(file, JSON.stringify(saved));
    const drifted = run([...args, `--compare=${file}`], {}, root);
    expect(drifted.code).toBe(1);
    expect(drifted.drift).toHaveLength(1);
    expect(drifted.io.stdout.join("")).toContain("DRIFT day 2");
  });
  it("clamps pre-epoch day numbers to day 1", () => {
    const early = run(["--allow-dev-secret", "--days=2"], { PROXIMO_EPOCH: "2030-01-07" }, root, new Date("2026-10-19T12:00:00Z"));
    expect(early.result?.days.map((d) => d.day)).toEqual([1, 2]);
  });
});
