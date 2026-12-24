"use client";
import { formatPoints } from "@/lib/shared/format";
import { useEffect, useRef } from "react";
import { sfx } from "@/lib/client/sfx";
import { BANDS, FORESIGHT_BONUS, shotTier } from "@/engine/scoring";
import { ROUND_TITLES } from "@/engine/gauntlet";
import { effectiveStreak, type Stats } from "@/lib/client/stats";
import { band, clockHints, totalPoints, type GauntletState, type RoundState } from "@/lib/client/gauntletState";
import { BandLadder } from "./BandLadder";
import type { GauntletInfo } from "@/lib/shared/types";
import { Crown } from "./Crown";
import { GlossIcon } from "./GlossIcon";
import { linkSentence } from "./linkText";
import { ChainNetwork } from "./ChainNetwork";
import { ShareBox } from "./ShareBox";
import { TvGamesCard } from "./TvGamesCard";
import { useCountUp } from "./useCountUp";

const foresightNote = (r: RoundState): string => (r.status === "solved" && r.foresight > 0 ? ` · Foresight +${formatPoints(FORESIGHT_BONUS)}` : "");
const verdict = (r: RoundState): string =>
  `${r.status === "passed" ? "Passed" : `${shotTier(clockHints(r)).label} · ${r.guesses.length} guess${r.guesses.length === 1 ? "" : "es"}`}${foresightNote(r)}`;

/**
 * End of the night, v3.0: the score and its band side by side (the headline), sharing right under it, then one chain list
 * where each player carries its level, how it was found, the points and how it links back. Nothing is said twice.
 */
export function FinalResults({ info, state, stats, onPractice, onTitle }: { info: GauntletInfo; state: GauntletState; stats: Stats; onPractice: () => void; onTitle: () => void }): React.ReactElement {
  const total = totalPoints(state);
  const topBand = band(state) === BANDS[0]?.name;
  const shown = useCountUp(total, 14, 50);
  const daily = info.number !== null && info.number > 0;
  const section = useRef<HTMLElement>(null);
  useEffect(() => { sfx.final(); section.current?.focus(); }, []);

  return (
    <section ref={section} tabIndex={-1} className="final plate" aria-label="Final results">
      <div className="final-hero">
        <div className="final-scorebox">
          <div className="final-head">{topBand ? <Crown size={64} /> : <GlossIcon kind="trophy" size={40} />}<p className="display tag">Final score</p></div>
          <p className="big-score num" aria-label={`${formatPoints(total)} points`}>{formatPoints(shown)}</p>
          <p className="grade"><GlossIcon kind="crown" size={22} /> {band(state)}</p>
          {daily && stats.streak > 0 && <p className="dim final-streak">Daily streak {effectiveStreak(stats, info.number)}</p>}
        </div>
        <BandLadder total={total} />
      </div>
      <ShareBox info={info} state={state} />
      {daily && <TvGamesCard chain={state.rounds.flatMap((r) => (r.answer ? [r.answer] : []))} />}
      <div className="final-chain">
        <h3 className="final-chain-h">Your chain</h3>
        <ChainNetwork rounds={state.rounds} />
        <ol className="net" aria-label="How your seven players connect">
          {state.rounds.map((r, i) => (
            <li key={i} className={r.status === "passed" ? "is-passed" : undefined}>
              <span className="net-n">{i + 1}</span>
              <span className="net-main">
                <b className="net-name-line">{r.answer?.name ?? "?"}</b>
                <span className="net-meta">{ROUND_TITLES[i]} · {verdict(r)}</span>
                {r.links.map((l, k) => <span key={k} className="net-link">{linkSentence(r.answer?.name ?? "", l.text)}</span>)}
              </span>
              <b className="net-pts num">{r.points > 0 ? `+${formatPoints(r.points)}` : "0"}</b>
            </li>
          ))}
        </ol>
      </div>
      <div className="actions">
        <button className="btn big" onClick={onPractice}>Play another chain</button>
        <button className="btn quiet" onClick={onTitle}>Back to title</button>
      </div>
      {daily && <p className="dim final-foot">A new daily chain unlocks at midnight Eastern.</p>}
    </section>
  );
}
