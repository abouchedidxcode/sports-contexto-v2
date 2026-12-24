"use client";
import { memo, useEffect, useRef } from "react";
import { clockFace, URGENT_SECONDS } from "@/components/arcade/ShotClock";
import { TEST_ID, type ClockView } from "../../contract";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { useTools } from "../parts/tools";
import { Digits } from "./Digits";

const HOUSING: Look = { kind: "clock", tone: "frame", tape: [{ corner: "tl", long: 34, turn: -38 }, { corner: "br", long: 32, turn: -40 }] };
const TAG: Look = { kind: "scrap", tone: "cream", tear: 4, wear: 0 };

/** The shot clock, taped up, and what the player is worth right now. */
export const Clock = memo(function Clock({ clock, worth }: { clock: ClockView; worth: number }): React.ReactElement {
  const { play } = useTools();
  const whole = Math.ceil(clock.remainingMs / 1000);
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (clock.done || !clock.running || whole > URGENT_SECONDS || whole === last.current) return;
    last.current = whole;
    if (whole > 0) play("clock.tick", { power: 1 - whole / (URGENT_SECONDS + 1) });
  }, [whole, clock.done, clock.running, play]);
  return (
    <div className="cg-clock" role="group" aria-label="Shot clock" data-testid={TEST_ID.clock} data-heat={clock.done ? "done" : clock.running ? clock.heat : "calm"}>
      <Paper look={HOUSING} seed="shot clock" tilt={-3} className="cg-clock-box"><Digits value={clockFace(clock.remainingMs, clock.done)} /></Paper>
      <Paper look={TAG} seed="worth" tilt={2.4} className="cg-worth">
        <span className="cg-worth-now">Worth <b>{worth}</b> pts</span>
        <small>{clock.done ? "All hints shown" : "Next hint drops at 0"}</small>
      </Paper>
      <p className="cg-sr" aria-live="polite">{clock.done ? "Every hint is showing." : ""}</p>
    </div>
  );
});
