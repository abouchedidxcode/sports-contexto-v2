"use client";
import type { GuessResult } from "@/lib/shared/types";
import { CloseButton } from "../pages/CloseButton";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { GuessList } from "./GuessList";

const PAGE: Look = { kind: "scrap", tone: "news", tear: 10, wear: 0, sides: "top", lift: 2 };

/** On a phone all guesses come up from below as one sheet of newsprint. */
export function GuessPage({ guesses, latestId, focused, onClose }: { guesses: readonly GuessResult[]; latestId: string | null; focused: string | null; onClose: () => void }): React.ReactElement {
  return (
    <Paper look={PAGE} seed="guess page" className="cg-guess-page">
      <CloseButton of="Your guesses" onPress={onClose} />
      <GuessList guesses={guesses} latestId={latestId} focused={focused} />
    </Paper>
  );
}
