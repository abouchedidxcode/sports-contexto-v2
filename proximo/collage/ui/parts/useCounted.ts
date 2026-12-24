"use client";
import { useEffect, useState } from "react";
import { useTools } from "./tools";

export interface Counting { steps?: number; every?: number; /** Milliseconds before it starts. */ wait?: number; calm: boolean }

/** Counts up to a number like a scoreboard, with a tick for every step and one last sound when it stands. */
export function useCounted(target: number, { steps = 11, every = 46, wait = 0, calm }: Counting): number {
  const { play } = useTools();
  const [value, setValue] = useState(calm ? target : 0);
  useEffect(() => {
    if (calm || target === 0) { setValue(target); return undefined; }
    let step = 0;
    let ticking: number | undefined;
    const start = window.setTimeout(() => {
      ticking = window.setInterval(() => {
        step += 1;
        const done = step >= steps;
        const share = 1 - (1 - step / steps) ** 2;
        setValue(done ? target : Math.round((target * share) / 10) * 10);
        play(done ? "count.end" : "count.tick", { power: 0.4 + 0.5 * (step / steps) });
        if (done) window.clearInterval(ticking);
      }, every);
    }, wait);
    return () => { window.clearTimeout(start); window.clearInterval(ticking); };
  }, [target, steps, every, wait, calm, play]);
  return value;
}
