import { dice } from "./chance";
import { gainOf } from "./desk";

/**
 * Where the band plays into. Everything with a pitch was once played in a small room, pressed on a cheap record and lifted off again: narrow,
 * warm, a little out of true. The bass goes round that, and the kit goes through a hard squeeze and is by far the loudest, as it was in 1994.
 * The numbers were looked for with stems of the band against the sound of real old loops.
 */
export interface Pressing {
  readonly melody: AudioNode;
  readonly low: AudioNode;
  readonly kit: AudioNode;
  dispose(): void;
}

/** The browser's compressor adds MAKEUP dB of its own for these settings, measured with tools/audio/compressor-gain.mjs. It is taken back. */
const SQUEEZE = { threshold: -22, knee: 8, ratio: 4, attack: 0.005, release: 0.085 } as const;
const MAKEUP = 8.31;

/** A stage that is driven until it bends: what comes in at `peak` leaves at `out`, everything softer comes up with it. All in dB. */
interface Bend { peak: number; drive: number; out: number }
const BENDS = {
  melody: { peak: -4.5, drive: 2.6, out: -11.5 },
  low: { peak: -6.8, drive: 1.95, out: -13.5 },
  kit: { peak: -7.4, drive: 3.4, out: -9.4 },
} as const satisfies Record<string, Bend>;

const ROOM = { seconds: 0.5, share: 0.35, top: 4500 } as const;
const BAND = { low: 150, high: 4500 } as const;
/** Seconds of delay around which the record breathes. The kit is late by the same: a compressor looks that far ahead. */
const GROOVE = 0.006;
const BREATHS = [{ hertz: 0.55, by: 0.0015 }, { hertz: 6.1, by: 0.000045 }] as const;

export function bendCurve(drive: number, points = 2049): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(points);
  for (let i = 0; i < points; i++) curve[i] = Math.tanh(drive * ((i / (points - 1)) * 2 - 1)) / Math.tanh(drive);
  return curve;
}

/** A small room, as the sound that comes back from its walls: noise that dies away, always the same. */
function wallsOf(context: BaseAudioContext): AudioBuffer {
  const { seconds, top } = ROOM;
  const buffer = context.createBuffer(2, Math.round(seconds * context.sampleRate), context.sampleRate);
  const soft = 1 - Math.exp((-2 * Math.PI * top) / context.sampleRate);
  for (const side of [0, 1]) {
    const samples = buffer.getChannelData(side);
    const roll = dice(41 + side);
    let [held, energy] = [0, 0];
    for (let i = 0; i < samples.length; i++) {
      held += soft * (roll() * 2 - 1 - held);
      samples[i] = held * Math.exp((-6.9 * i) / samples.length);
      energy += (samples[i] ?? 0) ** 2;
    }
    for (let i = 0; i < samples.length; i++) samples[i] = (samples[i] ?? 0) / Math.sqrt(energy);
  }
  return buffer;
}

/** `kitDown` takes the drums back by this many dB, for a player who stands alone in front of the band. */
export function createPressing(context: BaseAudioContext, to: AudioNode, kitDown = 0): Pressing {
  const kept: AudioNode[] = [];
  const keep = <Kind extends AudioNode>(node: Kind): Kind => { kept.push(node); return node; };
  const gain = (value: number): GainNode => { const node = keep(context.createGain()); node.gain.value = value; return node; };
  const filter = (type: BiquadFilterType, hertz: number, by = 0): BiquadFilterNode => {
    const node = keep(context.createBiquadFilter());
    node.type = type;
    node.frequency.value = hertz;
    node.gain.value = by;
    node.Q.value = type === "highshelf" ? 1 : -3;
    return node;
  };
  const bent = (from: AudioNode, { peak, drive, out }: Bend): GainNode => {
    const shaper = keep(context.createWaveShaper());
    shaper.curve = bendCurve(drive);
    const back = gain(gainOf(out));
    from.connect(gain(gainOf(-peak))).connect(shaper).connect(back);
    return back;
  };

  const melody = gain(1);
  const together = gain(1);
  const walls = keep(context.createConvolver());
  walls.normalize = false;
  walls.buffer = wallsOf(context);
  melody.connect(together);
  melody.connect(walls).connect(gain(ROOM.share)).connect(together);
  const narrow = together.connect(filter("highpass", BAND.low)).connect(filter("lowpass", BAND.high));
  const groove = keep(context.createDelay(0.05));
  groove.delayTime.value = GROOVE;
  const swings = BREATHS.map(({ hertz, by }) => {
    const swing = keep(context.createOscillator());
    swing.frequency.value = hertz;
    swing.connect(gain(by)).connect(groove.delayTime);
    swing.start();
    return swing;
  });
  bent(narrow, BENDS.melody).connect(groove).connect(to);

  const low = gain(1);
  bent(low, BENDS.low).connect(to);

  const kit = gain(1);
  const squeeze = keep(context.createDynamicsCompressor());
  for (const [name, value] of Object.entries(SQUEEZE)) squeeze[name as keyof typeof SQUEEZE].value = value;
  const crisp = kit.connect(squeeze).connect(gain(gainOf(3.5 - MAKEUP))).connect(filter("highshelf", 5200, 3));
  bent(crisp, { ...BENDS.kit, out: BENDS.kit.out - kitDown }).connect(to);

  return {
    melody, low, kit,
    dispose() {
      for (const swing of swings) swing.stop();
      for (const node of kept) node.disconnect();
    },
  };
}
