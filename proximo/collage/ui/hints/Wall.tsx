"use client";
import { memo, useEffect, useRef } from "react";
import { HINT_LABELS } from "@/lib/shared/config";
import type { HintResult } from "@/lib/shared/types";
import { useTools } from "../parts/tools";
import { HintClip, type ClipSizes } from "./HintClip";

const LEFT = [1, 3];

/** The clippings beside the court. A new one is slapped on, the ones a page opens with come in one after the other. */
export const Wall = memo(function Wall({ hints, sizes, onOpen, children, switches }: {
  hints: readonly HintResult[]; sizes: ClipSizes; onOpen: (level: number) => void;
  /** The clock, first thing on the left. */
  children: React.ReactNode;
  /** Sound and menu, first thing on the right. Wide windows keep them in the corner instead. */
  switches?: React.ReactNode;
}): React.ReactElement {
  const { play } = useTools();
  const seen = useRef(hints.length);
  const newest = hints[hints.length - 1];
  useEffect(() => {
    if (hints.length <= seen.current || !newest) { seen.current = hints.length; return; }
    seen.current = hints.length;
    play("paper.slap", { pan: LEFT.includes(newest.level) ? -0.6 : 0.6, power: 0.8 });
    play("tape.stick", { pan: LEFT.includes(newest.level) ? -0.6 : 0.6, delay: 0.09, power: 0.5 });
  }, [hints, newest, play]);
  const side = (left: boolean): React.ReactElement[] => hints.filter((hint) => LEFT.includes(hint.level) === left)
    .map((hint) => <HintClip key={hint.level} hint={hint} sizes={sizes} order={hint.level} onOpen={() => onOpen(hint.level)} />);
  const fresh = hints.length > 1 && newest ? `${HINT_LABELS[newest.level - 1]}: ${newest.text}` : "";
  return (
    <>
      <div className="cg-side is-left">{children}<ul className="cg-hints" aria-label="Hints">{side(true)}</ul></div>
      <div className="cg-side is-right">{switches}<ul className="cg-hints" aria-label="Hints">{side(false)}</ul></div>
      <p className="cg-sr" aria-live="polite">{fresh}</p>
    </>
  );
});
