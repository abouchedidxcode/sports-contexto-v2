import { Vector3 } from "three";
import type { Zone } from "@/lib/shared/types";
import { MYSTERY_Z, rankDistance, type StageFrame } from "../../contract";
import { courtShot } from "../../director/shots";
import { NEARNESS } from "../../director/timing";
import { lensFor } from "./lens";
import { hoopBox, mysteryOutline } from "./outlines";
import { arrange, type Seat, type Seated, type Sitter } from "./plan";
import type { Room } from "./rules";
import type { Build } from "./silhouette";
import { clippings } from "./wall";

/** Everything about the window and the round that decides what can be seen of the court. */
export interface Court {
  frame: StageFrame;
  /** Clues that hang on the wall. */
  clues: ReadonlySet<number>;
  /** Reduced motion keeps one picture for the whole round. */
  calm: boolean;
  /** How many of the closest stay on their feet, next to the newest one. */
  places: number;
  mystery: Build;
}

/** How often a place is looked at again in the picture it leads to. */
const LOOKS = 3;
const rough = ({ rank, zone }: Sitter): Vector3 => new Vector3(0, 0, MYSTERY_Z + rankDistance(rank, zone));
const same = (one: Seat, other: Seat): boolean => one.x === other.x && one.z === other.z;

/**
 * Who has which place. The camera backs off for people far away and comes closer for good guesses, so a place is chosen in the very picture the
 * director will show once somebody stands there (`playing` in director/show.ts, from the spots the slaps told).
 */
export class Chart {
  #seated: readonly Seated[] = [];
  readonly #spots = new Map<string, Vector3>();

  get seated(): readonly Seated[] { return this.#seated; }
  get(id: string): Seated | undefined { return this.#seated.find((one) => one.id === id); }

  room({ frame, clues, calm, mystery }: Court): Room {
    const newest = this.#seated.reduce<Seated | null>((last, one) => (last && last.order > one.order ? last : one), null);
    return this.#roomFor(frame, clues, calm, mystery, newest?.id ?? null, this.#seated);
  }

  #roomFor(frame: StageFrame, clues: ReadonlySet<number>, calm: boolean, mystery: Build, newest: string | null, sitters: readonly Sitter[]): Room {
    const company = [...this.#spots.values()];
    const front = company.reduce((far, { z }) => Math.max(far, z), 0);
    const best = sitters.reduce<Sitter | null>((closest, one) => (closest && closest.rank < one.rank ? closest : one), null);
    const nearness = best && !calm ? NEARNESS[best.zone as Zone] : 0;
    const shot = courtShot({ ...frame, keyboard: false }, { guess: newest ? this.#spots.get(newest) ?? null : null, focus: null, company, front, nearness, heat: 0 });
    const lens = lensFor(shot, frame);
    return { lens, mystery: mysteryOutline(lens, mystery), hoop: hoopBox(lens), clippings: clippings(frame, clues) };
  }

  /** Somebody new comes in, and everybody makes room. */
  welcome({ frame, clues, calm, places, mystery }: Court, newcomer: Sitter): Seated {
    const others = this.#seated.filter((one) => one.id !== newcomer.id);
    const sitters: Sitter[] = [...others, newcomer];
    const before = new Map(others.map((one) => [one.id, one]));
    this.#spots.set(newcomer.id, rough(newcomer));
    for (let i = 0; i < LOOKS; i++) {
      this.#seated = arrange(this.#roomFor(frame, clues, calm, mystery, newcomer.id, sitters), sitters, before, places);
      const mine = this.get(newcomer.id) as Seated;
      const settled = before.get(newcomer.id);
      if (settled && same(settled.seat, mine.seat)) break;
      before.set(newcomer.id, mine);
      this.#spots.set(newcomer.id, new Vector3(mine.seat.x, 0, mine.seat.z));
    }
    return this.get(newcomer.id) as Seated;
  }

  /** A saved round at once. The director knows only the distances then. */
  fill({ frame, clues, calm, places, mystery }: Court, sitters: readonly Sitter[]): readonly Seated[] {
    this.clear();
    for (const sitter of sitters) this.#spots.set(sitter.id, rough(sitter));
    const newest = sitters.reduce<Sitter | null>((last, one) => (last && last.order > one.order ? last : one), null);
    this.#seated = arrange(this.#roomFor(frame, clues, calm, mystery, newest?.id ?? null, sitters), sitters, new Map(), places);
    return this.#seated;
  }

  /** The window or the wall changed: whoever is covered now moves. */
  again(court: Court): readonly Seated[] {
    if (this.#seated.length) this.#seated = arrange(this.room(court), this.#seated, new Map(this.#seated.map((one) => [one.id, one])), court.places);
    return this.#seated;
  }

  clear(): void { this.#seated = []; this.#spots.clear(); }
}
