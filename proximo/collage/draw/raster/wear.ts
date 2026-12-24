import { ramp, seeded, wander, wander2 } from "../seed";
import type { Seed } from "../seed";
import { WEAR } from "../stock/stocks";
import type { WearName } from "../stock/stocks";
import { coarse, read } from "./grain";
import type { View } from "./plane";

/** A baked sheet of folds, scratches, scuffs and lint: one channel, 128 is untouched. */
export interface WearMarks { readonly size: number; readonly marks: Uint8Array }

export interface WearLook {
  readonly name: WearName;
  /** 0 to 1. */
  readonly strength: number;
  /** Nothing comes back, however large the sheet, and folds run from side to side. */
  readonly wide: boolean;
  readonly seed: Seed;
}

/** Half the width of a baked fold with the light and shade beside it, in pixels of the baked sheet, and where it has gone completely. */
const [FOLD, GONE] = [22, 34];
/** Steps of the baked file that mean nothing: the noise of its compression. */
const QUIET = 2.5;

type Mark = (across: number, down: number) => number;
/** A fold from side to side. `phase` moves its cracks along it, `sway` keeps it from being a ruler's line. */
interface FoldLine { readonly at: number; readonly tilt: number; readonly phase: number; readonly sway: (along: number) => number }

/** How much of the sheet at this place is not part of its two long folds, per row or column. */
function besideFold(size: number, at: number): Float32Array {
  return Float32Array.from({ length: size }, (_, i) => {
    const away = Math.abs(i - at * size);
    return ramp(FOLD, GONE, Math.min(away, size - away));
  });
}

/**
 * The same marks without a repeat. Slow noise wanders through many places of the baked sheet, so a scratch never has a twin at a fixed distance.
 * The two long folds are taken out of that and laid as whole lines instead, because a real fold never stops in the middle of a sheet.
 */
function wideMarks({ size, marks }: WearMarks, view: View, unit: number, { name, seed }: WearLook): Mark {
  const random = seeded(seed, 383);
  const fine = view.scale * unit;
  const [left, top] = [(view.x / unit) * 2, (view.y / unit) * 2];
  const { x: column, y: line } = WEAR[name].folds;
  const [keepX, keepY] = [besideFold(size, column), besideFold(size, line)];
  const luck = wander2(seed, 385);
  const cell = Math.max(4, Math.round(14 * fine));
  // In steps of the grid: which two places of the sheet, and how much of each.
  const pick = coarse(view.width, view.height, cell, (x, y) => luck((left + (x / fine) * 2) / 520, (top + (y / fine) * 2) / 520) * 4 + 4);
  const places = Array.from({ length: 12 }, () => [random() * size, random() * size] as const);
  const wrap = (at: number): number => ((Math.floor(at) % size) + size) % size;
  const loose = (place: number, across: number, down: number): number => {
    const [dx, dy] = places[place] as readonly [number, number];
    return (read(marks, size, size, across + dx, down + dy) - 0.5) * (keepX[wrap(across + dx)] as number) * (keepY[wrap(down + dy)] as number);
  };
  const [wide, high] = [(view.width / fine) * 2, (view.height / fine) * 2];
  /** Folds as whole lines: about one for every 550 CSS pixels, never at even distances. */
  const foldLines = (long: number, from: number, salt: number): FoldLine[] => {
    const count = Math.floor(long / 1100 + random());
    return Array.from({ length: count }, (_, i) => ({ at: from + ((i + 0.25 + random() * 0.5) / count) * long, tilt: (random() - 0.5) * 0.03, phase: random() * size, sway: wander(seed, salt + i) }));
  };
  const upright = foldLines(wide, left, 391);
  const level = foldLines(high, top, 431);
  return (across, down) => {
    const chosen = pick(((across - left) / 2) * fine, ((down - top) / 2) * fine);
    const place = Math.floor(chosen);
    const share = ramp(0.2, 0.8, chosen - place);
    let mark = share < 1 ? loose(place, across, down) * (1 - share) : 0;
    if (share > 0) mark += loose(place + 1, across, down) * share;
    for (const { at, tilt, phase, sway } of upright) {
      const off = across - at - (down - top) * tilt - sway(down / 260) * 5;
      if (Math.abs(off) < GONE) mark += (read(marks, size, size, column * size + off, down + phase) - 0.5) * ramp(GONE, FOLD, Math.abs(off)) * (keepY[wrap(down + phase)] as number);
    }
    for (const { at, tilt, phase, sway } of level) {
      const off = down - at - (across - left) * tilt - sway(across / 260) * 5;
      if (Math.abs(off) < GONE) mark += (read(marks, size, size, across + phase, line * size + off) - 0.5) * ramp(GONE, FOLD, Math.abs(off)) * (keepX[wrap(across + phase)] as number);
    }
    return mark * 255;
  };
}

/** Rubs folds, scratches and lint into a finished sheet, as `hard-light` would. */
export function rubWear(data: Uint8ClampedArray, view: View, unit: number, worn: WearMarks, look: WearLook): void {
  const { size, marks } = worn;
  const { strength, wide, seed } = look;
  const random = seeded(seed, 379);
  const step = 2 / (view.scale * unit);
  const [left, top] = [(view.x / unit) * 2, (view.y / unit) * 2];
  const [dx, dy] = [random() * size, random() * size];
  const markAt: Mark = wide ? wideMarks(worn, view, unit, look) : (across, down) => (read(marks, size, size, across + dx, down + dy) - 0.5) * 255;
  for (let y = 0, i = 0; y < view.height; y++) {
    const down = top + (y + 0.5) * step;
    for (let x = 0; x < view.width; x++, i += 4) {
      const mark = markAt(left + (x + 0.5) * step, down);
      const much = (Math.abs(mark) - QUIET) * strength;
      if (much <= 0) continue;
      const keep = Math.max(0, 1 - much / (127.5 - QUIET));
      const toward = mark > 0 ? 255 * (1 - keep) : 0;
      data[i] = (data[i] as number) * keep + toward;
      data[i + 1] = (data[i + 1] as number) * keep + toward;
      data[i + 2] = (data[i + 2] as number) * keep + toward;
    }
  }
}
