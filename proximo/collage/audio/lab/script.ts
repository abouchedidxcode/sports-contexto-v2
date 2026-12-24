import type { CueOptions, MusicState } from "../../contract";
import type { CueName } from "../engine/recipes";
import type { Moment } from "./offline";

/** Writes a reel the way the game would play it: the same cues, powers and distances as the director, the cast and the interface use. */
export interface Script {
  readonly moments: Moment[];
  cue(at: number, cue: CueName, options?: CueOptions): void;
  music(at: number, state: MusicState): void;
  tension(at: number, level: number): void;
  /** The cover swings open or a page turns, with every contact of the paper. */
  opens(at: number): void;
  turns(at: number): void;
  /** Typing a name, picking it, cutting it out, the throw and the slap. Returns the time of the slap. */
  guess(at: number, landing: Landing, letters?: number): number;
  /** The last seconds of the shot clock: ticks and a clapping hall. */
  countdown(from: number, seconds: number): void;
  /** Mystery player hit, ripped open, and off to the rim. Returns the time of the points. */
  solve(at: number, finish: CueName, letters?: number, size?: number): number;
}

export interface Landing { loud: number; land: "land.far" | "land.mid" | "land.close"; crowd?: readonly [CueName, number]; best: boolean; pan: number; flight: number }
export const LANDINGS = {
  far: { loud: 0.14, land: "land.far", best: true, pan: 0.5, flight: 0.48 },
  three: { loud: 0.32, land: "land.mid", best: true, pan: -0.45, flight: 0.44 },
  midrange: { loud: 0.46, land: "land.mid", crowd: ["crowd.murmur", 0.5], best: true, pan: 0.35, flight: 0.46 },
  paint: { loud: 0.7, land: "land.close", crowd: ["crowd.ooh", 1], best: true, pan: -0.25, flight: 0.5 },
  rim: { loud: 0.94, land: "land.close", crowd: ["crowd.cheer", 0.9], best: true, pan: 0.15, flight: 0.52 },
} as const satisfies Record<string, Landing>;

export function createScript(): Script {
  const moments: Moment[] = [];
  const cue: Script["cue"] = (at, name, options = {}) => {
    const { power, pan } = options;
    const said = [name, power === undefined ? "" : `power ${power.toFixed(2)}`, pan ? `pan ${pan.toFixed(2)}` : ""].filter(Boolean).join(", ");
    moments.push({ at, what: said, run: (studio) => studio.play(name, options) });
  };
  const script: Script = {
    moments, cue,
    music(at, state) { moments.push({ at, what: `music: ${state}`, run: (studio) => studio.music(state) }); },
    tension(at, level) { moments.push({ at, what: `tension ${level.toFixed(2)}`, run: (studio) => studio.tension(level) }); },
    opens(at) {
      cue(at + 0.002, "paper.rustle", { power: 0.38, pan: 0.5 });
      cue(at + 0.15, "paper.page", { power: 0.77 });
      cue(at + 0.8, "paper.unfold", { power: 0.64, pan: 0.7 });
      cue(at + 0.95, "paper.slapBig", { power: 0.8 });
      cue(at + 1.18, "paper.flutter", { power: 0.34 });
      cue(at + 1.25, "ball.board", { power: 0.6 });
      cue(at + 1.5, "ball.swish", { power: 0.26 });
    },
    turns(at) {
      cue(at + 0.002, "paper.rustle", { power: 0.38, pan: 0.5 });
      cue(at + 0.25, "paper.page", { power: 0.81 });
      cue(at + 1.05, "paper.slapBig", { power: 0.8 });
      cue(at + 1.16, "paper.flutter", { power: 0.34 });
      cue(at + 1.25, "ball.board", { power: 0.6 });
      cue(at + 1.45, "ball.swish", { power: 0.26 });
      cue(at + 1.6, "tape.stick", { power: 0.56 });
    },
    guess(at, { loud, land, crowd, best, pan, flight }, letters = 5) {
      let now = at;
      for (let i = 0; i < letters; i++) { cue(now, "ui.key", { power: 0.5, pan: (i % 5) * 0.08 - 0.16 }); now += 0.12 + ((i * 37) % 11) * 0.009; }
      now += 0.28;
      cue(now, "ui.pick");
      cue(now + 0.03, "paper.page", { power: 0.42 });
      cue(now + 0.1, "paper.snip", { power: 0.4, pan: 0.05 });
      cue(now + 0.3, "paper.snip", { power: 0.4, pan: -0.05 });
      cue(now + 0.42, "paper.flutter", { power: 0.3 });
      const thrown = now + 0.5;
      cue(thrown, "paper.whoosh", { power: 0.5 * (0.6 + loud * 0.4), pan: pan * 0.4 });
      const slap = thrown + flight;
      cue(slap, loud > 0.6 ? "paper.slapBig" : "paper.slap", { power: 0.45 + loud * 0.55, pan });
      cue(slap, land, { power: loud, pan });
      if (crowd) cue(slap, crowd[0], { power: crowd[1] });
      if (best) cue(slap, "best", { power: 0.35 + loud * 0.65 });
      cue(slap + 0.25, "marker.short", { power: 0.3 * (0.7 + loud * 0.3), pan });
      cue(slap + 0.25, "tape.stick", { power: 0.42 * (0.7 + loud * 0.3), pan });
      return slap;
    },
    countdown(from, seconds) {
      for (let i = 0; i < seconds * 2; i++) {
        const urgency = i / 10;
        cue(from + i / 2, "crowd.clap", { power: 0.35 + urgency * 0.5 });
        if (i % 2 === 0) cue(from + i / 2 + 0.004, "clock.tick", { power: 0.5 + urgency * 0.5 });
      }
    },
    solve(at, finish, letters = 9, size = 0) {
      cue(at, "crowd.murmur", { power: 0.8 });
      cue(at + 0.02, "paper.whoosh", { power: 0.5 });
      const hit = at + 0.42;
      cue(hit, "paper.slapBig", { power: 1 });
      cue(hit + 0.01, "crowd.ooh", { power: 0.7 + size * 0.3 });
      cue(hit + 0.42, "paper.rip", { power: 1 });
      const shown = hit + 1.27;
      cue(shown, "crowd.cheer", { power: 0.75 + size * 0.25 });
      cue(shown + 0.3, "shoe.squeak", { power: 0.4 });
      const off = shown + 0.75;
      cue(off, "paper.whoosh", { power: 0.55 });
      cue(off, "crowd.ooh", { power: 0.5 });
      const points = off + 0.62;
      cue(points, finish, { power: 1 });
      cue(points, "crowd.roar", { power: 0.8 + size * 0.2 });
      cue(points + 0.01, "confetti", { power: 0.6 + size * 0.4 });
      for (let i = 0; i < letters; i++) cue(points + 0.3 + i * 0.065, "stamp", { power: 0.5 + i * 0.05, seed: i / 10 });
      cue(points + 0.55, "paper.whoosh", { power: 0.3 });
      cue(points + 0.72, "paper.slap", { power: 0.8 });
      cue(points + 0.72, "shoe.squeak", { power: 0.35 });
      return points;
    },
  };
  return script;
}
