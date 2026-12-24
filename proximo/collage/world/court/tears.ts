import { ClampToEdgeWrapping, DataTexture, LinearFilter, NoColorSpace, RGBAFormat, RepeatWrapping } from "three";
import { dice, loopNoise } from "../print/dice";
import { SHEET_COUNT } from "../layout";

/**
 * Where paper was ripped. One row for every torn edge of the court, read around the middle of the bands, plus rows for the straight edges of
 * the page. red: how far the rip strays from its line. green: how wide the pale core shows. blue: how much the lip lifts. alpha: when it flutters.
 */
export const DOTS = 1024;
export const ROW = { page: 0, side: SHEET_COUNT, floor: SHEET_COUNT + 1 } as const;
export const ROWS = SHEET_COUNT + 2;
/** Red covers this much to either side. Figures keep more distance than this from the edge of a band. */
export const STRAY = 0.3;
export const CORE = { least: 0.09, most: 0.33 } as const;

export interface Tears {
  readonly texture: DataTexture;
  /** How far the edge of a row strays at a place along it, 0 to 1. */
  stray(row: number, share: number): number;
  lift(row: number, share: number): number;
  dispose(): void;
}

/** A hand does not rip evenly: slow drift, nervous bites, and here and there the paper gives way in one go. */
function strayOf(seed: number, length: number, calm: number): (share: number) => number {
  const roll = dice(seed);
  const drift = loopNoise(roll, Math.max(5, Math.round(length / 3.1)));
  const wave = loopNoise(roll, Math.max(9, Math.round(length / 1.15)));
  const bite = loopNoise(roll, Math.max(24, Math.round(length / 0.34)));
  const slips = Array.from({ length: Math.max(3, Math.round(length / 5)) }, () => ({ at: roll(), size: (roll() < 0.5 ? -1 : 1) * (0.05 + roll() * 0.09), fade: (0.5 + roll() * 1.6) / length }));
  return (share) => {
    let stray = drift(share) * 0.1 + wave(share) * 0.075 + bite(share) * 0.03;
    for (const slip of slips) {
      const past = (((share - slip.at) % 1) + 1) % 1;
      if (past < slip.fade * 4) stray += slip.size * Math.exp(-past / slip.fade);
    }
    return Math.max(-0.26, Math.min(0.26, stray * calm));
  };
}

/** `lengths` is how long every row is in world units, `calms` how wild: 1 ripped, near 0 cut with scissors. */
export function createTears(seed: number, lengths: readonly number[], calms: readonly number[]): Tears {
  const data = new Uint8Array(DOTS * ROWS * 4);
  const exact = new Float32Array(DOTS * ROWS * 2);
  for (let row = 0; row < ROWS; row++) {
    const length = lengths[row] ?? 20;
    const calm = calms[row] ?? 1;
    const stray = strayOf(seed * 31 + row * 7, length, calm);
    const roll = dice(seed * 57 + row * 13);
    const core = loopNoise(roll, Math.max(7, Math.round(length / 1.3)));
    const nick = loopNoise(roll, Math.max(20, Math.round(length / 0.45)));
    const lift = loopNoise(roll, Math.max(4, Math.round(length / 3.4)));
    const lead = loopNoise(roll, Math.max(5, Math.round(length / 2.4)));
    for (let i = 0; i < DOTS; i++) {
      const share = (i + 0.5) / DOTS;
      const off = stray(share);
      const wide = Math.pow(Math.max(0, core(share) * 0.5 + 0.5 + nick(share) * 0.16), 1.5) * calm;
      const raise = Math.pow(lift(share) * 0.5 + 0.5, 1.6);
      const at = row * DOTS + i;
      data.set([(off / STRAY) * 127.5 + 127.5, Math.min(1, wide) * 255, raise * 255, (lead(share) * 0.5 + 0.5) * 255], at * 4);
      exact.set([off, raise], at * 2);
    }
  }
  const texture = new DataTexture(data, DOTS, ROWS, RGBAFormat);
  texture.colorSpace = NoColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.needsUpdate = true;
  const read = (row: number, share: number, part: number): number => exact[(row * DOTS + (Math.floor((((share % 1) + 1) % 1) * DOTS) % DOTS)) * 2 + part] ?? 0;
  return { texture, stray: (row, share) => read(row, share, 0), lift: (row, share) => read(row, share, 1), dispose: () => texture.dispose() };
}
