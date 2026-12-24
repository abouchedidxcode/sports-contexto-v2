import { type Group, Vector3 } from "three";
import type { Piece, StageContext } from "../../contract";
import { clamp01, mix } from "../../engine/ease";
import { BALL_RADIUS } from "../../moves";
import { perform, type Performance } from "../act";
import { ballsOf } from "../ball";

/** How far outside the picture it is thrown from, and how high it comes in. */
const OUTSIDE = 3.4;
const BOW = 0.45;
/** Seconds until it lies still, and how far it rolls. */
const ROLLS = { seconds: 1.1, far: 0.85 } as const;
/** Bounces of a ball that is let go: how high against where it was, and when, as shares of the whole way. */
const BOUNCES = [[0, 0.3, 1], [0.3, 0.62, 0.3], [0.62, 0.84, 0.1]] as const;

/** A ball nobody holds: on its way into somebody's hands, or rolling out after the points. */
export class LooseBall {
  readonly #piece: Piece;
  #rolling: Performance | null = null;
  #from: Vector3 | null = null;
  #gone = false;

  constructor(private readonly stage: StageContext, root: Group, piece?: Piece) {
    this.#piece = piece ?? ballsOf(stage).take();
    if (piece) root.attach(piece.object); else { this.#piece.object.visible = false; this.#piece.print({ loud: 1, blackout: 0 }); root.add(this.#piece.object); }
  }

  /** From outside the picture into a hand, on the side of that hand. */
  fly(hand: Vector3, share: number): void {
    const { object } = this.#piece;
    this.#from ??= new Vector3(hand.x + (hand.x < 0 ? -OUTSIDE : OUTSIDE), hand.y + 0.2, hand.z + 0.5);
    object.visible = true;
    object.position.lerpVectors(this.#from, hand, share);
    object.position.y += BOW * 4 * share * (1 - share);
    object.rotation.z = (hand.x < 0 ? -1 : 1) * share * 7;
  }

  rollOut(): void {
    const { object } = this.#piece;
    const { x, y, z } = object.position;
    const [side, turned, floor] = [x < 0 ? -1 : 1, object.rotation.z, BALL_RADIUS];
    const high = Math.max(y - floor, 0);
    this.#rolling = perform(this.stage, "ball out", async (act) => {
      const put = (share: number): void => {
        let up = 0;
        for (const [from, to, part] of BOUNCES) if (share >= from && share < to) { const way = clamp01((share - from) / (to - from)); up = from === 0 ? high * (1 - way * way) : high * part * 4 * way * (1 - way); }
        const gone = 1 - (1 - share) ** 2;
        object.position.set(x + side * ROLLS.far * gone, floor + up, mix(z, Math.max(z, 1.1), gone));
        object.rotation.z = turned - side * gone * (ROLLS.far / BALL_RADIUS);
      };
      act.finally(() => { if (!this.#gone) put(1); });
      if (!this.stage.calm) await act.run(ROLLS.seconds, put, { stepped: false });
    });
  }

  dispose(): void { if (this.#gone) return; this.#gone = true; this.#rolling?.cancel(); ballsOf(this.stage).give(this.#piece); }
}
