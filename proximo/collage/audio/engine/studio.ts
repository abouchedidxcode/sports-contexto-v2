import type { CueOptions, MusicState } from "../../contract";
import { createBand, type Heard } from "../music/band";
import { createConductor, type Conductor } from "../music/conductor";
import { createDust } from "../music/dust";
import { FIGURES, playFigure, type Figure } from "../music/figures";
import type { Shelf } from "../shelf/shelf";
import type { Dice } from "./chance";
import { createDesk, type Desk } from "./desk";
import { createFoley } from "./foley";
import { createHall } from "./hall";
import { createPressing } from "./pressing";
import type { CueName } from "./recipes";
import { createVoices } from "./voices";

/** Everything that makes sound, on any audio context. The game runs it live, the lab runs the very same code faster than real time. */
export interface Studio {
  play(cue: CueName, options?: CueOptions): void;
  music(state: MusicState, round?: number): void;
  tension(level: number): void;
  /** Plans the next notes. Call it at least five times a second. */
  tick(): void;
  readonly desk: Desk;
  readonly conductor: Conductor;
  dispose(): void;
}

const VOICES = { foley: 30, music: 34 } as const;
const isFigure = (cue: string): cue is Figure => (FIGURES as readonly string[]).includes(cue);
/** These are the points going in, whatever way they do it. */
const scores = (cue: CueName): boolean => cue === "ball.slam" || cue.startsWith("finish.");

export function createStudio(context: BaseAudioContext, shelf: Shelf, roll: Dice, heard?: Heard): Studio {
  const desk = createDesk(context);
  const [foleyVoices, musicVoices, rewardVoices] = [createVoices(context, VOICES.foley), createVoices(context, VOICES.music), createVoices(context, VOICES.foley)];
  const foley = createFoley(shelf, foleyVoices, desk, roll);
  const hall = createHall(context, shelf, desk);
  const pressing = createPressing(context, desk.into("music"));
  const dust = createDust(context, shelf, desk.into("music"));
  const conductor = createConductor(context, desk, musicVoices, createBand(shelf, musicVoices, pressing, roll, heard), dust, roll);
  /** Rewards are played by the same band off the same record, but on the channel of the interface: never ducked, never cut by a change of music. */
  const single = createPressing(context, desk.into("ui"), 8);
  const soloists = createBand(shelf, rewardVoices, single, roll);

  return {
    desk, conductor,
    play(cue, options = {}) {
      const at = context.currentTime + Math.max(0, options.delay ?? 0);
      if (isFigure(cue)) { playFigure(soloists, cue, conductor.harmony(at), at, options.power ?? 0.75); return; }
      if (!foley.play(cue, at, options)) return;
      if (scores(cue)) conductor.land(at);
      else if (cue === "paper.slapBig" || cue === "stamp") conductor.pageDown(at);
      else if (cue === "clock.tick") conductor.second(at);
    },
    music: (state, round) => conductor.go(state, round),
    tension(level) { hall.tension(level); conductor.tension(level); },
    tick: () => conductor.tick(),
    dispose() {
      for (const voices of [foleyVoices, musicVoices, rewardVoices]) voices.dispose();
      hall.dispose();
      dust.dispose();
      pressing.dispose();
      single.dispose();
      desk.dispose();
    },
  };
}
