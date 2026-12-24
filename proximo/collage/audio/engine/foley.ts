import type { CueOptions } from "../../contract";
import { isSound, type Shelf, type SoundName } from "../shelf/shelf";
import { createBag, type Bag, type Dice } from "./chance";
import { gainOf, type Desk } from "./desk";
import { RECIPES, type CueName, type Layer, type Recipe } from "./recipes";
import type { Voice, Voices } from "./voices";

export interface Foley {
  /** Returns false when there is no recipe, or when the same thing has just been said. */
  play(cue: CueName, at: number, options: CueOptions): boolean;
}

/** Twenty things at once are a mess. From the third on, everything ordinary that starts within this window gets a little quieter. */
const CROWDED = { window: 0.09, free: 2, each: 1.6, most: 7 } as const;

/** Seconds in which the hall lets go of what it was shouting when something new happens. */
const BREATH = 0.5;

/** Everything that is a real thing making a noise: one take of the baked sound, never quite the same as the last time. */
export function createFoley(shelf: Shelf, voices: Voices, desk: Desk, roll: Dice): Foley {
  const bags = new Map<SoundName, Bag>();
  const last = new Map<CueName, number>();
  const recent: number[] = [];
  let choir: Voice[] = [];

  const crowding = (at: number): number => {
    while (recent.length && (recent[0] as number) < at - CROWDED.window) recent.shift();
    recent.push(at);
    return Math.min(CROWDED.most, Math.max(0, recent.length - 1 - CROWDED.free) * CROWDED.each);
  };

  const layer = (recipe: Recipe, { sound, loud, after = 0, rate = 1, from = 0, top, rise = 0 }: Layer, at: number, power: number, down: number, { pan = 0, seed }: CueOptions): Voice | null => {
    const share = from > 0 ? (power - from) / (1 - from) : power;
    if (share < 0 || !isSound(sound)) return null;
    const takes = shelf.takes(sound);
    if (takes.length === 0) return null;
    const bag = bags.get(sound) ?? createBag(roll);
    bags.set(sound, bag);
    const take = takes[seed === undefined ? bag.next(takes.length) : Math.floor(seed * 997) % takes.length];
    if (!take) return null;
    const stray = seed === undefined ? roll() * 2 - 1 : ((seed * 7919) % 2) - 1;
    const decibels = loud - recipe.range * (1 - share) - down - take.loud + stray * 1.2;
    /* A soft touch has less top. Real things do that, and it keeps small sounds behind big ones. */
    const bright = Math.min(top ?? 20_000, 3_200 * 7 ** Math.min(1, share * 1.25));
    return voices.play({ take, to: desk.into(recipe.bus), at: at + after, gain: gainOf(decibels), rate: rate * (1 + stray * recipe.stray), pan, rise, top: bright, rank: recipe.rank });
  };

  return {
    play(cue, at, options) {
      const recipe = RECIPES[cue];
      if (!recipe) return false;
      const before = last.get(cue);
      if (before !== undefined && Math.abs(at - before) < recipe.gap) return false;
      last.set(cue, at);
      const power = Math.max(0, Math.min(1, options.power ?? 0.75));
      const down = recipe.rank >= 3 ? 0 : crowding(at);
      const said = recipe.layers.map((one) => layer(recipe, one, at, power, down, options)).filter((voice): voice is Voice => voice !== null);
      if (recipe.choir) {
        for (const voice of choir) voice.stop(at + 0.03, BREATH);
        choir = said;
      }
      const { duck } = recipe;
      if (duck) {
        const depth = 0.35 + power * 0.65;
        desk.duck("music", { depth: duck.music * depth, at, hold: duck.hold, back: duck.back });
        if (duck.crowd) desk.duck("crowd", { depth: duck.crowd * depth, at, hold: duck.hold, back: duck.back });
      }
      return true;
    },
  };
}
