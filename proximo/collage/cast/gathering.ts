import { Group, Matrix4, type Vector3 } from "three";
import { FIGURE_HEIGHT, type GuessView, type Motion, type StageClock, type World } from "../contract";
import { restShot } from "../director/shots";
import { together } from "./act";
import type { Actor } from "./actor";
import { topple, type Manner } from "./fall";
import { Guest } from "./guest";
import { IdleLife } from "./idle";
import type { Hands } from "./hands";
import type { Person } from "./people";
import { roleFor, stillOf } from "./repertoire";
import { lensFor } from "./seats/lens";
import { findSeat, inTheWay, seatEverybody, whoStands, type Room, type Seated, type Sitter } from "./seats/seats";
import { buildOf, clippings } from "./seats/shapes";
import type { Carry } from "./stickers/carpet";
import { Leftovers } from "./stickers/leftovers";
import { TUNING } from "./tuning";

/** Seconds after the page starts to turn until the old court is out of sight. */
const GONE = 1.05;
/** Two people closer than this belong together. */
const COMPANY = 2.4;
const ridden = new Matrix4();
interface Leaving { guests: Guest[]; since: number }

/** Everybody who was guessed: the newest and the closest on their feet, the others as stickers on the floor. */
export class Gathering {
  readonly root = new Group();
  readonly guests = new Map<string, Guest>();
  readonly #idle: IdleLife;
  readonly #floor: Leftovers;
  readonly #tired = new Set<string>();
  readonly #known = new Map<string, GuessView>();
  readonly #leaving: Leaving[] = [];
  #seated: Seated[] = [];
  /** Which clues hang beside the court. */
  clues: ReadonlySet<number> = new Set([1]);
  #focus: string | null = null;

  constructor(private readonly hands: Hands) {
    this.#idle = new IdleLife(() => hands.stage.random());
    this.#floor = new Leftovers(hands, this.root);
  }

