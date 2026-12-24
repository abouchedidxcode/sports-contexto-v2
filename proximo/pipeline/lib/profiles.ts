import { nameKey } from "./text";
import type { Player } from "../../engine/types";

export type ProfileFields = Pick<Player, "body" | "draft" | "avg">;

/** Column order of pipeline/editorial/bbref-profiles.tsv (header lines start with #). */
const COL = { name: 0, heightIn: 2, weightLb: 3, draftYear: 5, draftRound: 6, draftPick: 7, ppg: 8, rpg: 9, apg: 10, games: 11 } as const;

const num = (cell: string | undefined): number | null => {
  if (cell === undefined || cell.trim() === "") return null;
  const value = Number(cell);
  return Number.isFinite(value) ? value : null;
};

/** One sidecar row to the optional Player fields. Blank or unparseable cells mean unknown, and a group with nothing usable is omitted. */
export function profileFromCells(cells: string[]): ProfileFields {
  const out: ProfileFields = {};
  const height = num(cells[COL.heightIn]);
  if (height !== null) out.body = { h: height, w: num(cells[COL.weightLb]) };
  const roundCell = (cells[COL.draftRound] ?? "").trim().toUpperCase();
  const round = roundCell === "U" ? "U" : num(roundCell);
  if (round !== null) out.draft = { y: num(cells[COL.draftYear]), r: round, p: num(cells[COL.draftPick]) };
  const [pts, reb, ast, games] = [num(cells[COL.ppg]), num(cells[COL.rpg]), num(cells[COL.apg]), num(cells[COL.games])];
  if (pts !== null && reb !== null && ast !== null && games !== null) out.avg = { pts, reb, ast, g: games };
  return out;
}

/** Rows keyed by nameKey, the same matching the verified-years sidecar uses. The LAST row per name wins. */
export function parseProfiles(text: string): Map<string, ProfileFields> {
  const map = new Map<string, ProfileFields>();
  for (const line of text.split("\n")) {
    if (line.trim() === "" || line.startsWith("#")) continue;
    const cells = line.split("|").map((c) => c.trim());
    const name = cells[COL.name];
    if (!name || name === "name") continue;
    map.set(nameKey(name), profileFromCells(cells));
  }
  return map;
}
