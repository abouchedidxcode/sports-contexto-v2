"use client";
import { useCallback, useMemo, useRef, useState } from "react";
import type { GameView, StageFrame } from "../../contract";
import { GuessList } from "../guesses/GuessList";
import { GuessPage } from "../guesses/GuessPage";
import { HintPage } from "../hints/HintPage";
import { Wall } from "../hints/Wall";
import type { ClipSizes } from "../hints/HintClip";
import { useCover } from "../layout/useCover";
import { useFrame } from "../layout/useFrame";
import type { View } from "../layout/shape";
import { Sheet } from "../pages/Sheet";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { useTools } from "../parts/tools";
import { spokenGuess } from "../words/guess";
import { whereLine } from "../words/titles";
import { TEST_ID } from "../../contract";
import { Clock } from "./Clock";
import { Dock } from "./Dock";
import { PassQuestion } from "./PassQuestion";
import { Strip } from "./Strip";
import { Switches } from "./Switches";

const COLUMN: Look = { kind: "strip", from: "right", tone: "news" };
const SMALL: ClipSizes = { jersey: 37, fact: 27, letters: 35 };
const LARGE: ClipSizes = { jersey: 54, fact: 38, letters: 52 };

export interface RoundProps {
  view: GameView;
  seen: View;
  onFrame: (frame: StageFrame) => void;
  onTyping: (typing: boolean) => void;
  menuOpen: boolean;
  onMenu: () => void;
}

/** A round, laid out around the court. Everything here is paper lying on the picture, and the middle stays free. */
export function Round({ view, seen, onFrame, onTyping, menuOpen, onMenu }: RoundProps): React.ReactElement | null {
  const { play } = useTools();
  const [listed, setListed] = useState(false);
  const [opened, setOpened] = useState<"guesses" | "hints" | null>(null);
  const [chosen, setChosen] = useState(1);
  const strip = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const column = useRef<HTMLElement>(null);
  const cover = useCover({ strip, dock, column }, seen);
  useFrame(onFrame, seen, cover);
  const openHint = useCallback((level: number): void => { setChosen(level); setOpened("hints"); }, []);
  const openAll = useCallback((): void => setOpened("guesses"), []);
  const close = useCallback((): void => setOpened(null), []);
  const { round, latest, focused, meta } = view;
  const pointed = useMemo(() => round?.guesses.find((guess) => guess.guessId === focused) ?? null, [round, focused]);
  if (!round) return null;
  const wide = seen.shape === "wide";
  const sizes = wide ? LARGE : SMALL;
  const switches = <Switches muted={view.muted} menuOpen={menuOpen} onMenu={onMenu} />;
  return (
    <main className="cg-round" data-testid={TEST_ID.round} data-listed={listed || undefined} data-entering={view.entering || undefined} data-guessed={round.guesses.length > 0 || undefined}>
      <div className="cg-strip-place" ref={strip}><Strip rounds={view.state.rounds} current={meta.index} where={whereLine(meta)} random={view.mode === "practice"} score={view.score} /></div>
      <Wall hints={round.hints} sizes={sizes} onOpen={openHint} switches={wide ? undefined : switches}>
        <Clock clock={view.clock} worth={view.stakes.worthNow} />
      </Wall>
      <Dock round={round} rounds={view.state.rounds} index={meta.index} view={seen} worth={view.stakes.worthNow} after={view.stakes.afterNextHint} items={view.items} guessed={view.guessed} solved={view.solved} busy={view.busy}
        error={view.error} note={view.note} nextHint={view.nextHint} calm={view.calm} latest={pointed ?? latest} pointed={pointed !== null} onAll={openAll} onTyping={onTyping} onListed={setListed} dockRef={dock} />
      {wide && <div className="cg-corner">{switches}</div>}
      {wide && (
        <aside className="cg-column" ref={column}>
          <Paper look={COLUMN} seed="results" className="cg-column-paper">
            {round.guesses.length > 0 ? <GuessList guesses={round.guesses} latestId={latest?.guessId ?? null} focused={focused} roomy /> : <p className="cg-column-empty">Your guesses land here. #1 is the closest.</p>}
          </Paper>
        </aside>
      )}
      <p className="cg-sr" aria-live="polite">{latest ? spokenGuess(latest) : ""}</p>
      <Sheet open={opened === "guesses" && !wide} label="Your guesses" onClose={() => { play("ui.close"); close(); }} from="bottom" className="cg-guess-sheet">
        <GuessPage guesses={round.guesses} latestId={latest?.guessId ?? null} focused={focused} onClose={close} />
      </Sheet>
      <Sheet open={opened === "hints"} label="Hints" onClose={() => { play("ui.close"); close(); }}><HintPage hints={round.hints} chosen={chosen} onClose={close} /></Sheet>
      <PassQuestion open={view.asking} />
    </main>
  );
}
