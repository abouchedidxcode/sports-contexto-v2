import { CUES } from "../../contract/cues";
import { EXTRAS, type CueName } from "../engine/recipes";
import type { Moment } from "./offline";
import { createScript, LANDINGS } from "./script";

export interface Reel { seconds: number; moments: readonly Moment[] }

/** One round as a player hears it, from the closed magazine to the next page. */
function round(): Reel {
  const script = createScript();
  const { cue, music, tension } = script;
  music(0.05, "cover");
  cue(5.55, "ui.tap");
  music(5.6, "think");
  script.opens(5.65);
  script.guess(9.6, LANDINGS.far, 4);
  script.guess(13.2, LANDINGS.midrange, 5);
  tension(15.4, 0.25);
  const hot = script.guess(16.6, LANDINGS.rim, 5);
  music(hot + 0.05, "close");
  tension(hot + 0.4, 0.55);
  music(21.8, "hot");
  tension(22, 0.95);
  script.countdown(21.8, 4);
  cue(24.95, "ui.key", { power: 0.5 });
  cue(25.1, "ui.key", { power: 0.5 });
  cue(25.26, "ui.key", { power: 0.5 });
  cue(25.55, "ui.pick");
  cue(25.6, "paper.snip", { power: 0.4 });
  music(25.9, "reveal");
  tension(25.9, 0.2);
  const points = script.solve(25.9, "ball.slam", 9, 0.3);
  tension(points + 2, 0);
  const counting = points + 2.2;
  music(counting, "between");
  for (let i = 0; i < 14; i++) cue(counting + 0.2 + i * 0.055, "count.tick", { power: 0.4 + i * 0.04 });
  cue(counting + 1.0, "count.end", { power: 0.8 });
  const page = counting + 3.6;
  cue(page, "ui.tap");
  music(page + 0.03, "think");
  script.turns(page + 0.05);
  return { seconds: page + 7.2, moments: script.moments };
}

/** Nothing but the band: the cover, the first page and how it calms down, the same page when it gets close, then the finale. */
function band(): Reel {
  const { music, moments } = createScript();
  music(0.05, "cover");
  music(11.0, "think");
  music(30.4, "close");
  music(38.4, "finale");
  return { seconds: 48, moments };
}

/** Every cue on its own in a quiet hall, twice: as hard as it goes, then softly. */
function every(names: readonly CueName[]): Reel {
  const { cue, moments } = createScript();
  names.forEach((name, i) => {
    cue(0.5 + i * 5, name, { power: 1, seed: 0.13 });
    cue(3.5 + i * 5, name, { power: 0.3, seed: 0.57 });
  });
  return { seconds: names.length * 5 + 1, moments };
}

export const REELS: Readonly<Record<string, () => Reel>> = { "sample-round": round, music: band, cues: () => every(CUES), finishes: () => every(EXTRAS) };
