"use client";
import { memo, useRef } from "react";
import { Terms } from "@/components/arcade/Terms";
import { reasonTerms } from "@/lib/client/keyTerms";
import type { GuessResult } from "@/lib/shared/types";
import { TEST_ID } from "../../contract";
import { Mark } from "../marks/Mark";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { useTools } from "../parts/tools";
import { fitsLine, matchTag, whyText, zoneText } from "../words/guess";
import { rankText } from "../words/titles";

const CLIPPING: Look = { kind: "scrap", tone: "news", tear: 5, wear: 0, sides: "ends", lift: 1.3 };
const TAG: Look = { kind: "scrap", tone: "cream", tear: 3.4, wear: 0, lift: 0.7, tape: [{ corner: "tl", long: 22, turn: -36 }] };
const SWIPE = 28;

export interface LatestProps {
  /** The newest guess, or the one the player is pointing at on the court. */
  guess: GuessResult | null;
  pointed: boolean;
  count: number;
  onOpen: () => void;
}

/** The newest guess in words: who, how close, why. Pull it up for all of them. */
export const Latest = memo(function Latest({ guess, pointed, count, onOpen }: LatestProps): React.ReactElement | null {
  const { play } = useTools();
  const start = useRef<number | null>(null);
  if (!guess) return null;
  const open = (): void => { play("paper.unfold"); onOpen(); };
  const tag = pointed ? fitsLine(guess) : matchTag(guess);
  return (
    <section className="cg-latest" aria-label="Latest guess" data-testid={TEST_ID.latest}
      onTouchStart={(event) => { start.current = event.touches[0]?.clientY ?? null; }}
      onTouchEnd={(event) => { const from = start.current; start.current = null; const to = event.changedTouches[0]?.clientY; if (from !== null && to !== undefined && from - to > SWIPE) open(); }}>
      <Paper look={CLIPPING} seed="latest guess" tilt={-0.7} className="cg-latest-paper" key={guess.guessId}>
        <Paper as="b" look={TAG} seed={guess.guessId} tilt={-5} className="cg-rank" data-long={guess.rank >= 1000 || undefined}>{rankText(guess.rank)}</Paper>
        <span className="cg-latest-words">
          <span className="cg-latest-name">{guess.guessName}</span>
          <span className="cg-latest-why"><b>{zoneText(guess)}</b> · <Terms terms={reasonTerms(whyText(guess))} /></span>
          {tag && <span className="cg-match"><Mark name="check" size={14} />{tag}</span>}
        </span>
        <button type="button" className="cg-latest-all cg-press" onClick={open} aria-label={`Your guesses (${count})`} aria-haspopup="dialog"><span aria-hidden="true">Guesses {count}</span><Mark name="up" size={16} /></button>
      </Paper>
    </section>
  );
});
