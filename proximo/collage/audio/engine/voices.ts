import type { Take } from "../shelf/shelf";

/** One sound to be played once. Times are on the clock of the context. */
export interface Shot {
  take: Take;
  to: AudioNode;
  at: number;
  gain: number;
  /** Speed and pitch, 1 is as baked. */
  rate?: number;
  pan?: number;
  /** Seconds into the take to begin. */
  from?: number;
  /** Seconds until it is over. Left out, it plays to its own end. */
  length?: number;
  rise?: number;
  fall?: number;
  /** Highest pitch that gets through, in Hz. Soft hits are duller. */
  top?: number;
  /** Starts this many half tones away and slides home over `over` seconds. */
  bend?: { by: number; over: number };
  /** When there are too many, the lowest rank goes first. */
  rank: number;
}

export interface Voice {
  readonly at: number;
  readonly until: number;
  stop(at: number, fade?: number): void;
}

export interface Voices {
  play(shot: Shot): Voice;
  /** Ends what is sounding and takes back what was only planned, from `at` on. */
  clear(at: number, fade: number): void;
  busy(at: number): number;
  dispose(): void;
}

interface Live extends Voice { gain: number; rank: number; until: number }

const EDGE = 0.006;

/** A pool that never grows past `most`. The quietest unimportant voice makes room, faded over a few thousandths of a second. */
export function createVoices(context: BaseAudioContext, most: number): Voices {
  const live = new Set<Live>();

  const sweep = (now: number): void => { for (const voice of live) if (voice.until <= now) live.delete(voice); };
  const makeRoom = (at: number, rank: number): boolean => {
    const sounding = [...live].filter((voice) => voice.at < at + 0.02 && voice.until > at);
    if (sounding.length < most) return true;
    const weakest = sounding.sort((one, two) => one.rank - two.rank || one.gain - two.gain)[0];
    if (!weakest || weakest.rank > rank) return false;
    weakest.stop(at, EDGE);
    return true;
  };

  return {
    play({ take, to, at, gain, rate = 1, pan = 0, from = 0, length, rise = 0, fall = 0.02, top, bend, rank }) {
      sweep(context.currentTime);
      const start = Math.max(at, context.currentTime);
      const own = Math.max(0, take.length - from) / rate;
      const lasts = Math.min(length ?? own, own);
      if (!makeRoom(start, rank)) return { at: start, until: start, stop: () => undefined };
      const source = context.createBufferSource();
      const level = context.createGain();
      source.buffer = take.buffer;
      if (bend) {
        source.playbackRate.setValueAtTime(rate * 2 ** (bend.by / 12), start);
        source.playbackRate.exponentialRampToValueAtTime(rate, start + bend.over);
      } else source.playbackRate.value = rate;
      const nodes: AudioNode[] = [source, level];
      let tail: AudioNode = source;
      const chain = (node: AudioNode): void => { tail.connect(node); tail = node; };
      if (top !== undefined && top < 16_000) {
        const filter = context.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = top;
        filter.Q.value = 0.3;
        chain(filter);
        nodes.push(filter);
      }
      chain(level);
      if (Math.abs(pan) > 0.02) {
        const panner = context.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan));
        chain(panner);
        nodes.push(panner);
      }
      tail.connect(to);
      if (rise > 0) {
        level.gain.setValueAtTime(0, start);
        level.gain.linearRampToValueAtTime(gain, start + rise);
      } else level.gain.value = gain;
      const cut = lasts < own - 0.001;
      if (cut) level.gain.setTargetAtTime(0, Math.max(start + rise, start + lasts - fall), fall / 4);
      const until = start + lasts + (cut ? fall : 0);
      source.start(start, take.start + from, Math.min(own * rate, (until - start) * rate));
      source.onended = () => { for (const node of nodes) node.disconnect(); };

      const voice: Live = {
        at: start, until, gain, rank,
        stop(when, fade = EDGE) {
          const moment = Math.max(when, context.currentTime);
          if (moment >= voice.until) return;
          if (moment <= voice.at) {
            tail.disconnect();
            source.stop(moment);
            voice.until = moment;
            live.delete(voice);
            return;
          }
          level.gain.cancelScheduledValues(moment);
          level.gain.setTargetAtTime(0, moment, fade / 4);
          voice.until = moment + fade * 1.5;
          source.stop(voice.until);
        },
      };
      live.add(voice);
      return voice;
    },
    clear(at, fade) { for (const voice of [...live]) voice.stop(at, fade); },
    busy: (at) => [...live].filter((voice) => voice.at <= at && voice.until > at).length,
    dispose() { for (const voice of [...live]) voice.stop(context.currentTime, EDGE); live.clear(); },
  };
}
