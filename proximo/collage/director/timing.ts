import type { Zone } from "@/lib/shared/types";

/**
 * The one table of how long things take, in seconds of stage time. The world and the cast read their own durations from here, so the whole
 * show can be retimed in one place. Measured against the feel table in collage/docs/BAR.md.
 */
export const TIMING = {
  /** Cutting a player out. The throw never leaves earlier than this after the pick, however fast the server answers. */
  cut: 0.3,
  /** From leaving the scissors to the slap. Close ones take longer because they are worth watching. */
  flight: { target: 0.5, rim: 0.56, paint: 0.5, midrange: 0.46, three: 0.44, deep: 0.42, far: 0.4 } satisfies Record<Zone, number>,
  /** From the slap to standing in the final pose. */
  settle: 0.55,
  /** Taking a cut-out back when the request did not go through. */
  putBack: 0.35,
  /** Tap on play to the court being playable. */
  open: 1.9,
  turn: 1.8,
  cover: 0.9,
  finale: 2.6,
  solve: {
    /** The last guess leaves the scissors and flies at the mystery player. */
    fly: 0.42,
    /** The picture stands still on the hit. */
    hold: 0.1,
    /** Black paper tearing off. The face is readable at the end of it. */
    rip: 0.75,
    /** Bending the knees. */
    crouch: 0.22,
    /** Take-off to the ball touching the rim, hang included. */
    air: 0.85,
    /** Swinging on the rim, dropping, landing. */
    land: 0.7,
  },
  pass: { peel: 1.5, rest: 0.5 },
} as const;

/** How loud each zone is, 0 to 1. Everything that answers a landing (shake, dust, crowd, sound) is scaled from this. */
export const LOUDNESS: Record<Zone, number> = { target: 1, rim: 0.92, paint: 0.7, midrange: 0.48, three: 0.32, deep: 0.2, far: 0.14 };
