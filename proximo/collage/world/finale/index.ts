import { Group } from "three";
import type { AnswerView, StageClock, StageContext } from "../../contract";
import type { Shade } from "../print/shade";

/** Everything of the last page that is not a player: what they stand on, what hangs behind them, the printed page around them. */
export interface FinaleSet {
  readonly root: Group;
  /** Called before the first `pose`, with everybody of the chain. */
  dress(chain: readonly AnswerView[]): void;
  /** 0 is the court of the last round as it was, 1 the finished picture. Any share may follow any other. */
  pose(share: number): void;
  /** Away with it, at once. */
  put(): void;
  update(clock: StageClock): void;
  restore(): void;
  dispose(): void;
}

export function createFinaleSet(_stage: StageContext, _shade: Shade): FinaleSet {
  const root = new Group();
  root.name = "finale";
  root.visible = false;
  return {
    root,
    dress: () => undefined,
    pose: (share) => { root.visible = share > 0; },
    put: () => { root.visible = false; },
    update: () => undefined,
    restore: () => undefined,
    dispose: () => root.removeFromParent(),
  };
}
