import type { Object3D } from "three";
import type { GuessView, StageClock, World } from "../../contract";
import { STEP_SECONDS } from "../../engine/clock";
import { drop, mix, snap } from "../../engine/ease";
import { randomOf } from "../../engine/random";
import { perform } from "../act";
import { Actor } from "../actor";
import type { Guest } from "../guest";
import type { Hands } from "../hands";
import type { Seat } from "../seats/seats";
import { Tag } from "../tag";
import { TUNING } from "../tuning";
import { bustOf } from "./busts";
import { Carpet, type Carry, type Laid } from "./carpet";
import { StickerSheet } from "./sheet";

/** Seconds after the page starts to turn until the old floor is out of sight. */
const GONE = 1.05;
/** Stickers of a saved game printed in one frame. */
const PRINTS = 2;
/** Where the tag sticks on a sticker, from the chin. */
const BADGE = { x: 0.05, y: -0.36, turn: 0.16 } as const;

interface Waiting { guess: GuessView; seat: Seat; size: number }

/** Everybody who has left their feet: head and shoulders with the tag, stuck to the floor in their band. */
export class Leftovers {
  readonly #sheet: StickerSheet;
  readonly #carpet: Carpet;
  readonly #waiting = new Map<string, Waiting>();
  #top = 0;
  #left = -1;

