import { Vector3 } from "three";
import type { Zone } from "@/lib/shared/types";
import { MYSTERY_Z, rankDistance, ZONE_BAND, type Cast, type Cue, type CueOptions, type GuessView, type RoundView, type Shot, type StageContext, type World } from "../contract";
import type { Log } from "./log";
import { createTrail, type Heard, type Moment, type Trail } from "./moments";
import { createOperator, type Operator } from "./operator";
import { courtShot, type CourtView } from "./shots";
import { createTempo, type Tempo } from "./tempo";
import { NEARNESS } from "./timing";

/** What the court looks like right now, as far as the camera and the crowd care. */
export interface Court {
  /** The spread is open and may be played on. */
  open: boolean;
  round: number;
  /** Closest zone reached. */
  best: Zone | null;
  /** Feet of every guess that has landed, by player id. */
  spots: Map<string, Vector3>;
  newest: string | null;
  focus: string | null;
  /** The joke about how far away half court is has been made in this round. */
  teased: boolean;
}

/** Everything a script needs: the parts, the camera, the clock and the memory of the court. One object, handed to every script. */
export interface Show {
  readonly stage: StageContext;
  readonly world: World;
  readonly cast: Cast;
  readonly tempo: Tempo;
  readonly operator: Operator;
  readonly log: Log;
  readonly court: Court;
  /** Settles after this much stage time. */
  wait(seconds: number): Promise<void>;
  /** The same promise, but never later than this much stage time. A part that forgets to answer costs a moment, never the game. */
  within(work: Promise<void>, seconds: number): Promise<void>;
  cue(cue: Cue, options?: CueOptions): void;
  /** The camera goes to the playing picture. */
  home(stiffness?: number): void;
  playing(): Shot;
  /** Tells every moment of the cast and the world to whoever is interested. Returns a function that stops it. */
  hear(heard: Heard): () => void;
  tell(moment: Moment): void;
  trail(): Trail;
  /** From here on nothing that waits ever goes on, so no script can touch a stage that is gone. */
  dispose(): void;
}

const freshCourt = (): Court => ({ open: false, round: 0, best: null, spots: new Map(), newest: null, focus: null, teased: false });
/** Where exactly somebody stands is the cast's business and comes with the slap. How far away is enough until then. */
export const roughSpot = (guess: GuessView): Vector3 => new Vector3(0, 0, MYSTERY_Z + rankDistance(guess.rank, guess.zone));

/** Sets the memory of the court to a round as the game describes it. */
export function remember(court: Court, round: RoundView): void {
  court.round = round.index;
  court.spots.clear();
  [court.focus, court.newest, court.best] = [null, null, null];
  court.teased = round.guesses.length > 0;
  for (const guess of round.guesses) {
    court.spots.set(guess.id, roughSpot(guess));
    court.newest = guess.id;
    if (guess.best) court.best = guess.zone;
  }
}

/** Everybody with their feet in front of this line belongs to the group around the hoop: the rim and the paint. */
const CLOSE_BY = MYSTERY_Z + ZONE_BAND.paint[1];
/** In fast-forward the sounds would pile up into noise, so they get out of the way. */
const RUSHED_POWER = 0.3;

export function createShow(stage: StageContext, world: World, cast: Cast, log: Log): Show {
  const { clock, motions, rig, sound } = stage;
  const court = freshCourt();
  const tempo = createTempo(clock, () => stage.calm);
  const operator = createOperator(rig, motions, () => stage.calm);
  const listeners = new Set<Heard>();
  const company: Vector3[] = [];
  const view: CourtView = { guess: null, focus: null, company, front: 0, nearness: 0, heat: 0 };
  const hear = (heard: Heard): (() => void) => { listeners.add(heard); return () => { listeners.delete(heard); }; };
  let gone = false;
  const alive = <Value>(work: Promise<Value>): Promise<Value> => work.then((value) => (gone ? new Promise<Value>(() => undefined) : value));

  const playing = (): Shot => {
    let front = 0;
    company.length = 0;
    for (const feet of court.spots.values()) { front = Math.max(front, feet.z); if (feet.z < CLOSE_BY) company.push(feet); }
    view.guess = court.newest ? court.spots.get(court.newest) ?? null : null;
    view.focus = court.focus ? court.spots.get(court.focus) ?? null : null;
    view.front = front;
    /* Calm mode keeps one picture for the whole round, because every change of it would be a cut. */
    view.nearness = court.best && !stage.calm ? NEARNESS[court.best] : 0;
    view.heat = stage.mood.paused || stage.calm ? 0 : stage.mood.heat;
    return courtShot(rig.frame, view);
  };

  return {
    stage, world, cast, tempo, operator, log, court, playing, hear,
    wait: (seconds) => alive(motions.wait(seconds, "show").done),
    within(work, seconds) {
      const limit = motions.wait(seconds, "limit");
      return alive(Promise.race([work.catch((error: unknown) => stage.report(error, "a promise on the stage")).finally(() => limit.cancel()), limit.done]));
    },
    cue(name, options = {}) { sound.play(name, tempo.rushing ? { ...options, power: (options.power ?? 0.6) * RUSHED_POWER } : options); },
    home(stiffness = 5) { operator.aim(playing, stiffness); },
    tell(moment) { for (const heard of [...listeners]) heard(moment); },
    trail: () => createTrail(hear, motions, alive),
    dispose() { gone = true; listeners.clear(); },
  };
}
