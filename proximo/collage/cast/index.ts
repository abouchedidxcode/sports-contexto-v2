import { Group } from "three";
import type { CreateCast } from "../contract";
import { atOnce, still } from "../engine/still";

/** Placeholder until the cast stream lands. */
export const createCast: CreateCast = () => ({
  root: new Group(), update: () => undefined, dispose: () => undefined,
  cut: still, land: atOnce, putBack: still, place: () => undefined, clear: () => undefined, reveal: atOnce, flight: null, alert: () => undefined, focus: () => undefined, lineUp: still, count: 0,
});
