"use client";
import { Mark } from "../marks/Mark";
import type { Look } from "../paper/looks";
import { Press } from "../parts/Press";

const LOOK: Look = { kind: "snip", tone: "night", wear: 0.4, lift: 0.7 };

/** Closes the page it is on. Always in the same corner. */
export function CloseButton({ of, onPress }: { of: string; onPress: () => void }): React.ReactElement {
  return <Press look={LOOK} seed={`close ${of}`} tilt={3} className="cg-close" cue="ui.close" onPress={onPress} aria-label={`Close ${of}`}><Mark name="close" size={20} /><span>Close</span></Press>;
}
