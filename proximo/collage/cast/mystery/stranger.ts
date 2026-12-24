import { Group, Matrix4, type Object3D, type Vector3 } from "three";
import { MYSTERY_Z, statureFor, type Look, type Move, type MoveName, type StageClock, type World } from "../../contract";
import { STEP_SECONDS } from "../../engine/clock";
import { drop, mix, unfold } from "../../engine/ease";
import { perform, type Performance } from "../act";
import { Actor } from "../actor";
import { createDarkHead } from "../blankHead";
import type { Hands } from "../hands";
import { FACE } from "../heads";
import type { Person } from "../people";
import type { Carry } from "../stickers/carpet";
import { TUNING } from "../tuning";
import { QuestionMark, type Parting } from "./mark";

/** Nobody in particular, and the same nobody in every round. Nothing here may ever depend on who the answer is. */
const NOBODY: Look = { id: "nobody", height: 200, weight: 99, source: "typical", hand: "R", cut: "loose", style: "slasher", gear: [] };
const BLACK = "#1b1917";
/** What it does with itself, from bored to beside itself. */
const ATTITUDES: readonly (readonly MoveName[])[] = [["spin", "hips", "crossed"], ["spin", "dribble", "knees"], ["dribble", "stance"], ["stance", "dribble"]];
/** Seconds between two small movements and between two attitudes, calm and nervous. */
const PAUSE = { bit: [3.4, 0.9], attitude: [11, 4.5] } as const;
/** Every resting move comes back to its first drawing after this many steps. */
const BIT = 24;
const GONE = 1.05;
const ridden = new Matrix4();

/** Black paper under the rim with a question mark on its chest. It listens, looks, gets nervous, and never says a word about who it is. */
export class Stranger {
  readonly object = new Group();
  readonly actor: Actor;
  readonly #mark: QuestionMark;
  readonly #dark = createDarkHead(FACE);
  #move: Move | null = null;
  #facing = 1;
  #busy: Performance | null = null;
  #up = false;
  #still = false;
  #left = -1;
  #alert = 0;
  #heat = 0;
  #nerves = 0;
  #lean = 0;
  #next = { bit: 0, attitude: 0 };
  #bit: { from: number; at: number; length: number } | null = null;

