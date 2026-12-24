import type { Vector3 } from "three";

/** An exact frame on which something touched, tore or let go, told by the part that made it happen. */
export interface Moment {
  moment: string;
  at: Vector3;
  power: number;
  id?: string | null;
}
type Heard = (moment: Moment) => void;

/** Parts that tell their moments have a `listen`. A part without one is simply quiet, and the director falls back on its promises. */
export function listenTo(part: object, heard: Heard): () => void {
  const listen: unknown = (part as { listen?: unknown }).listen;
  if (typeof listen !== "function") return () => undefined;
  const stop: unknown = (listen as (hear: Heard) => unknown).call(part, heard);
  return typeof stop === "function" ? (stop as () => void) : () => undefined;
}
