"use client";
import { formatPoints } from "@/lib/shared/format";
import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/client/sfx";
import { shotTier } from "@/engine/scoring";
import { ROUND_TITLES } from "@/engine/gauntlet";
import { effectiveStreak, type Stats } from "@/lib/client/stats";
import { band, clockHints, totalPoints, type GauntletState } from "@/lib/client/gauntletState";
import { BandLadder } from "./BandLadder";
import type { GauntletInfo } from "@/lib/shared/types";
import { linkSentence } from "./linkText";
import { ShareBox } from "./ShareBox";
import { TvGamesCard } from "./TvGamesCard";
import { GlossIcon } from "./GlossIcon";
import { digitOn, roundJerseys } from "./chipColors";

/** The compact final screen: grade, score and the share row up front; the chain review and stats are one tap away. */
export function FinalCard({ info, state, stats, onPractice, onTitle, onStats }: { info: GauntletInfo; state: GauntletState; stats: Stats; onPractice: () => void; onTitle: () => void; onStats: () => void }): React.ReactElement {
  const total = totalPoints(state);
  const daily = info.number !== null && info.number > 0;
  const [review, setReview] = useState(false);
  const section = useRef<HTMLElement>(null);
  useEffect(() => { sfx.final(); section.current?.focus({ preventScroll: true }); }, []);
  return (
    <section ref={section} tabIndex={-1} className="found final-card-wrap" aria-label="Final results">
      <div className="found-card plate thin">
        <div className="found-head">
          <span className="found-trophy" aria-hidden="true"><GlossIcon kind="trophy" size={40} /></span>
          <div className="found-title">
            <p className="sec-label found-kicker">Chain complete</p>
            <p className="found-line"><b className="final-grade">{band(state)}</b></p>
          </div>
          <p className="found-points num" aria-label={`${formatPoints(total)} points`}>{formatPoints(total)} pts</p>
        </div>
        {daily && stats.streak > 0 && <p className="found-break">{`Daily streak ${effectiveStreak(stats, info.number)}`}</p>}
        <BandLadder total={total} />
        <ol className="result-strip" aria-label="Your seven players">
          {roundJerseys(state.rounds, state.current).map((color, i) => (
            <li key={i} className="rchip" style={{ background: color, color: digitOn(color) }}>{i + 1}<span className="sr-only"> {state.rounds[i]?.answer?.name ?? ""}{state.rounds[i]?.status === "passed" ? " (passed)" : ""}</span></li>
          ))}
        </ol>
        <ShareBox info={info} state={state} compact />
        {daily && <TvGamesCard chain={state.rounds.flatMap((r) => (r.answer ? [r.answer] : []))} />}
        <div className="expanders">
          <button type="button" className="found-more" aria-expanded={review} onClick={() => setReview((value) => !value)}>Chain review &#9662;</button>
          <button type="button" className="found-more" onClick={onStats}>Stats</button>
        </div>
        {review && (
          <ol className="final-review" aria-label="How your seven players connect">
            {state.rounds.map((r, i) => (
              <li key={i}>
                <b>{i + 1}. {r.answer?.name ?? "?"}</b> · {ROUND_TITLES[i]} · {r.status === "passed" ? "Passed" : `${shotTier(clockHints(r)).label} · ${r.guesses.length} guess${r.guesses.length === 1 ? "" : "es"}`} · {r.points}
                {r.links.map((l, k) => <span key={k} className="net-link">{linkSentence(r.answer?.name ?? "", l.text)}</span>)}
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="continue-bar">
        <button type="button" className="btn go big" onClick={onPractice}>Play another chain</button>
        <button type="button" className="btn quiet small" onClick={onTitle}>Back to title</button>
      </div>
    </section>
  );
}
