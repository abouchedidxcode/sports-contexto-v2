import { RIM_HEIGHT, type GuessView, type Move, type MoveName, type StageContext } from "../contract";
import { randomOf } from "../engine/random";
import { Actor } from "./actor";
import type { Person } from "./people";
import type { PrintQueue, Turn } from "./queue";
import { isAimed, stillOf } from "./repertoire";
import type { Seat } from "./seats/seats";
import { Tag } from "./tag";
import { TUNING } from "./tuning";

/** A guess that stands on the court: a cut-out with a tag and something to do. */
export class Guest {
  readonly id: string;
  readonly actor: Actor;
  tag: Tag | null = null;
  role: Move | null = null;
  /** The drawing of the role that is held most of the time. */
  still = 0;
  /** In the middle of a sequence. The idle life of the court leaves these alone. */
  busy = false;

  constructor(readonly stage: StageContext, public guess: GuessView, readonly person: Person, queue: PrintQueue, public seat: Seat, actor?: Actor) {
    this.id = guess.id;
    this.actor = actor ?? new Actor(stage, person, queue);
  }

  learn(name: MoveName): Move {
    const aim = isAimed(name) ? { rim: [-this.seat.x, RIM_HEIGHT, -this.seat.z] as const } : {};
    this.role = this.actor.learn(name, { ...aim, seed: randomOf(this.id, 21) });
    this.still = stillOf(this.role);
    if (aim.rim) this.actor.facing = 0;
    return this.role;
  }

  /** Chest and shoulders toward somebody at this place, so two people next to each other are a pair and not two passport photos. */
  turnTo(x: number): void {
    if (this.role && isAimed(this.role.name)) return;
    const side = Math.abs(x - this.seat.x) < 0.3 ? (randomOf(this.id, 22) < 0.5 ? -1 : 1) : Math.sign(x - this.seat.x);
    this.actor.facing = side * (0.3 + randomOf(this.id, 23) * 0.32);
  }

  /** Nobody faces the camera quite straight. People at the side turn a little towards the middle. */
  get turned(): number { return (randomOf(this.id, 8) - 0.5) * 0.18 - Math.max(-1, Math.min(1, this.seat.x / 6)) * 0.1; }

  /** Upright in its place, in the pose of its role. */
  settle(turn: Turn = "star"): void {
    const { actor, seat } = this;
    actor.object.position.set(seat.x, this.floor, seat.z);
    actor.object.scale.setScalar(1);
    actor.object.rotation.set(0, this.turned, 0);
    actor.card.rotation.set(-TUNING.lean, 0, 0);
    if (this.role) actor.strike(this.role, this.still, turn);
    actor.stand();
  }
  floor = 0;

  pin(loud: boolean): Tag {
    const { guess, stage, actor, person, seat } = this;
    this.tag?.dispose();
    this.tag = new Tag(stage, guess.id, guess.rank, loud);
    this.tag.hang(seat.side, person.tall);
    actor.card.add(this.tag.object);
    return this.tag;
  }

  /** A shock through the floor. */
  shake(power: number): void {
    const side = randomOf(this.id, 9) < 0.5 ? -1 : 1;
    this.actor.jolt(side * power * 2.2, power * 1.4);
    this.actor.spring(power * 0.8);
    this.tag?.knock(power * 3);
  }

  step(seconds: number): void { this.actor.step(seconds); this.tag?.step(seconds); }
  dispose(): void { this.tag?.dispose(); this.tag = null; this.actor.dispose(); }
}
