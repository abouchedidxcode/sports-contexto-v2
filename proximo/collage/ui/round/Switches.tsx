"use client";
import { memo } from "react";
import { TEST_ID } from "../../contract";
import { Mark } from "../marks/Mark";
import type { Look } from "../paper/looks";
import { Press } from "../parts/Press";
import { useTools } from "../parts/tools";

const SOUND: Look = { kind: "snip", tone: "cream", clip: true, lift: 0.9 };
const MENU: Look = { kind: "snip", tone: "news", lift: 0.9 };

/** Sound and menu, in plain sight on every screen. */
export const Switches = memo(function Switches({ muted, menuOpen, onMenu }: { muted: boolean; menuOpen: boolean; onMenu: () => void }): React.ReactElement {
  const { actions } = useTools();
  return (
    <div className="cg-switches">
      <Press look={SOUND} seed="sound switch" tilt={-3} className="cg-switch" testId={TEST_ID.sound} onPress={actions.toggleSound} role="switch" aria-checked={!muted} aria-label={`Sound: ${muted ? "off" : "on"}`}>
        <Mark name={muted ? "soundOff" : "sound"} size={26} />
      </Press>
      <Press look={MENU} seed="menu switch" tilt={2.6} className="cg-switch" cue="ui.open" testId={TEST_ID.menu} onPress={onMenu} aria-label="Menu" aria-haspopup="dialog" aria-expanded={menuOpen}>
        <Mark name="menu" size={26} />
      </Press>
    </div>
  );
});
