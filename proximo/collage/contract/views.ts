import type { AnswerCard, GuessResult, HintResult, LinkDTO, Zone } from "@/lib/shared/types";

/**
 * The seams between the streams. Add to these files, never change or remove what is there.
 * The game logic (React) owns the truth. The stage (three.js) is told what happened and answers with beats, the moments
 * at which the words on screen may appear.
 */

/** A player as the search list knows them. Safe to use before the server answers. */
export interface PickView {
  id: string;
  name: string;
  /** Three-letter franchise code, used for jersey colours and lettering. */
  team: string;
  group: "G" | "F" | "C";
}

/** A ranked guess standing on the court. */
export interface GuessView extends PickView {
  rank: number;
  zone: Zone;
  /** 1 for the first guess of the round. */
  order: number;
  /** True when this is now the closest guess of the round. */
  best: boolean;
  /** How many connection clues the guess satisfies (0, 1 or 2). */
  fits: number;
}

/** The player a round was about. Exists only after a solve or a pass. */
export interface AnswerView extends PickView {
  round: number;
  how: "solved" | "passed";
  points: number;
  /** SWISH, BUCKET, WORKED IT or LATE CLOCK. Null after a pass. */
  tier: string | null;
  /** Round in which this player was called early, or 0. */
  foresight: number;
  links: LinkDTO[];
}

/** Everything the stage needs to dress a round, including one restored from a saved game. */
export interface RoundView {
  /** 1 to 7. */
  index: number;
  title: string;
  guesses: GuessView[];
  hints: HintResult[];
  links: LinkDTO[];
  /** Players already solved or passed in this chain, in order. */
  chain: AnswerView[];
  /** Set when a saved game reopens after this round had already ended: show the player uncovered from the start. */
  answer: AnswerView | null;
}

export type StageEvent =
  /** The magazine cover. `chain` holds finished players when a saved game exists. Sent again while the cover is up if the players change. */
  | { type: "cover"; chain: AnswerView[] }
  /** Leave the cover and unfold the court for this round. */
  | { type: "open"; round: RoundView }
  /** The player committed a guess. The answer is not back yet, so start cutting now. */
  | { type: "throw"; pick: PickView }
  /** The rank is known. Land the cut-out in its zone. */
  | { type: "land"; guess: GuessView }
  /** The request did not go through. Put the cut-out back without fuss. */
  | { type: "return"; pick: PickView }
  /** A hint was pinned up: by the clock, by the player, or as the free line a round starts with. */
  | { type: "hint"; hint: HintResult; from: "clock" | "player" | "start" }
  /** The mystery player is uncovered. */
  | { type: "reveal"; answer: AnswerView }
  /** Turn the page to the next round. */
  | { type: "turn"; round: RoundView }
  /** The finished chain, all seven. */
  | { type: "finale"; chain: AnswerView[]; total: number; band: string }
  /** The player tapped a guess in the list, or let go of it. */
  | { type: "focus"; guessId: string | null };

/** Moments of a sequence. Each promise always settles, even when the sequence is skipped or a newer one replaces it. */
export interface Beats {
  /** The words that belong to this event may appear now (rank landed, name uncovered, hint pinned). */
  shown: Promise<void>;
  /** The sequence is over and the next screen may take the space. */
  done: Promise<void>;
}

/** Pixels of the window that the interface covers. The stage keeps the action inside what is left. */
export interface StageFrame {
  width: number;
  height: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
  /** A touch keyboard is open. */
  keyboard: boolean;
}

/** Continuous values, set as often as you like. */
export interface StageMood {
  /** Shot clock seconds left, or null when it is not running down to a hint. */
  secondsLeft: number | null;
  /** 0 calm to 1 urgent. */
  heat: number;
  paused: boolean;
  /** Letters currently typed. The mystery player listens. */
  typing: number;
}

export type Quality = "low" | "mid" | "high";

export interface StageOptions {
  canvas: HTMLCanvasElement;
  /** Reduced motion: no camera travel, no shake, cross-fades instead of flights. */
  calm: boolean;
  quality: Quality | "auto";
  onProgress?: (share: number) => void;
  /** The player touched one of the guesses on the court, standing or flat. The interface opens its line in the list. */
  onGuess?: (guessId: string) => void;
}

export interface Stage {
  /** Resolves when the cover can be shown. Later assets keep loading behind it. */
  ready: Promise<void>;
  send(event: StageEvent): Beats;
  /** Hurry the running sequence to its end. Safe to call at any time. */
  skip(): void;
  resize(frame: StageFrame): void;
  mood(next: Partial<StageMood>): void;
  setCalm(calm: boolean): void;
  /** Used by captures and tests only. */
  probe(): StageProbe;
  dispose(): void;
}

/** Something that happened on the stage, for tests. Never a name, an id, a rank or anything else about a player. */
export interface StageBeat {
  beat: string;
  /** `performance.now()` of the first drawn frame that shows it. */
  at: number;
}
/** A box in window pixels. */
export interface StageSpot { x: number; y: number; width: number; height: number }

export interface StageProbe {
  /** The last two hundred or so, oldest first. */
  beats?: readonly StageBeat[];
  /** Null when it is not on the stage. */
  spots?: { hoop: StageSpot | null; mystery: StageSpot | null; newest: StageSpot | null };
  drawCalls: number;
  triangles: number;
  textures: number;
  fps: number;
  worstFrameMs: number;
  quality: Quality;
  figures: number;
  busy: boolean;
}

export type { AnswerCard, GuessResult, HintResult, LinkDTO, Zone };
