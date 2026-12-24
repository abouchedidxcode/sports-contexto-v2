/** Honest frame numbers: only frames that were really drawn count, and resting on purpose is not reported as slowness. */
export interface Meter {
  /** `gap` is the time since the last drawn frame, `work` the script time of this one, both in milliseconds. */
  frame(gap: number, work: number, resting: boolean): void;
  readonly fps: number;
  /** Longest gap of the last few seconds. */
  readonly worst: number;
  readonly work: number;
  readonly worstWork: number;
  /** The last gaps, oldest first, for measurements in tests. */
  history(): number[];
  reset(): void;
}

const KEEP = 360;

export function createMeter(): Meter {
  const gaps = new Float32Array(KEEP);
  const works = new Float32Array(KEEP);
  let [at, filled] = [0, 0];
  const over = (list: Float32Array, pick: (best: number, value: number) => number): number => {
    let best = 0;
    for (let i = 0; i < filled; i++) best = pick(best, list[i] as number);
    return best;
  };
  const sum = (total: number, value: number): number => total + value;
  return {
    frame(gap, work, resting) {
      if (resting) return;
      gaps[at] = gap;
      works[at] = work;
      at = (at + 1) % KEEP;
      filled = Math.min(filled + 1, KEEP);
    },
    get fps() { const total = over(gaps, sum); return total > 0 ? Math.round((filled * 10_000) / total) / 10 : 0; },
    get worst() { return Math.round(over(gaps, Math.max) * 10) / 10; },
    get work() { return filled ? Math.round((over(works, sum) / filled) * 100) / 100 : 0; },
    get worstWork() { return Math.round(over(works, Math.max) * 100) / 100; },
    history: () => Array.from({ length: filled }, (_, i) => gaps[(at - filled + i + KEEP) % KEEP] as number),
    reset() { at = 0; filled = 0; },
  };
}
