"use client";
import { memo, type RefObject } from "react";
import { DECK_TABS } from "@/components/arcade/ClueDeck";
import { HINT_LABELS } from "@/lib/shared/config";
import { TEST_ID } from "../../contract";
import type { Look } from "../paper/looks";
import { Press } from "../parts/Press";
import { useTools } from "../parts/tools";

const PASS: Look = { kind: "snip", tone: "night", wear: 0.5, lift: 0.8 };
const REVEAL: Look = { kind: "label", top: "top", under: "under" };

export interface MovesProps {
  /** Level of the next hint, or null when all are showing. */
  next: number | null;
  worth: number;
  after: number | null;
  busy: boolean;
  passRef: RefObject<HTMLButtonElement | null>;
}

/** The thing to press: the next hint by name, with what it costs. */
function RevealButton({ next, worth, after, busy }: Omit<MovesProps, "passRef">): React.ReactElement | null {
  const { actions } = useTools();
  if (next === null) return null;
  const label = HINT_LABELS[next - 1] ?? "";
  return (
    <section aria-label="Next hint" className="cg-reveal">
      <Press look={REVEAL} seed="reveal" tilt={-1.6} cue="paper.rip" className="cg-reveal-button" testId={TEST_ID.hint} disabled={busy} onPress={actions.hint}
        aria-label={`Reveal Hint: ${label}. Hint ${next}: ${label}. Worth ${worth} now, ${after ?? 0} after.`}>
        <span className="cg-reveal-words">Reveal {DECK_TABS[next - 1]}</span>
        <span className="cg-reveal-price">−{worth - (after ?? 0)} pts</span>
      </Press>
    </section>
  );
}

/** Pass on the left, quiet. The next hint on the right, loud. */
export const Moves = memo(function Moves({ passRef, ...hint }: MovesProps): React.ReactElement {
  const { actions } = useTools();
  return (
    <div className="cg-moves">
      <Press look={PASS} seed="pass" tilt={1.2} className="cg-pass" cue="ui.open" testId={TEST_ID.pass} buttonRef={passRef} onPress={actions.askPass}>Pass</Press>
      <RevealButton {...hint} />
    </div>
  );
});
