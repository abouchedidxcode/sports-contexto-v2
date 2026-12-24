"use client";
import { memo } from "react";
import type { RoundState } from "@/lib/client/gauntletState";
import { TEST_ID } from "../../contract";
import { Mark } from "../marks/Mark";
import { openingClue } from "../words/clue";
import { Connections } from "./Connection";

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
      <Connections links={links} rounds={rounds} head={wide && links.length === 1 ? 78 : 50} />
    </section>
  );
});
