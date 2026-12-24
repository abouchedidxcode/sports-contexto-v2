import type { Beats } from "../contract";
import { createTake, type Take } from "./take";

/** Real seconds in which a tap cannot hurry a sequence of this name: the big moment has to be seen to have happened at all. */
const MUST_BE_SEEN: Readonly<Record<string, number>> = { reveal: 0.6 };

interface Hooks {
  /** Settles when no guess is in the air any more. Pages and solves wait for that, in fast-forward. */
  landed(): Promise<void>;
  flying(): boolean;
  rush(needed: () => boolean): void;
  report(problem: unknown, where: string): void;
}

/**
 * Who may be on the stage at the same time. Pages and solves need the whole stage, so they run one after the other: a new one makes the
 * running one hurry to its end, it never cuts it off. Guesses and hints run side by side with everything, but they need an open court.
 */
export interface Lanes {
  /** A sequence that needs the stage for itself. */
  scene(name: string, script: (take: Take) => Promise<void>, opensCourt?: boolean): Beats;
  /** A sequence that runs beside others. */
  aside(name: string, script: (take: Take) => Promise<void>): Beats;
  /**
   * True once the court is open. False when there will be no court. A guess hurries the page that is opening it, because somebody has already typed
   * a name. A clue that belongs to the new round is `patient` and lets the page open in peace.
   */
  court(patient?: boolean): Promise<boolean>;
  hurry(): void;
  /** The name of the scene that is running, or null. */
  readonly running: string | null;
  update(real: number): void;
  dispose(): void;
}

export function createLanes(hooks: Hooks): Lanes {
  const takes = new Set<Take>();
  const gate: { pass(open: boolean): void; patient: boolean }[] = [];
  let lane: Promise<void> = Promise.resolve();
  let running: Take | null = null;
  let [waiting, opening, age] = [0, 0, 0];
  let [open, hurried, gone] = [false, false, false];

  const busy = (): boolean => running !== null || waiting > 0 || hooks.flying();
  const needed = (): boolean => {
    if (!busy()) hurried = false;
    return !gone && (waiting > 0 || (opening > 0 && gate.some(({ patient }) => !patient)) || hurried);
  };
  const letThrough = (): void => { for (const { pass } of gate.splice(0)) pass(open); };

  /** `after` runs before anybody hears that it is over, so whoever answers at once finds the court as it is now. */
  const perform = async (take: Take, script: (take: Take) => Promise<void>, after?: () => void): Promise<void> => {
    try { if (!gone) await script(take); } catch (problem) { hooks.report(problem, `the ${take.name}`); }
    after?.();
    take.end();
    takes.delete(take);
  };

  return {
    get running() { return running?.name ?? null; },
    scene(name, script, opensCourt = false) {
      const take = createTake(name);
      takes.add(take);
      waiting += 1;
      if (opensCourt) opening += 1;
      if (running || waiting > 1 || hooks.flying()) hooks.rush(needed);
      lane = lane.then(async () => {
        await hooks.landed();
        waiting -= 1;
        age = 0;
        running = take;
        if (name !== "reveal") open = false;
        if (opening === 0) letThrough();
        await perform(take, script, () => {
          running = null;
          if (!opensCourt) return;
          opening -= 1;
          open = opening === 0;
          if (open) letThrough();
        });
      });
      return take;
    },
    aside(name, script) {
      const take = createTake(name);
      takes.add(take);
      void perform(take, script);
      return take;
    },
    court(patient = false) {
      if (open || opening === 0) return Promise.resolve(open);
      return new Promise((pass) => { gate.push({ pass, patient }); if (!patient) hooks.rush(needed); });
    },
    hurry() {
      if (!busy() || (running && age < (MUST_BE_SEEN[running.name] ?? 0))) return;
      hurried = true;
      hooks.rush(needed);
    },
    update(real) { age += real; },
    dispose() {
      gone = true;
      open = false;
      for (const take of takes) take.end();
      takes.clear();
      letThrough();
    },
  };
}
