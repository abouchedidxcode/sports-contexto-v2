/**
 * Where people sit, round by round. The stands themselves are drawn by the world, the people by the crowd stream, and both read this file,
 * so nobody ever floats. World units, +z toward the camera, the rim above (0, 0).
 */
export type Place = readonly [number, number, number];

export interface SeatRow {
  /** Ends of the line the feet stand on. Walking from `from` to `to`, the court is on the right hand. */
  from: Place;
  to: Place;
  /** How much of a sitting person shows above the card in front of the row. */
  size: number;
  /** Share of the seats taken, 0 to 1. */
  full: number;
  /** Order in which rows come up: 0 first, 1 last. */
  beat: number;
  side: "back" | "left" | "right";
  /** sit: on a bench or chair. stand: leaning on a fence or rail, only the chest and head show. */
  how: "sit" | "stand";
}

/** How far a row is hidden behind the card in front of it, measured up from the feet. */
export const HIDDEN = 0.42;

interface Bank { side: SeatRow["side"]; how?: SeatRow["how"]; rows: number; first: Place; step: readonly [number, number, number]; reach: readonly [number, number]; size: number; full: number; mirror?: boolean }

/** A bank behind the baseline. `reach` is the nearest and farthest x, the gap in the middle keeps the hoop calm. */
const back = (rows: number, first: readonly [number, number], step: readonly [number, number], reach: readonly [number, number], size: number, full: number, how: SeatRow["how"] = "sit"): Bank =>
  ({ side: "back", how, rows, first: [0, first[0], first[1]], step: [0, step[0], step[1]], reach, size, full, mirror: true });

/** A bank along both sidelines. `reach` is the nearest and farthest z. */
const sides = (rows: number, first: readonly [number, number], step: readonly [number, number], reach: readonly [number, number], size: number, full: number, how: SeatRow["how"] = "sit"): Bank =>
  ({ side: "left", how, rows, first: [first[0], first[1], 0], step: [step[0], step[1], 0], reach, size, full, mirror: true });

/** Side banks fan open a little toward the camera, like a real bowl. */
const FAN = 0.16;

function rowsOf(bank: Bank): SeatRow[] {
  const made: SeatRow[] = [];
  for (let i = 0; i < bank.rows; i++) {
    const [near, far] = bank.reach;
    const beat = bank.rows > 1 ? i / (bank.rows - 1) : 0;
    const shared = { size: bank.size, full: bank.full, beat, how: bank.how ?? "sit" } as const;
    if (bank.side === "back") {
      const y = bank.first[1] + bank.step[1] * i;
      const z = bank.first[2] - bank.step[2] * i;
      made.push({ ...shared, side: "back", from: [near, y, z], to: [far, y, z] }, { ...shared, side: "back", from: [-far, y, z], to: [-near, y, z] });
    } else {
      const x = bank.first[0] + bank.step[0] * i;
      const y = bank.first[1] + bank.step[1] * i;
      const spread = (far - near) * FAN;
      made.push({ ...shared, side: "right", from: [x + spread, y, far], to: [x, y, near] }, { ...shared, side: "left", from: [-x, y, near], to: [-x - spread, y, far] });
    }
  }
  return made;
}

/** Round 1 to 7: a handful of people in a practice gym, up to a full house. */
const BANKS: readonly (readonly Bank[])[] = [
  [back(2, [0.42, -4.5], [0.62, 0.95], [2.3, 7.6], 0.95, 0.3), sides(2, [10.2, 0.42], [1, 0.62], [-1.5, 6], 0.95, 0.24)],
  [back(1, [0.1, -5.1], [0, 0], [1.7, 9.4], 1.15, 0.5, "stand"), sides(1, [10.6, 0.42], [1, 0.6], [0, 6.5], 0.95, 0.55)],
  [back(4, [0.42, -3.9], [0.64, 0.82], [2.1, 9.8], 0.95, 0.72), sides(3, [10.2, 0.42], [0.95, 0.62], [-1.5, 7], 0.95, 0.7)],
  [back(4, [0.5, -3.9], [0.7, 0.8], [2, 10.4], 0.95, 0.9), sides(4, [10.4, 0.5], [0.95, 0.7], [-2, 8], 0.95, 0.88)],
  [back(3, [0.5, -4], [0.66, 0.85], [2.2, 8.2], 0.95, 0.86), sides(3, [10.2, 0.45], [1, 0.64], [-1, 7], 0.95, 0.84)],
  [back(2, [0.5, -4.2], [0.7, 0.9], [2.1, 7.4], 0.95, 0.92), sides(3, [10.2, 0.45], [1, 0.66], [-1.5, 7.5], 0.95, 0.9)],
  [back(5, [0.5, -3.7], [0.72, 0.74], [1.8, 12], 0.95, 1), back(2, [5.3, -6.7], [0.74, 0.4], [1.2, 12], 0.95, 1, "stand"), sides(5, [10.1, 0.5], [0.9, 0.74], [-2.6, 8.4], 0.95, 1)],
];

const ROWS: readonly (readonly SeatRow[])[] = BANKS.map((banks) => banks.flatMap(rowsOf));

/** Every row of a round, front rows first. Rounds count from 1. The same array every time. */
export const seatsFor = (round: number): readonly SeatRow[] => ROWS[(Math.max(1, Math.round(round)) - 1) % ROWS.length] ?? [];
