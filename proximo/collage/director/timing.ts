import type { Zone } from "@/lib/shared/types";

/**
 * The one table of how long things take, in seconds of stage time. The world and the cast read their own durations from here, so the whole
 * show can be retimed in one place. Measured against the feel table in collage/docs/BAR.md.
 */
export const TIMING = {
  /** Printing and cutting a player out. The throw never leaves earlier than this after the pick, however fast the server answers. */
  cut: 0.3,
  /** From leaving the scissors to the slap. Close ones take longer because they are worth watching. */
  flight: { target: 0.5, rim: 0.56, paint: 0.5, midrange: 0.46, three: 0.44, deep: 0.42, far: 0.46 } satisfies Record<Zone, number>,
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
    /** Black paper tearing off. The face is readable at the end of it. */
    rip: 0.85,
    /** The player is there, in colour, at full size. Time to recognise the face. */
    greet: 0.4,
    /** Bending the knees. */
    crouch: 0.25,
    /** Take-off to the ball going in, hang included. */
    air: 0.85,
    /** Swinging, dropping, landing. */
    land: 0.7,
    /** Between two letters of the word. */
    letter: 0.065,
    /** The hero frame stands still. */
    hero: 0.75,
  },
  pass: { peel: 1.35, rest: 0.55 },
} as const;

/** How loud each zone is, 0 to 1. Everything that answers a landing (shake, dust, crowd, sound) is scaled from this. */
export const LOUDNESS: Record<Zone, number> = { target: 1, rim: 0.94, paint: 0.7, midrange: 0.46, three: 0.32, deep: 0.2, far: 0.14 };
/** How much closer the camera stays once this zone has been reached, 0 to 1. */
export const NEARNESS: Record<Zone, number> = { target: 1, rim: 1, paint: 0.72, midrange: 0.46, three: 0.24, deep: 0.1, far: 0 };
