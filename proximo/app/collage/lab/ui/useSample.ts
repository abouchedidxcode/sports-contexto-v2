"use client";
import { useEffect, useMemo, useState } from "react";
import { clockHints, nextHintLevel } from "@/lib/client/gauntletState";
import { stakesFor } from "@/lib/client/stakes";
import type { GuessResult, Zone } from "@/lib/shared/types";
import type { GameActions, GameView } from "@/collage/contract";
import { ITEMS, liveRound, sampleView } from "./samples";

const LANDING_MS = 520;
const zoneOf = (rank: number): Zone => (rank <= 5 ? "rim" : rank <= 15 ? "paint" : rank <= 40 ? "midrange" : rank <= 120 ? "three" : rank <= 400 ? "deep" : "far");
const REASONS = ["Both Hall of Famers", "Teammates: Lakers and Heat", "Different eras: their careers never overlapped", "Rookie classes a year or two apart", "Both played for the Hawks (in different eras)"];

/** The interface can be played here without a server: hints come up, guesses land with made-up ranks, pages open and close. */
export function useSample(query: URLSearchParams): { view: GameView; actions: GameActions } {
  const [view, setView] = useState<GameView>(() => sampleView(query));
  const change = (next: Partial<GameView>): void => setView((now) => ({ ...now, ...next }));

  useEffect(() => {
    if (!view.clock.running) return undefined;
    const timer = window.setInterval(() => setView((now) => {
      const remainingMs = Math.max(0, now.clock.remainingMs - 100);
      return { ...now, clock: { ...now.clock, remainingMs, fraction: remainingMs / 24_000, heat: remainingMs < 5000 ? "hot" : remainingMs < 12_000 ? "warm" : "calm" } };
    }), 100);
    return () => window.clearInterval(timer);
  }, [view.clock.running]);

  const actions = useMemo((): GameActions => ({
    playDaily: () => change({ screen: "round" }), playRandom: () => change({ screen: "round", mode: "practice" }), resumeRandom: () => change({ screen: "round" }), home: () => change({ screen: "title" }),
    guess: (id) => {
      const item = ITEMS.find((known) => known.id === id);
      if (!item) return;
      setView((now) => ({ ...now, guessed: new Set([...now.guessed, id]) }));
      window.setTimeout(() => setView((now) => {
        if (!now.round) return now;
        const rank = 2 + ((item.w * 37 + item.n.length * 113) % 900);
        const guess: GuessResult = { guessId: id, guessName: item.n, rank, zone: zoneOf(rank), reasons: [{ kind: "sample", text: REASONS[rank % REASONS.length] as string }], fits: rank % 4 === 0 ? [0] : [], solved: false };
        const round = { ...now.round, guesses: [...now.round.guesses, guess] };
        return { ...now, round, latest: guess, focused: null, state: { ...now.state, rounds: [...now.state.rounds.slice(0, -1), round] } };
      }), LANDING_MS);
    },
    miss: () => { change({ note: "Not in our list. Try a last name." }); window.setTimeout(() => change({ note: null }), 2200); },
    hint: () => setView((now) => {
      if (!now.round) return now;
      const round = { ...now.round, hints: liveRound(now.meta.index, 0, now.round.hints.length + 1).hints };
      return { ...now, round, nextHint: nextHintLevel(round), stakes: stakesFor(clockHints(round), round.hints.length), clock: { ...now.clock, done: nextHintLevel(round) === null, remainingMs: 24_000, fraction: 1, heat: "calm" } };
    }),
    askPass: () => change({ asking: true }), keepPlaying: () => change({ asking: false }), confirmPass: () => change({ asking: false, screen: "reveal" }), next: () => change({ screen: "round" }),
    openHelp: () => change({ help: "menu" }), closeHelp: () => change({ help: null }), finishHelp: () => change({ help: null }), openStats: () => change({ statsOpen: true }), closeStats: () => change({ statsOpen: false }),
    review: (round) => change({ reviewing: round }), toggleSound: () => setView((now) => ({ ...now, muted: !now.muted })), typing: () => undefined, focusGuess: (focused) => change({ focused }), pageOver: () => undefined, skip: () => undefined,
  }), []);
  return { view, actions };
}
