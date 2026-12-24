"use client";
import { memo, useId } from "react";
import { tick } from "../../draw";
import { TEST_ID } from "../../contract";
import type { RoundState } from "@/lib/client/gauntletState";
import { useTools } from "../parts/tools";

/** star: solved before any clock ran out. disc: solved with hints. passed: seen and left. */
type Look = "star" | "disc" | "passed" | "current" | "locked";
const STAR = "M20 1.6L25.2 13.2L38 14.4L28.5 23L31.4 35.6L20 28.8L8.8 35.4L11.6 22.8L2 14.2L14.8 13.4Z";
const TICK = tick(22, { seed: "chain", width: 5 }).path;
const TOP_POINTS = 220;

const lookOf = (round: RoundState | undefined, current: boolean): Look => {
  if (!round || (round.status === "playing" && !current)) return "locked";
  if (round.status === "playing") return "current";
  if (round.status === "passed") return "passed";
  return round.points >= TOP_POINTS ? "star" : "disc";
};

function labelOf(number: number, round: RoundState | undefined, look: Look): string {
  if (look === "locked") return `Player ${number}: locked`;
  if (look === "current") return `Player ${number}: the current mystery`;
  const name = round?.answer?.name ?? "";
  return look === "passed" ? `Player ${number}: ${name} (passed). Review` : `Player ${number}: ${name}, +${round?.points ?? 0} points. Review`;
}

/** One of the seven places on the strip. Finished players open for another look. */
export const Spot = memo(function Spot({ number, round, current }: { number: number; round: RoundState | undefined; current: boolean }): React.ReactElement {
  const { actions, play } = useTools();
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const look = lookOf(round, current);
  const done = look === "star" || look === "disc" || look === "passed";
  return (
    <button type="button" className={`cg-spot cg-press is-${look}`} data-testid={TEST_ID.chainSpot} disabled={!done} aria-label={labelOf(number, round, look)} aria-current={current ? "step" : undefined}
      onClick={() => { play("ui.open"); actions.review(number); }}>
      <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
        <defs><pattern id={id} width="3.1" height="3.1" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="1.55" cy="1.55" r=".62" fill="#6d5f49" /></pattern></defs>
        <circle cx="20" cy="20" r="14.4" className="cg-spot-paper" />
        {!done && <circle cx="20" cy="20" r="14.4" fill={`url(#${id})`} opacity={current ? 0.3 : 0.62} />}
        <circle cx="20" cy="20" r="14.8" className="cg-spot-ring" transform={`rotate(${number * 37} 20 20)`} />
        {look === "star" && <g className="cg-spot-sticker"><path d={STAR} className="cg-spot-shade" transform="translate(.8 1.5)" /><path d={STAR} className="cg-spot-fill" /></g>}
        {done && <path d={TICK} className="cg-spot-tick" transform="translate(9.6 9)" />}
        {current && <text x="20" y="28" textAnchor="middle" className="cg-spot-ask">?</text>}
      </svg>
    </button>
  );
});
