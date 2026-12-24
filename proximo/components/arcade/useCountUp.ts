"use client";
import { useEffect, useState } from "react";

/** Counts from 0 to target in whole steps (arcade scoreboard feel). Jumps straight to target for reduced motion. */
export function useCountUp(target: number, steps = 10, stepMs = 60): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (target === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setValue(target); return; }
    let step = 0;
    const id = window.setInterval(() => {
      step += 1;
      setValue(step >= steps ? target : Math.round((target * step) / steps));
      if (step >= steps) window.clearInterval(id);
    }, stepMs);
    return () => window.clearInterval(id);
  }, [target, steps, stepMs]);
  return value;
}
