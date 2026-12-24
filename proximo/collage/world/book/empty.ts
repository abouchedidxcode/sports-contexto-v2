import { Group } from "three";
import type { Crowd, Hoop } from "../../contract";
import type { Arena } from "../arena";

const nothing = (): void => undefined;

/** Empty parts that answer when a real one could not be built, so the book still opens. */
export const emptyHoop = (): Hoop => ({ root: new Group(), update: nothing, dispose: nothing, dress: nothing, rise: nothing, swish: nothing, rattle: nothing, pull: nothing });
export const emptyCrowd = (): Crowd => ({ root: new Group(), update: nothing, dispose: nothing, dress: nothing, rise: nothing, mood: nothing, heat: nothing });
export const emptyArena = (): Arena => ({ root: new Group(), update: nothing, dispose: nothing, dress: nothing, ready: true, hurry: nothing, bind: nothing, rise: nothing, heat: nothing });
