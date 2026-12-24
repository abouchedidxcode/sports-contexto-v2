import { Group, Matrix4, Vector3 } from "three";
import type { AnswerView, Motion, Shot, StageClock, StageFrame, Vec3, World } from "../../contract";
import { TIMING } from "../../director/timing";
import { drop } from "../../engine/ease";
import { perform, type Act, type Performance } from "../act";
import type { Hands } from "../hands";
import type { Carry } from "../stickers/carpet";
import { attitudes, type Model } from "./choose";
import { Mate } from "./mate";
import { planPhoto, shotOf, type Plan } from "./plan";
import { kneelsBy } from "./poses";

/** Seconds at which each of the seven comes in: every one of them is recognised before the next one lands. Before the first one the card of the last round is taken away. */
const COMES = [0.5, 0.92, 1.34, 1.75, 2.15, 2.54, 2.92] as const;
/** How the seven get into the picture: one after the other, or all together with the page they are standing on. */
export type Entrance = "one by one" | "with the page";
/** Seconds into the opening of the magazine at which they come up with the hoop and the people. */
const UP = { from: 0.95, takes: 0.32 } as const;
/** Held drawings between two people who do something. */
const PAUSE = { least: 7, more: 14 } as const;

const back = new Matrix4();
const keyOf = ({ width, height, top, right, bottom, left }: StageFrame): string => [width, height, top, right, bottom, left].map(Math.round).join(" ");

/** The seven of a finished chain, together for the photo on the last page. */
export class Team {
  readonly root = new Group();
  #mates: Mate[] = [];
  #models: Model[] = [];
  #plan: Plan | null = null;
  readonly #at = new Vector3();
  #window = "";
  #running: Performance | null = null;
  #leaving = -1;
  #posing = false;
  #busy: Mate | null = null;
  #next = 0;

  constructor(private readonly hands: Hands) { this.root.name = "team"; }

  /** The picture that shows all seven in the window as it is now. Null when nobody stands here. */
  get shot(): Shot | null {
    const { frame } = this.hands.stage.rig;
    return this.#plan && this.#leaving < 0 ? shotOf(this.#models, this.#plan.seats, frame, this.#middle()) : null;
  }

  /** They come in and stand around `at`. Over when everybody stands still for the photo. */
  stand(chain: readonly AnswerView[], at: Vector3, entrance: Entrance = "one by one"): Motion {
    this.#empty();
    const { stage, world, casting } = this.hands;
    this.#at.set(at.x, world.floorAt(at.x, at.z), at.z);
    const people = chain.map((answer) => casting.meet(answer));
    this.#models = people.map((person): Model => ({
      tall: person.tall, kneels: kneelsBy(person.bones), bones: person.bones, stance: person.costume?.stance ?? null,
      learn: (name) => stage.moves.move(name, { seed: 0.4, hand: person.look.hand }),
    }));
    this.#window = keyOf(stage.rig.frame);
    this.#plan = planPhoto(this.#models, stage.rig.frame, this.#middle());
    const poses = attitudes(this.#models, this.#plan.seats);
    this.#mates = chain.map((answer, i) => new Mate(this.hands, answer, people[i] as (typeof people)[number], poses[i] as (typeof poses)[number]));
    this.#mates.forEach((mate, i) => { this.root.add(mate.actor.object); mate.put((this.#plan as Plan).seats[i] as Plan["seats"][number], this.#at); mate.draw(); });
    const mates = this.#mates;
    this.#running = perform(stage, "team photo", async (act) => {
      act.finally(() => {
        if (this.#mates !== mates || this.#leaving >= 0) return;
        for (const mate of mates) mate.settle();
        this.#posing = true;
        this.#next = PAUSE.more;
      });
      await (entrance === "with the page" ? this.#rise(act) : Promise.all(mates.map((mate, i) => act.wait(COMES[i] ?? 3).then(() => mate.come(act)))));
    });
    return this.#running;
  }

  async #rise(act: Act): Promise<void> {
    if (!this.hands.stage.calm) await act.wait(UP.from);
    await act.run(UP.takes, (share) => { for (const mate of this.#mates) mate.rise(1 - (1 - share) ** 2); }, { stepped: false });
  }

  #middle(): Vec3 { return [this.#at.x, this.#at.y, this.#at.z]; }

  /** The page turns or the magazine closes, and they go with it. Costs nothing when nobody stands there. */
  leave(): void {
    if (!this.#mates.length || this.#leaving >= 0) return;
    const { stage } = this.hands;
    this.#running?.cancel();
    this.#posing = false;
    this.#busy = null;
    this.#leaving = stage.clock.now;
    const mates = this.#mates;
    perform(stage, "team lies down", async (act) => {
      act.finally(() => { for (const mate of mates) mate.lie(1, this.#at.y); });
      if (!stage.calm) await act.run(0.2, (share) => { for (const mate of mates) mate.lie(drop(share), this.#at.y); }, { stepped: false });
    });
    stage.wake(TIMING.cleared + 0.2);
  }

  update(clock: StageClock): void {
    if (!this.#mates.length) return;
    if (this.#leaving >= 0) {
      if (clock.now - this.#leaving >= TIMING.cleared) this.#empty(); else this.#ride();
      return;
    }
    this.#rearrange();
    if (clock.stepped && this.#posing && !this.hands.stage.calm) this.#live();
    for (const mate of this.#mates) mate.update(clock.stepped);
  }

  /** The window was turned or resized: another arrangement may show larger faces now. */
  #rearrange(): void {
    const { stage: { rig, wake } } = this.hands;
    const key = keyOf(rig.frame);
    if (key === this.#window || !this.#posing) return;
    this.#window = key;
    const plan = planPhoto(this.#models, rig.frame, this.#middle());
    if (plan.name === this.#plan?.name) return;
    this.#plan = plan;
    const poses = attitudes(this.#models, plan.seats);
    this.#mates.forEach((mate, i) => { mate.attitude = poses[i] as (typeof poses)[number]; mate.put(plan.seats[i] as Plan["seats"][number], this.#at); mate.draw(); });
    wake(0.5);
  }

  /** Never all at once: one of them moves, the others are being photographed. */
  #live(): void {
    if (this.#busy) { if (!this.#busy.live()) { this.#busy = null; this.#next = PAUSE.least; } return; }
    this.#next -= 1;
    if (this.#next > 0) return;
    const random = (): number => this.hands.stage.random();
    this.#next = PAUSE.least + Math.floor(random() * PAUSE.more);
    const mate = this.#mates[Math.floor(random() * this.#mates.length)];
    if (random() < 0.4) mate?.nod(); else this.#busy = mate ?? null;
  }

  #ride(): void {
    const carry = (this.hands.world as World & { carry?: Carry }).carry;
    if (!carry) return;
    this.root.matrixAutoUpdate = false;
    carry(this.#at.x, this.#at.z, this.root.matrix).multiply(back.makeTranslation(-this.#at.x, 0, -this.#at.z));
    this.root.matrixWorldNeedsUpdate = true;
  }

  #empty(): void {
    this.#running?.cancel();
    this.#running = null;
    for (const mate of this.#mates.splice(0)) mate.dispose();
    this.#plan = null;
    this.#models = [];
    this.#busy = null;
    this.#posing = false;
    this.#leaving = -1;
    this.root.clear();
    this.root.matrixAutoUpdate = true;
  }

  /** The figures print themselves again after a lost graphics context, somebody only has to look. */
  restore(): void { this.hands.stage.wake(0.1); }

  dispose(): void { this.#empty(); this.root.removeFromParent(); }
}
