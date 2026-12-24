export type Zone = "target" | "rim" | "paint" | "midrange" | "three" | "deep" | "far";

export const ZONES: Zone[] = ["target", "rim", "paint", "midrange", "three", "deep", "far"];
export const ZONE_LABEL: Record<Zone, string> = {
  target: "Mystery player",
  rim: "At the rim",
  paint: "In the paint",
  midrange: "Mid-range",
  three: "Three-point line",
  deep: "Deep",
  far: "Far end",
};
/** Rank range shown in the how-to legend. Must match engine/ranking.ts zoneFor (a test enforces it). */
export const ZONE_RANGE: Record<Zone, string> = { target: "1", rim: "2-5", paint: "6-15", midrange: "16-40", three: "41-120", deep: "121-400", far: "401+" };
/** Share-strip glyphs: distinct shapes of colour so the strip stays readable without a legend of words. */
export const ZONE_SQUARE: Record<Zone, string> = { target: "\u{1F7E9}", rim: "\u{1F7E5}", paint: "\u{1F7E7}", midrange: "\u{1F7E8}", three: "\u{1F7EA}", deep: "\u{1F7E6}", far: "\u2B1C" };

/** Opaque reference to a seven-player gauntlet. Never contains an answer in readable form. */
export type GauntletRef = { mode: "daily"; n: number } | { mode: "practice"; token: string };

export interface RoundMetaDTO { index: number; title: string; band: string; base: number }
export interface GauntletInfo {
  ref: GauntletRef;
  /** daily puzzle number; 0 is the pre-launch preview; null for practice */
  number: number | null;
  date: string | null;
  rounds: RoundMetaDTO[];
  hintCount: number;
  /** seconds on the shot clock; each expiry drops the next hint (D45) */
  shotClockSeconds: number;
  nextResetIso: string | null;
}

/** How a player connects to an EARLIER solved player in the chain. Never names the player it describes. */
export interface LinkDTO { kind: string; text: string; withRound: number; withName: string; withFranchise: string }
/** The starting clue for a round: how the mystery player connects to solved players, plus free era-and-role context. */
export interface CarryDTO { round: number; links: LinkDTO[]; context: string }

export interface ReasonDTO { kind: string; text: string }
export interface AnswerCard {
  id: string;
  name: string;
  years: string;
  teams: string[];
  college: string | null;
  country: string | null;
  note: string;
  /** primary franchise id, used to colour the reveal jersey */
  franchise: string;
  /** the player's team today (franchise id), only when a roster check confirmed it; colours and clues never use it */
  now?: string;
  /** how this player connects to earlier players in the chain (empty for round 1) */
  links: LinkDTO[];
  /** the starting clue for the next round, when there is one */
  next: CarryDTO | null;
}
export interface GuessResult {
  guessId: string;
  guessName: string;
  rank: number;
  zone: Zone;
  reasons: ReasonDTO[];
  /** indexes of this round's connection clues the guessed player also satisfies (rounds 2 to 7) */
  fits?: number[];
  solved: boolean;
  answer?: AnswerCard;
  /** sealed proof that unlocks the next round; present when this guess solved a round before the last */
  proof?: string;
  /** sealed Foresight ledger (D50), the same length on every guess; send it back with the next guess */
  ledger?: string;
  /** on a solve only: the earlier round in which this player was already guessed (Foresight bonus) */
  foresight?: number;
  /** on a solve only: how many of this round's guesses are later players tonight (never which) */
  early?: number;
}
export interface HintResult { level: number; label: string; text: string }

/** Reply to a pass. `proof` unlocks the next round and is absent after the last one. */
export interface RevealResult { answer: AnswerCard; proof?: string; /** how many of this round's guesses are later players tonight */ early?: number }
