"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/client/api";
import { store } from "@/lib/client/storage";
import { clockHints, isComplete, nextHintLevel, totalPoints } from "@/lib/client/gauntletState";
import { stakesFor } from "@/lib/client/stakes";
import { useShotClock } from "@/lib/client/useShotClock";
import { roundMeta, type RoundMeta } from "@/engine/gauntlet";
import { SHOT_CLOCK_REBOUND_SECONDS, SHOT_CLOCK_SECONDS } from "@/engine/scoring";
import type { ClockView, GameActions, GameView, Screen, Sound, Stage } from "../contract";
import { gateState, pickOf } from "./convert";
import { useRuns } from "./useRuns";
import { useShow, type HintSource } from "./useShow";

const METAS = roundMeta();
const SOUND_KEY = "proximo:collage:sound";
const NOTE_MS = 2_200;
const HOT_MS = 5_000;
type Where = "title" | "daily" | "practice";

export interface Game { view: GameView; actions: GameActions }

/** The whole game in one hook: the real puzzle state, the stage's timing and every action the interface can take. */
export function useGame(stage: Stage, sound: Sound, calm: boolean): Game {
  const [where, setWhere] = useState<Where>("title");
  const [help, setHelp] = useState<"title" | "menu" | null>(null);
  const [statsOpen, setStatsOpen] = useState(false);
  const [reviewing, setReviewing] = useState<number | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const [paged, setPaged] = useState(false);
  const [dealing, setDealing] = useState(false);
  const [visit, setVisit] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const firstVisit = useCallback((): void => setHelp("title"), []);
  const runs = useRuns(firstVisit);
  const run = where === "practice" ? runs.practice : runs.daily;
  const info = where === "practice" ? runs.practiceInfo : runs.dailyInfo;
  const playing = where !== "title" && info !== null && run.ready;
  const hintSource = useRef<HintSource>("clock");
  const queue = useRef<string[]>([]);
  const noteTimer = useRef<number | undefined>(undefined);

  const { shown, entering, pending, throwPick } = useShow({
    stage, runKey: playing ? `${where}:${JSON.stringify(info.ref)}` : null, state: run.state, coverState: runs.daily.state, lookup: runs.lookup, error: run.error, hintSource,
  });

  const complete = isComplete(run.state);
  const live = run.round;
  const nextLevel = live ? nextHintLevel(live) : null;
  /* The pass question is about one player of one chain. Another tab can move on while it is open, and then it is gone. */
  const table = `${where}:${JSON.stringify(info?.ref ?? null)}:${run.state.current}`;
  const asking = asked === table && live?.status === "playing";
  const covered = help !== null || statsOpen || reviewing !== null || paged;
  const running = playing && live !== null && live.status === "playing" && nextLevel !== null && !run.busy && !asking && !covered && !entering;
  const timer = useShotClock({
    resetKey: `${visit}:${where}:${run.state.current}:${live?.hints.length ?? 0}`,
    seconds: SHOT_CLOCK_SECONDS,
    running,
    onExpire: () => { hintSource.current = "clock"; sound.play("clock.horn"); void run.requestHint(); },
    reboundKey: `${where}:${run.state.current}:${live?.guesses.length ?? 0}`,
    reboundSeconds: SHOT_CLOCK_REBOUND_SECONDS,
  });
  const done = nextLevel === null;
  const clock: ClockView = { remainingMs: timer.remainingMs, fraction: timer.fraction, heat: done ? "calm" : timer.remainingMs < HOT_MS ? "hot" : timer.fraction < 0.5 ? "warm" : "calm", done, running };

  useEffect(() => { const on = store.get<boolean>(SOUND_KEY, true) !== false; setMuted(!on); sound.setMuted(!on); }, [sound]);
  useEffect(() => {
    const heat = done || !playing ? 0 : clock.heat === "hot" ? 1 : clock.heat === "warm" ? 0.45 : 0.1;
    stage.mood({ secondsLeft: done || !playing ? null : timer.remainingMs / 1000, heat, paused: !running });
  }, [stage, done, playing, running, clock.heat, timer.remainingMs]);

  /* A name picked while the last one is still being checked waits its turn instead of being dropped. */
  const { submit } = run;
  useEffect(() => {
    if (run.busy || !live || live.status !== "playing") { if (live && live.status !== "playing") queue.current = []; return; }
    const nextId = queue.current.shift();
    if (nextId && !live.guesses.some((guess) => guess.guessId === nextId)) void submit(nextId);
  }, [run.busy, live, submit, pending]);
  useEffect(() => { queue.current = []; }, [where, run.state.current, run.error]);
  /* A new guess or a new page takes the attention back from the one being looked at. */
  useEffect(() => { setFocused(null); }, [where, run.state.current, pending.length]);

  const state = useMemo(() => (playing && !complete ? gateState(run.state, shown) : run.state), [playing, complete, run.state, shown]);
  const round = complete ? null : state.rounds[state.current - 1] ?? null;
  const screen: Screen = !playing ? "title" : complete ? "final" : live && live.status !== "playing" ? (shown.settled ? "found" : "reveal") : "round";
  const guessed = useMemo(() => new Set([...(live?.guesses.map((guess) => guess.guessId) ?? []), ...pending.map((pick) => pick.id)]), [live, pending]);
  const solved = useMemo(() => new Map(state.rounds.flatMap((other, i) => (other.answer ? [[other.answer.id, i + 1] as const] : []))), [state]);

  useEffect(() => {
    if (screen === "title") { sound.music("cover"); return; }
    if (screen === "final") { sound.music("finale"); return; }
    if (screen === "reveal") { sound.music("reveal"); return; }
    if (screen === "found") { sound.music("between"); return; }
    const best = round && round.guesses.length > 0 ? Math.min(...round.guesses.map((guess) => guess.rank)) : null;
    sound.music(clock.heat === "hot" && running ? "hot" : best !== null && best <= 15 ? "close" : "think");
  }, [sound, screen, round, clock.heat, running]);

  const say = (text: string): void => { setNote(text); window.clearTimeout(noteTimer.current); noteTimer.current = window.setTimeout(() => setNote(null), NOTE_MS); };
  /* Whoever comes back finds a full clock, like in the current game. */
  const leave = (to: Where): void => { setAsked(null); setPaged(false); setReviewing(null); setNote(null); setVisit((now) => now + 1); setWhere(to); };

  const actions: GameActions = {
    playDaily: () => leave("daily"),
    playRandom: () => { setDealing(true); void runs.dealPractice().then((dealt) => { setDealing(false); if (dealt) leave("practice"); }); },
    resumeRandom: () => leave("practice"),
    home: () => leave("title"),
    guess: (id) => {
      if (!live || live.status !== "playing" || guessed.has(id) || solved.has(id)) return;
      queue.current.push(id);
      throwPick(pickOf(id, id, runs.lookup));
    },
    miss: (term) => { api.event("search_miss", { mode: where === "practice" ? "practice" : "daily", term: term.slice(0, 40) }); sound.play("ui.empty"); say("Not in our list. Try a last name."); },
    hint: () => { hintSource.current = "player"; void run.requestHint(); },
    askPass: () => setAsked(table),
    keepPlaying: () => setAsked(null),
    confirmPass: () => { setAsked(null); if (asking) void run.pass(); },
    next: () => run.next(),
    openHelp: () => setHelp(where === "title" ? "title" : "menu"),
    closeHelp: () => setHelp(null),
    finishHelp: () => { const starts = help === "title"; setHelp(null); if (starts) leave("daily"); },
    openStats: () => setStatsOpen(true),
    closeStats: () => setStatsOpen(false),
    review: (index) => setReviewing(index),
    toggleSound: () => { const next = !muted; setMuted(next); sound.setMuted(next); store.set(SOUND_KEY, !next); },
    typing: (letters) => stage.mood({ typing: letters }),
    focusGuess: (guessId) => { setFocused(guessId); stage.send({ type: "focus", guessId }); },
    pageOver: setPaged,
    skip: () => stage.skip(),
  };

  const meta = (METAS[Math.min(run.state.current, METAS.length) - 1] ?? METAS[0]) as RoundMeta;
  const view: GameView = {
    screen, mode: where === "practice" ? "practice" : "daily",
    title: {
      dailyReady: runs.daily.ready, dailyNumber: runs.dailyInfo?.number ?? null, daily: runs.daily.state, practice: runs.practiceInfo && runs.practice.ready ? runs.practice.state : null, dealing,
      error: runs.problem ?? (runs.savingOff ? "Saving is off in this browser, so progress will not be kept." : null),
    },
    info, state, round, meta, latest: round?.guesses[round.guesses.length - 1] ?? null, pending, entering, clock,
    stakes: stakesFor(live ? clockHints(live) : 0, live?.hints.length ?? 0), nextHint: nextLevel, score: totalPoints(state),
    closest: round && round.guesses.length > 0 ? Math.min(...round.guesses.map((guess) => guess.rank)) : null,
    items: runs.items, guessed, focused, solved, busy: run.busy, error: run.error, note, stats: runs.daily.stats, asking, help, statsOpen, reviewing, muted, calm,
  };
  return { view, actions };
}
