import { Group } from "three";
import type { Piece, StageContext } from "../contract";
import { randomOf } from "../engine/random";
import { CROOKED, type TagSpot } from "./seats/outlines";
import { TUNING } from "./tuning";
import { Wobble } from "./wobble";

export const rankText = (rank: number): string => `#${rank.toLocaleString("en-US")}`;

/**
 * The scrap with the rank on it, taped to somebody's hip. It hangs from its strip of tape, so every knock swings it. Best of the round is
 * written on a scrap in the round's loud colour.
 */
export class Tag {
  readonly object = new Group();
  readonly #paper: Piece;
  readonly #tape: Piece;
  readonly #swing = new Wobble(TUNING.tag.beats, TUNING.tag.damping);
  readonly #lean: number;
  #side: -1 | 1 = 1;

  constructor(stage: StageContext, id: string, rank: number, loud: boolean) {
    const height = TUNING.tag.height;
    this.#paper = stage.paper.tag(rankText(rank), { height, ...(loud ? { tint: stage.palette.spot1 } : {}) });
    this.#paper.object.position.y = -height * 0.52;
    this.#tape = stage.paper.tape(0.3, { width: 0.13 });
    this.#tape.object.position.z = 0.03;
    this.#tape.object.rotation.z = 1.2 + randomOf(id, 4) * 0.7;
    this.#lean = (randomOf(id, 3) - 0.5) * 2 * CROOKED;
    this.object.add(this.#paper.object, this.#tape.object);
  }

  get width(): number { return this.#paper.width; }

  /** Hang it on its owner. The place is the middle of the scrap. */
  hang({ x, y }: TagSpot): void {
    this.#side = x < 0 ? -1 : 1;
    this.object.position.set(x, y + TUNING.tag.height * 0.52, TUNING.tagDepth);
  }

  /** Stuck flat on somebody's chest, for the picture that becomes a floor sticker. The place is the middle of the scrap. */
  badge(x: number, y: number, turn: number, scale: number): void {
    this.#tape.object.visible = false;
    const half = TUNING.tag.height * 0.52 * scale;
    this.object.scale.setScalar(scale);
    this.object.position.set(x - Math.sin(turn) * half, y + Math.cos(turn) * half, TUNING.tagDepth);
    this.object.rotation.z = turn;
  }

  knock(speed: number): void { this.#swing.kick(speed * this.#side); }

  step(seconds: number): boolean {
    this.#swing.step(seconds);
    this.object.rotation.z = this.#lean + this.#swing.at;
    return !this.#swing.resting;
  }

  dispose(): void { this.#paper.dispose(); this.#tape.dispose(); this.object.removeFromParent(); }
}
