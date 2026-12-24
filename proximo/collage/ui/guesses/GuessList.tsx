"use client";
import { memo, useEffect, useRef, useState } from "react";
import { Terms } from "@/components/arcade/Terms";
import { reasonTerms } from "@/lib/client/keyTerms";
import type { GuessResult } from "@/lib/shared/types";
import { TEST_ID } from "../../contract";
import { Mark } from "../marks/Mark";
import { useTools } from "../parts/tools";
import { fitsLine, inOrder, whyText, zoneText, type Order } from "../words/guess";
import { rankText } from "../words/titles";

export interface GuessListProps {
  guesses: readonly GuessResult[];
  latestId: string | null;
  /** The guess the player points at, here or on the court. */
  focused: string | null;
  /** Every line shows its reason, for wide windows. */
  roomy?: boolean;
  titled?: "h2" | "h3";
}

function Line({ guess, latest, open, onOpen }: { guess: GuessResult; latest: boolean; open: boolean; onOpen: () => void }): React.ReactElement {
  const line = useRef<HTMLLIElement>(null);
  useEffect(() => { if (open) line.current?.scrollIntoView({ block: "nearest" }); }, [open]);
  const fits = fitsLine(guess);
  return (
    <li ref={line} className={`cg-line${latest ? " is-latest" : ""}${open ? " is-open" : ""}`} data-testid={TEST_ID.guessRow}>
      <button type="button" className="cg-line-button" aria-expanded={open} onClick={onOpen}>
        <b className="cg-line-rank" data-long={guess.rank >= 1000 || undefined}>{rankText(guess.rank)}</b>
        <span className="cg-line-words">
          <span className="cg-line-name">{guess.guessName}</span>
          {open && <span className="cg-line-why"><Terms terms={reasonTerms(whyText(guess))} /></span>}
          {open && fits && <span className="cg-match"><Mark name="check" size={14} />{fits}</span>}
        </span>
        <span className="cg-line-zone">{zoneText(guess)}</span>
      </button>
    </li>
  );
}

/** All guesses of the round, set like the results page of a newspaper. */
export const GuessList = memo(function GuessList({ guesses, latestId, focused, roomy = false, titled: Title = "h2" }: GuessListProps): React.ReactElement {
  const { actions, play } = useTools();
  const [order, setOrder] = useState<Order>("closest");
  const sort = (next: Order): void => { if (next !== order) play("paper.rustle", { power: 0.5 }); setOrder(next); };
  const toggle = (guess: GuessResult): void => { play("ui.tap"); actions.focusGuess(focused === guess.guessId ? null : guess.guessId); };
  return (
    <section className="cg-guesses" aria-label={`Your guesses (${guesses.length})`} data-testid={TEST_ID.guesses}>
      <div className="cg-guesses-top">
        <Title className="cg-guesses-title">Guesses <b>{guesses.length}</b></Title>
        <div className="cg-sort" role="group" aria-label="Sort guesses">
          <button type="button" className="cg-press" aria-pressed={order === "closest"} onClick={() => sort("closest")}>Closest</button>
          <button type="button" className="cg-press" aria-pressed={order === "newest"} onClick={() => sort("newest")}>Newest</button>
        </div>
      </div>
      <ol className="cg-lines">
        {inOrder(guesses, order).map((guess) => (
          <Line key={guess.guessId} guess={guess} latest={guess.guessId === latestId} open={roomy || guess.guessId === latestId || guess.guessId === focused} onOpen={() => toggle(guess)} />
        ))}
      </ol>
    </section>
  );
});
