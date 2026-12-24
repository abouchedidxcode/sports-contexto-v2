import { Group } from "three";
import type { AnswerView, Motion, StageClock, StageContext } from "../../contract";
import { still } from "../../engine/still";
import type { Shade } from "../print/shade";
import { createFlash } from "./flash";

/** Everything of the last page that is not a player: what they stand on, the light of the camera, the printed page around them. */
export interface FinaleSet {
  readonly root: Group;
  /** Called before the first `pose`, with everybody of the chain. */
  dress(chain: readonly AnswerView[]): void;
  /** 0 is the court of the last round as it was, 1 the finished picture. Any share may follow any other. */
  pose(share: number): void;
  /** The camera clicks. */
  click(): Motion;
  /** Away with it, at once. */
  put(): void;
  update(clock: StageClock): void;
  restore(): void;
  dispose(): void;
}

/** Screen seconds the light lasts: one drawing, and the next one half as bright. */
const LIGHT = [[0.07, 0.88], [0.07, 0.4]] as const;

export function createFinaleSet(stage: StageContext, _shade: Shade): FinaleSet {
  const root = new Group();
  root.name = "finale";
  root.visible = false;
  const flash = createFlash();
  root.add(flash.mesh);
  let lit = -1;
  return {
    root,
    dress() { flash.tint(stage.palette.cream); root.visible = true; },
    pose: () => { root.visible = true; },
    click() { if (!stage.calm) { lit = 0; flash.show(LIGHT[0][1]); } return still(); },
    put() { lit = -1; flash.show(0); root.visible = false; },
    /* The picture stands still while the light is on, so it goes out by the clock on the wall. */
    update({ real }) {
      if (lit < 0) return;
      lit += real;
      const [first, second] = LIGHT;
      if (lit < first[0]) return;
      if (lit < first[0] + second[0]) { flash.show(second[1]); return; }
      lit = -1;
      flash.show(0);
    },
    restore: () => undefined,
    dispose() { flash.dispose(); root.removeFromParent(); },
  };
}
