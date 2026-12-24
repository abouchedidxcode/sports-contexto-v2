"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/client/api";
import { sfx } from "@/lib/client/sfx";
import type { RoundMeta } from "@/engine/gauntlet";
import { clockHints, nextHintLevel, type RoundState } from "@/lib/client/gauntletState";
import { SHOT_CLOCK_REBOUND_SECONDS, SHOT_CLOCK_SECONDS } from "@/engine/scoring";
import { useShotClock } from "@/lib/client/useShotClock";
import { ShotClock } from "./ShotClock";
import type { SearchItem } from "@/lib/shared/search";
import { SearchBox } from "@/components/SearchBox";
import { CarryCard } from "./CarryCard";
import { LatestGuess } from "./LatestGuess";
import { LatestRow } from "./LatestRow";
import { stakesFor } from "@/lib/client/stakes";
import { GuessFeed } from "./GuessFeed";
import { GhostGuesses } from "./GhostGuesses";
import { HintPanel } from "./HintPanel";
import { PassDialog } from "./PassDialog";
import { useCustomKeyboardActive } from "@/lib/client/useKeyboardMode";
import { ClueDeck, DECK_TABS } from "./ClueDeck";

interface Props {
  meta: RoundMeta;
  round: RoundState;
  items: SearchItem[] | null;
  solved: Map<string, number>;
  busy: boolean;
  error: string | null;
  mode: "daily" | "practice";
  onGuess: (id: string) => void;
  onHint: () => void;
  onPass: () => void;
  palette?: string[];
  /** true while a menu, stats or review sheet covers the round: the shot clock stops */
  paused?: boolean;
}

export function RoundScreen({ meta, round, items, solved, busy, error, mode, onGuess, onHint, onPass, palette, paused = false }: Props): React.ReactElement {
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const guessed = useMemo(() => new Set(round.guesses.map((g) => g.guessId)), [round.guesses]);
  const latest = round.guesses[round.guesses.length - 1] ?? null;
  const lastId = useRef<string | null>(latest?.guessId ?? null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const passRef = useRef<HTMLButtonElement>(null);
  const closeConfirm = (): void => { setConfirm(false); window.setTimeout(() => passRef.current?.focus(), 0); };
  const compact = useCustomKeyboardActive();
  useEffect(() => { if (confirm) keepRef.current?.focus(); }, [confirm]);

  useEffect(() => {
    if (!latest || latest.guessId === lastId.current) return;
    lastId.current = latest.guessId;
    if (latest.rank <= 5) sfx.hot(); else sfx.guess(latest.rank);
  }, [latest]);

  const stakes = stakesFor(clockHints(round), round.hints.length);
  const nextLevel = nextHintLevel(round);
  const clock = useShotClock({
    resetKey: `${meta.index}:${round.hints.length}`,
    seconds: SHOT_CLOCK_SECONDS,
    running: round.status === "playing" && nextLevel !== null && !busy && !confirm && !paused,
    onExpire: () => { sfx.horn(); onHint(); },
    reboundKey: `${meta.index}:${round.guesses.length}`,
    reboundSeconds: SHOT_CLOCK_REBOUND_SECONDS,
  });
  const shotClock = <ShotClock remainingMs={clock.remainingMs} fraction={clock.fraction} stakes={stakes} nextLevel={nextLevel} paused={paused || confirm} compact={compact} labelled={!compact} />;
  const costNote = `Worth ${stakes.worthNow} now`;
  const search = (
    <div className="dock">
      <SearchBox
        costNote={costNote}
        foldDock={confirm}
        items={items}
        guessed={guessed}
        solved={solved}
        disabled={busy}
        onPick={onGuess}
        onMiss={(term) => { api.event("search_miss", { mode, term: term.slice(0, 40) }); setNote("Not in our list. Try a last name."); window.setTimeout(() => setNote(null), 2200); }}
      />
      {busy && <p className="pending" role="status">Checking&hellip;</p>}
      {note && <p className="pending" role="status">{note}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
  const spoken = <p className="sr-only" aria-live="polite">{latest ? `${latest.guessName}: rank ${latest.rank}. ${latest.reasons.map((r) => r.text).join(". ")}` : ""}</p>;
  const requestHint = (): void => { sfx.hint(); onHint(); };
  const passbar = (
    <div className="passbar">
      {compact ? <button ref={passRef} className="btn small quiet" onClick={() => setConfirm(true)}>Stuck? Pass this player</button> : confirm ? (
        <span>Pass this player for 0 points?{" "}
          <button ref={keepRef} className="btn small" onClick={() => closeConfirm()}>Keep playing</button>{" "}
          <button className="btn small quiet" onClick={() => { setConfirm(false); sfx.pass(); onPass(); }}>Yes, reveal</button>
        </span>
      ) : <button ref={passRef} className="btn pass-btn" onClick={() => setConfirm(true)}>Pass</button>}
    </div>
  );

  if (compact) {
    const first = round.guesses.length === 0;
    return (
      <div className={`play play-compact${first ? " is-first" : ""}`}>
        {first ? (
          <div className="pc-mid">
            <CarryCard round={round} index={meta.index} compact palette={palette} />
            <div className="clock-row">{shotClock}<HintPanel round={round} busy={busy} onHint={requestHint} part="row" /></div>
            <HintPanel round={round} busy={busy} onHint={requestHint} part="texts" />
            <GhostGuesses />
          </div>
        ) : <CarryCard round={round} index={meta.index} compact palette={palette} />}
        {first ? passbar : <div className="clock-row">{shotClock}<HintPanel round={round} busy={busy} onHint={requestHint} part="row" /></div>}
        {first ? null : (
          <div className="pc-scroll" role="region" aria-label="Hints and guess history" tabIndex={0}>
            <HintPanel round={round} busy={busy} onHint={requestHint} part="texts" />
            <GuessFeed guesses={round.guesses} latestId={latest?.guessId ?? null} compact />
            {passbar}
          </div>
        )}
        {search}
        {spoken}
        <PassDialog open={confirm} onKeep={closeConfirm} onConfirm={() => { setConfirm(false); sfx.pass(); onPass(); }} />
        <div className="sr-only"><LatestGuess guess={latest} /></div>
      </div>
    );
  }

  /* One live player card (what you know), then the answer area (what it is worth, where to type, what to do next), then history. */
  return (
    <div className={"play play-regular play-deck"}>
      <section className="player-card plate thin" aria-label="The mystery player">
        <ClueDeck round={round} lead={<CarryCard round={round} index={meta.index} />} />
      </section>
      <section className="answer-area" aria-label="Your guess">
        {shotClock}
        {search}
        <div className="answer-actions">
          {passbar}
          <HintPanel round={round} busy={busy} onHint={requestHint} part="row" brief={nextLevel === null ? undefined : DECK_TABS[nextLevel - 1]} />
        </div>
      </section>
      {spoken}
      {!latest && <p className="deck-empty">Your guesses land here. #1 is the closest.</p>}
      <LatestRow guess={latest} />
      <GuessFeed guesses={round.guesses.slice(0, -1)} latestId={latest?.guessId ?? null} earlier />
    </div>
  );
}