  constructor(private readonly hands: Hands, root: Object3D) {
    this.#sheet = new StickerSheet(hands.stage.renderer);
    this.#carpet = new Carpet(hands.stage, this.#sheet);
    root.add(this.#carpet.object);
  }

  get size(): number { return this.#left < 0 ? this.#carpet.size + this.#waiting.size : 0; }
  has(id: string): boolean { return this.#carpet.get(id) !== undefined || this.#waiting.has(id); }

  /** A standing guess loses its balance, falls on its back and is a sticker from the moment it touches the floor. */
  drop(guest: Guest, seat: Seat, size: number): void {
    const { stage, teller, casting } = this.hands;
    const { actor, id } = guest;
    const { object, card } = actor;
    const start = { x: object.position.x, z: object.position.z, lean: card.rotation.x, turn: object.rotation.y };
    const floor = this.hands.world.floorAt(seat.x, seat.z);
    const move = (share: number, high: number): void => {
      object.position.set(mix(start.x, seat.x, share), mix(guest.floor, floor, share) + high, mix(start.z, seat.z + 0.5, share));
    };
    guest.busy = true;
    perform(stage, "lie", async (act) => {
      act.finally(() => {
        if (!actor.gone) {
          const laid = this.#print(actor, guest.tag, seat, size, id);
          if (laid && !act.hurried && !stage.calm) this.#settle(laid);
          teller.tell("fall", object.position, 0.55, id);
        }
        guest.dispose();
        casting.heads.drop(id);
      });
      if (stage.calm) return;
      /* It rocks forward first, as if somebody had pushed the table, then the knees go. */
      card.rotation.x = start.lean + 0.14;
      actor.stand();
      await act.hold(1 + Math.round(randomOf(id, 41)));
      const far = Math.hypot(seat.x - start.x, seat.z - start.z);
      await act.run(0.26 + Math.min(far, 3) * 0.05, (share) => {
        const down = drop(share);
        move(snap(share), Math.sin(share * Math.PI) * (0.12 + far * 0.12));
        card.rotation.x = mix(start.lean + 0.14, -Math.PI / 2, down);
        card.position.y *= 1 - down;
        object.rotation.y = mix(start.turn, 0, share);
      }, { stepped: false });
    });
  }

  /** The last corner of the sticker comes down a moment later. */
  #settle(laid: Laid): void {
    laid.peel = 0.16;
    this.#carpet.touch();
    perform(this.hands.stage, "settle", async (act) => {
      act.finally(() => { laid.peel = 0; this.#carpet.touch(); });
      await act.run(STEP_SECONDS * 2, (share) => { laid.peel = 0.16 * (1 - share); this.#carpet.touch(); }, { stepped: true });
    });
  }

  /** From a saved game: already lying there. Printed over the next frames, as soon as the photo is here. */
  lay(guess: GuessView, seat: Seat, size: number): void {
    const waiting: Waiting = { guess, seat, size };
    this.#arrive();
    this.#waiting.set(guess.id, waiting);
    void this.hands.casting.heads.take(guess.id).then((head) => {
      this.#ready.push(() => {
        const { stage, casting, queue } = this.hands;
        if (this.#waiting.get(guess.id) === waiting) {
          this.#waiting.delete(guess.id);
          const actor = new Actor(stage, casting.meet(guess), queue);
          const tag = new Tag(stage, guess.id, guess.rank, guess.best);
          actor.card.add(tag.object);
          actor.wear(head);
          this.#print(actor, tag, seat, size, guess.id);
          tag.dispose();
          actor.dispose();
        }
        casting.heads.drop(guess.id);
      });
      this.hands.stage.wake(0.5);
    });
  }
  readonly #ready: (() => void)[] = [];

  /** Photographs somebody from the chest up and lays the picture on the floor. */
  #print(actor: Actor, tag: Tag | null, seat: Seat, size: number, id: string): Laid | null {
    this.#arrive();
    const cell = this.#sheet.take();
    if (!cell) return null;
    const { object, card } = actor;
    const kept = { place: object.position.clone(), turn: object.rotation.clone(), card: card.position.clone(), lean: card.rotation.clone() };
    actor.strike(actor.learn("stand", { seed: randomOf(id, 42) }), 0);
    actor.bend(0, 0);
    actor.calm();
    const { chin } = actor;
    object.position.set(0, 0, 0);
    object.rotation.set(0, 0, 0);
    card.position.set(-chin[0], -chin[1], 0);
    card.rotation.set(0, 0, 0);
    const turn = (randomOf(id, 43) - 0.5) * 2 * BADGE.turn;
    tag?.badge(chin[0] + BADGE.x, chin[1] + BADGE.y, turn);
    this.#sheet.print(cell, object);
    const patches = bustOf(actor.rings(), chin, tag ? { x: BADGE.x, y: BADGE.y, wide: tag.width, tall: TUNING.tag.height, turn } : null);
    object.position.copy(kept.place);
    object.rotation.copy(kept.turn);
    card.position.copy(kept.card);
    card.rotation.copy(kept.lean);
    const laid: Laid = { id, cell, patches, x: seat.x, y: this.hands.world.floorAt(seat.x, seat.z), z: seat.z, size, turn: (randomOf(id, 44) - 0.5) * 2 * TUNING.sticker.turn, peel: 0, order: ++this.#top };
    this.#carpet.lay(laid);
    return laid;
  }

  /** Lifts one off the floor so it can be read, or lets it lie down again. */
  peel(id: string, up: boolean): void {
    const laid = this.#carpet.get(id);
    if (!laid) return;
    const from = laid.peel;
    if (up) { laid.order = ++this.#top; this.hands.teller.tell("touch", this.hands.stage.scene.position.clone().set(laid.x, 0, laid.z), 0.8, id); }
    perform(this.hands.stage, "peel", async (act) => {
      const goal = up ? 0.72 : 0;
      const reach = (share: number): void => { laid.peel = mix(from, goal, share); this.#carpet.touch(); };
      act.finally(() => reach(1));
      if (this.hands.stage.calm) return;
      if (up) { reach(-0.06 / goal); await act.hold(1); }
      await act.run(up ? 0.25 : 0.2, (share) => reach(up ? snap(share) : drop(share)));
      if (up) { reach(1.12); await act.hold(1); }
    });
  }

  /** The page is turning and takes them with it. */
  leave(): void {
    this.#waiting.clear();
    if (this.#carpet.size === 0) return;
    this.#left = this.hands.stage.clock.now;
    this.#carpet.ride((this.hands.world as World & { carry?: Carry }).carry ?? null);
  }

  /** The new page is here: whatever still lies on the old one is gone. */
  #arrive(): void { if (this.#left >= 0) this.sweep(); }

  sweep(): void {
    for (const { cell } of this.#carpet.clear()) this.#sheet.give(cell);
    this.#waiting.clear();
    this.#left = -1;
    this.#carpet.ride(null);
  }

  update(clock: StageClock): void {
    if (this.#left >= 0) { if (clock.now - this.#left >= GONE) this.sweep(); else this.#carpet.touch(); }
    for (let i = 0; i < PRINTS && this.#ready.length; i++) this.#ready.shift()?.();
    if (this.#ready.length) this.hands.stage.wake(0.2);
    this.#carpet.update();
  }

  dispose(): void { this.sweep(); this.#carpet.dispose(); this.#sheet.dispose(); }
}
