"use client";
import { useEffect } from "react";
import type { GauntletState } from "@/lib/client/gauntletState";
import type { GauntletInfo } from "@/lib/shared/types";
import { bandFor } from "@/engine/scoring";
import { formatPoints } from "@/lib/shared/format";
import { TEST_ID } from "../../contract";
import { Letters } from "../marks/Letters";
import { Mark } from "../marks/Mark";
import { Underline } from "../marks/Underline";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { Press } from "../parts/Press";
import { useCounted } from "../parts/useCounted";
import { useTools } from "../parts/tools";
import { featText } from "../words/final";
import { useShare } from "./useShare";

const PANEL: Look = { kind: "panel", staples: true, bottom: "torn" };
const STREAK: Look = { kind: "burst", tone: "under", points: 13, deep: 0.17 };
const SEND: Look = { kind: "label", top: "top", under: "under" };
const AGAIN: Look = { kind: "snip", tone: "night", wear: 0.5 };
const COUNT = { steps: 18, every: 48, wait: 260 } as const;
const BAND_MS = COUNT.wait + COUNT.steps * COUNT.every + 60;

export interface ScoreProps { info: GauntletInfo; state: GauntletState; total: number; streak: number; calm: boolean }

/** The headline of the last page: the score, what it is called, and sending it to a friend. */
export function Score({ info, state, total, streak, calm }: ScoreProps): React.ReactElement {
  const { actions, play } = useTools();
  const shown = useCounted(total, { ...COUNT, calm });
  const share = useShare(info, state);
  const band = bandFor(total);
  useEffect(() => {
    const timer = window.setTimeout(() => play("band.reveal"), calm ? 0 : BAND_MS);
    return () => window.clearTimeout(timer);
  }, [play, calm]);
  return (
    <Paper look={PANEL} seed="score sheet" className="cg-score" style={{ "--band-at": `${BAND_MS}ms` } as React.CSSProperties}>
      {streak > 0 && <Paper as="p" look={STREAK} seed="final streak" tilt={10} className="cg-streak cg-score-streak"><Mark name="flame" size={20} /><span>Daily streak <b>{streak}</b></span></Paper>}
      <p className="cg-kicker">Chain complete</p>
      <h1 className="cg-band" data-long={band.length > 8 || undefined}><span className="cg-sr">{band}</span>{band.split(" ").map((word) => <Letters key={word} word={word} seed={`band ${word}`} />)}</h1>
      <p className="cg-total"><span className="cg-sr">{formatPoints(total)} points</span><b aria-hidden="true" data-testid={TEST_ID.finalScore}>{formatPoints(shown)}</b><small aria-hidden="true">pts</small></p>
      <p className="cg-feat"><Underline seed="feat" dry={0.4}>{featText(total)}</Underline></p>
      {share.readable && <pre className="cg-share-text" aria-label="Your result as text">{share.text}</pre>}
      <div className="cg-final-moves">
        <Press look={AGAIN} seed="another" tilt={1.1} className="cg-again" cue="paper.unfold" testId={TEST_ID.again} onPress={actions.playRandom}>Play another chain</Press>
        <Press look={SEND} seed="share" tilt={-1.4} className="cg-share" testId={TEST_ID.share} onPress={share.score}>{share.canShare ? "Share score" : "Copy score"}</Press>
      </div>
      <div className="cg-final-more">
        <Press className="cg-inked" disabled={share.busy} testId={TEST_ID.shareImage} onPress={share.image}><Underline seed="share image" dry={0.5}>Share image</Underline></Press>
        {share.canShare && <Press className="cg-inked" onPress={share.copy}><Underline seed="copy" dry={0.5}>Copy</Underline></Press>}
      </div>
      <p role="status" className="cg-share-status">{share.status}</p>
    </Paper>
  );
}
