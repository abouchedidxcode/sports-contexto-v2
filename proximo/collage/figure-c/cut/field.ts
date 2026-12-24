/** Maps of distance on a small grid, for the scissors. Distances are metres, a cell is `cell` wide. */
export class Field {
  constructor(readonly values: Float32Array, public wide = 0, public high = 0, public cell = 1) {}

  /** Every place learns its distance from what is already known around it: one sweep down, one sweep up, over straight, diagonal and knight's steps. */
  spread(): void {
    const { values, wide, high, cell } = this;
    const [straight, slant, knight] = [cell, cell * Math.SQRT2, cell * Math.sqrt(5)];
    const sweep = (from: number, to: number, way: 1 | -1): void => {
      for (let j = from; j !== to; j += way) {
        const near = j - way, far = j - way * 2;
        const hasNear = near >= 0 && near < high, hasFar = far >= 0 && far < high;
        const row = j * wide, one = near * wide, two = far * wide;
        for (let step = 0; step < wide; step++) {
          const i = way === 1 ? step : wide - 1 - step;
          let best = values[row + i] as number;
          const side = i - way;
          if (side >= 0 && side < wide) best = Math.min(best, (values[row + side] as number) + straight);
          if (hasNear) {
            best = Math.min(best, (values[one + i] as number) + straight);
            if (i > 0) best = Math.min(best, (values[one + i - 1] as number) + slant);
            if (i < wide - 1) best = Math.min(best, (values[one + i + 1] as number) + slant);
            if (i > 1) best = Math.min(best, (values[one + i - 2] as number) + knight);
            if (i < wide - 2) best = Math.min(best, (values[one + i + 2] as number) + knight);
          }
          if (hasFar) {
            if (i > 0) best = Math.min(best, (values[two + i - 1] as number) + knight);
            if (i < wide - 1) best = Math.min(best, (values[two + i + 1] as number) + knight);
          }
          values[row + i] = best;
        }
      }
    };
    sweep(0, high, 1);
    sweep(high - 1, -1, -1);
  }

  /** How far each place is from everything that is at least `level` in `other`. */
  awayFrom(other: Field, level: number, openEdge = false): void {
    const { values } = this;
    this.wide = other.wide; this.high = other.high; this.cell = other.cell;
    const { wide, high } = this;
    for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
      const at = j * wide + i;
      const known = level - (other.values[at] as number);
      /* Past the edge of the map there is only air. */
      const edge = openEdge && (i === 0 || j === 0 || i === wide - 1 || j === high - 1);
      values[at] = known <= 0 || edge ? known : 9;
    }
    this.spread();
  }
}
