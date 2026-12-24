import { Group, Matrix4, type Vector3 } from "three";
import { FIGURE_HEIGHT, RIM_HEIGHT, type GuessView, type Motion, type MoveName, type StageClock, type StageFrame, type World } from "../contract";
import { STEP_SECONDS } from "../engine/clock";
import { mix } from "../engine/ease";
import { randomOf } from "../engine/random";
import { perform, together } from "./act";
import type { Actor } from "./actor";
import { topple, type Manner } from "./fall";
import { Guest } from "./guest";
import { IdleLife } from "./idle";
import type { Hands } from "./hands";
import type { Person } from "./people";
import { isAimed, roleFor, stillOf } from "./repertoire";
import { Chart, type Court } from "./seats/chart";
import type { Seat, Sitter } from "./seats/plan";
import { averageBuild, buildOf } from "./seats/silhouette";
import type { Carry } from "./stickers/carpet";
import { Leftovers } from "./stickers/leftovers";
import { TUNING } from "./tuning";

/** Seconds after the page starts to turn until the old court is out of sight. */
const GONE = 1.05;
/** Two people closer than this belong together. */
const COMPANY = 2.4;
const ridden = new Matrix4();
/** Where the rim is for somebody who plays at it: to their left, straight ahead, to their right. */
const RIMS = [-1.6, 0, 1.6] as const;
const NOBODY = averageBuild(FIGURE_HEIGHT);
interface Leaving { guests: Guest[]; since: number }

const windowOf = ({ width, height, top, right, bottom, left }: StageFrame): string => [width, height, top, right, bottom, left].join();

/** Everybody who was guessed: the newest and the closest on their feet, the others as stickers on the floor. */
export class Gathering {
  readonly root = new Group();
  readonly guests = new Map<string, Guest>();
  readonly #idle: IdleLife;
  readonly #floor: Leftovers;
  readonly #known = new Map<string, GuessView>();
  readonly #leaving: Leaving[] = [];
  readonly #chart = new Chart();
  /** Which clues hang beside the court. */
  #clues: ReadonlySet<number> = new Set([1]);
  /** The last window without a keyboard. Nobody moves house because somebody types. */
  #frame: StageFrame | null = null;
  /** Somebody has another place on the chart than on the court. */
  #due = false;
  /** The round is over: whoever lies there stays there. */
  #over = false;
  #focus: string | null = null;

  constructor(private readonly hands: Hands) {
    this.#idle = new IdleLife(() => hands.stage.random());
    this.#floor = new Leftovers(hands, this.root);
  }

  get count(): number { return this.guests.size + this.#floor.size; }

  #court(): Court {
    const { rig, calm } = this.hands.stage;
    const frame = rig.frame.keyboard && this.#frame ? this.#frame : rig.frame;
    return { frame, clues: this.#clues, calm, places: frame.width > frame.height ? TUNING.standing.landscape : TUNING.standing.portrait, mystery: NOBODY };
  }

  /** How much room somebody needs while they do what they do in that zone. */
  #sitter(guess: GuessView, person: Person, role: MoveName): Sitter {
    const { moves } = this.hands.stage;
    const how = { hand: person.look.hand, seed: randomOf(guess.id, 21) };
    const plain = moves.move(role, how);
    const drawn = isAimed(role) ? RIMS.map((x) => moves.move(role, { ...how, rim: [x, RIM_HEIGHT, -1.2] })) : [plain];
    return { id: guess.id, rank: guess.rank, zone: guess.zone, order: guess.order, build: buildOf(drawn, stillOf(plain), person.bones, person.tall, guess.rank) };
  }

