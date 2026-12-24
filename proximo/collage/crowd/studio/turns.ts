/** Points, directions and turns for the studio. */
export type Point = readonly [number, number, number];
/** Three rows. Handed to a shader as it is, it arrives turned over, which is the way back from the room into the body part. */
export type Turn = readonly [number, number, number, number, number, number, number, number, number];

export const add = (one: Point, two: Point, share = 1): Point => [one[0] + two[0] * share, one[1] + two[1] * share, one[2] + two[2] * share];
export const dot = (one: Point, two: Point): number => one[0] * two[0] + one[1] * two[1] + one[2] * two[2];
export const cross = (one: Point, two: Point): Point => [one[1] * two[2] - one[2] * two[1], one[2] * two[0] - one[0] * two[2], one[0] * two[1] - one[1] * two[0]];
export const long = (one: Point): number => Math.hypot(one[0], one[1], one[2]);
export const unit = (one: Point): Point => { const size = long(one) || 1; return [one[0] / size, one[1] / size, one[2] / size]; };

export const times = (one: Turn, two: Turn): Turn => {
  const cell = (row: number, column: number): number => (one[row * 3] ?? 0) * (two[column] ?? 0) + (one[row * 3 + 1] ?? 0) * (two[column + 3] ?? 0) + (one[row * 3 + 2] ?? 0) * (two[column + 6] ?? 0);
  return [cell(0, 0), cell(0, 1), cell(0, 2), cell(1, 0), cell(1, 1), cell(1, 2), cell(2, 0), cell(2, 1), cell(2, 2)];
};
export const moved = (turn: Turn, at: Point): Point => [turn[0] * at[0] + turn[1] * at[1] + turn[2] * at[2], turn[3] * at[0] + turn[4] * at[1] + turn[5] * at[2], turn[6] * at[0] + turn[7] * at[1] + turn[8] * at[2]];

/** Yaw looks to the right of the picture, pitch looks down, roll tips the top to the left. */
export function turned(yaw: number, pitch: number, roll: number): Turn {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  return times([cy, 0, sy, 0, 1, 0, -sy, 0, cy], times([1, 0, 0, 0, cp, -sp, 0, sp, cp], [cr, -sr, 0, sr, cr, 0, 0, 0, 1]));
}
