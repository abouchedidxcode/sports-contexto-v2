"use client";
import { memo, useEffect, useRef, type RefObject } from "react";
import { HINT_LABELS } from "@/lib/shared/config";
import type { HintResult } from "@/lib/shared/types";
import { useTools } from "../parts/tools";
import { HintClip } from "./HintClip";

/** Where each hint hangs: -1 left, 1 right. The jerseys hang in the middle, and the last hint goes over the clock that has nothing left to count. */
const PAN: Readonly<Record<number, number>> = { 1: -0.6, 2: 0, 3: 0.6, 4: -0.6 };

/** The band of paper above everybody's heads. A new clipping is slapped on, the ones a page opens with come in one after the other. */
export const Wall = memo(function Wall({ hints, stacked, onOpen, hungRef, children }: {
  hints: readonly HintResult[];
  /** Room for the position on two lines. */
  stacked: boolean;
  onOpen: (level: number) => void;
  /** The row of jerseys: the court makes room below it. */
  hungRef: RefObject<HTMLElement | null>;
  /** The clock. */
  children: React.ReactNode;
}): React.ReactElement {
  const { play } = useTools();
  const seen = useRef(hints.length);
  const newest = hints[hints.length - 1];
  useEffect(() => {
    if (hints.length <= seen.current || !newest) { seen.current = hints.length; return; }
    seen.current = hints.length;
    const pan = PAN[newest.level] ?? 0;
    play("paper.slap", { pan, power: 0.8 });
    play("tape.stick", { pan, delay: 0.09, power: 0.5 });
  }, [hints, newest, play]);
  const fresh = hints.length > 1 && newest ? `${HINT_LABELS[newest.level - 1]}: ${newest.text}` : "";
  return (
    <div className="cg-wall">
      {children}
      <ul className="cg-hints" aria-label="Hints">
        {hints.map((hint) => <HintClip key={hint.level} hint={hint} stacked={stacked} onOpen={onOpen} hungRef={hint.level === 2 ? hungRef : undefined} />)}
      </ul>
      <p className="cg-sr" aria-live="polite">{fresh}</p>
    </div>
  );
});
