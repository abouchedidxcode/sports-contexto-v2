"use client";
import { useEffect, useRef } from "react";
import { sfx } from "@/lib/client/sfx";
import { clockHints, type RoundState } from "@/lib/client/gauntletState";
import { ROUND_COUNT, type RoundMeta } from "@/engine/gauntlet";
import { GlossIcon } from "./GlossIcon";
import { Jersey } from "./Jersey";
import { linkPredicate, linkSentence } from "./linkText";
import { LinkArt } from "./LinkArt";
import { PointsLadder } from "./PointsLadder";
import { franchiseJersey } from "./jerseyTrim";
import { useCountUp } from "./useCountUp";
import { formatPoints } from "@/lib/shared/format";
import { ForesightStrip, foresightBeats } from "./ForesightStrip";

/**
 * After a round: celebrate the answer, show how they connect to the chain, then set up the next player with its
 * starting clue so nothing has to be remembered from this screen.
 */
export function RoundClear({ meta, round, last, onNext }: { meta: RoundMeta; round: RoundState; last: boolean; onNext: () => void }): React.ReactElement {
  const answer = round.answer;
  const solved = round.status === "solved";
  const points = useCountUp(round.points);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (solved) sfx.clear(); heading.current?.focus(); }, [solved]);
  const next = round.nextCarry;
  const showNext = !last && next !== null && answer !== null;
  const hasSide = showNext || (answer !== null && round.links.length > 0);
  /* With a side column the next step sits under Next up (desktop: bottom of the right column; phones: end of the stack). */
  const continueBar = <div className="continue-bar"><button className="btn go big" onClick={() => { sfx.click(); onNext(); }}>{last ? "See your chain" : "Continue"}</button></div>;
  return (
    <section className="clear plate" role="status" aria-label={solved ? "Player found" : "Player passed"}>
      <div className="clear-head">
        <p className="display tag">{solved ? "Found it" : "Next time"}</p>
        {solved && <div className="stars" aria-hidden="true">{[0, 1, 2].map((i) => <GlossIcon key={i} kind="star" size={i === 1 ? 34 : 26} />)}</div>}
      </div>
      <div className={`clear-grid${hasSide ? " has-side" : ""}`}>
        <div className="clear-main">
          <div className="reveal">
            <div className="chip seat spotlit"><Jersey {...franchiseJersey(answer?.franchise ?? "")} label={answer?.franchise ?? ""} scale={9} /></div>
            <div>
              <h2 ref={heading} className="display reveal-name" tabIndex={-1}>{answer?.name ?? "Mystery player"}</h2>
              {answer && <p className="dim reveal-meta">{answer.years ? `${answer.years} · ` : ""}{answer.teams.join(", ")}</p>}
              {answer?.note && <p className="note">{answer.note}</p>}
            </div>
          </div>
          <div className="tally">
            <div><span className="hud-k">GUESSES</span><b className="num">{round.guesses.length}</b></div>
            <div><span className="hud-k">POINTS</span><b className="num score">+{formatPoints(points)}</b></div>
          </div>
          {foresightBeats(round).length > 0 && <div className="foresight-stack">{foresightBeats(round).map((beat) => <ForesightStrip key={beat.kind} beat={beat} />)}</div>}
          <div className="points-how">
            <PointsLadder hints={solved ? clockHints(round) : null} />
          </div>
        </div>
        {hasSide && (
          <div className="clear-side">
            {answer && round.links.length > 0 && (
              <div className="why plate thin">
                <p className="carry-k display">How they connect</p>
                <LinkArt links={round.links} to={answer} sentence={(link) => linkSentence(answer.name, link.text)} />
              </div>
            )}
            {showNext && next && (
              <div className="nextup plate thin">
                <p className="carry-k display">Next up: <span className="nowrap">player {meta.index + 1} of {ROUND_COUNT}</span></p>
                {next.links.length > 0
                  ? <LinkArt links={next.links} to={meta.index + 1} sentence={(link, i) => `${i > 0 ? "And also " : "The next player "}${linkPredicate(link.text)}`} />
                  : <p>A new mystery player.</p>}
              </div>
            )}
            {continueBar}
          </div>
        )}
      </div>
      {!hasSide && continueBar}
    </section>
  );
}
