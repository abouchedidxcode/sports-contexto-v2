"use client";
import { Fragment, useCallback, useEffect, useRef } from "react";
import { linkSentence } from "@/components/arcade/linkText";
import { ROUND_COUNT } from "@/engine/gauntlet";
import { TEST_ID, type GameView, type StageFrame } from "../../contract";
import type { View } from "../layout/shape";
import { useCover } from "../layout/useCover";
import { useFrame } from "../layout/useFrame";
import { Headline } from "../marks/Headline";
import { Underline } from "../marks/Underline";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { Press } from "../parts/Press";
import { useTools } from "../parts/tools";
import { careerText, foresightLines, howText, linkedPlayers, paceText } from "../words/found";
import { NextUp } from "./NextUp";
import { Points } from "./Points";
import { useEnter } from "./useEnter";

const PLATE: Look = { kind: "scrap", tone: "night", tear: 8, sides: "ends", wear: 0.5, lift: 1.6 };
const HOW: Look = { kind: "snip", tone: "cream", lift: 0.9 };
const CARD: Look = { kind: "panel", staples: true };
const CALLED: Look = { kind: "scrap", tone: "star", tear: 4, sides: "ends", wear: 0.4 };
const NEXT: Look = { kind: "label", top: "top", under: "under" };

export interface FoundProps {
  view: GameView;
  seen: View;
  onFrame: (frame: StageFrame) => void;
  /** Something lies over the page, so the keys belong to that. */
  idle: boolean;
}

/** The player is out in the open. The stage shows them, this names them, counts the points and hands over to the next one. */
export function Found({ view, seen, onFrame, idle }: FoundProps): React.ReactElement | null {
  const { actions, play } = useTools();
  const { round, meta, state, calm } = view;
  const card = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLHeadingElement>(null);
  const cover = useCover({ dock: card }, seen, seen.shape !== "tall");
  useFrame(onFrame, seen, cover);
  const blocked = view.reviewing !== null || view.statsOpen || view.help !== null || idle;
  const go = useCallback((): void => { play("paper.page", { power: 0.8 }); actions.next(); }, [actions, play]);
  useEnter(go, !blocked);
  useEffect(() => { name.current?.focus({ preventScroll: true }); play("paper.slap", { power: 0.7 }); }, [play]);
  if (!round) return null;
  const { answer } = round;
  const solved = round.status === "solved";
  const wide = seen.shape === "wide";
  const small = seen.shape === "low" || (seen.shape === "tall" && seen.full < 720);
  const linked = linkedPlayers(round);
  return (
    <main className="cg-found" data-testid={TEST_ID.found} data-passed={!solved || undefined}>
      <section className="cg-card" ref={card} role="status" aria-label={solved ? "Player found" : "Player passed"}>
        <div className="cg-plate-place">
          <Paper look={PLATE} seed="name plate" tilt={-1.4} className="cg-plate">
            <Headline text={answer?.name ?? "Mystery player"} one={wide ? 86 : small ? 54 : 64} two={wide ? 70 : small ? 40 : 53} headingRef={name} testId={TEST_ID.foundName} />
          </Paper>
          <Paper as="p" look={HOW} seed="how" tilt={-2.6} className="cg-how">{howText(round)}</Paper>
          {solved && <Points points={round.points} calm={calm} />}
        </div>
        <Paper look={CARD} seed="card" className="cg-card-paper">
          {!solved && <p className="cg-card-pace">{paceText(round)}</p>}
          {foresightLines(round).map(({ bonus, line }) => <Paper key={line} as="p" look={CALLED} seed={line} tilt={-0.6} className="cg-called"><b>Foresight{bonus}:</b> {line}</Paper>)}
          {answer && (
            <div className="cg-card-line">
              <p>{linked.length > 0 && !wide ? <>Linked to {linked.map(({ name: other }, i) => <Fragment key={other}>{i > 0 && ", "}<b>{other}</b></Fragment>)}</> : careerText(answer)}</p>
              <Press className="cg-inked cg-details" cue="ui.open" aria-haspopup="dialog" onPress={() => actions.review(meta.index)}><Underline seed="details" dry={0.4}>Details</Underline></Press>
            </div>
          )}
          {wide && answer && round.links.length > 0 && (
            <div className="cg-card-links">
              <h3 className="cg-kicker">How they connect</h3>
              {round.links.map((link) => <p key={link.text}>{linkSentence(answer.name, link.text)}</p>)}
            </div>
          )}
          {meta.index < ROUND_COUNT && <NextUp rounds={state.rounds} index={meta.index} head={wide ? 78 : 54} />}
          <Press look={NEXT} seed="onwards" tilt={-1.1} className="cg-go" cue={null} testId={TEST_ID.next} onPress={go}>{meta.index === ROUND_COUNT ? "See your chain" : "Next player"}</Press>
        </Paper>
      </section>
    </main>
  );
}
