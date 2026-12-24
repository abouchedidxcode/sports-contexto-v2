import { roundMeta, type RoundMeta } from "@/engine/gauntlet";
import { band, clockHints, emptyGauntlet, nextHintLevel, totalPoints, type GauntletState, type RoundState } from "@/lib/client/gauntletState";
import { stakesFor } from "@/lib/client/stakes";
import type { Stats } from "@/lib/client/stats";
import type { SearchItem } from "@/lib/shared/search";
import type { GauntletInfo, HintResult } from "@/lib/shared/types";
import type { GameView, Screen } from "@/collage/contract";
import chain from "./data/chain.json";

type Recorded = RoundState & { spare?: HintResult[] | null };
const FULL = chain.state as unknown as GauntletState & { rounds: Recorded[] };
export const ITEMS = chain.items as unknown as SearchItem[];
const METAS = roundMeta();
const INFO: GauntletInfo = { ref: { mode: "daily", n: 412 }, number: 412, date: "2026-12-24", rounds: chain.rounds, hintCount: 4, shotClockSeconds: 24, nextResetIso: null };
const STATS: Stats = { completed: 23, lastCompletedDaily: 411, streak: 6, bestScore: 1180, scored: 23, totalScore: 16_740, grades: { ROTATION: 4, STARTER: 8, "ALL-STAR": 9, "THOUSAND CLUB": 2 } } as unknown as Stats;

const wholeNumber = (query: URLSearchParams, name: string, otherwise: number): number => (query.has(name) ? Number(query.get(name)) : otherwise);

/** The recorded round as it looked part of the way through. */
function liveRound(at: number, guesses: number, hints: number): RoundState {
  const { spare, ...whole } = FULL.rounds[at - 1] as Recorded;
  const all = [...whole.hints, ...(spare ?? [])];
  return { ...whole, guesses: whole.guesses.filter((guess) => !guess.solved).slice(0, guesses), hints: all.slice(0, hints), status: "playing", answer: null, points: 0, links: [], foresight: 0, early: 0 };
}

/** Builds one state of the game from the address, for example `?screen=round&round=3&guesses=4&hints=2&clock=14`. */
export function sampleView(query: URLSearchParams): GameView {
  const screen = (query.get("screen") ?? "round") as Screen;
  const at = Math.min(7, Math.max(1, wholeNumber(query, "round", 2)));
  const live = liveRound(at, wholeNumber(query, "guesses", 3), wholeNumber(query, "hints", 1));
  const done = screen === "final" || (screen === "title" && query.get("daily") === "done");
  const ended = screen === "found" || screen === "reveal";
  const state: GauntletState = done ? { ...FULL, current: 8 } : { ...FULL, current: at, rounds: [...FULL.rounds.slice(0, at - 1), ended ? (FULL.rounds[at - 1] as RoundState) : live] };
  const round = done ? null : (state.rounds[at - 1] as RoundState);
  const next = round ? nextHintLevel(round) : null;
  const seconds = wholeNumber(query, "clock", 14);
  const meta = METAS[(done ? 7 : at) - 1] as RoundMeta;
  const solved = new Map(state.rounds.flatMap((other, i) => (other.answer ? [[other.answer.id, i + 1] as const] : [])));
  const latest = round?.guesses[round.guesses.length - 1] ?? null;
  const daily = screen === "title" && query.get("daily") === null ? emptyGauntlet() : state;
  const practice = query.get("practice") === "1" ? { ...FULL, current: 3, rounds: FULL.rounds.slice(0, 3) } : null;
  return {
    screen, mode: query.get("mode") === "practice" ? "practice" : "daily",
    title: { dailyReady: query.get("daily") !== "loading", dailyNumber: 412, daily, practice, dealing: query.get("daily") === "dealing", error: query.get("trouble") },
    info: INFO, state, round, meta, latest, pending: [], entering: false,
    clock: { remainingMs: seconds * 1000, fraction: Math.min(1, seconds / 24), heat: next === null ? "calm" : seconds < 5 ? "hot" : seconds < 12 ? "warm" : "calm", done: next === null, running: query.get("run") === "1" },
    stakes: stakesFor(round ? clockHints(round) : 0, round?.hints.length ?? 0), nextHint: next, score: totalPoints(state),
    closest: round && round.guesses.length > 0 ? Math.min(...round.guesses.map((guess) => guess.rank)) : null,
    items: query.get("items") === "none" ? null : ITEMS, guessed: new Set(round?.guesses.map((guess) => guess.guessId)), focused: null, solved,
    busy: false, error: query.get("error"), note: query.get("note"), stats: query.get("stats") === "none" ? { ...STATS, completed: 0, streak: 0, bestScore: 0, scored: 0, totalScore: 0, grades: {} } : STATS,
    asking: query.get("ask") === "1", help: (query.get("help") as "title" | "menu" | null), statsOpen: query.get("open") === "stats", reviewing: query.has("review") ? Number(query.get("review")) : null,
    muted: query.get("muted") === "1", calm: query.get("calm") === "1",
  };
}

export const sampleBand = (): string => band({ ...FULL, current: 8 });
export { liveRound };