  /** Something nobody else out there is doing already. */
  #roleFor(person: Person, { zone }: GuessView, others: readonly { zone: string; role: MoveName }[]): MoveName {
    return roleFor(person, zone, others.filter((other) => other.zone === zone).map((other) => other.role).slice(-3).reverse());
  }

  /** Finds a place for a new guess and somebody to stand on it. Whoever is in the way makes room when it lands. */
  welcome(guess: GuessView, actor: Actor | null): Guest {
    const known = this.guests.get(guess.id);
    if (known) { known.guess = guess; return known; }
    this.#known.set(guess.id, guess);
    const person = actor?.person ?? this.hands.casting.meet(guess);
    const role = this.#roleFor(person, guess, [...this.guests.values()].flatMap((other) => (other.role ? [{ zone: other.guess.zone, role: other.role.name }] : [])));
    const { seat } = this.#chart.welcome(this.#court(), this.#sitter(guess, person, role));
    const guest = this.#enter(guess, seat, actor);
    guest.learn(role);
    this.#pairUp(guest);
    return guest;
  }

  /** A clue was pinned up: paper hangs where somebody's head may have been. */
  pinUp(level: number): void {
    if (this.#clues.has(level)) return;
    this.#clues = new Set([...this.#clues, level]);
    this.#look();
  }

  /** Looks at the court again, because the window or the wall changed. */
  #look(): void {
    if (this.#over) return;
    this.#chart.again(this.#court());
    this.#makeRoom();
  }

  /** Everybody goes where the chart has them: hangs the tag elsewhere, steps aside, lies down or leaves. */
  #makeRoom(): void {
    this.#due = false;
    if (this.#over) return;
    for (const { id, seat, posture } of this.#chart.seated) {
      const guest = this.guests.get(id);
      if (!guest) { this.#floor.move(id, posture === "lying" ? seat : null); continue; }
      if (posture === "standing" && guest.seat === seat) continue;
      if (guest.busy) { this.#due = true; continue; }
      if (posture === "standing") this.#stepAside(guest, seat); else this.#goDown(guest, posture === "lying" ? seat : null);
    }
  }

  /** A small hop in three held drawings, or only a tag on the other side. */
  #stepAside(guest: Guest, seat: Seat): void {
    const { stage, world, teller } = this.hands;
    const [from, { object }] = [guest.seat, guest.actor];
    const far = Math.hypot(seat.x - from.x, seat.z - from.z);
    guest.seat = seat;
    guest.tag?.hang(seat.tag);
    guest.tag?.knock(4);
    if (far < 0.01) return;
    const floor = world.floorAt(seat.x, seat.z);
    const [start, turn] = [guest.floor, object.rotation.y];
    guest.floor = floor;
    guest.busy = true;
    perform(stage, "step aside", async (act) => {
      act.finally(() => { guest.busy = false; if (!guest.actor.gone) { object.position.set(seat.x, floor, seat.z); object.rotation.y = guest.turned; } });
      if (stage.calm) return;
      guest.actor.bend(-0.16, 0);
      await act.hold(1);
      guest.actor.bend(0, 0);
      await act.run(STEP_SECONDS * 3, (share) => {
        object.position.set(mix(from.x, seat.x, share), mix(start, floor, share) + Math.sin(share * Math.PI) * (0.14 + far * 0.08), mix(from.z, seat.z, share));
        object.rotation.y = mix(turn, guest.turned, share);
      }, { stepped: true });
      guest.actor.spring(0.8);
      teller.tell("touch", object.position, 0.3, guest.id);
    });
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

  #enter(guess: GuessView, seat: Seat, actor: Actor | null): Guest {
    const { stage, casting, queue } = this.hands;
    const guest = new Guest(stage, guess, actor?.person ?? casting.meet(guess), queue, seat, actor ?? undefined);
    guest.floor = this.hands.world.floorAt(seat.x, seat.z);
    this.guests.set(guess.id, guest);
    if (actor) this.root.attach(actor.object); else this.root.add(guest.actor.object);
    if (actor) return guest;
    guest.actor.wear(casting.heads.quick(guess.id));
    void casting.heads.take(guess.id).then((head) => { if (guest.actor.gone) casting.heads.drop(guess.id); else guest.actor.wear(head); });
    return guest;
  }

  /** Something heavy came down at this guest's feet. */
  shock(guest: Guest, power: number): void {
    for (const other of this.guests.values()) {
      if (other === guest) continue;
      const far = Math.hypot(other.seat.x - guest.seat.x, other.seat.z - guest.seat.z);
      other.shake(power / (1 + far * 0.7));
    }
    this.#makeRoom();
  }

  /** Down to a sticker on the floor, or off the court when there is no room for one. */
  #goDown(guest: Guest, seat: Seat | null): void {
    this.guests.delete(guest.id);
    this.#idle.forget(guest.id);
    if (seat) this.#floor.drop(guest, seat); else this.#floor.pullAway(guest);
  }

  /** A saved game: everybody is simply there. The closest stand up one after another, the rest are already on the floor. */
  place(guesses: readonly GuessView[], clues: readonly number[]): void {
    this.sweep();
    this.#clues = new Set(clues.length ? clues : [1]);
    const { casting } = this.hands;
    const roles = new Map<string, { zone: string; role: MoveName }>();
    const sitters = guesses.map((guess) => {
      const person = casting.meet(guess);
      const role = this.#roleFor(person, guess, [...roles.values()]);
      roles.set(guess.id, { zone: guess.zone, role });
      this.#known.set(guess.id, guess);
      return this.#sitter(guess, person, role);
    });
    for (const { id, seat, posture } of this.#chart.fill(this.#court(), sitters)) {
      const guess = this.#known.get(id) as GuessView;
      if (posture === "gone") continue;
      if (posture === "lying") { this.#floor.lay(guess, seat); continue; }
      const guest = this.#enter(guess, seat, null);
      guest.learn(roles.get(id)?.role ?? "stand");
      this.#pairUp(guest);
      guest.settle("star");
      guest.pin(guess.best);
    }
  }

  /** Everybody still on their feet goes down. Nobody gets up again before the page turns. */
  fall(manner: Manner): Motion {
    const { stage, teller } = this.hands;
    this.#over = true;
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
    this.#known.clear();
    this.#chart.clear();
    this.#over = false;
    this.#floor.leave();
    this.hands.stage.wake(GONE + 0.2);
  }

  /** Gone, now. */
  sweep(): void {
    for (const guest of this.guests.values()) this.#dismiss(guest);
    for (const { guests } of this.#leaving) for (const guest of guests) this.#dismiss(guest);
    this.#leaving.length = 0;
    this.guests.clear();
    this.#known.clear();
    this.#idle.clear();
    this.#chart.clear();
    this.#over = false;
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
    this.#watchTheWindow();
    if (this.#due) this.#makeRoom();
    const seconds = 1 / 12;
    for (const guest of this.guests.values()) guest.step(seconds);
    if (!stage.calm) this.#idle.step(this.guests.values(), clock, stage.quality);
  }

  #watchTheWindow(): void {
    const { frame } = this.hands.stage.rig;
    if (frame.keyboard) return;
    const changed = this.#frame !== null && windowOf(this.#frame) !== windowOf(frame);
    this.#frame = { ...frame };
    if (changed) this.#look();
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
    for (const { id, seat, posture } of this.#chart.seated) { const guess = this.#known.get(id); if (guess && posture === "lying") this.#floor.lay(guess, seat); }
  }

  feetOf(id: string): Vector3 | null { return this.guests.get(id)?.actor.object.position ?? null; }
  dispose(): void { this.sweep(); this.#floor.dispose(); this.root.removeFromParent(); }
}
