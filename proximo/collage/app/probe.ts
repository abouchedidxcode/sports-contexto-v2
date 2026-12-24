import type { GameView, Sound, Stage, StageProbe } from "../contract";

/** What tests and captures can read from the page. It never holds anything the player could not already see. */
export interface CollageProbe {
  screen: () => GameView["screen"];
  round: () => number;
  entering: () => boolean;
  clock: () => GameView["clock"];
  pending: () => number;
  guesses: () => { name: string; rank: number; zone: string }[];
  stage: () => StageProbe;
  sound: () => MediaStream | null;
}

declare global { interface Window { __collage?: CollageProbe } }

const allowed = (): boolean => process.env.NODE_ENV !== "production" || process.env["NEXT_PUBLIC_COLLAGE_QA"] === "1";

export function exposeProbe(stage: Stage, sound: Sound, view: GameView): undefined {
  if (!allowed()) return undefined;
  window.__collage = {
    screen: () => view.screen,
    round: () => view.meta.index,
    entering: () => view.entering,
    clock: () => view.clock,
    pending: () => view.pending.length,
    guesses: () => (view.round?.guesses ?? []).map((guess) => ({ name: guess.guessName, rank: guess.rank, zone: guess.zone })),
    stage: () => stage.probe(),
    sound: () => sound.tap(),
  };
  return undefined;
}
