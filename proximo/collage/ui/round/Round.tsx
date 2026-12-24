"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameView, StageFrame } from "../../contract";
import { GuessList } from "../guesses/GuessList";
import { GuessPage } from "../guesses/GuessPage";
import { HintPage } from "../hints/HintPage";
import { Wall } from "../hints/Wall";
import { useCover } from "../layout/useCover";
import { useFrame } from "../layout/useFrame";
import { viewVars, type View } from "../layout/shape";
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

const COLUMN: Look = { kind: "strip", from: "right", tone: "news" };

export interface RoundProps {
  view: GameView;
  seen: View;
  onFrame: (frame: StageFrame) => void;
  onTyping: (typing: boolean) => void;
}

/** A round, laid out around the court. Everything here is paper lying on the picture, and the middle stays free. */
export function Round({ view, seen, onFrame, onTyping }: RoundProps): React.ReactElement | null {
  const { actions, play } = useTools();
  const [listed, setListed] = useState(false);
  const [opened, setOpened] = useState<"guesses" | "hints" | null>(null);
  const [chosen, setChosen] = useState(1);
  const strip = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const hung = useRef<HTMLElement>(null);
  const wide = seen.shape === "wide";
  const teams = view.round?.hints.some((hint) => hint.level === 2) ?? false;
  const cover = useCover({ strip, dock, hung: wide || !teams ? undefined : hung }, seen);
  useFrame(onFrame, seen, cover);
  const openHint = useCallback((level: number): void => { setChosen(level); setOpened("hints"); }, []);
  const openAll = useCallback((): void => setOpened("guesses"), []);
  const close = useCallback((): void => setOpened(null), []);
  useEffect(() => {
    if (opened === null) return undefined;
    actions.pageOver(true);
    return () => actions.pageOver(false);
  }, [opened, actions]);
  const { round, latest, focused, meta } = view;
  const pointed = useMemo(() => round?.guesses.find((guess) => guess.guessId === focused) ?? null, [round, focused]);
  if (!round) return null;
  return (
    <main className="cg-round" style={viewVars(seen)} data-testid={TEST_ID.round} data-keyboard={seen.keyboard || undefined} data-listed={listed || undefined} data-entering={view.entering || undefined} data-guessed={round.guesses.length > 0 || undefined}>
      <div className="cg-strip-place" ref={strip}><Strip rounds={view.state.rounds} current={meta.index} where={whereLine(meta)} random={view.mode === "practice"} score={view.score} /></div>
      <Wall hints={round.hints} stacked={wide} onOpen={openHint} hungRef={hung}>
        <Clock clock={view.clock} worth={view.stakes.worthNow} />
      </Wall>
      <Dock round={round} rounds={view.state.rounds} index={meta.index} view={seen} worth={view.stakes.worthNow} after={view.stakes.afterNextHint} items={view.items} guessed={view.guessed} solved={view.solved} busy={view.busy}
        error={view.error} note={view.note} nextHint={view.nextHint} calm={view.calm} latest={pointed ?? latest} pointed={pointed !== null} onAll={openAll} onTyping={onTyping} onListed={setListed} dockRef={dock} />
      {wide && (
        <aside className="cg-column">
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
