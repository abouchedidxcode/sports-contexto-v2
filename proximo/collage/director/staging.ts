import type { AnswerView, MoveName } from "../contract";
import { mannerOf } from "../moves";
import { costumeOf } from "../set/costumes";
import type { Crop, Mark } from "./path";
import type { Hoop } from "./shots";

/** One picture of a finish. It holds a stretch of the move, read before it happens, so nobody ever runs out of it. */
export interface Picture {
  /** How much of the body. */
  crop: Crop;
  /** From which moment to which it has to fit, "now" for a camera that runs along, "after" for everything they do once they are down. */
  during: readonly [from: Mark, to: Mark] | "now" | "after";
  hoop: Hoop;
  /** Keep the whole way of the ball, too. */
  ball: boolean;
  /** Degrees. Below 0 the camera looks up, as far as the floor lets it. */
  pitch: number;
  /** To the side of this round, which changes every time, so two hooks in one chain never look alike. */
  yaw: number;
  /** 13 is a telescope that lays everything flat, 60 lies at their feet. */
  lens: number;
  /** Share of the smaller side left empty around it. */
  room: number;
  /** Degrees the picture leans. Above 0 the way up to the hoop gets steeper, from whatever side they come. */
  tilt: number;
}

/** How a finish is filmed: standing up and running up, in the air, and the picture that stays. */
export interface Staging {
  windUp: Picture;
  air: Picture;
  /** Time stretches here. `rate` is how slow, `seconds` how long as the player feels it. `turn` is how far the camera swings around them meanwhile. */
  slow: { on: "takeoff" | "hang"; rate: number; seconds: number; turn: number } | null;
  /** The frame of the points. `side` throws the picture sideways instead of down. */
  hit: { freeze: number; kick: number; side: number; shake: number };
  /** The picture everybody remembers. The word is laid out for it. */
  hero: Picture;
}

const RUN: readonly [Mark, Mark] = ["start", "leave"];
const FLIGHT: readonly [Mark, Mark] = ["top", "points"];
/** From the jump until the ball is through the net. */
const SHOT: readonly [Mark, Mark] = ["leave", "points"];

type Taste = Partial<Omit<Picture, "pitch" | "yaw" | "lens">>;
/** Next to them while they run up. */
const beside = (pitch: number, yaw: number, lens: number, taste: Taste = {}): Picture => ({ crop: "whole", during: "now", hoop: "none", ball: false, pitch, yaw, lens, room: 0.02, tilt: 0, ...taste });
/** In the air, with the rim. */
const above = (pitch: number, yaw: number, lens: number, taste: Taste = {}): Picture => ({ crop: "whole", during: FLIGHT, hoop: "rim", ball: true, pitch, yaw, lens, room: 0.01, tilt: 0, ...taste });
/** Down again and glad about it. */
const proud = (pitch: number, yaw: number, lens: number, taste: Taste = {}): Picture => ({ crop: "knees", during: "after", hoop: "rim", ball: false, pitch, yaw, lens, room: 0.02, tilt: 0, ...taste });

