/** The mixing desk: one channel for each kind of sound, a limiter and a soft ceiling at the end. */

export const BUSES = ["paper", "ball", "crowd", "ui", "music"] as const;
export type Bus = (typeof BUSES)[number];

export interface Duck {
  /** dB to go down. */
  depth: number;
  at: number;
  /** Seconds to stay down, and roughly how long the way back takes. */
  hold: number;
  back: number;
  /** Seconds to get down. Short, but never a click. */
  down?: number;
}

export interface Desk {
  into(bus: Bus): AudioNode;
  /** Steps back so that something more important can be heard. A deeper one that is still going wins. */
  duck(bus: Bus, duck: Duck): void;
  /** Closes or opens the top of the music, in Hz, over about `glide` seconds. */
  tone(hertz: number, at: number, glide: number): void;
  /** Loudness of a whole channel, in dB, over about `glide` seconds. */
  level(bus: Bus, decibels: number, at: number, glide: number): void;
  /** Silence at once, without a click. What the recording tap gets is silent too. */
  mute(muted: boolean): void;
  /** The finished mix. */
  readonly out: AudioNode;
  dispose(): void;
}

export const gainOf = (decibels: number): number => 10 ** (decibels / 20);

/** Where every channel stands. Written by ear of the meter: the paper is in front, the music sits behind it. */
const REST: Record<Bus, number> = { paper: 0, ball: 0, crowd: 0, ui: 0, music: -4 };
const OPEN = 19_000;
/** The browser's compressor adds gain of its own: MAKEUP dB for these settings, measured with tools/audio/compressor-gain.mjs. It is taken back, so quiet things keep their level. */
const LIMITER = { threshold: -5, knee: 4, ratio: 14, attack: 0.0015, release: 0.11 } as const;
const MAKEUP = 2.05;
/** Straight up to `knee`, then bending toward `ceiling`. */
const CEILING = { knee: 0.56, top: 0.78 } as const;

export function ceilingCurve(points = 4097): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(points);
  const { knee, top } = CEILING;
  for (let i = 0; i < points; i++) {
    const value = (i / (points - 1)) * 2 - 1;
    const size = Math.abs(value);
    curve[i] = Math.sign(value) * (size <= knee ? size : knee + (top - knee) * Math.tanh((size - knee) / (top - knee)));
  }
  return curve;
}

interface Channel { input: GainNode; duck: GainNode; until: number; depth: number }

export function createDesk(context: BaseAudioContext): Desk {
  const sum = context.createGain();
  const limiter = context.createDynamicsCompressor();
  for (const [name, value] of Object.entries(LIMITER)) limiter[name as keyof typeof LIMITER].value = value;
  const trim = context.createGain();
  trim.gain.value = gainOf(-MAKEUP);
  const ceiling = context.createWaveShaper();
  ceiling.curve = ceilingCurve();
  const out = context.createGain();
  sum.connect(limiter).connect(trim).connect(ceiling).connect(out);

  const music = context.createBiquadFilter();
  music.type = "lowpass";
  music.frequency.value = OPEN;
  music.Q.value = 0.4;

  const channels = new Map<Bus, Channel>();
  for (const bus of BUSES) {
    const [input, duck] = [context.createGain(), context.createGain()];
    input.gain.value = gainOf(REST[bus]);
    if (bus === "music") input.connect(music).connect(duck);
    else input.connect(duck);
    duck.connect(sum);
    channels.set(bus, { input, duck, until: 0, depth: 0 });
  }
  const channel = (bus: Bus): Channel => channels.get(bus) as Channel;

  return {
    out,
    into: (bus) => channel(bus).input,
    duck(bus, { depth, at, hold, back, down = 0.018 }) {
      const one = channel(bus);
      const busy = at < one.until;
      if (busy && one.depth > depth && one.until >= at + hold) return;
      const deep = busy ? Math.max(depth, one.depth) : depth;
      const { gain } = one.duck;
      gain.cancelScheduledValues(at);
      gain.setTargetAtTime(gainOf(-deep), at, down / 3);
      gain.setTargetAtTime(1, at + hold, back / 3);
      one.depth = deep;
      one.until = at + hold;
    },
    tone(hertz, at, glide) {
      music.frequency.cancelScheduledValues(at);
      music.frequency.setTargetAtTime(Math.min(hertz, OPEN), at, Math.max(glide, 0.005) / 3);
    },
    level(bus, decibels, at, glide) {
      const { gain } = channel(bus).input;
      gain.cancelScheduledValues(at);
      gain.setTargetAtTime(gainOf(REST[bus] + decibels), at, Math.max(glide, 0.005) / 3);
    },
    mute(muted) {
      out.gain.cancelScheduledValues(context.currentTime);
      out.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.004);
    },
    dispose() {
      for (const { input, duck } of channels.values()) { input.disconnect(); duck.disconnect(); }
      for (const node of [music, sum, limiter, trim, ceiling, out]) node.disconnect();
    },
  };
}
