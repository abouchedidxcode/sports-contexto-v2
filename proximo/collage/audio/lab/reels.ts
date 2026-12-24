import type { Moment } from "./offline";
import { createScript, LANDINGS } from "./script";

export interface Reel { seconds: number; moments: readonly Moment[] }

/** One round as a player hears it, from the closed magazine to the next page. */
function round(): Reel {
  const script = createScript();
  const { cue, music, tension } = script;
  music(0.05, "cover");
  cue(6.0, "ui.tap");
  music(6.05, "think");
  script.opens(6.1);
  script.guess(11.0, LANDINGS.far, 4);
  script.guess(15.2, LANDINGS.midrange, 5);
  tension(17.6, 0.25);
  const hot = script.guess(19.4, LANDINGS.rim, 5);
  music(hot + 0.05, "close");
  tension(hot + 0.4, 0.55);
  music(25.2, "hot");
  tension(25.4, 0.95);
  script.countdown(25.2, 4);
  cue(28.35, "ui.key", { power: 0.5 });
  cue(28.5, "ui.key", { power: 0.5 });
  cue(28.66, "ui.key", { power: 0.5 });
  cue(28.95, "ui.pick");
  cue(29.0, "paper.snip", { power: 0.4 });
  music(29.3, "reveal");
  const points = script.solve(29.3, "ball.slam", 9, 0.3);
  tension(points + 2, 0);
  const counting = points + 2.2;
  music(counting, "between");
  for (let i = 0; i < 14; i++) cue(counting + 0.2 + i * 0.055, "count.tick", { power: 0.4 + i * 0.04 });
  cue(counting + 1.0, "count.end", { power: 0.8 });
  const page = counting + 4.6;
  cue(page, "ui.tap");
  music(page + 0.03, "think");
  script.turns(page + 0.05);
  return { seconds: page + 6.4, moments: script.moments };
}

/** Nothing but the band: the cover, then a quiet round, then the same round when it gets close, then the finale. */
function band(): Reel {
  const { music, moments, tension } = createScript();
  music(0.05, "cover");
  music(11.2, "think");
  music(23.4, "close");
  tension(23.4, 0);
  music(34.4, "finale");
  return { seconds: 47, moments };
}

export const REELS: Readonly<Record<string, () => Reel>> = { "sample-round": round, music: band };
