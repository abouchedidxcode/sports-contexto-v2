"use client";
import { useEffect, useRef } from "react";
import { sfx } from "@/lib/client/sfx";
import type { Stakes } from "@/lib/client/stakes";
import { SevenSegment } from "./SevenSegment";

interface Props {
  remainingMs: number;
  fraction: number;
  stakes: Stakes;
  nextLevel: number | null;
  paused: boolean;
  /** One slim row for the compact phone shell. */
  compact?: boolean;
  /** Say what the player is worth and what the countdown is for, instead of the one-line status. */
  labelled?: boolean;
}

/** Below this many seconds the clock shows tenths and turns urgent, as an arena clock does. */
export const URGENT_SECONDS = 5;
const SEGMENTS = 24;
/** Stripe drift in px per second of clock time, by stage. Driven by the clock itself, so it stops whenever the clock stops. */
const STRIPE_SPEED = { calm: 8, warm: 18, hot: 42 } as const;
const STRIPE_TILE = 14;

/** "24", " 9", then "4.7" under five seconds; "--" once every hint is showing. */
export function clockFace(remainingMs: number, done: boolean): string {
  if (done) return "--";
  if (remainingMs < URGENT_SECONDS * 1000) return (Math.floor(remainingMs / 100) / 10).toFixed(1);
  return String(Math.ceil(remainingMs / 1000)).padStart(2, " ");
}

/** Heat stage for the bar: calm, warm (under half), hot (urgent). Drives colour and stripe speed. */
export function clockStage(remainingMs: number, fraction: number): "calm" | "warm" | "hot" {
  if (remainingMs < URGENT_SECONDS * 1000) return "hot";
  return fraction < 0.5 ? "warm" : "calm";
}

/**
 * An NBA shot clock: red seven-segment digits in a black housing over a 24-segment bar that drains, warms and speeds up.
 * Under five seconds a small tenths digit appears in the bottom corner and the housing glows once a second (a glow, never a flash). Stripes and glow are driven by
 * the clock's own time, not looping CSS animations, so nothing moves while it is paused; reduced motion keeps both still (D45).
 */
export function ShotClock({ remainingMs, fraction, stakes, nextLevel, paused, compact = false, labelled = false }: Props): React.ReactElement {
  const done = nextLevel === null;
  const stage = done ? "calm" : clockStage(remainingMs, fraction);
  const lit = done ? 0 : Math.ceil(fraction * SEGMENTS);
  const whole = Math.ceil(remainingMs / 1000);
  const lastTick = useRef<number | null>(null);
  useEffect(() => {
    if (done || paused || whole > URGENT_SECONDS || whole === lastTick.current) return;
    lastTick.current = whole;
    if (whole > 0) sfx.tick();
  }, [whole, done, paused]);

  const elapsedS = (24_000 - remainingMs) / 1000;
  const stripeX = ((elapsedS * STRIPE_SPEED[stage]) % STRIPE_TILE).toFixed(1);
  const pulse = stage === "hot" ? (0.5 - 0.5 * Math.cos(2 * Math.PI * (remainingMs / 1000))).toFixed(2) : "0";
  const status = done ? `${stakes.worthNow} pts · All hints shown` : `${stakes.worthNow} pts · Next hint: \u2212${stakes.worthNow - (stakes.afterNextHint ?? 0)} pts`;
  return (
    <div className={`shot-clock stage-${stage}${done ? " is-done" : ""}${paused ? " is-paused" : ""}${compact ? " is-compact" : ""}`} role="group" aria-label="Shot clock">
      <div className="sc-housing" style={{ ["--pulse" as string]: pulse }}>
        {!compact && <span className="sc-label" aria-hidden="true">SHOT CLOCK</span>}
        <SevenSegment value={clockFace(remainingMs, done)} className="sc-digits" />
      </div>
      <div className="sc-body">
        {labelled
          ? <p className="sc-line is-labelled"><span>Worth <b>{stakes.worthNow}</b> pts</span><small>{done ? "All hints shown" : "Next hint drops at 0"}</small></p>
          : <p className="sc-line">{status}</p>}
        <div className="sc-bar" aria-hidden="true" style={{ ["--stripe-x" as string]: `${stripeX}px` }}>
          {Array.from({ length: SEGMENTS }, (_, i) => <i key={i} className={`sc-seg${i < lit ? " on" : ""}${i === lit - 1 ? " lead" : ""}`} />)}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{done ? "Every hint is showing." : ""}</p>
    </div>
  );
}
