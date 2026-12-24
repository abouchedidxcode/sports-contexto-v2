"use client";
import { memo } from "react";
import type { Term } from "@/lib/client/keyTerms";
import type { RoundState } from "@/lib/client/gauntletState";
import { TEST_ID } from "../../contract";
import { Mark } from "../marks/Mark";
import { Underline } from "../marks/Underline";
import { Head } from "../parts/Head";
import { clueLine, noteText, openingClue, type ClueLine } from "../words/clue";

const Terms = ({ terms }: { terms: readonly Term[] }): React.ReactElement => (
  <>{terms.map((term, i) => (term.kind === "name" ? <Underline key={i} className="cg-clue-name">{term.text}</Underline> : term.kind === "strong" ? <b key={i}>{term.text}</b> : <span key={i} className={term.kind === "weak" ? "is-weak" : undefined}>{term.text}</span>))}</>
);

function Connection({ line, earlier, second, head }: { line: ClueLine; earlier: RoundState | undefined; second: boolean; head: number }): React.ReactElement {
  const known = earlier?.answer ?? null;
  return (
    <li className="cg-link">
      {known && <Head id={known.id} size={head} grey={earlier?.status === "passed"} className="cg-link-head" />}
      <p className="cg-link-words">
        {second && <span className="cg-link-also">Also linked</span>}
        <span className="cg-link-main"><Terms terms={line.main} /></span>
        {line.note.length > 0 && <span className="cg-link-note"> {noteText(line.note)}</span>}
      </p>
    </li>
  );
}

export interface ClueProps { round: RoundState; rounds: readonly RoundState[]; index: number; wide: boolean }

/** What is known from the start: how the mystery player hangs together with somebody already found, or where to begin. */
export const Clue = memo(function Clue({ round, rounds, index, wide }: ClueProps): React.ReactElement {
  const links = round.carry?.links ?? [];
  if (index === 1 || links.length === 0) {
    const clue = openingClue(round);
    const first = round.guesses.length === 0;
    return (
      <section className="cg-clue" aria-label="Where to start" data-testid={TEST_ID.clue}>
        {first ? <h1 className="cg-clue-first">Name any NBA player</h1> : <h2 className="cg-kicker">The mystery player</h2>}
        {!first && <p className="cg-clue-line">{clue}</p>}
        {first && !wide && <p className="cg-clue-pointer">Type your first guess below <Mark name="down" size={17} /></p>}
      </section>
    );
  }
  return (
    <section className="cg-clue" aria-label="Connection to a solved player" data-testid={TEST_ID.clue}>
      <h2 className="cg-kicker">{wide ? "The connection" : "The mystery player"}</h2>
      <ul className="cg-links" data-count={links.length}>
        {links.map((link, i) => <Connection key={`${link.kind}${link.withRound}${i}`} line={clueLine(link)} earlier={rounds[link.withRound - 1]} second={i > 0} head={wide && links.length === 1 ? 78 : 50} />)}
      </ul>
    </section>
  );
});
