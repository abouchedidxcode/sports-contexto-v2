import type { Raycaster, Vector3 } from "three";
import type { Zone } from "@/lib/shared/types";
import type { Motion, StageClock, StageContext, StagePart } from "./engine";
import type { AnswerView, Beats, GuessView, HintResult, PickView, RoundView, StageEvent } from "./views";

/** quiet: sitting. murmur: shuffling. lean: forward, watching. jump: on their feet. */
export type CrowdMood = "quiet" | "murmur" | "lean" | "jump";

/** The magazine, the court, the arena, the hoop and the crowd. */
export interface World extends StagePart {
  /** Lay the closed magazine on the desk. */
  cover(chain: readonly AnswerView[]): Motion;
  /** Swing the cover open and pop up the spread for this round. The court is playable when it is done. */
  open(round: RoundView): Motion;
  /** Turn the page to the next spread. */
  turn(round: RoundView): Motion;
  /** Close the book onto the player's own issue. */
  finale(chain: readonly AnswerView[], total: number, band: string): Motion;
  /** Ball through the net, 0 to 1. */
  swish(power: number): void;
  /** Something hit the board or the rim. */
  rattle(power: number): void;
  /** A cut-out slapped down here: dent, dust shadow, wobble in the paper. */
  stomp(at: Vector3, power: number): void;
  /** The closest band reached so far. Bands up to it wake up. */
  reach(zone: Zone): void;
  crowd(mood: CrowdMood, power?: number): void;
  /** Shot clock pressure, 0 to 1. */
  heat(level: number): void;
  /** Floor height at a point, so feet always touch paper. */
  floorAt(x: number, z: number): number;
  /** Somebody touched the paper here: a small dent, a lifted corner, people nearby look up. A toy, it changes nothing in the game. */
  poke?(at: Vector3): void;
}

/** Everyone made of paper: the guesses, the mystery player, the line-up. */
export interface Cast extends StagePart {
  /** Start cutting this player out near the bottom of the window. Works before the rank is known. */
  cut(pick: PickView): Motion;
  /** Throw the cut-out to its place. `shown` is the slap, `done` is when it has settled. */
  land(guess: GuessView): Beats;
  /** Take back a cut-out whose request did not go through. */
  putBack(pick: PickView): Motion;
  /** Put figures in place without a show, for saved games and page turns. */
  place(round: RoundView): void;
  /** Clear the court. */
  clear(): void;
  /** Uncover the mystery player. `shown` is when the face can be recognised. */
  reveal(answer: AnswerView): Beats;
  /** Where the newest cut-out is heading, so the camera can follow. Null when nothing is in the air. */
  readonly flight: { from: Vector3; to: Vector3; share: number; zone: Zone } | null;
  /** The mystery player notices typing and near misses, 0 to 1. */
  alert(level: number): void;
  focus(guessId: string | null): void;
  /**
   * A hint was pinned up: put on the mystery player what this hint says and nothing else. Position and years: shorts, socks and shoes of the
   * period. Career path: a jersey patched from the teams' colours. Initials: taped to the chest. The signature fact changes nothing.
   */
  dress?(hint: HintResult): Motion;
  /** Stand these players shoulder to shoulder at a point (the end of the chain). */
  lineUp(chain: readonly AnswerView[], at: Vector3): Motion;
  readonly count: number;
  /**
   * Somebody touched the picture along this ray. Whoever is hit wobbles on their pin and answers with a small gesture. Gives the guess id,
   * "mystery" for the mystery player (same few gestures for everybody, nothing that depends on the answer) or null for nobody.
   */
  poke?(ray: Raycaster): string | null;
}

/** Turns game events into a show with the world, the cast, the camera and the sound. */
export interface Choreographer {
  play(event: StageEvent): Beats;
  hurry(): void;
  update(clock: StageClock): void;
  dispose(): void;
}

export type CreateWorld = (stage: StageContext) => World;
export type CreateCast = (stage: StageContext, world: World) => Cast;
export type CreateChoreographer = (stage: StageContext, world: World, cast: Cast) => Choreographer;
