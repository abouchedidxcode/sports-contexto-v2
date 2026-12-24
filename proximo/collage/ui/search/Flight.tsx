"use client";
import { useEffect, useRef } from "react";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";

const CLIPPING: Look = { kind: "scrap", tone: "top", tear: 4, sides: "ends", wear: 0.35, lift: 2 };
const FLIGHT_MS = 300;

export interface Throw { key: number; name: string; left: number; top: number; width: number; height: number }

/** The picked name, thrown up to the court. It leaves at once, before anybody has answered. */
export function Flight({ thrown, calm, onEnd }: { thrown: Throw; calm: boolean; onEnd: (key: number) => void }): React.ReactElement {
  const paper = useRef<HTMLElement>(null);
  const done = useRef(onEnd);
  done.current = onEnd;
  useEffect(() => {
    const element = paper.current;
    if (!element) return undefined;
    const lean = thrown.key % 2 ? 1 : -1;
    const up = -Math.max(90, Math.min(thrown.top * 0.62, 210));
    const frames: Keyframe[] = calm
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
        { transform: "translate3d(0,0,0) rotate(0deg) scale(1)", opacity: 1 },
        { transform: `translate3d(${lean * 6}px,${up * 0.42}px,0) rotate(${lean * -5}deg) scale(1.04)`, opacity: 1, offset: 0.4 },
        { transform: `translate3d(${lean * 26}px,${up}px,0) rotate(${lean * 13}deg) scale(.62)`, opacity: 0 },
      ];
    const flight = element.animate(frames, { duration: calm ? 120 : FLIGHT_MS, easing: "cubic-bezier(.22,.7,.36,1)", fill: "forwards" });
    flight.onfinish = () => done.current(thrown.key);
    return () => flight.cancel();
  }, [thrown, calm]);
  return <Paper look={CLIPPING} seed="suggestion 0" paperRef={paper} className="cg-flight" aria-hidden="true" style={{ left: thrown.left, top: thrown.top, width: thrown.width, height: thrown.height }}>{thrown.name}</Paper>;
}