  get count(): number { return this.guests.size + this.#floor.size; }
  get seats(): readonly Seated[] { return this.#seated; }

  room(sticker = this.#stickerSize()): Room {
    const { frame } = this.hands.stage.rig;
    return { lens: lensFor(restShot(frame), frame), mystery: FIGURE_HEIGHT, sticker, covered: clippings(frame, this.clues) };
  }
  get #places(): number { const { frame } = this.hands.stage.rig; return frame.width > frame.height ? TUNING.standing.landscape : TUNING.standing.portrait; }
  #stickerSize(): number { const { size, least } = TUNING.sticker; return Math.max(least, size - Math.max(0, this.#seated.length - 14) * 0.012); }

  /** How much room somebody needs, judged by the pose they like best in that zone. */
  #sitter(guess: GuessView, person: Person): Sitter {
    const { moves } = this.hands.stage;
    const move = moves.move(roleFor(person, guess.zone, []), { hand: person.look.hand });
    return { id: guess.id, rank: guess.rank, zone: guess.zone, order: guess.order, ...buildOf(move.pose(stillOf(move), person.bones), person.tall, guess.rank) };
  }

  /** Finds a place for a new guess and somebody to stand on it. Those whose time is up fall over when it lands. */
  welcome(guess: GuessView, actor: Actor | null): Guest {
    const known = this.guests.get(guess.id);
    if (known) { known.guess = guess; return known; }
    this.#known.set(guess.id, guess);
    const person = actor?.person ?? this.hands.casting.meet(guess);
    const sitter = this.#sitter(guess, person);
    const others = this.#seated.filter((one) => one.id !== guess.id);
    const up = whoStands([...others, sitter], this.#places);
    for (const other of others) if (other.standing && !up.has(other.id)) this.#tired.add(other.id);
    this.#seated = others.map((one) => ({ ...one, newest: false, standing: up.has(one.id) }));
    const seat = findSeat(this.room(), sitter, true, true, this.#seated);
    const near = this.#seated.filter((one) => one.standing).sort((first, second) => Math.hypot(first.seat.x - seat.x, first.seat.z - seat.z) - Math.hypot(second.seat.x - seat.x, second.seat.z - seat.z));
    const newest: Seated = { ...sitter, standing: true, newest: true, seat };
    for (const id of inTheWay(this.room(), newest, this.#seated)) this.#tired.add(id);
    this.#seated.push(newest);
    const guest = this.#enter(guess, seat, actor);
    guest.learn(roleFor(person, guess.zone, near.slice(0, 3).flatMap((one) => { const name = this.guests.get(one.id)?.role?.name; return name ? [name] : []; })));
    this.#pairUp(guest);
    return guest;
  }

  /** Turns somebody toward whoever stands next to them, or toward the mystery player. */
  #pairUp(guest: Guest): void {
    let [x, least] = [0, COMPANY];
    for (const { seat } of this.guests.values()) {
      const far = Math.hypot(seat.x - guest.seat.x, (seat.z - guest.seat.z) * 1.4);
      if (seat !== guest.seat && far < least) { least = far; x = seat.x; }
    }
    guest.turnTo(x);
  }

  #enter(guess: GuessView, seat: Seated["seat"], actor: Actor | null): Guest {
    const { stage, casting, queue } = this.hands;
    const guest = new Guest(stage, guess, actor?.person ?? casting.meet(guess), queue, seat, actor ?? undefined);
    guest.floor = this.hands.world.floorAt(seat.x, seat.z);
    this.guests.set(guess.id, guest);
    if (actor) this.root.attach(actor.object); else this.root.add(guest.actor.object);
    if (!actor) guest.actor.wear(casting.heads.quick(guess.id));
    if (!actor) void casting.heads.take(guess.id).then((head) => { if (guest.actor.gone) casting.heads.drop(guess.id); else guest.actor.wear(head); });
    return guest;
  }

  /** Something heavy came down at this guest's feet. */
  shock(guest: Guest, power: number): void {
    for (const other of this.guests.values()) {
      if (other === guest) continue;
      const far = Math.hypot(other.seat.x - guest.seat.x, other.seat.z - guest.seat.z);
      other.shake(power / (1 + far * 0.7));
    }
    for (const id of this.#tired) { const other = this.guests.get(id); if (other && !other.busy) this.#lieDown(other); }
  }

  #lieDown(guest: Guest): void {
    this.#tired.delete(guest.id);
    this.guests.delete(guest.id);
    this.#idle.forget(guest.id);
    const one = this.#seated.find((seated) => seated.id === guest.id);
    if (one) { one.standing = false; one.seat = findSeat(this.room(), one, false, false, this.#seated); }
    this.#floor.drop(guest, one?.seat ?? guest.seat, this.#stickerSize());
  }

  /** A saved game: everybody is simply there. The closest stand up one after another, the rest are already on the floor. */
  place(guesses: readonly GuessView[]): void {
    this.sweep();
    const { casting } = this.hands;
    const sitters = guesses.map((guess) => this.#sitter(guess, casting.meet(guess)));
    const size = Math.max(TUNING.sticker.least, TUNING.sticker.size - Math.max(0, guesses.length - 14) * 0.012);
    this.#seated = seatEverybody(this.room(size), sitters, this.#places);
    for (const guess of guesses) this.#known.set(guess.id, guess);
    for (const { id, seat, standing } of this.#seated) {
      const guess = this.#known.get(id) as GuessView;
      if (!standing) { this.#floor.lay(guess, seat, size); continue; }
      const guest = this.#enter(guess, seat, null);
      const near = [...this.guests.values()].flatMap((other) => (other !== guest && other.role ? [other.role.name] : [])).slice(-3).reverse();
      guest.learn(roleFor(guest.person, guess.zone, near));
      this.#pairUp(guest);
      guest.settle("star");
      guest.pin(guess.best);
    }
  }

  /** Everybody still on their feet goes down. Nobody gets up again before the page turns. */
  fall(manner: Manner): Motion {
    const { stage, teller } = this.hands;
    this.#idle.clear();
    return together([...this.guests.values()].map((guest, i) => topple(stage, teller, guest, manner, i)));
  }

  /** The page is about to turn: everybody lies down and rides out of sight with it. */
  leave(): void {
    if (this.count === 0) return;
    const guests = [...this.guests.values()];
    this.fall("page");
    this.#leaving.push({ guests, since: this.hands.stage.clock.now });
    this.guests.clear();
    this.#tired.clear();
    this.#known.clear();
    this.#seated = [];
    this.#floor.leave();
    this.hands.stage.wake(GONE + 0.2);
  }

  /** Gone, now. */
  sweep(): void {
    for (const guest of this.guests.values()) this.#dismiss(guest);
    for (const { guests } of this.#leaving) for (const guest of guests) this.#dismiss(guest);
    this.#leaving.length = 0;
    this.guests.clear();
    this.#tired.clear();
    this.#known.clear();
    this.#idle.clear();
    this.#seated = [];
    this.#floor.sweep();
  }

  #dismiss(guest: Guest): void { this.hands.casting.heads.drop(guest.id); guest.dispose(); }

  /** One steps forward and gets a little louder, the others wait. */
  focus(id: string | null): void {
    if (id === this.#focus) return;
    const [last, next] = [this.#focus, id];
    this.#focus = id;
    if (last !== null) { this.guests.get(last)?.actor.print({ lift: 0 }); this.#floor.peel(last, false); }
    if (next === null) return;
    const guest = this.guests.get(next);
    if (guest) { guest.actor.print({ lift: 0.5 }); guest.shake(0.7); guest.tag?.knock(5); this.hands.teller.tell("touch", guest.actor.object.position, 0.6, next); }
    else this.#floor.peel(next, true);
  }

  update(clock: StageClock): void {
    const { stage } = this.hands;
    this.#floor.update(clock);
    for (let i = this.#leaving.length - 1; i >= 0; i--) {
      const group = this.#leaving[i] as Leaving;
      if (clock.now - group.since >= GONE) { for (const guest of group.guests) this.#dismiss(guest); this.#leaving.splice(i, 1); } else this.#ride(group.guests);
    }
    if (!clock.stepped) return;
    const seconds = 1 / 12;
    for (const guest of this.guests.values()) guest.step(seconds);
    if (!stage.calm) this.#idle.step(this.guests.values(), clock, stage.quality);
  }

  /** Lying cut-outs are carried by the page under them. */
  #ride(guests: readonly Guest[]): void {
    const carry = (this.hands.world as World & { carry?: Carry }).carry;
    if (!carry) return;
    for (const { actor, seat } of guests) {
      const { object } = actor;
      object.matrixAutoUpdate = false;
      object.updateMatrix();
      object.matrix.setPosition(object.position.x - seat.x, object.position.y, object.position.z - seat.z);
      object.matrix.premultiply(carry(seat.x, seat.z, ridden));
    }
  }

  /** The sheet with the stickers was lost with the graphics card's memory, so everybody on the floor is printed again. */
  restore(): void {
    this.#floor.sweep();
    for (const { id, seat, standing } of this.#seated) { const guess = this.#known.get(id); if (guess && !standing) this.#floor.lay(guess, seat, this.#stickerSize()); }
  }

  feetOf(id: string): Vector3 | null { return this.guests.get(id)?.actor.object.position ?? null; }
  dispose(): void { this.sweep(); this.#floor.dispose(); this.root.removeFromParent(); }
}
