import type { AnswerView, MoveName } from "../contract";
import { costumeOf } from "../set/costumes";

/** What one picture of a finish has to hold: the whole body, body and hoop (and the ball), the upper body at the rim, or face and hands. */
export type Holds = "body" | "hoop" | "rim" | "bust";

/** One picture. `yaw` points to the side of this round, which changes every time, so two hooks in one chain never look alike. */
export interface Picture {
  holds: Holds;
  pitch: number;
  yaw: number;
  /** 13 is a telescope that lays everything flat, 31 stands right underneath. */
  lens: number;
  /** Share of the smaller side left empty around it. */
  room: number;
  /** How hard the camera pulls toward this picture: 2 drifts, 4 follows and lags behind, 7 is already there. */
  pull: number;
}

/** How a finish is filmed, from the uncovered face to the picture that stays. */
export interface Staging {
  greet: Picture;
  /** Knees bend, or the run-up begins. */
  windUp: Picture;
  /** Off the floor. */
  air: Picture;
  /** Time stretches here. `rate` is how slow, `seconds` how long as the player feels it. */
  slow: { on: "takeoff" | "hang"; rate: number; seconds: number } | null;
  /** The frame of the points. `side` throws the picture sideways instead of down. */
  hit: { freeze: number; kick: number; side: number; shake: number };
  /** The picture everybody remembers. The word is laid out for it. */
  hero: Picture;
}

