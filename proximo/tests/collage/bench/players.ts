import type { CarryDTO, GuessResult, HintResult } from "@/lib/shared/types";
import type { AnswerCard } from "@/lib/shared/types";
import { emptyGauntlet, type GauntletState, type RoundState } from "@/lib/client/gauntletState";
import type { SearchItem } from "@/lib/shared/search";
import type { Beats, Stage, StageEvent, StageMood } from "@/collage/contract";

/** Made-up people, so that a name found where it should not be can only have come from one place. */
export const guessOf = (nth: number, rank: number, more: Partial<GuessResult> = {}): GuessResult => ({ guessId: `guess-number-${nth}`, guessName: `Guess Number ${nth}`, rank, zone: rank <= 5 ? "rim" : rank <= 40 ? "midrange" : "far", reasons: [{ kind: "team", text: `reason of guess ${nth}` }], solved: false, ...more });
export const hintOf = (level: number): HintResult => ({ level, label: `Label ${level}`, text: `text of hint ${level}` });
export const carryOf = (round: number): CarryDTO => ({ round, links: [{ kind: "teammate", text: `clue for round ${round}`, withRound: round - 1, withName: "Somebody Earlier", withFranchise: "BOS" }], context: `era of round ${round}` });
export const answerOf = (round: number): AnswerCard => ({
  id: `secret-player-${round}`, name: `Secret Player ${round}`, years: "1990 to 2003", teams: ["LAL"], college: "Secret College", country: null, note: `secret note ${round}`, franchise: "LAL", links: [{ kind: "teammate", text: `secret link ${round}`, withRound: 1, withName: "Somebody", withFranchise: "BOS" }], next: carryOf(round + 1),
});

export const lookup: ReadonlyMap<string, SearchItem> = new Map<string, SearchItem>([1, 2, 3, 4, 5].map((nth) => [`guess-number-${nth}`, { id: `guess-number-${nth}`, n: `Guess Number ${nth}`, q: "", p: 1, y: [1990, 2000], t: "BOS", g: "G", w: 10 } as unknown as SearchItem]));

/** A round in play, solved or passed, with everything the real state would hold by then. */
export function roundOf(options: { guesses?: number; hints?: number; status?: RoundState["status"]; round?: number } = {}): RoundState {
  const { guesses = 0, hints = 1, status = "playing", round = 1 } = options;
  const list = Array.from({ length: guesses }, (_, nth) => guessOf(nth + 1, 400 - nth * 60));
  const over = status !== "playing";
  const answer = answerOf(round);
  if (status === "solved") list.push(guessOf(99, 1, { guessId: answer.id, guessName: answer.name, zone: "target", solved: true, reasons: [], answer }));
  return {
    guesses: list, hints: Array.from({ length: hints }, (_, nth) => hintOf(nth + 1)), status, answer: over ? answer : null, points: status === "solved" ? 220 : 0, carry: carryOf(round), carryFree: true,
    links: over ? answer.links : [], nextCarry: over ? answer.next : null, proof: null, nextProof: over ? "sealed" : null, foresight: over ? 2 : 0, early: over ? 1 : 0,
  };
}
export const stateOf = (...rounds: RoundState[]): GauntletState => ({ ...emptyGauntlet(), rounds, current: rounds.length });

export interface Sent { event: StageEvent; shown: () => void; done: () => void }
/** A stage that does nothing until the test says so. */
export function scriptedStage(): Stage & { sent: Sent[]; moods: Partial<StageMood>[]; types: () => string[]; last: (type: StageEvent["type"]) => Sent } {
  const sent: Sent[] = [];
  const moods: Partial<StageMood>[] = [];
  return {
    sent, moods, ready: Promise.resolve(),
    types: () => sent.map(({ event }) => event.type),
    last: (type) => { const found = [...sent].reverse().find(({ event }) => event.type === type); if (!found) throw new Error(`the stage was never told to ${type}, only: ${sent.map(({ event }) => event.type).join(", ")}`); return found; },
    send(event): Beats {
      let shown: () => void = () => undefined;
      let done: () => void = () => undefined;
      const beats: Beats = { shown: new Promise((resolve) => { shown = resolve; }), done: new Promise((resolve) => { done = resolve; }) };
      sent.push({ event, shown, done });
      return beats;
    },
    skip: () => undefined, resize: () => undefined, mood: (next) => { moods.push(next); }, setCalm: () => undefined, dispose: () => undefined,
    probe: () => ({ drawCalls: 0, triangles: 0, textures: 0, fps: 0, worstFrameMs: 0, quality: "low", figures: 0, busy: false }),
  };
}
