import fs from "node:fs";
import path from "node:path";
import { parseEditorial } from "../lib/editorial";
import type { Pack } from "../../engine/types";
import type { Franchise, Inputs, LedgerRow, LegacyAthlete, TeammatePair } from "./types";

const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, "utf8")) as T;
const readLines = (file: string): string[] => fs.readFileSync(file, "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#"));

/** Reads the build's AS_OF_SEASON constant from source (build.ts runs the whole build on import, so it cannot be imported). */
export function readBuildAsOf(root: string): number | null {
  const m = /export const AS_OF_SEASON\s*=\s*(\d{4})/.exec(fs.readFileSync(path.join(root, "pipeline/build.ts"), "utf8"));
  return m ? Number(m[1]) : null;
}

/** Local files only. Nothing here touches the network. */
export function loadInputs(root: string): Inputs {
  const raw = path.join(root, "data/raw");
  const ed = path.join(root, "pipeline/editorial");
  const pack = readJson<Pack>(path.join(root, "data/pack/pack.json"));
  return {
    ledger: readJson<LedgerRow[]>(path.join(raw, "ledger.json")),
    franchises: readJson<Franchise[]>(path.join(raw, "franchises.json")),
    legacy: readJson<LegacyAthlete[]>(path.join(raw, "legacy-athletes.json")),
    pairs: readJson<TeammatePair[]>(path.join(raw, "teammate-pairs.json")),
    family: readJson<[string, string, string][]>(path.join(raw, "family.json")),
    editorial: parseEditorial(ed),
    familyTsv: readLines(path.join(ed, "family.tsv")),
    nicknameTsv: readLines(path.join(ed, "nicknames.tsv")),
    pack,
    asOfSeason: pack.asOfSeason,
    buildAsOfSeason: readBuildAsOf(root),
  };
}
