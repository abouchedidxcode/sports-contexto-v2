import type { AnswerView, MoveName } from "../contract";
import { mannerOf } from "../moves";
import { costumeOf } from "../set/costumes";
import type { Crop, Mark } from "./path";

/** One picture of a finish. It holds a stretch of the move, read before it happens, so nobody ever runs out of it. */
export interface Picture {
  /** How much of the body. */
  crop: Crop;
  /** From which moment to which it has to fit, or "now" for a camera that runs along. */
  during: readonly [from: Mark, to: Mark] | "now";
  hoop: "none" | "rim" | "board";
  /** Keep the whole way of the ball, too. */
  ball: boolean;
  /** Degrees. Below 0 the camera looks up, as far as the floor lets it. */
  pitch: number;
  /** To the side of this round, which changes every time, so two hooks in one chain never look alike. */
  yaw: number;
  /** 13 is a telescope that lays everything flat, 40 stands right underneath. */
  lens: number;
  /** Share of the smaller side left empty around it. */
  room: number;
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
const AFTER: readonly [Mark, Mark] = ["end", "end"];

/** Two hands and a lot of weight. The camera lies on the floor and looks up at a tower. */
const UNDERNEATH: Staging = {
  windUp: { crop: "whole", during: RUN, hoop: "none", ball: false, pitch: -4, yaw: -7, lens: 32, room: 0.02 },
  air: { crop: "whole", during: FLIGHT, hoop: "rim", ball: true, pitch: -17, yaw: 8, lens: 42, room: 0.01 },
  slow: { on: "hang", rate: 0.24, seconds: 0.42, turn: -5 },
  hit: { freeze: 0.11, kick: 1.5, side: 0, shake: 0.95 },
  hero: { crop: "knees", during: AFTER, hoop: "rim", ball: false, pitch: -4, yaw: 5, lens: 30, room: 0.02 },
};
/** A sky hook has all the time in the world. One picture from far away, and nothing moves in it but the arm and the ball. */
const PATIENT: Staging = {
  windUp: { crop: "knees", during: ["start", "points"], hoop: "rim", ball: true, pitch: 5, yaw: 17, lens: 13, room: 0.02 },
  air: { crop: "knees", during: ["start", "points"], hoop: "rim", ball: true, pitch: 4, yaw: 20, lens: 13, room: 0.02 },
  slow: { on: "takeoff", rate: 0.42, seconds: 0.75, turn: 3 },
  hit: { freeze: 0.04, kick: 0.55, side: 0, shake: 0.2 },
  hero: { crop: "knees", during: AFTER, hoop: "rim", ball: false, pitch: 4, yaw: 10, lens: 17, room: 0.02 },
};
/** The camera runs along, and swings all the way around them once they are in the air. */
const CHASE: Staging = {
  windUp: { crop: "whole", during: "now", hoop: "none", ball: false, pitch: 2, yaw: 19, lens: 27, room: 0.04 },
  air: { crop: "whole", during: FLIGHT, hoop: "rim", ball: true, pitch: -10, yaw: -13, lens: 34, room: 0.01 },
  slow: { on: "hang", rate: 0.2, seconds: 0.52, turn: -14 },
  hit: { freeze: 0.1, kick: 1.5, side: 0.3, shake: 0.95 },
  hero: { crop: "knees", during: AFTER, hoop: "rim", ball: false, pitch: 0, yaw: -8, lens: 27, room: 0.02 },
};
/** The camera goes up with them and waits at the rim, eye to eye. */
const CRANE: Staging = {
  windUp: { crop: "whole", during: "now", hoop: "none", ball: false, pitch: 13, yaw: -10, lens: 23, room: 0.05 },
  air: { crop: "knees", during: FLIGHT, hoop: "rim", ball: true, pitch: 3, yaw: 8, lens: 27, room: 0.01 },
  slow: { on: "hang", rate: 0.2, seconds: 0.44, turn: -6 },
  hit: { freeze: 0.12, kick: 1.6, side: 0, shake: 1 },
  hero: { crop: "knees", during: AFTER, hoop: "rim", ball: false, pitch: 3, yaw: 7, lens: 24, room: 0.02 },
};
/** The picture on the cover: low, straight on, and at the very top time as good as stops. */
const POSTER: Staging = {
  windUp: { crop: "whole", during: "now", hoop: "none", ball: false, pitch: 5, yaw: -11, lens: 25, room: 0.05 },
  air: { crop: "whole", during: ["top", "points"], hoop: "rim", ball: true, pitch: -9, yaw: 4, lens: 28, room: 0.01 },
  slow: { on: "hang", rate: 0.1, seconds: 0.5, turn: -4 },
  hit: { freeze: 0.1, kick: 1.45, side: 0, shake: 0.9 },
  hero: { crop: "knees", during: AFTER, hoop: "rim", ball: false, pitch: 1, yaw: 6, lens: 25, room: 0.02 },
};
/** A jump shot is about the ball. The picture has room for all of its way before it leaves the hand, and it hangs up there until nobody breathes. */
const ARC: Staging = {
  windUp: { crop: "whole", during: "now", hoop: "none", ball: false, pitch: 7, yaw: -14, lens: 19, room: 0.05 },
  air: { crop: "knees", during: ["leave", "points"], hoop: "rim", ball: true, pitch: 3, yaw: -11, lens: 17, room: 0.02 },
  slow: { on: "hang", rate: 0.34, seconds: 0.62, turn: 5 },
  hit: { freeze: 0.05, kick: 0.6, side: 0, shake: 0.25 },
  hero: { crop: "knees", during: AFTER, hoop: "rim", ball: false, pitch: 5, yaw: 6, lens: 20, room: 0.02 },
};
/** Small, quick and past everybody: along with the drive, then close to the fingertips. */
const DRIVE: Staging = {
  windUp: { crop: "whole", during: "now", hoop: "none", ball: false, pitch: 6, yaw: -15, lens: 26, room: 0.05 },
  air: { crop: "knees", during: FLIGHT, hoop: "rim", ball: true, pitch: -4, yaw: 11, lens: 27, room: 0.01 },
  slow: { on: "hang", rate: 0.28, seconds: 0.48, turn: -5 },
  hit: { freeze: 0.06, kick: 0.8, side: 0, shake: 0.4 },
  hero: { crop: "knees", during: AFTER, hoop: "rim", ball: false, pitch: 4, yaw: -7, lens: 24, room: 0.02 },
};
/** No slow motion before a block, nobody saw it coming. The picture stands still on the hand, jumps sideways, and goes to the face for what comes after. */
const REFUSED: Staging = {
  windUp: { crop: "whole", during: RUN, hoop: "none", ball: false, pitch: 3, yaw: -6, lens: 26, room: 0.02 },
  air: { crop: "knees", during: FLIGHT, hoop: "rim", ball: true, pitch: -6, yaw: 7, lens: 28, room: 0.01 },
  slow: null,
  hit: { freeze: 0.2, kick: 0.9, side: 1.5, shake: 0.85 },
  hero: { crop: "belt", during: AFTER, hoop: "none", ball: false, pitch: 3, yaw: -4, lens: 22, room: 0.03 },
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
  return (finish && (FINISHES[finish] ?? FINISHES[mannerOf(finish).like])) ?? USUAL[answer.group] ?? POSTER;
}
