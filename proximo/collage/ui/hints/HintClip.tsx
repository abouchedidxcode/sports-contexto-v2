"use client";
import { memo, type RefObject } from "react";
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

const PLAIN: Look = { kind: "scrap", tone: "cream", tear: 4, wear: 0, staple: true };

export interface HintClipProps {
  hint: HintResult;
  stacked: boolean;
  onOpen: (level: number) => void;
  hungRef?: RefObject<HTMLElement | null>;
}

/** Initials with nothing else to say hang over the clock by themselves. */
const isAlone = ({ level, text }: HintResult): boolean => level === 4 && identifierHint(text)?.fact.label === "";

function drawingOf({ hint, stacked, hungRef }: HintClipProps): React.ReactElement | null {
  if (hint.level === 1) { const era = eraHint(hint.text); return era && <BasicsClip era={era} stacked={stacked} />; }
  if (hint.level === 2) { const path = pathHint(hint.text); return path && <TeamsClip path={path} hungRef={hungRef} />; }
  if (hint.level === 4) {
    const known = identifierHint(hint.text);
    return known && (
      <span className="cg-initials" data-count={known.letters.length}>
        <Letters word={known.letters.join("")} seed={hint.text} />
        {known.fact.label && <FactClip fact={known.fact} slip tilt={2} />}
      </span>
    );
  }
  return <FactClip fact={factHint(hint.text)} />;
}

/** One hint, pinned above the court. A tap opens it large. Wording nobody has drawn yet is shown as it was written. */
export const HintClip = memo(function HintClip(props: HintClipProps): React.ReactElement {
  const { hint, onOpen } = props;
  const drawing = drawingOf(props);
  return (
    <li className={`cg-hint is-${hint.level}`} data-alone={isAlone(hint) || undefined} data-testid={TEST_ID.hintCard} style={{ "--order": hint.level } as React.CSSProperties}>
      <Press className="cg-hint-open" cue="ui.open" onPress={() => onOpen(hint.level)} aria-haspopup="dialog">
        <span className="cg-sr">{DECK_TABS[hint.level - 1]}: {hint.text}</span>
        <span aria-hidden="true" className="cg-hint-art">{drawing ?? <Paper as="span" look={PLAIN} seed={hint.text} tilt={-2} className="cg-hint-plain">{hint.text}</Paper>}</span>
      </Press>
    </li>
  );
});
