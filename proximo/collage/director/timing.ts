import type { Zone } from "@/lib/shared/types";

/**
 * The one table of how long things take, in seconds of stage time. The world and the cast read their own durations from here, so the whole
 * show can be retimed in one place. Measured against the feel table in collage/docs/BAR.md.
 */
export const TIMING = {
  /** Printing and cutting a player out. The throw never leaves earlier than this after the pick, however fast the server answers. */
  cut: 0.26,
  /** From leaving the scissors to the slap. Close ones take longer because they are worth watching. */
  flight: { target: 0.5, rim: 0.52, paint: 0.5, midrange: 0.46, three: 0.44, deep: 0.42, far: 0.48 } satisfies Record<Zone, number>,
  /** From the slap to standing in the final pose. */
  settle: 0.55,
  /** Taking a cut-out back when the request did not go through. */
  putBack: 0.35,
  /** Tap on play to the court being playable. */
  open: 1.9,
  turn: 1.75,
  cover: 0.9,
  finale: 1.9,
  /** When the mystery player may stand up, counted from the start of the page. */
  standUp: { open: 1.3, turn: 1.2 },
  /** The page lifts what stood on it. From here the old court is out of sight. */
  cleared: 1.05,
  hint: { pin: 0.26, settle: 0.45 },
  solve: {
    /** The last guess leaves the scissors and flies at the mystery player. */
    fly: 0.42,
    /** From the hit to the first tear: the paper cracks, the hall holds its breath. */
    crack: 0.3,
    /** Whoever stands near the hoop lies on the floor this long after the hit, and the camera may come in over them. */
    fallen: 0.2,
    /** Black paper tearing off. The face is readable at the end of it. */
    rip: 0.85,
    /** The player is there, in colour, at full size. The longest they stand still before the finish starts, see `greetFor`. */
    greet: 0.3,
    /** How long the face is in the picture before the feet leave the floor, standing and running up together. */
    face: 0.9,
    /** Bent knees, or a run-up, until the feet leave the floor. The move decides, this is the longest one. */
    runUp: 0.85,
    /** Take-off to the ball going in, hang included. The move decides here too. */
    air: 0.85,
    /** Swinging, dropping, landing. */
    land: 0.7,
    /** Between two letters of the word. */
    letter: 0.065,
    /** The hero frame stands still: at least `look`, at most `hero`, so that everything from the hit on takes `whole`. */
    look: 0.3,
    hero: 0.85,
    whole: 4.8,
  },
  pass: { peel: 1.35, rest: 0.55 },
} as const;

/** Seconds a solved player stands there before their finish starts. Whoever has a long run-up starts sooner, their face is in the picture all the way. */
export const greetFor = (runUpSeconds: number): number => Math.min(Math.max(TIMING.solve.face - runUpSeconds, 0.12), TIMING.solve.greet);

/** How loud each zone is, 0 to 1. Everything that answers a landing (dust, crowd, sound) is scaled from this. */
export const LOUDNESS: Record<Zone, number> = { target: 1, rim: 0.94, paint: 0.7, midrange: 0.46, three: 0.32, deep: 0.2, far: 0.14 };
/** How much closer the camera stays once this zone has been reached, 0 to 1. */
export const NEARNESS: Record<Zone, number> = { target: 1, rim: 1, paint: 0.72, midrange: 0.46, three: 0.24, deep: 0.1, far: 0 };
/** A guess that is not the closest so far still lands, only quieter. */
export const NOT_BEST = 0.6;

/** What a landing does to the camera and to time. Only what is really close shakes anything: a camera that answers every knock is tiring. */
export interface Impact {
  /** Seconds the picture stands still on contact. */
  freeze: number;
  kick: number;
  shake: number;
}
export const IMPACT: Record<Zone, Impact> = {
  target: { freeze: 0.11, kick: 1.1, shake: 0.6 },
  rim: { freeze: 0.075, kick: 0.9, shake: 0.5 },
  paint: { freeze: 0.045, kick: 0.5, shake: 0.22 },
  midrange: { freeze: 0, kick: 0.18, shake: 0 },
  three: { freeze: 0, kick: 0, shake: 0 },
  deep: { freeze: 0, kick: 0, shake: 0 },
  far: { freeze: 0, kick: 0, shake: 0 },
};
/** Time slows for the last stretch of a flight to the rim: from this share of it, to this rate. */
export const LAST_TENTH = { from: 0.89, rate: 0.3 } as const;
