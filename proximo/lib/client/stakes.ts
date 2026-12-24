import { PLAYER_MAX, roundPoints, shotTier, type ShotTier } from "@/engine/scoring";
import { HINT_COUNT } from "@/lib/shared/config";

export interface Stakes {
  /** Points if the player is found before the next hint drops. */
  worthNow: number;
  /** The tier those points come from (SWISH, BUCKET ...). */
  tier: ShotTier;
  /** Points once the next hint drops, or null when every hint is already showing. */
  afterNextHint: number | null;
  /** Hints still to come from the shot clock. */
  hintsLeft: number;
  /** worthNow as a share of the per-player maximum, 0 to 1, for the value bar. */
  nowFrac: number;
}

/** What the current player is worth, given the clock hints showing and the total hints revealed (the free round 1 line included). */
export function stakesFor(clockHints: number, hintsRevealed: number): Stakes {
  const worthNow = roundPoints("solved", clockHints);
  const hintsLeft = Math.max(0, HINT_COUNT - hintsRevealed);
  return {
    worthNow,
    tier: shotTier(clockHints),
    afterNextHint: hintsLeft > 0 ? roundPoints("solved", clockHints + 1) : null,
    hintsLeft,
    nowFrac: worthNow / PLAYER_MAX,
  };
}
