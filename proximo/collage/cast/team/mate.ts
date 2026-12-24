import { Vector3 } from "three";
import type { AnswerView } from "../../contract";
import { STEP_SECONDS } from "../../engine/clock";
import { arrive, drop, mix } from "../../engine/ease";
import { randomOf } from "../../engine/random";
import type { Act } from "../act";
import { Actor } from "../actor";
import type { Hands } from "../hands";
import type { Person } from "../people";
import type { Attitude } from "./choose";
import { LEAN, type Seat } from "./plan";

/** Seconds a solved player flies, and a passed one is let down. */
export const FLIGHT = { solved: 0.24, passed: 0.38 } as const;
/** Somewhere between the camera and the floor: a solved player is slapped into the picture from there. */
const HAND = { aside: 0.7, up: 1.2, near: 6 } as const;
const BIT = 24;

/** One of the seven: in colour when they were solved, in newsprint when they were passed, and just as welcome. */
export class Mate {
  readonly actor: Actor;
  readonly solved: boolean;
  readonly feet = new Vector3();
  attitude: Attitude;
  #down = false;
  #gone = false;
  #bit = -1;

  constructor(private readonly hands: Hands, readonly answer: AnswerView, readonly person: Person, attitude: Attitude) {
    this.solved = answer.how === "solved";
    this.attitude = attitude;
    this.actor = new Actor(hands.stage, person, hands.queue, { detail: "court", colour: this.solved });
    this.actor.object.visible = false;
    const { heads } = hands.casting;
    this.actor.wear(heads.quick(answer.id));
    void heads.take(answer.id).then((head) => { if (this.#gone) heads.drop(answer.id); else { this.actor.wear(head); hands.stage.wake(0.3); } });
  }

  get standing(): boolean { return this.#down; }

  /** Printed out of sight in the attitude of the photo, when its turn comes. */
  draw(): void { this.actor.facing = this.attitude.facing; this.actor.strike(this.attitude.move, this.attitude.step, "crowd"); }

  put(seat: Seat, at: Vector3): void {
    this.feet.set(at.x + seat.x, at.y + seat.y, at.z + seat.z);
    if (this.#down) this.actor.object.position.copy(this.feet);
  }

  /** Into the picture: slapped down like a guess that was right, or set down gently. */
  async come(act: Act): Promise<void> {
    const { actor, feet, hands: { stage, teller } } = this;
    const { object, card } = actor;
    const side = randomOf(this.answer.id, 5) > 0.5 ? 1 : -1;
    object.visible = true;
    if (!stage.calm) {
      if (this.solved) teller.play("paper.whoosh", feet, 0.4);
      await act.run(this.solved ? FLIGHT.solved : FLIGHT.passed, (share) => {
        const left = 1 - (this.solved ? drop(share) : arrive(share));
        if (this.solved) object.position.set(feet.x + side * HAND.aside * left, feet.y + HAND.up * left, feet.z + HAND.near * left);
        else object.position.set(feet.x, feet.y + 0.5 * left, feet.z + 0.4 * left);
        card.rotation.set(-LEAN + (this.solved ? 0.8 : 0.12) * left, 0, side * (this.solved ? 0.32 : 0.07) * left);
        actor.stand();
      }, { stepped: false });
    }
    this.settle();
    if (act.hurried) return;
    teller.play("paper.slap", feet, this.solved ? 0.85 : 0.3);
    if (stage.calm) return;
    if (this.solved) {
      stage.clock.strike();
      stage.rig.kick(0.2);
      actor.spring(1.1);
      actor.jolt(side * 1.6, 1.2);
    } else actor.jolt(side * 0.5, 0.4);
    stage.paper.burst("dust", feet, { count: this.solved ? 9 : 4, power: this.solved ? 0.7 : 0.35, up: 0.4, spread: 0.6 });
  }

  /** Up from the page like everything else in a book with folds. `share` 0 lies flat. */
  rise(share: number): void {
    const { object, card } = this.actor;
    object.visible = share > 0;
    object.position.copy(this.feet);
    card.rotation.set(mix(-Math.PI / 2, -LEAN, share), 0, 0);
    this.actor.stand();
  }

  settle(): void {
    if (this.#gone) return;
    this.#down = true;
    this.actor.object.visible = true;
    this.actor.object.position.copy(this.feet);
    this.actor.card.rotation.set(-LEAN, 0, 0);
    this.actor.stand();
  }

  /** The photo is taken, and everybody goes on breathing: a little more of what they are doing. True while this lasts. */
  live(): boolean {
    const { move, step } = this.attitude;
    if (!move.loop || move.steps < BIT) { this.actor.jolt(0.8, 0.6); return false; }
    this.#bit += 1;
    const over = this.#bit >= BIT;
    this.actor.strike(move, step + (over ? 0 : this.#bit), "crowd");
    if (over) this.#bit = -1;
    return !over;
  }
  nod(): void { this.actor.jolt((this.hands.stage.random() - 0.5) * 1.8, 0.8); }

  /** Once a frame. Prints come when they can, so the shoes are put on the floor again after every one of them. */
  update(stepped: boolean): void {
    if (stepped) this.actor.step(STEP_SECONDS);
    if (this.#down) this.actor.stand();
  }

  /** Flat on their back, for the page that carries them away. */
  lie(share: number, floor: number): void {
    this.#down = false;
    this.actor.card.rotation.set(mix(-LEAN, -Math.PI / 2, share), 0, 0);
    this.actor.object.position.y = mix(this.feet.y, floor + 0.03, share);
    if (share < 1) this.actor.stand(); else this.actor.card.position.y = 0;
  }

  dispose(): void {
    if (this.#gone) return;
    this.#gone = true;
    this.#down = false;
    this.actor.dispose();
    this.hands.casting.heads.drop(this.answer.id);
  }
}
