import type { RoundMeta } from "@/engine/gauntlet";
import type { GauntletState, RoundState } from "@/lib/client/gauntletState";
import type { Stakes } from "@/lib/client/stakes";
import type { Stats } from "@/lib/client/stats";
import type { SearchItem } from "@/lib/shared/search";
import type { GauntletInfo, GuessResult } from "@/lib/shared/types";
import type { Sound } from "./cues";
import type { PickView, Stage, StageFrame, StageOptions } from "./views";

/**
 * title: the cover. round: guessing. reveal: the stage is uncovering the player, keep the screen clear.
 * found: the player card and the next clue. final: the finished chain.
 */
export type Screen = "title" | "round" | "reveal" | "found" | "final";

export interface ClockView {
  remainingMs: number;
  /** 1 full to 0 empty. */
  fraction: number;
  /** calm, warm under half, hot under five seconds. */
  heat: "calm" | "warm" | "hot";
  /** Every hint is showing, so the clock reads "--". */
  done: boolean;
  running: boolean;
}

export interface TitleView {
  dailyReady: boolean;
  dailyNumber: number | null;
  daily: GauntletState;
  practice: GauntletState | null;
  /** A random chain has been asked for and is not here yet. */
  dealing: boolean;
  error: string | null;
}

/** What the interface draws. Guesses, hints and names appear here only once the stage has shown them. */
export interface GameView {
  screen: Screen;
  mode: "daily" | "practice";
  title: TitleView;
  info: GauntletInfo | null;
  state: GauntletState;
  /** The round on the table, or null once the chain is complete. */
  round: RoundState | null;
  meta: RoundMeta;
  /** The newest guess that has landed this round. */
  latest: GuessResult | null;
  /** Picks that were made and have not landed yet, oldest first. */
  pending: PickView[];
  /** A page is still unfolding. Typing is welcome, the shot clock waits. */
  entering: boolean;
  clock: ClockView;
  stakes: Stakes;
  /** Level of the next hint (1 to 4), or null when all are showing. */
  nextHint: number | null;
  score: number;
  closest: number | null;
  items: SearchItem[] | null;
  guessed: ReadonlySet<string>;
  /** The guess the player points at, in the list or by touching it on the court. Its line in the list is open. */
  focused: string | null;
  /** Player id to the round in which it was solved or passed. */
  solved: ReadonlyMap<string, number>;
  busy: boolean;
  error: string | null;
  /** Short line under the search box, such as the one for a name that is not in the list. */
  note: string | null;
  stats: Stats;
  /** The pass question is open. */
  asking: boolean;
  help: "title" | "menu" | null;
  statsOpen: boolean;
  /** Round being looked back at, or null. */
  reviewing: number | null;
  muted: boolean;
  calm: boolean;
}

export interface GameActions {
  playDaily(): void;
  playRandom(): void;
  resumeRandom(): void;
  home(): void;
  guess(id: string): void;
  /** Enter was pressed with nothing matching. */
  miss(term: string): void;
  hint(): void;
  askPass(): void;
  keepPlaying(): void;
  confirmPass(): void;
  next(): void;
  openHelp(): void;
  closeHelp(): void;
  finishHelp(): void;
  openStats(): void;
  closeStats(): void;
  review(round: number | null): void;
  toggleSound(): void;
  /** Report how many letters are typed, so the mystery player can listen. */
  typing(letters: number): void;
  /** Point at a guess: its line opens and the stage shows where it stands. Null lets go. */
  focusGuess(guessId: string | null): void;
  /** A page of the interface lies over the round (hints, guess list, menu), so nobody can type and the shot clock waits. False when it is gone. */
  pageOver(open: boolean): void;
  /** Hurry the running sequence. */
  skip(): void;
}

export interface InterfaceProps {
  view: GameView;
  actions: GameActions;
  sound: Sound;
  /** Tell the stage how much of the window the interface covers. Call it whenever that changes. */
  onFrame: (frame: StageFrame) => void;
}

export type CreateStage = (options: StageOptions, sound: Sound) => Stage;
export type CreateSound = () => Sound;
