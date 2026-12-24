"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

export interface PresenceProps {
  show: boolean;
  /** How long the way out takes. The style sheet plays it on `[data-leaving]`. */
  ms?: number;
  children: ReactNode;
}

/** What is leaving is no longer part of the game, so tests that look for a screen find the new one only. */
const unmark = (leaving: HTMLDivElement | null): void => leaving?.querySelectorAll("[data-testid]").forEach((marked) => marked.removeAttribute("data-testid"));

/** Keeps something on the page just long enough to leave properly. While it leaves it can not be used or read any more. */
export function Presence({ show, ms = 220, children }: PresenceProps): React.ReactElement | null {
  const [leaving, setLeaving] = useState(false);
  const kept = useRef<ReactNode>(null);
  const shown = useRef(show);
  if (show) kept.current = children;

  useEffect(() => {
    const was = shown.current;
    shown.current = show;
    if (show) { setLeaving(false); return undefined; }
    if (!was) return undefined;
    setLeaving(true);
    const timer = window.setTimeout(() => { kept.current = null; setLeaving(false); }, ms);
    return () => window.clearTimeout(timer);
  }, [show, ms]);

  if (show) return <div className="cg-presence">{children}</div>;
  if (kept.current === null || (!leaving && !shown.current)) return null;
  return <div ref={unmark} className="cg-presence" data-leaving="" inert>{kept.current}</div>;
}