  constructor(private readonly hands: Hands) {
    const { stage } = hands;
    const person: Person = { id: "nobody", look: NOBODY, bones: stage.moves.stranger, paint: { skin: null, jersey: BLACK, trim: BLACK, piping: BLACK, code: null }, tall: statureFor(NOBODY.height), costume: null };
    this.actor = new Actor(stage, person, hands.queue, { print: { blackout: 1 } });
    this.actor.wear(this.#dark);
    this.#mark = new QuestionMark(stage);
    this.actor.card.add(this.#mark.object);
    this.object.add(this.actor.object);
    this.object.position.z = MYSTERY_Z;
    this.object.visible = false;
  }

  get standing(): boolean { return this.#up; }
  get tall(): number { return this.actor.person.tall; }

  /** Pops up out of the page. */
  stand(): void {
    const { stage, world } = this.hands;
    const { card, object } = this.actor;
    this.#busy?.finish();
    this.#left = -1;
    object.matrixAutoUpdate = true;
    object.position.set(0, world.floorAt(0, MYSTERY_Z), 0);
    object.rotation.set(0, 0, 0);
    this.object.visible = true;
    this.#mark.putOn(card);
    this.#up = true;
    this.#still = false;
    this.#bit = null;
    [this.#nerves, this.#lean] = [0, 0];
    this.#take("spin");
    const { now } = stage.clock;
    this.#next = { bit: now + 1.2, attitude: now + PAUSE.attitude[0] };
    const lean = (at: number): void => { card.rotation.set(at, 0, 0); this.actor.stand(); };
    this.#busy = perform(stage, "stand up", async (act) => {
      act.finally(() => lean(-TUNING.lean));
      if (stage.calm) return;
      lean(-1.5);
      await act.run(0.5, (share) => lean(mix(-1.5, -TUNING.lean, unfold(share))));
      this.#mark.knock(4);
      this.actor.jolt(1.4, 1.6);
    });
  }

  /** Something is going on out there, 0 to 1: typing, a rank on its way, the clock. */
  alert(level: number): void {
    if (level > 0.45 && this.#alert <= 0.45 && this.#up) { this.actor.jolt(this.#facing * 1.1, 1.8); this.#mark.knock(this.#facing * 2); this.hands.stage.wake(0.8); }
    this.#alert = level;
  }

  /** A cut-out came down here. It looks, and the closer that was, the more it minds. */
  notice(at: Vector3, power: number, nearness: number): void {
    if (!this.#up) return;
    this.#nerves = Math.max(this.#nerves, nearness);
    const side = Math.sign(at.x) || 1;
    this.actor.glance(side * Math.min(1, 0.45 + power));
    this.actor.jolt(side * (0.8 + power * 2.6), 0.6 + power * 2.4);
    this.actor.spring(power * 1.6);
    this.#mark.knock(side * (1.5 + power * 5));
    this.#next.attitude = Math.min(this.#next.attitude, this.hands.stage.clock.now + 0.35);
    if (power > 0.55 && !this.hands.stage.calm) this.#startle(power);
  }

  /** Both feet off the floor. */
  #startle(power: number): void {
    if (this.#busy && !this.#busy.over) return;
    const { object, card } = this.actor;
    const floor = object.position.y;
    this.#busy = perform(this.hands.stage, "startle", async (act) => {
      act.finally(() => { object.position.y = floor; card.rotation.x = -TUNING.lean; card.rotation.z = 0; });
      card.rotation.x = -TUNING.lean + 0.12;
      await act.hold(1);
      await act.run(0.34, (share) => { object.position.y = floor + Math.sin(share * Math.PI) * 0.34 * power; card.rotation.x = -TUNING.lean - 0.1 * Math.sin(share * Math.PI); }, { stepped: false });
      object.position.y = floor;
      this.actor.spring(1.2);
      this.#mark.knock(3);
      await act.hold(2);
    });
  }

  /** The page turns: down on its back and away with it. */
  leave(): void {
    if (!this.#up) return;
    const { stage } = this.hands;
    this.#busy?.finish();
    this.#up = false;
    this.#left = stage.clock.now;
    const { card, object } = this.actor;
    const from = card.rotation.x;
    this.#busy = perform(stage, "lie down", async (act) => {
      act.finally(() => { card.rotation.x = -Math.PI / 2; card.position.y = 0; object.position.y = 0.03; });
      if (!stage.calm) await act.run(0.2, (share) => { card.rotation.x = mix(from, -Math.PI / 2, drop(share)); this.actor.stand(); }, { stepped: false });
    });
    stage.wake(GONE + 0.2);
  }

  /** The round is over and the black paper is about to come off: stand there like whoever is under it, and do not move any more. */
  imitate(move: Move, facing: number): void {
    if (!this.#up) return;
    this.#busy?.finish();
    this.#still = true;
    this.actor.facing = facing;
    this.actor.mark();
    this.actor.toward(move, 0, 0.5);
    perform(this.hands.stage, "imitate", async (act) => { await act.hold(1); if (this.#up) { this.actor.strike(move, 0); this.actor.card.rotation.set(-TUNING.lean, 0, 0); this.actor.calm(); this.actor.stand(); } });
  }

  /** The question is answered. */
  unpin(into: Object3D, how: Parting): void { if (this.#mark.object.parent === this.actor.card) this.#mark.comeOff(into, how, (x, z) => this.hands.world.floorAt(x, z)); }

  /** Off the stage now, because somebody else is standing there in colour. */
  vanish(): void { this.#busy?.finish(); this.#up = false; this.#left = -1; this.object.visible = false; }

  update(clock: StageClock): void {
    if (this.#left >= 0) { if (clock.now - this.#left >= GONE) this.vanish(); else this.#ride(); return; }
    if (!this.#up || this.#still || !clock.stepped) return;
    const { stage } = this.hands;
    this.#heat = stage.mood.paused ? 0 : stage.mood.heat;
    this.actor.step(STEP_SECONDS);
    this.#mark.step(STEP_SECONDS);
    if (stage.calm) return;
    this.#live(clock);
    if (this.#busy && !this.#busy.over) return;
    /* Leans toward whoever is typing. When time runs out it cannot keep still any more. */
    const listening = this.#alert > 0.45 ? 0.1 : 0;
    this.#lean += (listening - this.#lean) * 0.4;
    const shiver = this.#heat > 0.45 ? (clock.pose % 2 ? 1 : -1) * (this.#heat - 0.4) * 0.03 : 0;
    this.actor.card.rotation.set(-TUNING.lean + this.#lean, 0, shiver);
    this.actor.stand();
  }

  /** One thing at a time: a new attitude, or a few drawings of the one it has. */
  #live({ now }: StageClock): void {
    const pressure = Math.max(this.#nerves, this.#heat * 0.8, this.#alert * 0.4);
    const pause = ([calm, nervous]: readonly [number, number]): number => mix(calm, nervous, pressure) * (0.7 + this.hands.stage.random() * 0.6);
    if (now >= this.#next.attitude) {
      const line = ATTITUDES[Math.min(ATTITUDES.length - 1, Math.floor(pressure * ATTITUDES.length))] as readonly MoveName[];
      const others = line.filter((name) => name !== this.#move?.name);
      this.#facing = this.hands.stage.random() < 0.5 ? -1 : 1;
      this.#take(others[Math.floor(this.hands.stage.random() * others.length)] ?? "hips", true);
      this.#next = { attitude: now + pause(PAUSE.attitude), bit: now + pause(PAUSE.bit) };
      this.actor.glance(0);
      return;
    }
    const move = this.#move;
    if (!move) return;
    if (this.#bit) {
      const { from, at, length } = this.#bit;
      this.actor.strike(move, (from + (at % length)) % move.steps);
      this.#dress();
      this.#bit = at >= length ? null : { from, at: at + 1, length };
      if (!this.#bit) this.#next.bit = now + pause(PAUSE.bit);
      return;
    }
    if (now < this.#next.bit) return;
    const length = Math.min(move.steps, BIT);
    this.#bit = { from: Math.floor(this.hands.stage.random() * Math.floor(move.steps / length)) * length, at: 0, length };
  }

  /** Another way to stand there, with one drawing in between. */
  #take(name: MoveName, gently = false): void {
    const { actor } = this;
    this.#move = actor.learn(name, { seed: 0.4 });
    this.#bit = null;
    actor.facing = this.#facing * (name === "stance" ? 0.12 : 0.34);
    if (gently) { actor.mark(); actor.toward(this.#move, 0, 0.5, "star"); this.#bit = { from: 0, at: 0, length: 1 }; actor.jolt(this.#facing * 1.2, 0.8); this.#mark.knock(this.#facing * 2.4); }
    else actor.strike(this.#move, 0);
    this.#dress();
  }

  /** The sign hangs on the chest, wherever that is in this drawing. */
  #dress(): void {
    const { shown } = this.actor;
    if (!shown) return;
    const [chest, waist] = [shown.at.chest, shown.at.waist];
    this.#mark.place(chest[0], chest[1], Math.atan2(chest[0] - waist[0], chest[1] - waist[1]));
  }

  #ride(): void {
    const carry = (this.hands.world as World & { carry?: Carry }).carry;
    if (!carry) return;
    const { object } = this.actor;
    object.matrixAutoUpdate = false;
    object.updateMatrix();
    object.matrix.premultiply(carry(0, MYSTERY_Z, ridden));
    object.matrix.elements[14] -= MYSTERY_Z;
    object.matrixWorldNeedsUpdate = true;
  }

  dispose(): void { this.#busy?.cancel(); this.#mark.dispose(); this.actor.dispose(); this.#dark.mask?.dispose(); this.object.removeFromParent(); }
}
