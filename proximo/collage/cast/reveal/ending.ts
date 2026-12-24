import type { Beats } from "../../contract";
import type { Actor } from "../actor";
import type { Manner } from "../fall";
import type { Hands } from "../hands";
import type { Stranger } from "../mystery/stranger";
import type { Star } from "./star";

/** Everybody who takes part in the end of a round. */
export interface Ending {
  hands: Hands;
  star: Star;
  stranger: Stranger;
  /** The last guess as it comes from the scissors. Null after a pass. */
  thrown: Actor | null;
  /** What the others do meanwhile. */
  others(manner: Manner): void;
}

export interface Uncovering extends Beats {
  /** Everything at once. */
  finish(): void;
  /** The page turns, nobody is looking any more. */
  cancel(): void;
}

/** Seconds a late photo is waited for with the paper still on. After that the drawn head has to do. */
export const PATIENCE = 0.9;
