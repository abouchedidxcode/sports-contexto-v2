"use client";
import { memo } from "react";
import { DECK_TABS } from "@/components/arcade/ClueDeck";
import { eraHint, factHint, identifierHint, pathHint } from "@/lib/client/visualHints";
import type { HintResult } from "@/lib/shared/types";
import { TEST_ID } from "../../contract";
import { Letters } from "../marks/Letters";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { Press } from "../parts/Press";
import { BasicsClip } from "./BasicsClip";
import { FactClip } from "./FactClip";
import { TeamsClip } from "./TeamsClip";

const PLAIN: Look = { kind: "scrap", tone: "cream", tear: 5, wear: 0, staple: true };

/** Sizes of the drawings: beside a phone's court, or on a desktop wall. */
export interface ClipSizes { jersey: number; fact: number; letters: number }

function drawingOf(hint: HintResult, sizes: ClipSizes): React.ReactElement | null {
  if (hint.level === 1) { const era = eraHint(hint.text); return era && <BasicsClip era={era} />; }
  if (hint.level === 2) { const path = pathHint(hint.text); return path && <TeamsClip path={path} size={sizes.jersey} />; }
  if (hint.level === 4) {
    const known = identifierHint(hint.text);
    return known && (
      <span className="cg-initials">
        <Letters word={known.letters.join("")} size={sizes.letters} seed={hint.text} />
        {known.fact.label && <FactClip fact={known.fact} size={sizes.fact * 0.72} slip tilt={2} />}
      </span>
    );
  }
  return <FactClip fact={factHint(hint.text)} size={sizes.fact} />;
}

/** One hint, pinned beside the court. A tap opens it large. Wording nobody has drawn yet is shown as it was written. */
export const HintClip = memo(function HintClip({ hint, sizes, order, onOpen }: { hint: HintResult; sizes: ClipSizes; order: number; onOpen: () => void }): React.ReactElement {
  const drawing = drawingOf(hint, sizes);
  return (
    <li className={`cg-hint is-${hint.level}`} data-testid={TEST_ID.hintCard} style={{ "--order": order } as React.CSSProperties}>
      <Press className="cg-hint-open" cue="ui.open" onPress={onOpen} aria-haspopup="dialog">
        <span className="cg-sr">{DECK_TABS[hint.level - 1]}: {hint.text}</span>
        <span aria-hidden="true" className="cg-hint-art">{drawing ?? <Paper as="span" look={PLAIN} seed={hint.text} tilt={-2} className="cg-hint-plain">{hint.text}</Paper>}</span>
      </Press>
    </li>
  );
});
