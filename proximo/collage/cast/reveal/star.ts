import { Group, Matrix4, Vector3 } from "three";
import { MYSTERY_Z, RIM_HEIGHT, RIP, type AnswerView, type Move, type MoveName, type StageClock, type Tear, type TearOptions, type World } from "../../contract";
import { marksOf, type Finish, type Marks } from "../../director/path";
import { TIMING } from "../../director/timing";
import { STEP_SECONDS } from "../../engine/clock";
import { drop, mix } from "../../engine/ease";
import { randomOf } from "../../engine/random";
import { perform, type Performance } from "../act";
import { Actor } from "../actor";
import type { Hands } from "../hands";
import { stillOf } from "../repertoire";
import type { Carry } from "../stickers/carpet";
import { TUNING } from "../tuning";
import { LooseBall } from "./looseBall";

/** What the camera and the clock want to know about whoever is being uncovered, from the first frame on. */
export interface Telling {
  /** From the floor to the hair, their real size. */
  readonly tall: number;
  /** What they are going to do, and where its first step stands. Null for somebody who is only uncovered. */
  readonly finish: Finish | null;
  /** What they do once they are down again, or how they stand after a pass. */
  readonly after: Finish;
  /** The step of the finish that is on the stage. */
  step: number;
}

/** For players nobody has dressed by hand. */
const USUAL = { stance: "hips", finish: "dunk", after: "fist" } as const satisfies Record<string, MoveName>;
/** The same way they stood while they were cut out of the page, so the last guess fits the black shape line by line. */
const LIKE_THE_GUESS = { seed: 0.4, facing: 0.3 } as const;
/** Seconds in which what is left of the paper floats down. */
const FLOATS = 1.05;
/** Seconds between two small things they do while everybody reads about them. */
const PAUSE = { least: 3.4, most: 6.5 } as const;
const BIT = 24;
const back = new Matrix4();

/** The player of the round, in the place of the mystery player: under black paper first, and then for everybody to see. */
export class Star {
  readonly root = new Group();
  readonly actor: Actor;
  readonly telling: Telling;
  readonly marks: Marks | null;
  /** The attitude they are found in. */
  readonly stance: Move;
  /** Where they are right now, on the court. */
  readonly feet = new Vector3();
  /** Settles when their photo is on, or when it is clear that there is none. */
  readonly photo: Promise<void>;
  readonly #spot: Vector3;
  readonly #small: number;
  #sheet: Tear | null = null;
  #litter: Performance | null = null;
  #ball: LooseBall | null = null;
  #wrapped = false;
  #resting = false;
  #next = 0;
  #bit = -1;
  #from = 0;
  #left = -1;
  #gone = false;

