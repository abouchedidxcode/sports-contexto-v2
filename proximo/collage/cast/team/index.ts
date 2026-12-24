import { Group, type Vector3 } from "three";
import type { AnswerView, Motion, StageClock } from "../../contract";
import { still } from "../../engine/still";
import type { Hands } from "../hands";

/** The seven of a finished chain, side by side for the photo on the last page. */
export class Team {
  readonly root = new Group();

  constructor(private readonly hands: Hands) { this.root.name = "team"; }

  /** They come in one after the other and stand around `at`. Over when everybody stands still for the photo. */
  stand(_chain: readonly AnswerView[], _at: Vector3): Motion { return still(); }
  /** The page turns or the magazine closes, and they go with it. Costs nothing when nobody stands there. */
  leave(): void { this.root.clear(); }
  update(_clock: StageClock): void { /* Nobody stands there yet. */ }
  /** Print again what was lost with the graphics context. */
  restore(): void { this.hands.stage.wake(0.1); }
  dispose(): void { this.leave(); this.root.removeFromParent(); }
}
