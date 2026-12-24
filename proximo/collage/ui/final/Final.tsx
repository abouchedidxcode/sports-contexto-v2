"use client";
import { useEffect, useRef } from "react";
import { effectiveStreak } from "@/lib/client/stats";
import { TEST_ID, type GameView, type StageFrame } from "../../contract";
import type { View } from "../layout/shape";
import { useCover } from "../layout/useCover";
import { useFrame } from "../layout/useFrame";
import { Underline } from "../marks/Underline";
import type { Look } from "../paper/looks";
import { Press } from "../parts/Press";
import { useTools } from "../parts/tools";
import { Chain } from "./Chain";
import { Games } from "./Games";
import { Ladder } from "./Ladder";
import { Score } from "./Score";

const AGAIN: Look = { kind: "label", top: "top", under: "under" };
const HOME: Look = { kind: "snip", tone: "cream" };

export interface FinalProps {
  view: GameView;
  seen: View;
  onFrame: (frame: StageFrame) => void;
}

/** The last page. The seven stand above it on the stage, and everything about the night slides up over them. */
export function Final({ view, seen, onFrame }: FinalProps): React.ReactElement | null {
  const { actions } = useTools();
  const { info, state, stats, score, calm } = view;
  const page = useRef<HTMLElement>(null);
  const pile = useRef<HTMLDivElement>(null);
  const tall = seen.shape === "tall";
  const cover = useCover({ dock: tall ? pile : page }, seen, !tall);
  useFrame(onFrame, seen, cover);
  useEffect(() => { page.current?.focus({ preventScroll: true }); }, []);
  if (!info) return null;
  const daily = info.number !== null && info.number > 0;
  const streak = daily && stats.streak > 0 ? effectiveStreak(stats, info.number) : 0;
  return (
    <main className="cg-final">
      <section ref={page} className="cg-final-scroll" data-testid={TEST_ID.final} aria-label="Final results" tabIndex={-1}>
        <div className="cg-pile" ref={pile}>
          <Score info={info} state={state} total={score} streak={streak} calm={calm} />
          <div className="cg-pile-rest">
            <Ladder total={score} />
            <Chain rounds={state.rounds} wide={seen.shape === "wide"} />
            {daily && <Games chain={state.rounds.flatMap((round) => (round.answer ? [round.answer] : []))} />}
            <div className="cg-final-foot">
              <Press look={AGAIN} seed="another again" tilt={-1.2} className="cg-go" cue="paper.unfold" onPress={actions.playRandom}>Play another chain</Press>
              <div className="cg-final-ways">
                <Press look={HOME} seed="back to title" tilt={1} className="cg-way" cue="paper.page" testId={TEST_ID.home} onPress={actions.home}>Back to title</Press>
                <Press className="cg-inked" cue="ui.open" testId={TEST_ID.stats} onPress={actions.openStats}><Underline seed="stats link" dry={0.5}>Stats</Underline></Press>
              </div>
              {daily && <p className="cg-final-note">A new daily chain unlocks at midnight Eastern.</p>}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
