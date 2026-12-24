"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { band, isComplete, totalPoints, type GauntletState } from "@/lib/client/gauntletState";
import type { PickView, Stage } from "../contract";
import { answerViewOf, chainOf, guessViewOf, roundViewOf, type Lookup, type Shown } from "./convert";

export type HintSource = "clock" | "player" | "start";

interface Input {
  stage: Stage;
  /** Null while the cover is up. Otherwise names the run being played, so a new chain is never mistaken for the old one. */
  runKey: string | null;
  state: GauntletState;
  coverState: GauntletState;
  lookup: Lookup;
  error: string | null;
  /** Who asked for the hint that arrives next. */
  hintSource: React.RefObject<HintSource>;
}

export interface Show {
  shown: Shown;
  entering: boolean;
  pending: PickView[];
  throwPick: (pick: PickView) => void;
}

interface Seen { runKey: string | null; round: number; guesses: number; hints: number; ended: boolean }
const NOTHING: Seen = { runKey: null, round: 0, guesses: 0, hints: 0, ended: false };
const FRESH: Shown = { guesses: 0, hints: 0, named: false, settled: false };

/**
 * Watches the real game state and tells the stage what changed. The state is always right; the stage only decides when the player
 * gets to see it. `shown` moves forward on the stage's beats.
 */
export function useShow({ stage, runKey, state, coverState, lookup, error, hintSource }: Input): Show {
  const seen = useRef<Seen>(NOTHING);
  const turn = useRef(0);
  const coverKey = useRef<string | null>(null);
  const [shown, setShown] = useState<Shown>(FRESH);
  const [entering, setEntering] = useState(false);
  const [pending, setPending] = useState<PickView[]>([]);
  const pendingRef = useRef<PickView[]>([]);
  const setPicks = useCallback((next: PickView[]): void => { pendingRef.current = next; setPending(next); }, []);

  const throwPick = useCallback((pick: PickView): void => {
    setPicks([...pendingRef.current, pick]);
    stage.send({ type: "throw", pick });
  }, [setPicks, stage]);

  useEffect(() => {
    if (!error || pendingRef.current.length === 0) return;
    for (const pick of pendingRef.current) stage.send({ type: "return", pick });
    setPicks([]);
  }, [error, setPicks, stage]);

  useEffect(() => {
    const last = seen.current;
    if (runKey === null) {
      /* The saved game and the name list arrive after the cover is already up, so it is sent again whenever its players change. */
      const chain = chainOf(coverState, lookup);
      const key = chain.map((answer) => `${answer.id}:${answer.team}:${answer.how}`).join("|");
      if (last.runKey === null && coverKey.current === key) return;
      coverKey.current = key;
      stage.send({ type: "cover", chain });
      turn.current += 1;
      seen.current = NOTHING;
      setPicks([]);
      return;
    }
    const enter = (beats: { done: Promise<void> }): void => {
      const mine = ++turn.current;
      setEntering(true);
      void beats.done.then(() => { if (turn.current === mine) setEntering(false); });
    };
    if (isComplete(state)) {
      if (last.runKey === runKey && last.round === state.current) return;
      seen.current = { runKey, round: state.current, guesses: 0, hints: 0, ended: true };
      setPicks([]);
      enter(stage.send({ type: "finale", chain: chainOf(state, lookup), total: totalPoints(state), band: band(state) }));
      return;
    }
    const round = state.rounds[state.current - 1];
    if (!round) return;
    const ended = round.status !== "playing";
    if (last.runKey !== runKey || last.round !== state.current) {
      const turning = last.runKey === runKey && last.round === state.current - 1;
      seen.current = { runKey, round: state.current, guesses: round.guesses.length, hints: round.hints.length, ended };
      setShown({ guesses: round.guesses.length, hints: round.hints.length, named: ended, settled: ended });
      setPicks([]);
      enter(stage.send({ type: turning ? "turn" : "open", round: roundViewOf(state, lookup) }));
      return;
    }
    const mine = `${runKey}:${state.current}`;
    const still = (): boolean => `${seen.current.runKey}:${seen.current.round}` === mine;
    seen.current = { runKey, round: state.current, guesses: round.guesses.length, hints: round.hints.length, ended };
    for (let at = last.hints; at < round.hints.length; at++) {
      const from: HintSource = at === 0 && round.carryFree ? "start" : hintSource.current;
      const count = at + 1;
      void stage.send({ type: "hint", hint: round.hints[at] as (typeof round.hints)[number], from }).shown
        .then(() => { if (still()) setShown((now) => ({ ...now, hints: Math.max(now.hints, count) })); });
    }
    for (let at = last.guesses; at < round.guesses.length; at++) {
      const guess = round.guesses[at];
      if (!guess) continue;
      const settlePick = (): void => setPicks(pendingRef.current.filter((pick) => pick.id !== guess.guessId));
      if (guess.solved) { settlePick(); continue; }
      const count = at + 1;
      void stage.send({ type: "land", guess: guessViewOf(round.guesses, at, lookup) }).shown.then(() => {
        if (!still()) return;
        settlePick();
        setShown((now) => ({ ...now, guesses: Math.max(now.guesses, count) }));
      });
    }
    if (ended && !last.ended) {
      const answer = answerViewOf(round, state.current, lookup);
      if (!answer) { setShown((now) => ({ ...now, named: true, settled: true })); return; }
      const beats = stage.send({ type: "reveal", answer });
      void beats.shown.then(() => { if (still()) setShown((now) => ({ ...now, named: true })); });
      void beats.done.then(() => { if (still()) setShown((now) => ({ ...now, named: true, settled: true })); });
    }
  }, [runKey, state, coverState, lookup, stage, setPicks, hintSource]);

  return { shown, entering, pending, throwPick };
}
