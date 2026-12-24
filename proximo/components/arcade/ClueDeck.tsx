"use client";
import { useEffect, useRef, useState } from "react";
import type { HintResult } from "@/lib/shared/types";
import type { RoundState } from "@/lib/client/gauntletState";
import { HINT_COUNT, HINT_LABELS } from "@/lib/shared/config";
import { GlossIcon } from "./GlossIcon";
import { VisualHint } from "./VisualHint";

export const DECK_TABS = ["Basics", "Teams", "Signature", "Initials"];
const TAB_ICONS = ["player", "jersey", "star", "letter"] as const;

/**
 * The hint box, everything known about the player in one place: `lead` (the connection), one folder tab per hint, and the open
 * hint on a lit page joined to its tab. Swipe or tap a tab; each new hint slides itself in. A hint still to come wears a lock.
 */
export function ClueDeck({ round, lead }: { round: RoundState; lead: React.ReactNode }): React.ReactElement {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const byLevel = (level: number): HintResult | undefined => round.hints.find((hint) => hint.level === level);
  const shown = Array.from({ length: HINT_COUNT }, (_, i) => i + 1).filter((level) => level === 1 || byLevel(level));
  const newest = shown.length - 1;
  const goTo = (slide: number): void => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.current?.scrollTo({ left: slide * track.current.clientWidth, behavior: calm ? "auto" : "smooth" });
  };
  useEffect(() => { goTo(newest); }, [newest]);
  const open = useRef(0);
  const width = useRef(0);
  open.current = active;
  // A resize or rotation changes the slide width under the scroll position, so put the open hint back in view.
  useEffect(() => {
    const el = track.current;
    if (!el) return undefined;
    width.current = el.clientWidth;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === width.current) return;
      width.current = el.clientWidth;
      el.scrollTo({ left: open.current * width.current });
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const onScroll = (): void => { const el = track.current; if (el && el.clientWidth === width.current) setActive(Math.round(el.scrollLeft / el.clientWidth)); };
  return (
    <section className="deck" aria-label="Hints">
      <h3 className="deck-title"><GlossIcon kind="bulb" size={18} />Hints</h3>
      {lead}
      <div className="deck-tabs">
        {DECK_TABS.map((name, i) => {
          const slide = shown.indexOf(i + 1);
          const open = slide >= 0;
          return (
            <button key={name} type="button" className={`deck-tab${open ? "" : " is-locked"}`} disabled={!open} aria-current={open && slide === active ? "true" : undefined} aria-label={`${HINT_LABELS[i] ?? name}${open ? "" : ", not revealed yet"}`} onClick={() => goTo(slide)}>
              <GlossIcon kind={open ? TAB_ICONS[i]! : "lock"} size={18} plain={!open} />
              <span aria-hidden="true">{name}</span>
            </button>
          );
        })}
      </div>
      <div className={`deck-page${active === 0 ? " from-first" : ""}${shown[active] === HINT_COUNT ? " from-last" : ""}`}>
        <div className="deck-track" ref={track} onScroll={onScroll} tabIndex={0} role="group" aria-label="Revealed hints, swipe to move between them">
          {shown.map((level) => {
            const hint = byLevel(level);
            return (
              <div key={level} className={`deck-card is-${level}`}>
                {hint && <VisualHint hint={hint} />}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