/** Two hands and a lot of weight. The camera lies on the floor and looks up. */
const UNDERNEATH: Staging = {
  greet: { holds: "body", pitch: 5, yaw: -4, lens: 25, room: 0.05, pull: 3.4 },
  windUp: { holds: "hoop", pitch: -3, yaw: 10, lens: 30, room: 0.02, pull: 4.4 },
  air: { holds: "hoop", pitch: -8, yaw: -5, lens: 32, room: 0.01, pull: 2.6 },
  slow: { on: "hang", rate: 0.26, seconds: 0.4 },
  hit: { freeze: 0.11, kick: 1.5, side: 0, shake: 0.95 },
  hero: { holds: "hoop", pitch: 2, yaw: 6, lens: 27, room: 0.03, pull: 3 },
};
/** A sky hook has all the time in the world. A telescope from the side, and nothing moves but the arm and the ball. */
const PATIENT: Staging = {
  greet: { holds: "body", pitch: 9, yaw: 10, lens: 16, room: 0.07, pull: 3.6 },
  windUp: { holds: "hoop", pitch: 6, yaw: 22, lens: 13, room: 0.05, pull: 3.4 },
  air: { holds: "hoop", pitch: 5, yaw: 25, lens: 13, room: 0.05, pull: 1.6 },
  slow: { on: "takeoff", rate: 0.42, seconds: 0.75 },
  hit: { freeze: 0.04, kick: 0.55, side: 0, shake: 0.2 },
  hero: { holds: "hoop", pitch: 6, yaw: 12, lens: 16, room: 0.04, pull: 2.6 },
};
/** A runner with the camera behind them. It is late on purpose, and swings around them once they are in the air. */
const CHASE: Staging = {
  greet: { holds: "body", pitch: 8, yaw: 12, lens: 24, room: 0.06, pull: 4 },
  windUp: { holds: "body", pitch: 3, yaw: 20, lens: 27, room: 0.1, pull: 3.8 },
  air: { holds: "hoop", pitch: -5, yaw: -15, lens: 29, room: 0.02, pull: 3.4 },
  slow: { on: "hang", rate: 0.2, seconds: 0.52 },
  hit: { freeze: 0.1, kick: 1.5, side: 0.3, shake: 0.95 },
  hero: { holds: "hoop", pitch: 1, yaw: -8, lens: 26, room: 0.03, pull: 3 },
};
/** The camera goes up with them and waits at the rim, eye to eye. */
const CRANE: Staging = {
  greet: { holds: "body", pitch: 11, yaw: -5, lens: 21, room: 0.07, pull: 4 },
  windUp: { holds: "hoop", pitch: 15, yaw: -12, lens: 21, room: 0.04, pull: 4 },
  air: { holds: "rim", pitch: 1, yaw: 9, lens: 24, room: 0.02, pull: 5.4 },
  slow: { on: "hang", rate: 0.2, seconds: 0.44 },
  hit: { freeze: 0.12, kick: 1.6, side: 0, shake: 1 },
  hero: { holds: "hoop", pitch: 4, yaw: 8, lens: 23, room: 0.03, pull: 3 },
};
/** The picture on the cover: low, straight on, and at the very top time as good as stops. */
const POSTER: Staging = {
  greet: { holds: "body", pitch: 10, yaw: -5, lens: 21, room: 0.07, pull: 4 },
  windUp: { holds: "hoop", pitch: 1, yaw: -13, lens: 23, room: 0.03, pull: 4.2 },
  air: { holds: "hoop", pitch: -5, yaw: 5, lens: 25, room: 0.01, pull: 3 },
  slow: { on: "hang", rate: 0.1, seconds: 0.5 },
  hit: { freeze: 0.1, kick: 1.45, side: 0, shake: 0.9 },
  hero: { holds: "hoop", pitch: 2, yaw: 7, lens: 24, room: 0.03, pull: 3 },
};
/** A jump shot is about the ball: long lens, a little from the side, and it hangs up there until nobody breathes. */
const ARC: Staging = {
  greet: { holds: "body", pitch: 10, yaw: -10, lens: 18, room: 0.07, pull: 4 },
  windUp: { holds: "body", pitch: 6, yaw: -17, lens: 17, room: 0.08, pull: 3.8 },
  air: { holds: "hoop", pitch: 4, yaw: -13, lens: 17, room: 0.05, pull: 3.4 },
  slow: { on: "hang", rate: 0.34, seconds: 0.62 },
  hit: { freeze: 0.05, kick: 0.6, side: 0, shake: 0.25 },
  hero: { holds: "hoop", pitch: 6, yaw: 6, lens: 19, room: 0.04, pull: 3 },
};
/** Small, quick and past everybody: along with the drive, then close to the fingertips. */
const DRIVE: Staging = {
  greet: { holds: "body", pitch: 12, yaw: 8, lens: 23, room: 0.07, pull: 4.4 },
  windUp: { holds: "body", pitch: 5, yaw: -18, lens: 25, room: 0.1, pull: 4.6 },
  air: { holds: "rim", pitch: -2, yaw: 13, lens: 25, room: 0.03, pull: 4.8 },
  slow: { on: "hang", rate: 0.28, seconds: 0.48 },
  hit: { freeze: 0.06, kick: 0.8, side: 0, shake: 0.4 },
  hero: { holds: "hoop", pitch: 4, yaw: -7, lens: 23, room: 0.03, pull: 3 },
};
/** No slow motion before a block, nobody saw it coming. The picture stands still on the hand, jumps sideways, and goes to the face for what comes after. */
const REFUSED: Staging = {
  greet: { holds: "body", pitch: 6, yaw: -6, lens: 23, room: 0.05, pull: 3.6 },
  windUp: { holds: "hoop", pitch: 3, yaw: 7, lens: 24, room: 0.03, pull: 4.8 },
  air: { holds: "hoop", pitch: -2, yaw: 9, lens: 26, room: 0.02, pull: 4 },
  slow: null,
  hit: { freeze: 0.2, kick: 0.9, side: 1.5, shake: 0.85 },
  hero: { holds: "bust", pitch: 4, yaw: -4, lens: 21, room: 0.06, pull: 4.2 },
};

const FINISHES: Partial<Record<MoveName, Staging>> = {
  slam: UNDERNEATH, rebound: UNDERNEATH, hook: PATIENT, windmill: CHASE, reverse: CHASE, tomahawk: CRANE, dunk: POSTER,
  jumper: ARC, setShot: ARC, layup: DRIVE, fingerRoll: DRIVE, block: REFUSED,
};
/** For players nobody has dressed by hand yet. */
const USUAL: Readonly<Record<AnswerView["group"], Staging>> = { G: DRIVE, F: POSTER, C: UNDERNEATH };

/** How the finish of this player is filmed. Only ever asked once the answer is on the table. */
export function stagingFor(answer: AnswerView): Staging {
  const finish = costumeOf(answer.id)?.finish;
  return (finish && FINISHES[finish]) ?? USUAL[answer.group] ?? POSTER;
}
