import type { EditorialRow } from "../lib/editorial";
import type { Pack } from "../../engine/types";

export type Severity = "high" | "med" | "low";

/** One validator result. `structural` high findings fail the run; `review` findings never do. */
export interface Finding {
  id: string;
  check: number;
  severity: Severity;
  kind: "structural" | "review";
  title: string;
  count: number;
  players: string[];
  evidence: string[];
  why: string;
}

export type LedgerRow = [number, string, number, string, string | null, number | null];
export type TeammatePair = [string, string, number[], number, number, string[]];

export interface Franchise { id: string; name: string; teamId: number }
export interface LegacyAthlete { legacyId: string; name: string; aliases: string[]; nbaId: string | null; yearsActive: string | null }

export interface Inputs {
  ledger: LedgerRow[];
  franchises: Franchise[];
  legacy: LegacyAthlete[];
  pairs: TeammatePair[];
  family: [string, string, string][];
  editorial: EditorialRow[];
  familyTsv: string[];
  nicknameTsv: string[];
  pack: Pack;
  asOfSeason: number;
  buildAsOfSeason: number | null;
}

export const LEDGER_FIRST_SEASON = 1970;

export function finding(partial: Omit<Finding, "count"> & { count?: number }): Finding {
  return { count: partial.count ?? partial.players.length, ...partial };
}

/** Compact list for evidence lines. */
export const head = <T>(items: readonly T[], n: number): T[] => items.slice(0, n);
export const seasonLabel = (y: number): string => `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
