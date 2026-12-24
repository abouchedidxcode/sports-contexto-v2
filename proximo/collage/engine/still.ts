import { Group } from "three";
import type { Beats, Cast, Choreographer, Motion, World } from "../contract";

/** A motion that is already over. */
export const still = (): Motion => ({ done: Promise.resolve(), finish: () => undefined, cancel: () => undefined });
export const atOnce = (): Beats => ({ shown: Promise.resolve(), done: Promise.resolve() });

const nothing = (): void => undefined;

/** Empty parts. They stand in for a part that could not be built, and for the parts a lab leaves out, so the rest keeps running. */
export const emptyWorld = (): World => ({
  root: new Group(), update: nothing, dispose: nothing, cover: still, open: still, turn: still, finale: still,
  swish: nothing, rattle: nothing, stomp: nothing, reach: nothing, crowd: nothing, heat: nothing, floorAt: () => 0,
});
export const emptyCast = (): Cast => ({
  root: new Group(), update: nothing, dispose: nothing, cut: still, land: atOnce, putBack: still, place: nothing, clear: nothing, reveal: atOnce,
  flight: null, alert: nothing, focus: nothing, lineUp: still, count: 0,
});
export const emptyChoreographer = (): Choreographer => ({ play: atOnce, hurry: nothing, update: nothing, dispose: nothing });