/** Two hands and a lot of weight. The camera lies on the floor and looks up at a tower. */
const UNDERNEATH: Staging = {
  windUp: beside(-4, -7, 32, { during: RUN }), air: above(-20, 8, 46), slow: { on: "hang", rate: 0.24, seconds: 0.42, turn: -5 },
  hit: { freeze: 0.11, kick: 1.5, side: 0, shake: 0.95 }, hero: proud(-4, 5, 30),
};
/** The camera goes all the way down to the shoes for the tallest of them, and all they do is stand on their toes. */
const TIPTOE: Staging = {
  windUp: beside(-10, -4, 42, { during: RUN }), air: above(-34, 3, 62), slow: { on: "hang", rate: 0.24, seconds: 0.5, turn: 5 },
  hit: { freeze: 0.1, kick: 1.1, side: 0, shake: 0.6 }, hero: proud(-6, 4, 32),
};
/** A sky hook has all the time in the world. The camera stands far away, and only turns its head until the feet are set. Then nothing moves but the arm and the ball. */
const PATIENT: Staging = {
  windUp: beside(7, 14, 16), air: above(6, 14, 15, { during: SHOT }), slow: { on: "takeoff", rate: 0.42, seconds: 0.75, turn: 3 },
  hit: { freeze: 0.04, kick: 0.55, side: 0, shake: 0.2 }, hero: proud(4, 10, 17),
};
/** The little brother of the hook: on the way past, with a smile. */
const PASSING: Staging = {
  windUp: beside(5, 13, 26), air: above(-1, -12, 24, { during: SHOT, tilt: 6 }), slow: { on: "hang", rate: 0.3, seconds: 0.5, turn: 5 },
  hit: { freeze: 0.05, kick: 0.6, side: 0, shake: 0.25 }, hero: proud(3, -7, 24),
};
/** The camera runs along, and swings all the way around them once they are in the air. */
const CHASE: Staging = {
  windUp: beside(2, 19, 27), air: above(-10, -13, 34, { tilt: 8 }), slow: { on: "hang", rate: 0.2, seconds: 0.52, turn: -14 },
  hit: { freeze: 0.1, kick: 1.5, side: 0.3, shake: 0.95 }, hero: proud(0, -8, 27),
};
/** Under the basket and out on the other side, and the camera goes with them. */
const THROUGH: Staging = {
  windUp: beside(2, 20, 28), air: above(-12, 17, 36, { tilt: -5 }), slow: { on: "hang", rate: 0.2, seconds: 0.5, turn: -34 },
  hit: { freeze: 0.1, kick: 1.3, side: -0.3, shake: 0.85 }, hero: proud(0, -9, 27),
};
/** The camera goes up with them and waits at the rim, eye to eye. */
const CRANE: Staging = {
  windUp: beside(13, -10, 23), air: above(5, 8, 27, { crop: "knees", tilt: 7 }), slow: { on: "hang", rate: 0.2, seconds: 0.44, turn: -6 },
  hit: { freeze: 0.12, kick: 1.6, side: 0, shake: 1 }, hero: proud(3, 7, 24),
};
/** One hand, and the whole picture hangs askew until it comes down. */
const HAMMER: Staging = {
  windUp: beside(0, -14, 30), air: above(-8, -9, 33, { tilt: 12 }), slow: { on: "hang", rate: 0.18, seconds: 0.44, turn: 9 },
  hit: { freeze: 0.13, kick: 1.7, side: 0.4, shake: 1 }, hero: proud(-2, 7, 28),
};
/** The picture on the cover: low, straight on, and at the very top time as good as stops. */
const POSTER: Staging = {
  windUp: beside(5, -11, 25), air: above(-9, 4, 29, { tilt: 5 }), slow: { on: "hang", rate: 0.1, seconds: 0.5, turn: -4 },
  hit: { freeze: 0.1, kick: 1.45, side: 0, shake: 0.9 }, hero: proud(1, 6, 25),
};
/** An arm that does not end. A wide lens from below makes it longer still. */
const LONG_ARM: Staging = {
  windUp: beside(1, 12, 29), air: above(-17, 9, 45, { tilt: 7 }), slow: { on: "hang", rate: 0.16, seconds: 0.46, turn: -5 },
  hit: { freeze: 0.1, kick: 1.4, side: 0, shake: 0.85 }, hero: proud(-3, -6, 29),
};
/** First the glass, with all of the way there and back, and then along with them. */
const OFF_THE_GLASS: Staging = {
  windUp: beside(3, -10, 24, { during: RUN, hoop: "board", ball: true, room: 0.01 }), air: above(-8, 8, 33, { tilt: 9 }), slow: { on: "hang", rate: 0.18, seconds: 0.46, turn: -7 },
  hit: { freeze: 0.11, kick: 1.6, side: 0, shake: 0.95 }, hero: proud(2, 6, 25),
};
/** A jump shot is about the ball. The picture has room for all of its way before it leaves the hand, and it hangs up there until nobody breathes. */
const ARC: Staging = {
  windUp: beside(6, -14, 20), air: above(3, -11, 17, { crop: "knees", during: SHOT, tilt: 3 }), slow: { on: "hang", rate: 0.34, seconds: 0.62, turn: 5 },
  hit: { freeze: 0.05, kick: 0.6, side: 0, shake: 0.25 }, hero: proud(5, 6, 20),
};
/** Above everybody's hands. Seen from the floor, where everybody else is. */
const HIGH: Staging = {
  windUp: beside(0, -13, 27), air: above(-13, -8, 32, { during: SHOT, tilt: 5 }), slow: { on: "hang", rate: 0.26, seconds: 0.66, turn: 6 },
  hit: { freeze: 0.05, kick: 0.6, side: 0, shake: 0.25 }, hero: proud(0, 7, 25),
};
/** They fall away from the hoop, and the hall tips over with them. */
const LEANING: Staging = {
  windUp: beside(4, 13, 23), air: above(0, 12, 21, { during: SHOT, tilt: 11 }), slow: { on: "hang", rate: 0.27, seconds: 0.66, turn: 4 },
  hit: { freeze: 0.05, kick: 0.6, side: 0, shake: 0.25 }, hero: proud(3, -7, 22),
};
/** Close while they make up their mind, and then there is a gap and everybody sees how big it is. */
const GAP: Staging = {
  windUp: beside(2, -9, 32, { room: 0.01 }), air: above(6, -15, 15, { during: SHOT }), slow: { on: "hang", rate: 0.32, seconds: 0.6, turn: 4 },
  hit: { freeze: 0.05, kick: 0.6, side: 0, shake: 0.25 }, hero: proud(4, 7, 21),
};
/** From so far out that only a telescope still sees the hoop. The ball takes as long as it takes. */
const FAR_OUT: Staging = {
  windUp: beside(7, 9, 14, { room: 0.12 }), air: above(6, 8, 11, { during: SHOT }), slow: { on: "hang", rate: 0.3, seconds: 0.74, turn: 3 },
  hit: { freeze: 0.06, kick: 0.7, side: 0, shake: 0.3 }, hero: proud(4, -6, 20),
};
/** Straight on, level, with the whole board. Exactly the way it is drawn in the book. */
const BY_THE_BOOK: Staging = {
  windUp: beside(4, 0, 17), air: above(2, 0, 16, { during: SHOT, hoop: "board" }), slow: { on: "hang", rate: 0.4, seconds: 0.5, turn: 0 },
  hit: { freeze: 0.04, kick: 0.3, side: 0, shake: 0.1 }, hero: proud(5, 0, 18),
};
/** The camera falls for the move, too: it leans to one side and finds them on the other. */
const FOOLED: Staging = {
  windUp: beside(-3, 21, 34, { room: 0.01, tilt: -6 }), air: above(3, -14, 22, { crop: "knees", during: SHOT, tilt: 5 }), slow: { on: "hang", rate: 0.32, seconds: 0.58, turn: 4 },
  hit: { freeze: 0.05, kick: 0.6, side: 0, shake: 0.25 }, hero: proud(2, -6, 25),
};
/** Small, quick and past everybody: along with the drive, then close to the fingertips. */
const DRIVE: Staging = {
  windUp: beside(4, -15, 27), air: above(-5, 11, 28, { crop: "knees", tilt: 6 }), slow: { on: "hang", rate: 0.28, seconds: 0.48, turn: -5 },
  hit: { freeze: 0.06, kick: 0.8, side: 0, shake: 0.4 }, hero: proud(4, -7, 24),
};
/** One step to the left, one to the right, and the camera has to choose. */
const ZIGZAG: Staging = {
  windUp: beside(0, 15, 31, { room: 0.02 }), air: above(-9, -12, 31, { tilt: 8 }), slow: { on: "hang", rate: 0.26, seconds: 0.48, turn: 7 },
  hit: { freeze: 0.07, kick: 0.9, side: 0, shake: 0.45 }, hero: proud(1, 7, 26),
};
/** No slow motion before a block, nobody saw it coming. The picture stands still on the hand, jumps sideways, and goes to the face for what comes after. */
const REFUSED: Staging = {
  windUp: beside(3, -6, 26, { during: RUN }), air: above(-6, 7, 28, { crop: "knees" }), slow: null,
  hit: { freeze: 0.2, kick: 0.9, side: 1.5, shake: 0.85 }, hero: proud(3, -4, 22, { crop: "belt", hoop: "none", room: 0.03 }),
};
/** Two arms out of a crowd, seen from its middle. */
const BOARDS: Staging = {
  windUp: beside(-3, -7, 29, { during: RUN }), air: above(-16, 6, 40), slow: { on: "hang", rate: 0.3, seconds: 0.3, turn: 5 },
  hit: { freeze: 0.13, kick: 1.3, side: 0, shake: 0.8 }, hero: proud(0, 6, 26),
};

