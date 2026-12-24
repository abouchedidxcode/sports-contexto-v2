import type { StageBeat } from "../contract";

const KEEP = 240;

/** Writes down what the player could see and when, for the test bench. Wall time on purpose: slow motion is time somebody waits. */
export interface Log {
  mark(beat: string): void;
  readonly beats: readonly StageBeat[];
}

export function createLog(): Log {
  const beats: StageBeat[] = [];
  return {
    beats,
    mark(beat) {
      beats.push({ beat, at: performance.now() });
      if (beats.length > KEEP) beats.splice(0, beats.length - KEEP);
    },
  };
}
