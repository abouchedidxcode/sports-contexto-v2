import { Group, Quaternion, Vector3 } from "three";
import { FIGURE_HEIGHT, type Motion, type Piece, type StageContext } from "../../contract";
import { clamp01, drop, snap } from "../../engine/ease";
import { randomOf } from "../../engine/random";
import { perform, signal, type Act, type Performance } from "../act";
import type { Actor } from "../actor";
import type { Teller } from "../moments";
import { layPage, PAGE, printPage, type PagePrint } from "./page";
import { createScissors, type Scissors } from "./scissors";
import { sidesOf, wayAround } from "./sides";

/** Bites of the scissors on the way around, and seconds for the whole way. */
const BITES = 5;
const LAP = { first: 0.2, again: 0.95 } as const;
/** The page is up and printed after this many seconds. */
const FLIP = 0.1;
/** Share of the free height a player takes while being cut out, and its limits in pixels. */
const SIZE = { share: 0.4, least: 130, most: 380 } as const;
const PLACES = [0, -0.8, 0.8, -1.6, 1.6] as const;
/** The table stands at this share of the way to the floor at most, seen from the camera. */
const ABOVE_FLOOR = 0.8;

const tilt = new Quaternion();
const axis = new Vector3(0, 0, 1);

/** Paper and tools for the cutting table, shared by all cuts. */
export class CutTable {
  readonly print: PagePrint = printPage();
  readonly #idle: Scissors[] = [];
  readonly #taken = new Set<number>();
  constructor(private readonly stage: StageContext) {}
  takeScissors(): Scissors { return this.#idle.pop() ?? createScissors(this.stage); }
  giveScissors(scissors: Scissors): void { scissors.object.removeFromParent(); this.#idle.push(scissors); }
  takePlace(): number { for (let i = 0; ; i++) if (!this.#taken.has(i)) { this.#taken.add(i); return i; } }
  givePlace(place: number): void { this.#taken.delete(place); }
  dispose(): void { this.print.dispose(); for (const scissors of this.#idle) scissors.dispose(); }
}

/**
 * One player being cut out of a magazine page, right in front of the camera and just above the input. The page flips up in the very frame
 * the guess is made, the inks land on it one after the other, and scissors run around the outline until the cut-out is taken away.
 */
export class Cutting {
  readonly root = new Group();
  readonly #place: number;
  readonly #page: { left: Piece; right: Piece };
  readonly #scissors: Scissors;
  readonly #way: ReturnType<typeof wayAround>;
  readonly #lean: number;
  readonly #seed: number;
  readonly #play: Performance;
  readonly #free = signal();
  #away = 0;
  #nearer = 1;
  #swell = 1;
  #loose = false;
  #taken = false;
  #swept = false;

  constructor(private readonly stage: StageContext, private readonly table: CutTable, readonly actor: Actor, private readonly teller: Teller) {
    this.#place = table.takePlace();
    this.#seed = Math.floor(randomOf(actor.person.id, 11) * 1e6);
    this.#lean = (randomOf(actor.person.id, 12) - 0.5) * 0.16;
    const sides = sidesOf(actor.rings());
    this.#way = wayAround(sides);
    this.#page = layPage(stage, table.print, sides, this.#seed);
    this.#scissors = table.takeScissors();
    this.#scissors.object.visible = false;
    actor.object.position.set(0, 0, 0.05);
    actor.object.rotation.set(0, 0, 0);
    actor.card.rotation.set(0, 0, 0);
    this.root.add(this.#page.left.object, this.#page.right.object, actor.object, this.#scissors.object);
    this.follow();
    this.#play = perform(stage, "cut", (act) => this.#cut(act));
  }

  /** Over when the cut-out hangs together by itself and can be thrown. The scissors go on until somebody takes it. */
  get motion(): Motion { return { done: this.#free.heard, finish: () => this.#play.finish(), cancel: () => this.#play.finish() }; }

  /** Stay above the input while the camera moves. */
  follow(): void {
    const { rig } = this.stage;
    const { frame, camera } = rig;
    const free = Math.max(frame.height - frame.top - frame.bottom, 160);
    const pixels = Math.min(Math.max(free * SIZE.share, SIZE.least), SIZE.most);
    const tall = FIGURE_HEIGHT;
    const depth = ((frame.height / (2 * Math.tan((camera.fov * Math.PI) / 360))) * tall) / pixels;
    const x = frame.left + (frame.width - frame.left - frame.right) / 2 + (PLACES[this.#place % PLACES.length] as number) * pixels * 0.62;
    const y = frame.height - frame.bottom - pixels * 0.09;
    /* In a close picture that would be under the court. Then everything comes nearer and gets smaller by as much, so it looks the same. */
    const down = camera.position.y - rig.worldAt(x, y, 1, this.root.position).y;
    this.#nearer = down > 0 ? Math.min(1, (ABOVE_FLOOR * camera.position.y) / down / depth) : 1;
    rig.worldAt(x, y + this.#away * pixels * 1.9, depth * this.#nearer, this.root.position);
    this.root.scale.setScalar(this.#nearer * this.#swell);
    this.root.quaternion.copy(camera.quaternion).multiply(tilt.setFromAxisAngle(axis, this.#lean));
  }

  /** Slides out of the window at the lower edge, 0 here to 1 gone. For a guess that did not go through. */
  slip(share: number): void { this.#away = share; this.actor.object.rotation.z = share * -0.35; this.follow(); }

  /** The cut-out leaves. What is left of the page falls away behind it. */
  take(): void {
    if (this.#taken) return;
    this.#taken = true;
    this.#play.finish();
    this.#leave();
  }

  /** Off the stage once the cut-out has gone and the last scrap has fallen. */
  #leave(): void { if (this.#taken && this.#swept) this.root.removeFromParent(); }

  async #cut(act: Act): Promise<void> {
    const { actor, stage } = this;
    act.finally(() => this.#tidy());
    this.teller.tell("flip", this.root.position, 1, actor.person.id);
    if (!stage.calm) {
      /* First only the line, then the colours, a little off, then everything where it belongs. */
      actor.print({ slip: 1 });
      await act.run(FLIP, (share) => this.#flip(share), { stepped: false });
      actor.print({ slip: 0.25 });
      await this.#lap(act, LAP.first);
    }
    this.#drop();
    while (!act.hurried && !stage.calm) await this.#lap(act, LAP.again);
  }

  #flip(share: number): void {
    const up = snap(share);
    const hinge = (1 - up) * -1.35;
    for (const object of [this.#page.left.object, this.#page.right.object]) object.rotation.x = hinge;
    this.actor.card.rotation.x = hinge;
    this.#swell = 0.86 + 0.14 * up;
    this.follow();
  }

  async #lap(act: Act, seconds: number): Promise<void> {
    const { object } = this.#scissors;
    object.visible = true;
    let bitten = -1;
    await act.run(seconds, (share) => {
      const at = this.#way(clamp01(share));
      object.position.set(at.x, at.y, 0.13);
      object.rotation.z = at.turn - Math.PI / 2;
      const bites = share * BITES;
      this.#scissors.open(Math.abs(Math.sin(bites * Math.PI)));
      const bite = Math.floor(bites + 0.5);
      if (bite === bitten || share >= 1) return;
      bitten = bite;
      this.teller.tell("snip", this.root.position, this.#loose ? 0.35 : 1, this.actor.person.id);
      if (this.#loose) this.actor.jolt((bite % 2 ? 1 : -1) * 0.7, 0.2);
    }, { stepped: false });
    object.visible = false;
  }

  /** Both halves of the page drop away, turning over. */
  #drop(): void {
    if (this.#loose) return;
    this.#loose = true;
    this.teller.tell("free", this.root.position, 1, this.actor.person.id);
    this.actor.print({ slip: 0 });
    this.actor.spring(0.9);
    this.#free.give();
    const { left, right } = this.#page;
    perform(this.stage, "waste", async (act) => {
      act.finally(() => { left.dispose(); right.dispose(); this.#swept = true; this.#leave(); });
      if (!this.stage.calm) await act.run(0.42, (share) => {
        for (const [half, side] of [[left, -1], [right, 1]] as const) {
          half.object.position.set(side * share * 1.1, share * 0.25 - drop(share) * 4.2, 0.12 + share * 0.5);
          half.object.rotation.set(share * 1.1, side * share * 0.8, -side * share * 1.5);
          half.bend(share * 0.9, side * share * 1.4, 0);
        }
      }, { stepped: false });
    });
  }

  #tidy(): void {
    this.actor.card.rotation.set(0, 0, 0);
    this.#swell = 1;
    this.follow();
    this.#drop();
    this.table.giveScissors(this.#scissors);
    this.table.givePlace(this.#place);
  }
}

/** How wide and tall the page is compared with a player, for whoever has to keep clear of it. */
export const PAGE_SIZE = PAGE;
