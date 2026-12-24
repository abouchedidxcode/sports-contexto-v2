import { ROUND_COUNT } from "@/engine/gauntlet";
import { formatPoints } from "@/lib/shared/format";
import type { RoundState } from "@/lib/client/gauntletState";
import { ChainBoard } from "./ChainBoard";

/** One scoreboard card: score, level and closest rank, the seven-stage chain board, and (while a round is live) the mystery strip. */
export function Hud({ rounds, current, title, score, best, onReview, tint = false, now, over = false, children }: { /** The chain is finished, so there is no live player to name. */ over?: boolean; /** Where the player is, on one line with the score. */ now?: string; tint?: boolean; rounds: RoundState[]; current: number; title: string; score: number; best: number | null; onReview: (round: number) => void; children?: React.ReactNode }): React.ReactElement {
  return (
    <section className="hud plate thin" aria-label="Scoreboard">
      <div className="hud-top">
        <div className="hud-cell"><span className="hud-k">SCORE</span><b className="num score">{formatPoints(score)}</b></div>
        <span className="display hud-title">{children ? (title.startsWith("Random") ? "Random" : "") : title}</span>
        <div className="hud-cell right"><span className="hud-k">CLOSEST</span><b className="num best-n">{best === null ? "--" : `#${best.toLocaleString("en-US")}`}</b></div>
      </div>
      {now && <div className="hud-now" role="region" aria-label={over ? "Chain complete" : `Mystery player ${current} of ${ROUND_COUNT}`}><span>{now}</span><span>Score <b className="num">{formatPoints(score)}</b></span></div>}
      <ChainBoard rounds={rounds} current={current} onReview={onReview} tint={tint} />
      {children}
    </section>
  );
}
