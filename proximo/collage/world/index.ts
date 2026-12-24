import { Group } from "three";
import type { CreateWorld } from "../contract";
import { still } from "../engine/still";

/** Placeholder until the world stream lands. */
export const createWorld: CreateWorld = () => ({
  root: new Group(), update: () => undefined, dispose: () => undefined,
  cover: still, open: still, turn: still, finale: still,
  swish: () => undefined, rattle: () => undefined, stomp: () => undefined, reach: () => undefined, crowd: () => undefined, heat: () => undefined,
  floorAt: () => 0,
});
