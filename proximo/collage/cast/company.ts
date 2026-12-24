import { Group, type Vector3 } from "three";
import type { AnswerView, Beats, Cast, GuessView, HintResult, Motion, PickView, RoundView, StageClock, StageContext, World } from "../contract";
import { drop } from "../engine/ease";
import { atOnce, still } from "../engine/still";
import { NEARNESS, TIMING } from "../director/timing";
import { perform } from "./act";
import { Actor } from "./actor";
import { ballsOf } from "./ball";
import { Cutting, CutTable } from "./cut/cutting";
import { Gathering } from "./gathering";
import type { Guest } from "./guest";
import type { Hands } from "./hands";
import { landOn, type Flying } from "./landing";
import { createTeller, type CastBeat } from "./moments";
import { Stranger } from "./mystery/stranger";
import { createCasting } from "./people";
import { PrintQueue } from "./queue";
import { TUNING } from "./tuning";

/** Where the player of the round is, while the camera wants to know. */
export interface HeroPlace { feet: Vector3; tall: number; ball: Vector3 | null }

/** What the cast offers beyond the contract. */
export interface Company extends Cast {
  listen(heard: (beat: CastBeat) => void): () => void;
  readonly hero: HeroPlace | null;
  restore(): void;
}

/** Everybody made of paper: the scissors at the lower edge, the crowd of guesses, the mystery player and whoever is under the black paper. */
export class Troupe implements Company {
  readonly root = new Group();
  readonly #hands: Hands;
  readonly #table: CutTable;
  readonly #cuts = new Map<string, Cutting>();
  readonly #gathering: Gathering;
  readonly #stranger: Stranger;
  readonly #air = new Map<Guest, Flying>();
  hero: HeroPlace | null = null;

  constructor(private readonly stage: StageContext, world: World) {
    this.root.name = "cast";
    this.#hands = { stage, world, teller: createTeller(stage), casting: createCasting(stage), queue: new PrintQueue() };
    this.#table = new CutTable(stage);
    this.#gathering = new Gathering(this.#hands);
    this.#stranger = new Stranger(this.#hands);
    this.root.add(this.#gathering.root, this.#stranger.object);
  }

  get count(): number { return this.#gathering.count; }
  /** The newest one in the air. The camera follows it. */
  get flight(): Flying | null { let last: Flying | null = null; for (const flying of this.#air.values()) last = flying; return last; }
  listen(heard: (beat: CastBeat) => void): () => void { return this.#hands.teller.listen(heard); }

  cut(pick: PickView): Motion {
    const known = this.#cuts.get(pick.id);
    if (known) return known.motion;
    const cutting = new Cutting(this.stage, this.#table, this.#invite(pick), this.#hands.teller);
    this.#cuts.set(pick.id, cutting);
    this.root.add(cutting.root);
    return cutting.motion;
  }

  /** Somebody drawn in the pose they like to stand in, with their photo as soon as it is here. */
  #invite(pick: PickView): Actor {
    const { casting, queue } = this.#hands;
    const person = casting.meet(pick);
    const actor = new Actor(this.stage, person, queue);
    actor.facing = 0.3;
    actor.strike(actor.learn(person.costume?.stance ?? "stand", { seed: 0.4 }), 0);
    actor.wear(casting.heads.quick(pick.id));
    void casting.heads.take(pick.id).then((head) => { if (actor.gone) casting.heads.drop(pick.id); else { actor.wear(head); this.stage.wake(0.3); } });
    return actor;
  }

  land(guess: GuessView): Beats {
    const { stage, world, teller } = { ...this.#hands };
    let cutting = this.#cuts.get(guess.id);
    if (!cutting) { this.cut(guess); cutting = this.#cuts.get(guess.id) as Cutting; }
    this.#cuts.delete(guess.id);
    cutting.take();
    const { actor } = cutting;
    const guest = this.#gathering.welcome(guess, actor);
    return landOn({
      stage, world, teller,
      flying: (who, flight) => { if (flight) this.#air.set(who, flight); else this.#air.delete(who); },
      shock: (who, power) => {
        this.#gathering.shock(who, power);
        this.#stranger.notice(who.actor.object.position, power, guess.best ? NEARNESS[guess.zone] : 0);
      },
    }, guest);
  }

  putBack(pick: PickView): Motion {
    const cutting = this.#cuts.get(pick.id);
    if (!cutting) return still();
    this.#cuts.delete(pick.id);
    return perform(this.stage, "put back", async (act) => {
      act.finally(() => { cutting.take(); cutting.actor.dispose(); this.#hands.casting.heads.drop(pick.id); });
      if (!this.stage.calm) await act.run(TIMING.putBack, (share) => cutting.slip(drop(share)), { stepped: false });
    });
  }

  place(round: RoundView): void {
    this.#gathering.place(round.guesses);
    this.#stranger.stand();
  }

  clear(): void {
    for (const [id, cutting] of this.#cuts) { cutting.take(); cutting.actor.dispose(); this.#hands.casting.heads.drop(id); }
    this.#cuts.clear();
    this.#air.clear();
    this.#gathering.leave();
    this.#stranger.leave();
    this.hero = null;
  }

  reveal(_answer: AnswerView): Beats { return atOnce(); }
  alert(level: number): void { this.#stranger.alert(level); }
  focus(guessId: string | null): void { this.#gathering.focus(guessId); }
  dress(_hint: HintResult): Motion { return still(); }
  lineUp(_chain: readonly AnswerView[], _at: Vector3): Motion { return still(); }

  update(clock: StageClock): void {
    for (const cutting of this.#cuts.values()) cutting.follow();
    this.#gathering.update(clock);
    this.#stranger.update(clock);
    this.#hands.queue.run(TUNING.prints[this.stage.quality]);
  }

  restore(): void { this.#gathering.restore(); }

  dispose(): void {
    for (const cutting of this.#cuts.values()) { cutting.take(); cutting.actor.dispose(); }
    this.#gathering.dispose();
    this.#stranger.dispose();
    this.#table.dispose();
    this.#hands.casting.dispose();
    ballsOf(this.stage).dispose();
    this.root.removeFromParent();
  }
}
