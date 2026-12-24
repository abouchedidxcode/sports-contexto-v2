/** Two cells of nothing around every map, so that no step ever has to ask whether it is still on it. */
const MARGIN = 2;
export const FAR = 9;

/** A map of distances on a small grid, for the scissors. Distances are metres. */
export class Field {
  readonly values: Float32Array;
  wide = 0;
  high = 0;
  cell = 1;
  /** Steps in `values` from one row to the next. */
  row = 0;

  constructor(private readonly most: number) { this.values = new Float32Array((most + MARGIN * 2) ** 2); }

  /** A clean map of this many places, everything far away. */
  open(wide: number, high: number, cell: number): void {
    this.wide = Math.min(wide, this.most); this.high = Math.min(high, this.most); this.cell = cell;
    this.row = this.wide + MARGIN * 2;
    this.values.fill(FAR, 0, this.row * (this.high + MARGIN * 2));
  }
  /** Where the place `i`, `j` is kept. */
  at(i: number, j: number): number { return (j + MARGIN) * this.row + i + MARGIN; }

  /** Every place learns its distance from what is already known around it: one sweep up, one sweep down, over straight, diagonal and knight's steps. */
  spread(): void {
    const { values, wide, high, cell, row } = this;
    const straight = cell, slant = cell * Math.SQRT2, knight = cell * Math.sqrt(5);
    for (const way of [1, -1]) {
      for (let step = 0; step < high; step++) {
        const start = way === 1 ? this.at(0, step) : this.at(wide - 1, high - 1 - step);
        for (let i = 0, at = start; i < wide; i++, at += way) {
          const near = at - row * way, far = near - row * way;
          const side = Math.min(values[at - way] as number, values[near] as number) + straight;
          const corner = Math.min(values[near - 1] as number, values[near + 1] as number) + slant;
          const jump = Math.min(values[near - 2] as number, values[near + 2] as number, values[far - 1] as number, values[far + 1] as number) + knight;
          const best = Math.min(side, corner, jump);
          if (best < (values[at] as number)) values[at] = best;
        }
      }
    }
  }

  /** How far each place is from everything that is at least `level` in `other`. With `air`, everything past the edge of the map counts as far away from paper. */
  awayFrom(other: Field, level: number, air = false): void {
    this.open(other.wide, other.high, other.cell);
    const { values, wide, high } = this;
    for (let j = 0; j < high; j++) {
      const rim = air && (j === 0 || j === high - 1);
      for (let i = 0, at = this.at(0, j); i < wide; i++, at++) {
        const known = level - (other.values[at] as number);
        if (known <= 0 || rim || (air && (i === 0 || i === wide - 1))) values[at] = known;
      }
    }
    this.spread();
  }
}
