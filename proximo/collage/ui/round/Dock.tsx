"use client";
import { memo, useCallback, useRef, type RefObject } from "react";
import type { RoundState } from "@/lib/client/gauntletState";
import type { GuessResult } from "@/lib/shared/types";
import type { GameView } from "../../contract";
import { Latest } from "../guesses/Latest";
import type { View } from "../layout/shape";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { Search } from "../search/Search";
import { Clue } from "./Clue";
import { Moves } from "./Moves";

const PANEL: Look = { kind: "panel", staples: true, tape: [{ corner: "tl", long: 84, turn: -3, dx: 46, dy: -5 }] };
const LINE: Look = { kind: "panel" };

export type DockView = Pick<GameView, "items" | "guessed" | "solved" | "busy" | "error" | "note" | "nextHint" | "calm">;

export interface DockProps extends DockView {
  round: RoundState;
  rounds: readonly RoundState[];
  index: number;
  view: View;
  worth: number;
  after: number | null;
  latest: GuessResult | null;
  pointed: boolean;
  onAll: () => void;
  onTyping: (typing: boolean) => void;
  onListed: (listed: boolean) => void;
  dockRef: RefObject<HTMLDivElement | null>;
}

/** How many names fit above the line you type on. */
function roomFor(view: View): number {
  if (view.shape === "wide") return view.height >= 720 ? 7 : 5;
  if (view.shape === "low") return 3;
  return view.height >= 560 ? 4 : 3;
}

/** The sheet the game is played on: the clue, the line to write on, and the two things you can do instead. */
export const Dock = memo(function Dock(props: DockProps): React.ReactElement {
  const { round, rounds, index, view, worth, after, nextHint, busy, latest, pointed, onAll, onTyping, onListed, dockRef } = props;
  const input = useRef<HTMLInputElement>(null);
  const pass = useRef<HTMLButtonElement>(null);
  const wide = view.shape === "wide";
  const focused = useCallback((now: boolean): void => onTyping(now), [onTyping]);
  return (
    <div className="cg-dock" ref={dockRef}>
      <Paper look={view.keyboard ? LINE : PANEL} seed="panel" className="cg-panel">
        <Clue round={round} rounds={rounds} index={index} wide={wide} />
        <Search items={props.items} guessed={props.guessed} solved={props.solved} busy={busy} most={roomFor(view)} counted={wide} calm={props.calm} eager={wide} inputRef={input} onFocused={focused} onListed={onListed} />
        <Moves next={nextHint} worth={worth} after={after} busy={busy} passRef={pass} />
        {!wide && <Latest guess={latest} pointed={pointed} count={round.guesses.length} onOpen={onAll} />}
        {props.note && <p className="cg-note" role="status">{props.note}</p>}
        {props.error && <p className="cg-note is-error" role="alert">{props.error}</p>}
      </Paper>
    </div>
  );
});
