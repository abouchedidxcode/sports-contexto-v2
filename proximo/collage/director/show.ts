import { Vector3 } from "three";
import type { Zone } from "@/lib/shared/types";
import type { AnswerView, Cast, Cue, CueOptions, GuessView, RoundView, StageContext, StageFrame, World } from "../contract";
import { MYSTERY_Z, rankDistance } from "../contract";
import type { Log } from "./log";
import type { Moment } from "./moments";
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
  /** Settles after this much stage time. Group "show" by default. */
  wait(seconds: number, group?: string): Promise<void>;
  /** The same promise, but never later than this much stage time. A part that forgets to answer costs a moment, never the game. */
  within(work: Promise<void>, seconds: number): Promise<void>;
  cue(cue: Cue, options?: CueOptions): void;
  /** The camera goes to the playing picture. */
  home(stiffness?: number): void;
  playing(): ReturnType<typeof courtShot>;
  /** Tells every moment of the cast and the world to whoever is interested. Returns a function that stops it. */
  hear(heard: (moment: Moment) => void): () => void;
  tell(moment: Moment): void;
}

export const freshCourt = (): Court => ({ open: false, round: 0, best: null, spots: new Map(), newest: null, focus: null });

const feetOf = (guess: GuessView): Vector3 => new Vector3(0, 0, MYSTERY_Z + rankDistance(guess.rank, guess.zone));

/** Sets the memory of the court to a round as the game describes it. Where exactly somebody stands is the cast's business, how far is enough here. */
export function remember(court: Court, round: RoundView): void {
  court.round = round.index;
  court.spots.clear();
  court.focus = null;
  court.newest = null;
  court.best = null;
  for (const guess of round.guesses) {
    court.spots.set(guess.id, feetOf(guess));
    court.newest = guess.id;
    if (guess.best) court.best = guess.zone;
  }
}

export function createShow(stage: StageContext, world: World, cast: Cast, log: Log): Show {
  const { clock, motions, rig, sound } = stage;
  const court = freshCourt();
  const tempo = createTempo(clock, () => stage.calm);
  const operator = createOperator(rig, () => stage.calm);
  const listeners = new Set<(moment: Moment) => void>();
  const view: CourtView = { guess: null, focus: null, front: 0, nearness: 0, heat: 0 };

  const playing = (): ReturnType<typeof courtShot> => {
    let front = 0;
    for (const feet of court.spots.values()) front = Math.max(front, feet.z);
    view.guess = court.newest ? court.spots.get(court.newest) ?? null : null;
    view.focus = court.focus ? court.spots.get(court.focus) ?? null : null;
    view.front = front;
    view.nearness = court.best ? NEARNESS[court.best] : 0;
    view.heat = stage.mood.paused ? 0 : stage.mood.heat;
    return courtShot(rig, wantedFrame(rig.frame), view);
  };

  return {
    stage, world, cast, tempo, operator, log, court, playing,
    wait: (seconds, group = "show") => motions.wait(seconds, group).done,
    within(work, seconds) {
      const limit = motions.wait(seconds, "limit");
      return Promise.race([work.catch((error: unknown) => stage.report(error, "a promise on the stage")).finally(() => limit.cancel()), limit.done]);
    },
    /* In fast-forward the sounds would pile up into noise, so they get out of the way. */
    cue(name, options = {}) { sound.play(name, tempo.rushing ? { ...options, power: (options.power ?? 0.6) * 0.3 } : options); },
    home(stiffness = 5) { operator.aim(playing, stiffness); },
    hear(heard) { listeners.add(heard); return () => { listeners.delete(heard); }; },
    tell(moment) { for (const heard of [...listeners]) heard(moment); },
  };
}

/** The rig glides to a new window frame; the pictures are composed for where it is going. */
let latest: StageFrame | null = null;
export const noteFrame = (frame: StageFrame): void => { latest = frame; };
const wantedFrame = (now: StageFrame): StageFrame => (latest && latest.width === now.width && latest.height === now.height ? latest : now);

export type { AnswerView };
