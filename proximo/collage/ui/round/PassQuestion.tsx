"use client";
import { useRef } from "react";
import { TEST_ID } from "../../contract";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { Sheet } from "../pages/Sheet";
import { Press } from "../parts/Press";
import { useTools } from "../parts/tools";

const SCRAP: Look = { kind: "scrap", tone: "cream", tear: 9, wear: 0, lift: 2, tape: [{ corner: "top", long: 84, turn: -2 }] };
const KEEP: Look = { kind: "label", top: "top", under: "under" };
const YES: Look = { kind: "snip", tone: "night", wear: 0.5 };

/** Pass asks first. Staying is the easy answer. */
export function PassQuestion({ open }: { open: boolean }): React.ReactElement {
  const { actions } = useTools();
  const keep = useRef<HTMLButtonElement>(null);
  return (
    <Sheet open={open} label="Pass this player" onClose={actions.keepPlaying} from="bottom" className="cg-ask" first={keep}>
      <Paper look={SCRAP} seed="pass question" tilt={-1} className="cg-ask-paper">
        <h2 className="cg-ask-title">Pass this player for 0 points?</h2>
        <p className="cg-ask-sub">You will see who it was, then move on.</p>
        <div className="cg-ask-moves">
          <Press look={YES} seed="yes" tilt={1} className="cg-ask-yes" cue="paper.tear" testId={TEST_ID.passYes} onPress={actions.confirmPass}>Yes, reveal</Press>
          <Press look={KEEP} seed="keep" tilt={-1.4} className="cg-ask-keep" cue="ui.close" testId={TEST_ID.passKeep} buttonRef={keep} onPress={actions.keepPlaying}>Keep playing</Press>
        </div>
      </Paper>
    </Sheet>
  );
}
