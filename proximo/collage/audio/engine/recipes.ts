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
  /** Seconds it takes to swell. A crowd needs a moment, and the hit it cheers for stays in the clear. */
  rise?: number;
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
  /** The hall is one crowd of people. When it says something new, it stops what it was saying before. */
  choir?: boolean;
}

/** Ways to score that the contract does not know yet, one for each kind of finish. */
export const EXTRAS = ["finish.net", "finish.swish", "finish.kiss", "finish.dunk", "finish.windmill", "finish.tomahawk", "finish.swat", "finish.deep"] as const;
export type CueName = Cue | (typeof EXTRAS)[number];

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
  "paper.slap": { ...PAPER, range: 8, rank: 3, layers: [{ sound: "paper.slap", loud: -11.5 }, { sound: "floor.boom", loud: -20 }], duck: { music: 10, hold: 0.11, back: 0.3 } },
  "paper.slapBig": {
    ...PAPER, range: 13, rank: 3, duck: { music: 11, crowd: 9, hold: 0.16, back: 0.4 },
    layers: [{ sound: "paper.slapBig", loud: -9.5 }, { sound: "floor.boom", loud: -12.5, from: 0.3 }],
  },
  "paper.tear": { ...PAPER, layers: [{ sound: "paper.tear", loud: -17 }] },
  "paper.rip": { ...PAPER, range: 10, rank: 3, layers: [{ sound: "paper.rip", loud: -11 }], duck: { music: 14, crowd: 10, hold: 0.75, back: 0.35 } },
  "paper.flutter": { ...PAPER, layers: [{ sound: "paper.flutter", loud: -25 }] },
  "paper.page": { ...PAPER, rank: 2, layers: [{ sound: "paper.page", loud: -18 }] },
  "paper.unfold": { ...PAPER, rank: 2, layers: [{ sound: "paper.unfold", loud: -17 }] },
  "paper.rustle": { ...PAPER, layers: [{ sound: "paper.rustle", loud: -26 }] },
  "tape.pull": { ...PAPER, layers: [{ sound: "tape.pull", loud: -20 }] },
  "tape.stick": { ...PAPER, layers: [{ sound: "tape.stick", loud: -21 }] },
  staple: { ...PAPER, rank: 2, layers: [{ sound: "staple", loud: -18 }] },
  "marker.short": { ...PAPER, layers: [{ sound: "marker.short", loud: -26 }] },
  "marker.long": { ...PAPER, layers: [{ sound: "marker.long", loud: -25 }] },
  stamp: { ...PAPER, rank: 2, range: 12, layers: [{ sound: "stamp", loud: -16 }], duck: { music: 2, hold: 0.05, back: 0.15 } },
  sticker: { ...PAPER, layers: [{ sound: "sticker", loud: -21 }] },
  "hint.drop": { ...PAPER, rank: 2, layers: [{ sound: "hint.drop", loud: -15 }], duck: { music: 4, hold: 0.2, back: 0.3 } },

  "ball.bounce": { ...BALL, layers: [{ sound: "ball.bounce", loud: -17 }] },
  "ball.rim": { ...BALL, layers: [{ sound: "ball.rim", loud: -15 }] },
  "ball.board": { ...BALL, layers: [{ sound: "ball.board", loud: -15 }] },
  "ball.swish": { ...BALL, layers: [{ sound: "ball.swish", loud: -16 }] },
  "ball.slam": {
    ...BALL, range: 10, rank: 3, duck: { music: 8, crowd: 12, hold: 0.16, back: 0.6 },
    layers: [{ sound: "ball.slam", loud: -8.5 }, { sound: "floor.boom", loud: -11 }, { sound: "ball.swish", loud: -20, after: 0.05 }],
  },
  "shoe.squeak": { ...BALL, rank: 1, layers: [{ sound: "shoe.squeak", loud: -24 }] },

  "crowd.murmur": { ...HALL, choir: true, layers: [{ sound: "crowd.murmur", loud: -30 }] },
  "crowd.ooh": { ...HALL, choir: true, layers: [{ sound: "crowd.ooh", loud: -20, after: 0.05, rise: 0.12 }] },
  "crowd.cheer": { ...HALL, choir: true, layers: [{ sound: "crowd.cheer", loud: -19, after: 0.08, rise: 0.3 }] },
  "crowd.roar": { ...HALL, choir: true, rank: 3, layers: [{ sound: "crowd.roar", loud: -14.5, after: 0.1, rise: 0.55 }] },
  "crowd.aww": { ...HALL, choir: true, layers: [{ sound: "crowd.aww", loud: -23, after: 0.1, rise: 0.1 }] },
  "crowd.clap": { ...HALL, gap: 0.12, layers: [{ sound: "crowd.clap", loud: -21 }] },

  "clock.tick": { ...HAND, gap: 0.3, rank: 2, stray: 0.004, layers: [{ sound: "clock.tick", loud: -20 }] },
  "clock.horn": { ...BALL, gap: 1, rank: 3, stray: 0, layers: [{ sound: "clock.horn", loud: -14 }], duck: { music: 9, crowd: 4, hold: 0.8, back: 0.4 } },
  whistle: { ...BALL, layers: [{ sound: "whistle", loud: -20 }] },
  "camera.click": { ...PAPER, layers: [{ sound: "camera.click", loud: -19 }] },
  confetti: { ...PAPER, layers: [{ sound: "confetti", loud: -21, after: 0.12 }] },
  "count.tick": { ...HAND, gap: 0.02, stray: 0.01, layers: [{ sound: "count.tick", loud: -25 }] },
};
