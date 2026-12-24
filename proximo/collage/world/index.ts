import { Vector3 } from "three";
import type { StageContext } from "../contract";
import { restShot } from "../director/shots";
import { createBook } from "./book/book";
import { shadeOf } from "./print/shade";
import type { BookWorld } from "./types";

export type { BookState, BookWorld, WorldBeat, WorldMoment } from "./types";

/** The magazine, its seven courts, the arenas, and the hoop and the people standing in them. */
export function createWorld(stage: StageContext): BookWorld {
  const shade = shadeOf(stage);
  const book = createBook(stage, shade);
  /* In front of the hoop, where the light falls and nothing stands in the way. */
  const lineUpAt = new Vector3(0, 0, 3.4);
  return {
    root: book.root,
    lineUpAt,
    cover: (chain) => book.cover(chain),
    open: (round) => book.unfold(round.index),
    turn: (round) => book.turn(round.index),
    finale: (chain) => book.finale(chain),
    click: () => book.click(),
    prepare: (round) => book.prepare(round),
    swish: (power) => book.open.hoop.swish(power),
    rattle: (power) => book.open.hoop.rattle(power),
    stomp: (at, power) => book.open.court.stomp(at, power),
    reach: (zone) => book.open.court.reach(zone),
    crowd: (mood, power) => book.open.mood(mood, power),
    heat: (level) => book.open.heat(level),
    floorAt: (x, z) => book.open.court.floorAt(x, z),
    listen: (heard) => book.listen(heard),
    carry: (x, z, into) => book.carry(x, z, into),
    shotFor(state) {
      if (state === "cover") return book.front.shot();
      return restShot(stage.rig.frame);
    },
    update: (clock) => book.update(clock),
    dispose() { book.dispose(); shade.dispose(); },
    restore() { shade.restore(); book.restore(); },
  };
}
