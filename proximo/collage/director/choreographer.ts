import type { Beats, CreateChoreographer, StageEvent } from "../contract";
import { LOUDNESS } from "./timing";

const over = Promise.resolve();
const both = (done: Promise<void>): Beats => ({ shown: done, done });

/** First version: every event reaches the world and the cast in the right order. The show itself comes next. */
export const createChoreographer: CreateChoreographer = (stage, world, cast) => {
  const play = (event: StageEvent): Beats => {
    switch (event.type) {
      case "cover": cast.clear(); return both(world.cover(event.chain).done);
      case "open": return both(world.open(event.round).done.then(() => cast.place(event.round)));
      case "turn": cast.clear(); return both(world.turn(event.round).done.then(() => cast.place(event.round)));
      case "throw": cast.cut(event.pick); return { shown: over, done: over };
      case "return": return both(cast.putBack(event.pick).done);
      case "land": {
        const beats = cast.land(event.guess);
        void beats.shown.then(() => {
          const loud = LOUDNESS[event.guess.zone];
          stage.rig.kick(loud);
          stage.rig.shake(loud * 0.5);
          stage.sound.play(loud > 0.6 ? "paper.slapBig" : "paper.slap", { power: loud });
          world.reach(event.guess.zone);
          world.crowd(loud > 0.8 ? "jump" : loud > 0.45 ? "lean" : "murmur", loud);
        });
        return beats;
      }
      case "hint": stage.sound.play("hint.drop"); return { shown: over, done: over };
      case "reveal": return cast.reveal(event.answer);
      case "finale": cast.clear(); return both(world.finale(event.chain, event.total, event.band).done);
      case "focus": cast.focus(event.guessId); return { shown: over, done: over };
    }
  };
  return { play, hurry: () => undefined, update: () => undefined, dispose: () => undefined };
};
