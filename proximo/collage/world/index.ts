import { Group } from "three";
import type { CreateWorld } from "../contract";
import { paletteFor } from "../contract";
import { still } from "../engine/still";
import { Leaf } from "./book/leaf";
import { createCourt } from "./court/court";
import { shadeOf } from "./print/shade";

export const createWorld: CreateWorld = (stage) => {
  const root = new Group();
  root.name = "world";
  const shade = shadeOf(stage);
  const page = new Leaf();
  const court = createCourt(shade);
  court.bind(page);
  root.add(court.mesh);
  const show = (round: number): void => { court.dress(paletteFor(round), round); };
  show(1);
  return {
    root,
    cover: still,
    open: (round) => { show(round.index); return still(); },
    turn: (round) => { show(round.index); return still(); },
    finale: still,
    swish: () => undefined, rattle: () => undefined,
    stomp: (at, power) => court.stomp(at, power),
    reach: (zone) => court.reach(zone),
    crowd: () => undefined,
    heat: (level) => court.heat(level),
    floorAt: (x, z) => court.floorAt(x, z),
    update: (clock) => court.update(clock),
    dispose: () => { court.dispose(); shade.dispose(); },
    restore: () => shade.restore(),
  };
};
