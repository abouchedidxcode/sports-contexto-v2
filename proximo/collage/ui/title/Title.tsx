"use client";
import { useEffect, useRef, useState } from "react";
import { TEST_ID, type GameView, type StageFrame, type TestId } from "../../contract";
import { useFrame } from "../layout/useFrame";
import { useCover } from "../layout/useCover";
import type { View } from "../layout/shape";
import { Mark } from "../marks/Mark";
import { Underline } from "../marks/Underline";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { Press } from "../parts/Press";
import { useTools } from "../parts/tools";
import { Switches } from "../round/Switches";
import { startPlan, type Start } from "../words/start";
import { Masthead } from "./Masthead";

const FOOT: Look = { kind: "panel", tone: "night" };
const PLAY: Look = { kind: "label", top: "top", under: "under" };
const STREAK: Look = { kind: "burst", tone: "under", points: 13, deep: 0.17 };
const SLIP: Look = { kind: "scrap", tone: "cream", tear: 4, sides: "ends", wear: 0 };
const TEST: Readonly<Record<Start, TestId>> = { daily: TEST_ID.playDaily, random: TEST_ID.playRandom, resume: TEST_ID.playRandom };

export interface TitleProps {
  view: GameView;
  seen: View;
  onFrame: (frame: StageFrame) => void;
  menuOpen: boolean;
  onMenu: () => void;
}

/** The cover of the magazine: its name, the seven in the middle, and one thing to press. */
export function Title({ view, seen, onFrame, menuOpen, onMenu }: TitleProps): React.ReactElement {
  const { actions } = useTools();
  const { title, stats } = view;
  const plan = startPlan(title, stats);
  const [dealing, setDealing] = useState(false);
  const name = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const cover = useCover({ strip: name, dock: foot }, seen);
  useFrame(onFrame, seen, cover);
  useEffect(() => { if (title.error) setDealing(false); }, [title.error]);
  const start = (does: Start): void => {
    if (does === "daily") actions.playDaily();
    else if (does === "resume") actions.resumeRandom();
    else { setDealing(true); actions.playRandom(); }
  };
  const waits = (does: Start): boolean => (does === "random" ? dealing : !title.dailyReady);
  return (
    <main className="cg-title" data-testid={TEST_ID.title}>
      <div className="cg-corner"><Switches muted={view.muted} menuOpen={menuOpen} onMenu={onMenu} /></div>
      <div className="cg-title-name" ref={name}><Masthead /></div>
      <div className="cg-title-foot" ref={foot}>
        <Paper look={FOOT} seed="cover foot" className="cg-title-paper">
          {plan.streak > 0 && <Paper as="p" look={STREAK} seed="streak" tilt={11} className="cg-streak"><Mark name="flame" size={20} /><span>Streak <b>{plan.streak}</b></span></Paper>}
          <h1 className="cg-title-line"><span>Guess the NBA player.</span> <span>Connect <Underline seed="seven" passes={2}>the seven.</Underline></span></h1>
          {title.error && <Paper as="p" look={SLIP} seed="trouble" tilt={-0.6} className="cg-title-trouble" role="alert">{title.error}</Paper>}
          <Press look={PLAY} seed="play" tilt={-1.4} className="cg-play" cue="ui.pick" testId={TEST[plan.first.does]} disabled={waits(plan.first.does)} onPress={() => start(plan.first.does)}>
            {waits(plan.first.does) ? "Loading..." : plan.first.label}
          </Press>
          {plan.caption && <p className="cg-title-caption">{plan.caption}</p>}
          <div className="cg-title-more">
            <Press className="cg-inked" testId={TEST[plan.second.does]} disabled={waits(plan.second.does)} onPress={() => start(plan.second.does)}>
              <Underline seed="second way" dry={0.5}>{waits(plan.second.does) ? "Loading..." : plan.second.label}</Underline>
            </Press>
            <Press className="cg-inked" cue="ui.open" onPress={actions.openHelp}><Underline seed="how to" dry={0.5}>How to play</Underline></Press>
          </div>
          <p className="cg-fine">Independent fan game. Not affiliated with or endorsed by the NBA, any team or any player.</p>
        </Paper>
      </div>
    </main>
  );
}
