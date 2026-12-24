import { gainOf } from "../engine/desk";
import type { Shelf } from "../shelf/shelf";

/** The needle in the groove. It runs under the whole record, and when the band holds its breath it is all that is left. */
export interface Dust {
  /** dB of its loudest tenth of a second. */
  run(level: number, at: number): void;
  lift(at: number): void;
  dispose(): void;
}

export function createDust(context: BaseAudioContext, shelf: Shelf, to: AudioNode): Dust {
  const level = context.createGain();
  level.gain.value = 0;
  level.connect(to);
  let source: AudioBufferSourceNode | null = null;

  return {
    run(decibels, at) {
      const [take] = shelf.takes("band.crackle");
      if (!take) return;
      if (!source) {
        source = context.createBufferSource();
        source.buffer = take.buffer;
        source.loop = true;
        source.loopStart = take.start;
        source.loopEnd = take.start + take.length;
        source.connect(level);
        source.start(at, take.start);
      }
      level.gain.cancelScheduledValues(at);
      level.gain.setTargetAtTime(gainOf(decibels - take.loud), at, 0.05);
    },
    lift(at) {
      level.gain.cancelScheduledValues(at);
      level.gain.setTargetAtTime(0, at, 0.06);
      source?.stop(at + 0.5);
      source = null;
    },
    dispose() { source?.stop(); level.disconnect(); },
  };
}
