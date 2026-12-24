import type { Cue } from "../../contract";
import type { SoundName } from "../shelf/shelf";
import type { Bus } from "./desk";

/** One sound inside a cue. */
export interface Layer {
  sound: SoundName;
  /** Loudness in dB at full power, of its loudest tenth of a second. */
  loud: number;
  /** Seconds after the cue. */
  after?: number;
  rate?: number;
  /** Only from this power on. It fades in from there. */
  from?: number;
  /** Highest pitch that gets through, in Hz. */
  top?: number;
}

export interface Recipe {
  bus: Bus;
  layers: readonly Layer[];
  /** dB between the hardest and the softest. */
  range: number;
  /** A second call within this many seconds is the same event and stays silent. */
  gap: number;
  /** How far the pitch strays from hit to hit, as a share. */
  stray: number;
  /** Higher stays when voices run out. 3 is never taken away by an ordinary sound. */
  rank: number;
  /** What steps back for it: dB for music and crowd, and for how long. */
  duck?: { music: number; crowd?: number; hold: number; back: number };
}

type Extra = "finish.net" | "finish.swish" | "finish.kiss" | "finish.dunk" | "finish.windmill" | "finish.tomahawk" | "finish.swat" | "finish.deep";
export type CueName = Cue | Extra;

const PAPER = { bus: "paper", range: 17, gap: 0.03, stray: 0.03, rank: 1 } as const;
const BALL = { bus: "ball", range: 15, gap: 0.04, stray: 0.025, rank: 2 } as const;
const HAND = { bus: "ui", range: 10, gap: 0.03, stray: 0.03, rank: 1 } as const;
const HALL = { bus: "crowd", range: 13, gap: 0.25, stray: 0.03, rank: 2 } as const;

/** Every cue that is a real thing making a noise. What the band answers with is in music/figures.ts. */
export const RECIPES: Partial<Record<CueName, Recipe>> = {
  "ui.tap": { ...HAND, layers: [{ sound: "ui.tap", loud: -28 }] },
  "ui.key": { ...HAND, stray: 0.05, gap: 0.02, layers: [{ sound: "ui.key", loud: -33 }] },
  "ui.open": { ...HAND, layers: [{ sound: "ui.open", loud: -27 }] },
  "ui.close": { ...HAND, layers: [{ sound: "ui.close", loud: -28 }] },
  "ui.pick": { ...HAND, layers: [{ sound: "ui.pick", loud: -25 }] },
  "ui.empty": { ...HAND, layers: [{ sound: "ui.empty", loud: -27 }] },

  "paper.snip": { ...PAPER, layers: [{ sound: "paper.snip", loud: -23 }] },
  "paper.whoosh": { ...PAPER, layers: [{ sound: "paper.whoosh", loud: -24 }] },
  "paper.slap": { ...PAPER, rank: 2, layers: [{ sound: "paper.slap", loud: -15 }], duck: { music: 2.5, hold: 0.06, back: 0.2 } },
  "paper.slapBig": { ...PAPER, rank: 3, layers: [{ sound: "paper.slapBig", loud: -9.5 }, { sound: "paper.slap", loud: -16, from: 0.5 }, { sound: "band.kick", loud: -15, from: 0.6, rate: 0.84 }], duck: { music: 6, crowd: 3, hold: 0.12, back: 0.35 } },
  "paper.tear": { ...PAPER, layers: [{ sound: "paper.tear", loud: -17 }] },
  "paper.rip": { ...PAPER, rank: 3, layers: [{ sound: "paper.rip", loud: -11.5 }], duck: { music: 12, crowd: 5, hold: 0.8, back: 0.3 } },
  "paper.flutter": { ...PAPER, layers: [{ sound: "paper.flutter", loud: -25 }] },
  "paper.page": { ...PAPER, rank: 2, layers: [{ sound: "paper.page", loud: -18 }] },
  "paper.unfold": { ...PAPER, rank: 2, layers: [{ sound: "paper.unfold", loud: -17 }] },
  "paper.rustle": { ...PAPER, layers: [{ sound: "paper.rustle", loud: -26 }] },
  "tape.pull": { ...PAPER, layers: [{ sound: "tape.pull", loud: -20 }] },
  "tape.stick": { ...PAPER, layers: [{ sound: "tape.stick", loud: -21 }] },
  staple: { ...PAPER, rank: 2, layers: [{ sound: "staple", loud: -18 }] },
  "marker.short": { ...PAPER, layers: [{ sound: "marker.short", loud: -26 }] },
  "marker.long": { ...PAPER, layers: [{ sound: "marker.long", loud: -25 }] },
  stamp: { ...PAPER, rank: 2, layers: [{ sound: "stamp", loud: -14 }], duck: { music: 2, hold: 0.05, back: 0.15 } },
  sticker: { ...PAPER, layers: [{ sound: "sticker", loud: -21 }] },
  "hint.drop": { ...PAPER, rank: 2, layers: [{ sound: "hint.drop", loud: -15 }], duck: { music: 4, hold: 0.2, back: 0.3 } },

  "ball.bounce": { ...BALL, layers: [{ sound: "ball.bounce", loud: -17 }] },
  "ball.rim": { ...BALL, layers: [{ sound: "ball.rim", loud: -15 }] },
  "ball.board": { ...BALL, layers: [{ sound: "ball.board", loud: -15 }] },
  "ball.swish": { ...BALL, layers: [{ sound: "ball.swish", loud: -16 }] },
  "ball.slam": {
    ...BALL, rank: 3, duck: { music: 3, crowd: 4, hold: 0.1, back: 0.3 },
    layers: [{ sound: "ball.slam", loud: -8 }, { sound: "paper.slapBig", loud: -13 }, { sound: "ball.swish", loud: -20, after: 0.05 }],
  },
  "shoe.squeak": { ...BALL, rank: 1, layers: [{ sound: "shoe.squeak", loud: -24 }] },

  "crowd.murmur": { ...HALL, layers: [{ sound: "crowd.murmur", loud: -27 }] },
  "crowd.ooh": { ...HALL, layers: [{ sound: "crowd.ooh", loud: -17 }] },
  "crowd.cheer": { ...HALL, layers: [{ sound: "crowd.cheer", loud: -15 }] },
  "crowd.roar": { ...HALL, rank: 3, layers: [{ sound: "crowd.roar", loud: -12.5 }] },
  "crowd.aww": { ...HALL, layers: [{ sound: "crowd.aww", loud: -20 }] },
  "crowd.clap": { ...HALL, gap: 0.12, layers: [{ sound: "crowd.clap", loud: -18 }] },

  "clock.tick": { ...HAND, gap: 0.3, rank: 2, stray: 0.004, layers: [{ sound: "clock.tick", loud: -20 }] },
  "clock.horn": { ...BALL, gap: 1, rank: 3, stray: 0, layers: [{ sound: "clock.horn", loud: -14 }], duck: { music: 9, crowd: 4, hold: 0.8, back: 0.4 } },
  whistle: { ...BALL, layers: [{ sound: "whistle", loud: -20 }] },
  "camera.click": { ...PAPER, layers: [{ sound: "camera.click", loud: -19 }] },
  confetti: { ...PAPER, layers: [{ sound: "confetti", loud: -17 }] },
  "count.tick": { ...HAND, gap: 0.02, stray: 0.01, layers: [{ sound: "count.tick", loud: -25 }] },
};
