"use client";
import { memo } from "react";
import { ROUND_COUNT } from "@/engine/gauntlet";
import type { RoundState } from "@/lib/client/gauntletState";
import { formatPoints } from "@/lib/shared/format";
import { TEST_ID } from "../../contract";
import { Paper } from "../paper/Paper";
import { Spot } from "./Spot";

const LOOK = { kind: "strip" } as const;

/** The torn strip along the top: seven places, where you are, what you have. */
export const Strip = memo(function Strip({ rounds, current, where, random, score }: { rounds: readonly RoundState[]; current: number; where: string; random: boolean; score: number }): React.ReactElement {
  return (
    <section className="cg-strip" aria-label="Scoreboard">
      <Paper look={LOOK} seed="strip" className="cg-strip-paper">
        <ol className="cg-spots" aria-label="Your chain" data-testid={TEST_ID.chain}>
          {Array.from({ length: ROUND_COUNT }, (_, i) => <li key={i}><Spot number={i + 1} round={rounds[i]} current={i + 1 === current} /></li>)}
        </ol>
        <p className="cg-strip-line">
          <span role="region" aria-label={`Mystery player ${current} of ${ROUND_COUNT}`}>{where}</span>
          {random && <span className="cg-strip-random">Random</span>}
          <span>Score <b>{formatPoints(score)}</b></span>
        </p>
      </Paper>
    </section>
  );
});
