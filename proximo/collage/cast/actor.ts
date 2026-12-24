import type { Move, MoveName, MoveOptions, Rig, StageContext } from "../contract";
import { Cutout, type CutoutOptions } from "./cutout";
import type { Person } from "./people";
import type { PrintQueue, Turn } from "./queue";

/** A cut-out that can act: it knows its moves, holds poses and finds drawings between two of them. */
export class Actor extends Cutout {
  #move: Move | null = null;
  #step = 0;
  #now: Rig | undefined;
  #from: Rig | undefined;
  #to: Rig | undefined;

  constructor(stage: StageContext, person: Person, readonly queue: PrintQueue, options: CutoutOptions = {}) { super(stage, person, options); }

  get move(): Move | null { return this.#move; }
  get at(): number { return this.#step; }
  get rig(): Rig | undefined { return this.#now; }

  learn(name: MoveName, options: Omit<MoveOptions, "hand"> = {}): Move { return this.stage.moves.move(name, { ...options, hand: this.person.look.hand }); }

  /** Hold this drawing of a move. `step` may lie between two poses. */
  strike(move: Move, step: number, turn: Turn = "star"): void {
    if (this.gone || (this.#move === move && this.#step === step && this.#now)) return;
    this.#move = move;
    this.#step = step;
    this.queue.ask(this, () => (this.#now = move.pose(step, this.person.bones, this.#now)), turn);
  }

  /** Remember the pose of this moment, to leave from it. */
  mark(): void {
    if (!this.#now || !this.#move) return;
    this.#from = this.stage.moves.between(this.#now, this.#now, 0, this.#from ?? this.#move.pose(0, this.person.bones));
  }

  /** A drawing on the way from the marked pose to another one. */
  toward(move: Move, step: number, share: number, turn: Turn = "star"): void {
    if (share >= 1 || !this.#from) { this.strike(move, step, turn); return; }
    const from = this.#from;
    this.#move = move;
    this.#step = Number.NaN;
    this.queue.ask(this, () => {
      this.#to = move.pose(step, this.person.bones, this.#to);
      return (this.#now = this.stage.moves.between(from, this.#to, share, (this.#now ??= move.pose(step, this.person.bones))));
    }, turn);
  }

  override dispose(): void { this.queue.forget(this); super.dispose(); }
}
