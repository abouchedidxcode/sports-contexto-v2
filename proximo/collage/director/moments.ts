import type { Vector3 } from "three";
import type { Motions } from "../contract";

/** An exact frame on which something touched, tore or let go, told by the part that made it happen. */
export interface Moment {
  moment: string;
  at: Vector3;
  power: number;
  id?: string | null;
}
export type Heard = (moment: Moment) => void;

/** Parts that tell their moments have a `listen`. A part without one is simply quiet, and the director falls back on its promises. */
export function listenTo(part: object, heard: Heard): () => void {
  const listen: unknown = (part as { listen?: unknown }).listen;
  if (typeof listen !== "function") return () => undefined;
  const stop: unknown = (listen as (hear: Heard) => unknown).call(part, heard);
  return typeof stop === "function" ? (stop as () => void) : () => undefined;
}

/** Follows the moments of one sequence from its start, so a script can wait for a contact without caring whether it has already happened. */
export interface Trail {
  /** The first moment with one of these names. Null when it did not come within `limit` seconds of stage time, or never can any more. */
  reached(names: string | readonly string[], limit: number): Promise<Moment | null>;
  /** The sequence is over: whoever still waits gets null. */
  close(): void;
}

export function createTrail(hear: (heard: Heard) => () => void, motions: Motions, alive: <Value>(work: Promise<Value>) => Promise<Value>): Trail {
  const seen: Moment[] = [];
  const waiting = new Set<(moment: Moment | null) => void>();
  let closed = false;
  const stop = hear((moment) => {
    /* The vector belongs to the part that sent it and may be reused, so the trail keeps its own. */
    const kept = { ...moment, at: moment.at.clone() };
    seen.push(kept);
    for (const tell of [...waiting]) tell(kept);
  });
  return {
    reached(names, limit) {
      const fits = (moment: Moment): boolean => (typeof names === "string" ? moment.moment === names : names.includes(moment.moment));
      const known = seen.find(fits);
      if (known || closed) return Promise.resolve(known ?? null);
      return alive(new Promise<Moment | null>((resolve) => {
        const timer = motions.wait(limit, "limit");
        const tell = (moment: Moment | null): void => {
          if (moment && !fits(moment)) return;
          waiting.delete(tell);
          timer.cancel();
          resolve(moment);
        };
        waiting.add(tell);
        void timer.done.then(() => { if (waiting.has(tell)) tell(null); });
      }));
    },
    close() { closed = true; stop(); for (const tell of [...waiting]) tell(null); },
  };
}
