import { Group, type Vector3 } from "three";
import type { AnswerView, Beats, Cast, GuessView, HintResult, Motion, PickView, RoundView, Shot, StageClock, StageContext, World } from "../contract";
import { drop } from "../engine/ease";
import { still } from "../engine/still";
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
import type { Ending, Uncovering } from "./reveal/ending";
import { pass } from "./reveal/pass";
import { solve } from "./reveal/solve";
import { Star, type Telling } from "./reveal/star";
import { Team, type Entrance } from "./team";
import { TUNING } from "./tuning";

/** What the cast offers beyond the contract. */
export interface Company extends Cast {
  listen(heard: (beat: CastBeat) => void): () => void;
  /** Whoever is being uncovered, from the first frame of `reveal` until the page turns. */
  readonly hero: Telling | null;
  /** `entrance` "with the page": everybody is already there when the magazine opens. */
  lineUp(chain: readonly AnswerView[], at: Vector3, entrance?: Entrance): Motion;
  /** The picture that shows all seven in the window as it is now. Null when they are not there. */
  readonly teamShot: Shot | null;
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
  readonly #team: Team;
  readonly #air = new Map<Guest, Flying>();
  #star: Star | null = null;
  #ending: Uncovering | null = null;
  readonly #gone: Star[] = [];

  constructor(private readonly stage: StageContext, world: World) {
    this.root.name = "cast";
    this.#hands = { stage, world, teller: createTeller(stage), casting: createCasting(stage), queue: new PrintQueue() };
    this.#table = new CutTable(stage);
    this.#gathering = new Gathering(this.#hands);
    this.#stranger = new Stranger(this.#hands);
    this.#team = new Team(this.#hands);
    this.root.add(this.#gathering.root, this.#stranger.object, this.#team.root);
  }

  get count(): number { return this.#gathering.count; }
  get hero(): Telling | null { return this.#star?.telling ?? null; }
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
    this.#gathering.place(round.guesses, round.hints.map((hint) => hint.level));
    this.#sendOff();
    if (!round.answer) { this.#stranger.stand(); return; }
    /* A page that was finished before: the player stands there, and everybody else has gone down already. */
    this.#gathering.fall("quiet").finish();
    this.#enter(round.answer).settle(true);
  }

  clear(): void {
    for (const [id, cutting] of this.#cuts) { cutting.take(); cutting.actor.dispose(); this.#hands.casting.heads.drop(id); }
    this.#cuts.clear();
    this.#air.clear();
    this.#gathering.leave();
    this.#stranger.leave();
    this.#team.leave();
    this.#sendOff();
  }

  /** Whoever was uncovered rides away with the page. */
  #sendOff(): void {
    this.#ending?.cancel();
    this.#ending = null;
    if (!this.#star) return;
    this.#star.leave();
    this.#gone.push(this.#star);
    this.#star = null;
  }

  #enter(answer: AnswerView): Star {
    const star = new Star(this.#hands, answer, this.#stranger.tall);
    this.#star = star;
    this.root.add(star.root);
    return star;
  }

  reveal(answer: AnswerView): Beats {
    this.#sendOff();
    const star = this.#enter(answer);
    const cutting = this.#cuts.get(answer.id);
    this.#cuts.delete(answer.id);
    cutting?.take();
    if (cutting) { this.root.attach(cutting.actor.object); void star.photo.then(() => this.#hands.casting.heads.drop(answer.id)); }
    const ending: Ending = { hands: this.#hands, star, stranger: this.#stranger, thrown: cutting?.actor ?? null, others: (manner) => { this.#gathering.fall(manner); } };
    this.#ending = answer.how === "solved" ? solve(ending) : pass(ending);
    return this.#ending;
  }
  alert(level: number): void { this.#stranger.alert(level); }
  focus(guessId: string | null): void { this.#gathering.focus(guessId); }
  dress({ level }: HintResult): Motion { this.#gathering.pinUp(level); return still(); }
  lineUp(chain: readonly AnswerView[], at: Vector3, entrance?: Entrance): Motion { return this.#team.stand(chain, at, entrance); }
  get teamShot(): Shot | null { return this.#team.shot; }

  update(clock: StageClock): void {
    for (const cutting of this.#cuts.values()) cutting.follow();
    this.#gathering.update(clock);
    this.#stranger.update(clock);
    this.#team.update(clock);
    this.#star?.update(clock);
    for (let i = this.#gone.length - 1; i >= 0; i--) if (!(this.#gone[i] as Star).update(clock)) this.#gone.splice(i, 1);
    this.#hands.queue.run(TUNING.prints[this.stage.quality]);
  }

  restore(): void { this.#gathering.restore(); this.#team.restore(); }

  dispose(): void {
    for (const cutting of this.#cuts.values()) { cutting.take(); cutting.actor.dispose(); }
    this.#ending?.cancel();
    this.#star?.dispose();
    for (const star of this.#gone.splice(0)) star.dispose();
    this.#gathering.dispose();
    this.#stranger.dispose();
    this.#team.dispose();
    this.#table.dispose();
    this.#hands.casting.dispose();
    ballsOf(this.stage).dispose();
    this.root.removeFromParent();
  }
}
