import type { Shelf } from "../shelf/shelf";
import { gainOf, type Desk } from "./desk";

/** The people in the seats while nothing happens. At rest they are not heard at all. The closer it gets, the more they lean in. */
export interface Hall {
  /** 0 to 1. */
  tension(level: number): void;
  dispose(): void;
}

const QUIET = 0.06;
const BED = { softest: -46, loudest: -29 } as const;

export function createHall(context: BaseAudioContext, shelf: Shelf, desk: Desk): Hall {
  const level = context.createGain();
  const air = context.createBiquadFilter();
  level.gain.value = 0;
  air.type = "lowpass";
  air.frequency.value = 900;
  air.connect(level).connect(desk.into("crowd"));
  let sources: AudioBufferSourceNode[] = [];
  let loud = 0;

  /** One recording played from two places at once, left and right: a hall around you made of one small file. */
  const open = (): void => {
    const [take] = shelf.takes("crowd.murmur");
    if (!take || sources.length > 0) return;
    loud = take.loud;
    sources = [0.13, 0.61].map((share, i) => {
      const source = context.createBufferSource();
      const side = context.createStereoPanner();
      side.pan.value = i ? 0.7 : -0.7;
      source.buffer = take.buffer;
      source.loop = true;
      source.loopStart = take.start;
      source.loopEnd = take.start + take.length;
      source.playbackRate.value = i ? 0.97 : 1.02;
      source.connect(side).connect(air);
      source.start(context.currentTime, take.start + share * take.length);
      return source;
    });
  };
  const close = (at: number): void => { for (const source of sources) source.stop(at); sources = []; };

  return {
    tension(next) {
      const now = context.currentTime;
      if (next < QUIET) {
        level.gain.setTargetAtTime(0, now, 0.5);
        if (sources.length > 0) close(now + 3);
        return;
      }
      open();
      const share = (next - QUIET) / (1 - QUIET);
      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(gainOf(BED.softest + (BED.loudest - BED.softest) * share - loud), now, 0.6);
      air.frequency.setTargetAtTime(700 + 4200 * share, now, 0.6);
    },
    dispose() { close(context.currentTime); level.disconnect(); air.disconnect(); },
  };
}