  /** `covered` is the height of the black figure whose place they take. */
  constructor(private readonly hands: Hands, readonly answer: AnswerView, covered: number) {
    const { stage, world, casting, queue } = hands;
    const person = casting.meet(answer);
    const { costume, bones } = person;
    const solved = answer.how === "solved";
    this.actor = new Actor(stage, person, queue, { detail: "hero", colour: solved, print: { loud: solved ? 1 : 0 } });
    this.#spot = new Vector3(0, world.floorAt(0, MYSTERY_Z), MYSTERY_Z);
    this.#small = covered / person.tall;
    const rim = [-this.#spot.x, RIM_HEIGHT - this.#spot.y, -this.#spot.z] as const;
    const learn = (name: MoveName): Move => this.actor.learn(name, { rim, seed: LIKE_THE_GUESS.seed });
    const act = (move: Move): Finish => ({ move, bones, place: this.#spot });
    this.stance = learn(costume?.stance ?? USUAL.stance);
    const finish = solved ? act(learn(costume?.finish ?? USUAL.finish)) : null;
    this.telling = { tall: person.tall, finish, after: act(solved ? learn(costume?.after ?? USUAL.after) : this.stance), step: 0 };
    this.marks = finish && marksOf(finish);
    this.feet.copy(this.#spot);
    this.actor.object.visible = false;
    this.root.add(this.actor.object);
    this.actor.object.position.copy(this.#spot);
    this.photo = casting.heads.take(answer.id).then((head) => { if (this.#gone) casting.heads.drop(answer.id); else this.actor.wear(head); });
  }

  /** The middle of the chest, on the court. */
  heart(into: Vector3): Vector3 { const at = this.actor.shown?.at.chest; return into.set(at?.[0] ?? 0, at?.[1] ?? 1.5, 0.1).add(this.#spot); }

  /** Drawn in their own attitude, still out of sight. */
  draw(): void {
    const { actor, hands: { casting } } = this;
    actor.facing = LIKE_THE_GUESS.facing;
    actor.wear(casting.heads.quick(this.answer.id));
    actor.strike(this.stance, 0);
    actor.card.rotation.set(-TUNING.lean, 0, 0);
    actor.stand();
  }

  /** Black paper on top, cut along the lines of the drawing. Takes a few thousandths of a second, so do it before anybody looks. */
  wrap(manner: TearOptions["manner"]): void {
    this.actor.calm();
    this.#sheet = this.actor.wrap(manner, Math.floor(randomOf(this.answer.id, 41) * 1e6));
    this.#wrapped = true;
    this.grow(0);
  }
  appear(): void { this.actor.object.visible = true; }

  /** 0 is the size of the black figure, 1 their own. More for a moment is a player who bursts out. */
  grow(share: number): void { this.actor.object.scale.setScalar(mix(this.#small, 1, share)); }
  /** How far the paper is off, in the numbers of `RIP`. */
  rip(amount: number): void { this.#sheet?.progress(amount); }

  /** The paper has let go of them. What is still in the air comes down where it is, while they walk out of it. */
  shed(): void {
    const sheet = this.#sheet;
    if (!this.#wrapped || !sheet) return;
    this.#wrapped = false;
    this.grow(1);
    this.root.attach(sheet.object);
    this.#litter = perform(this.hands.stage, "litter", async (act) => {
      act.finally(() => { if (!this.#gone) sheet.progress(RIP.landed); });
      await act.run(FLOATS, (share) => sheet.progress(mix(RIP.open, RIP.landed, share)));
    });
  }

  /** The ball comes flying in from the side when the first drawing of their finish has one and their attitude has none. Over when they have it. */
  catch(seconds: number): Performance | null {
    const { stage } = this.hands;
    const { finish } = this.telling;
    const at = finish?.move.pose(0, finish.bones).ball?.at;
    if (!at || this.actor.shown?.ball) return null;
    const ball = new LooseBall(stage, this.root);
    const hand = new Vector3(at[0], at[1], 0.09).add(this.#spot);
    return perform(stage, "ball in", async (act) => { act.finally(() => ball.dispose()); await act.run(seconds, (share) => ball.fly(hand, share), { stepped: false }); });
  }

  /** The ball is through the net and theirs no longer. It rolls out somewhere on the floor and stays there. */
  letGo(): void {
    const piece = this.actor.release();
    if (!piece) return;
    this.#ball?.dispose();
    this.#ball = new LooseBall(this.hands.stage, this.root, piece);
    this.#ball.rollOut();
  }

  /** This step of a move. Feet on the floor stay where the drawing has them, a body in the air glides on between two drawings. */
  play(move: Move, step: number, glide = false): void {
    const { actor } = this;
    const last = move.steps - 1;
    const held = Math.min(Math.floor(step + 1e-4), last);
    actor.strike(move, held);
    const [x, y, z] = move.travel(glide ? Math.min(step, last) : held, actor.person.bones);
    this.feet.set(x, y, z).add(this.#spot);
    actor.object.position.copy(this.feet);
    /* Lowest edge of the cut on the floor. In the air nothing holds it down. */
    actor.card.position.y = Math.max(0, -(y + actor.sole) - 0.012);
  }

  /** How they stay, whatever happened on the way. `proud` picks the best drawing, for a page that was finished before. */
  settle(proud = false): void {
    if (this.#left >= 0 || this.#gone) return;
    const { move } = this.telling.after;
    this.shed();
    this.appear();
    this.grow(1);
    const upright = this.telling.finish !== null;
    this.actor.facing = upright ? 0 : LIKE_THE_GUESS.facing;
    this.actor.card.rotation.set(upright && !proud ? 0 : -TUNING.lean, 0, 0);
    this.play(move, proud ? stillOf(move) : move.loop ? 0 : move.steps - 1);
    if (!upright || proud) this.actor.stand();
    this.telling.step = this.marks?.end ?? 0;
    this.#resting = true;
    this.#next = this.hands.stage.clock.now + PAUSE.least;
  }

  /** The page turns: down on their back and away with it, and all the scraps too. */
  leave(): void {
    if (this.#left >= 0) return;
    const { stage } = this.hands;
    const { card, object } = this.actor;
    this.#litter?.finish();
    this.#left = stage.clock.now;
    this.#resting = false;
    const from = card.rotation.x;
    perform(stage, "hero lies down", async (act) => {
      act.finally(() => { card.rotation.x = -Math.PI / 2; card.position.y = 0; object.position.y = this.#spot.y + 0.03; });
      if (!stage.calm) await act.run(0.2, (share) => { card.rotation.x = mix(from, -Math.PI / 2, drop(share)); this.actor.stand(); }, { stepped: false });
    });
    stage.wake(TIMING.cleared + 0.2);
  }

  /** False once they are off the stage for good. */
  update(clock: StageClock): boolean {
    if (this.#gone) return false;
    if (this.#left >= 0) {
      if (clock.now - this.#left >= TIMING.cleared) { this.dispose(); return false; }
      this.#ride();
      return true;
    }
    /* The paper was cut for one drawing, so nothing swings under it. */
    if (!clock.stepped || this.#wrapped) return true;
    this.actor.step(STEP_SECONDS);
    if (this.#resting && !this.hands.stage.calm) this.#live(clock.now);
    return true;
  }

  /** Quiet, but never a photograph: a nod now and then, or a little more of what they are doing. */
  #live(now: number): void {
    const { move } = this.telling.after;
    const random = (): number => this.hands.stage.random();
    if (this.#bit >= 0) {
      const over = this.#bit >= BIT;
      this.play(move, (this.#from + (over ? 0 : this.#bit)) % move.steps);
      if (!this.telling.finish) this.actor.stand();
      this.#bit = over ? -1 : this.#bit + 1;
      return;
    }
    if (now < this.#next) return;
    this.#next = now + mix(PAUSE.least, PAUSE.most, random());
    if (move.loop && move.steps >= BIT) { this.#from = Math.floor(random() * Math.floor(move.steps / BIT)) * BIT; this.#bit = 0; } else this.actor.jolt((random() - 0.5) * 1.8, 0.7);
  }

  #ride(): void {
    const carry = (this.hands.world as World & { carry?: Carry }).carry;
    if (!carry) return;
    this.root.matrixAutoUpdate = false;
    carry(0, MYSTERY_Z, this.root.matrix).multiply(back.makeTranslation(0, 0, -MYSTERY_Z));
    this.root.matrixWorldNeedsUpdate = true;
  }

  dispose(): void {
    if (this.#gone) return;
    this.#gone = true;
    this.#litter?.cancel();
    this.#sheet?.dispose();
    this.#ball?.dispose();
    this.actor.dispose();
    this.hands.casting.heads.drop(this.answer.id);
    this.root.removeFromParent();
  }
}
