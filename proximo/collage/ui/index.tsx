"use client";
import { useEffect, useState } from "react";
import { searchPlayersWithMeta } from "@/lib/shared/search";
import { howToSlides } from "@/lib/client/howto";
import { DECK_TABS } from "@/components/arcade/ClueDeck";
import { formatPoints } from "@/lib/shared/format";
import { TEST_ID, type InterfaceProps } from "../contract";

/** Placeholder until the interface stream lands: plain controls that play the whole game. */
export function Interface({ view, actions, onFrame }: InterfaceProps): React.ReactElement {
  const [text, setText] = useState("");
  useEffect(() => onFrame({ width: window.innerWidth, height: window.innerHeight, top: 60, right: 0, bottom: 260, left: 0, keyboard: false }), [onFrame, view.screen]);
  if (view.help) {
    return (
      <div role="dialog" aria-label="How to play" data-testid={TEST_ID.howTo}>
        {howToSlides().map((slide) => <section key={slide.title}><h2>{slide.title}</h2>{slide.lines.map((line) => <p key={line}>{line}</p>)}</section>)}
        <button data-testid={TEST_ID.howToSkip} onClick={actions.closeHelp}>Skip</button>
        <button data-testid={TEST_ID.howToNext} onClick={actions.finishHelp}>Play</button>
      </div>
    );
  }
  if (view.screen === "title") {
    return (
      <main data-testid={TEST_ID.title}>
        <h1>Guess the NBA player. Connect the seven.</h1>
        <button data-testid={TEST_ID.playDaily} disabled={!view.title.dailyReady} onClick={actions.playDaily}>Play Connected 7</button>
        <button data-testid={TEST_ID.playRandom} onClick={actions.playRandom}>Play a random chain</button>
        {view.title.error && <p role="alert">{view.title.error}</p>}
      </main>
    );
  }
  if (view.screen === "final") {
    return <main data-testid={TEST_ID.final}><h1>Final score</h1><p data-testid={TEST_ID.finalScore}>{formatPoints(view.score)}</p><button data-testid={TEST_ID.home} onClick={actions.home}>Back to title</button></main>;
  }
  if (view.screen !== "round") {
    return (
      <main data-testid={TEST_ID.found}>
        <h2 data-testid={TEST_ID.foundName}>{view.round?.answer?.name}</h2>
        <p>+{view.round?.points ?? 0} pts</p>
        {view.screen === "found" && <button data-testid={TEST_ID.next} onClick={actions.next}>{view.meta.index === 7 ? "See your chain" : "Continue"}</button>}
      </main>
    );
  }
  const found = view.items ? searchPlayersWithMeta(view.items, text, 5).items : [];
  const type = (value: string): void => { setText(value); actions.typing(value.length); };
  const pick = (id: string): void => { actions.guess(id); type(""); };
  return (
    <main data-testid={TEST_ID.round}>
      <p data-testid={TEST_ID.clock}>{view.clock.done ? "--" : Math.ceil(view.clock.remainingMs / 1000)} · Worth {view.stakes.worthNow} now</p>
      <ul data-testid={TEST_ID.clue}>{view.round?.carry?.links.map((link) => <li key={link.text}>{link.text}</li>)}</ul>
      <ul>{view.round?.hints.map((hint) => <li key={hint.level} data-testid={TEST_ID.hintCard}>{hint.label}: {hint.text}</li>)}</ul>
      <form onSubmit={(event) => { event.preventDefault(); if (found[0] && text.trim().length > 1) pick(found[0].id); else if (text.trim()) actions.miss(text.trim()); }}>
        <input data-testid={TEST_ID.input} aria-label="Guess an NBA player" placeholder="Guess the player" value={text} onChange={(event) => type(event.target.value)} />
      </form>
      {text.trim().length > 1 && <ul>{found.map((item) => <li key={item.id}><button data-testid={TEST_ID.suggestion} disabled={view.guessed.has(item.id)} onClick={() => pick(item.id)}>{item.n}</button></li>)}</ul>}
      {view.nextHint && <button data-testid={TEST_ID.hint} onClick={actions.hint}>Reveal {DECK_TABS[view.nextHint - 1]}</button>}
      <button data-testid={TEST_ID.pass} onClick={actions.askPass}>Pass</button>
      {view.asking && <p>Pass this player for 0 points? <button data-testid={TEST_ID.passKeep} onClick={actions.keepPlaying}>Keep playing</button><button data-testid={TEST_ID.passYes} onClick={actions.confirmPass}>Yes, reveal</button></p>}
      <ol data-testid={TEST_ID.guesses}>{[...(view.round?.guesses ?? [])].sort((first, second) => first.rank - second.rank).map((guess) => <li key={guess.guessId} data-testid={TEST_ID.guessRow}>#{guess.rank} {guess.guessName} {guess.zone}</li>)}</ol>
      {view.note && <p role="status">{view.note}</p>}
      {view.error && <p role="alert">{view.error}</p>}
    </main>
  );
}
