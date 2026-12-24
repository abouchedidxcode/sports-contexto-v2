import type { Bones, Look, Moves } from "../../contract";

/** Bodies to try a move on: height in inches and weight in pounds, as in the project's own profiles. First the extremes, then the example set. */
export const BODIES = {
  muggsy: [63, 136], webb: [66, 133], barkley: [78, 252], manute: [91, 200],
  iverson: [72, 165], mourning: [82, 240], iguodala: [78, 215], mcadoo: [81, 210], paul: [72, 175], rodman: [79, 210], booker: [77, 206], mutombo: [86, 245],
  dirk: [84, 245], howard: [82, 265], wade: [76, 220], payton: [76, 180], giannis: [83, 250], harden: [77, 220, "L"], kareem: [86, 225], durant: [83, 240],
  klay: [77, 200], kobe: [78, 212], kyrie: [74, 195], bird: [81, 220], lebron: [81, 250], luka: [80, 230], magic: [81, 215], jordan: [78, 198],
  jokic: [83, 284], westbrook: [76, 200], pippen: [80, 210], shai: [78, 195], oneal: [85, 325], kemp: [82, 230], curry: [74, 200], duncan: [83, 250],
  mcgrady: [80, 210], wembanyama: [88.2, 238], carter: [78, 220], yao: [90, 310],
} as const satisfies Record<string, readonly [number, number, "L"?]>;
export type Body = keyof typeof BODIES;

export function lookOf(id: string): Look {
  const [inches, pounds, hand] = BODIES[(id in BODIES ? id : "jordan") as Body] as readonly [number, number, "L"?];
  return { id, height: inches * 2.54, weight: pounds * 0.4536, source: "profile", hand: hand ?? "R", cut: "loose", style: "slasher", gear: [] };
}
export const bodyOf = (moves: Moves, id: string): Bones => (id === "stranger" ? moves.stranger : moves.bonesFor(lookOf(id)));