const FINISHES: Partial<Record<MoveName, Staging>> = {
  slam: UNDERNEATH, tiptoe: TIPTOE, hook: PATIENT, babyHook: PASSING, windmill: CHASE, reverse: THROUGH, tomahawk: CRANE, oneHander: HAMMER, dunk: POSTER, doubleClutch: POSTER,
  reach: LONG_ARM, offTheGlass: OFF_THE_GLASS, jumper: ARC, setShot: ARC, highJumper: HIGH, fadeaway: LEANING, oneLeg: LEANING, stepBack: GAP, pullUp: GAP, deepThree: FAR_OUT,
  bank: BY_THE_BOOK, killerCross: FOOLED, layup: DRIVE, fingerRoll: DRIVE, steal: DRIVE, euroStep: ZIGZAG, block: REFUSED, swat: REFUSED, rebound: BOARDS,
};
/** For players nobody has dressed by hand yet. */
const USUAL: Readonly<Record<AnswerView["group"], Staging>> = { G: DRIVE, F: POSTER, C: UNDERNEATH };

/** How the finish of this player is filmed. Only ever asked once the answer is on the table. */
export function stagingFor(answer: AnswerView): Staging {
  const finish = costumeOf(answer.id)?.finish;
  return (finish && (FINISHES[finish] ?? FINISHES[mannerOf(finish).like])) ?? USUAL[answer.group] ?? POSTER;
}
