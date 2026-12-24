import { linkSentence } from "@/components/arcade/linkText";
import type { RoundState } from "@/lib/client/gauntletState";
import { formatPoints } from "@/lib/shared/format";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { Head } from "../parts/Head";
import { chainText, verdictText } from "../words/final";
import { Thread } from "./Thread";

const PAGE: Look = { kind: "page", tone: "cream", torn: "bottom" };

/** The seven on one string, each with how they were found and what ties them to the others. */
export function Chain({ rounds, wide }: { rounds: readonly RoundState[]; wide: boolean }): React.ReactElement {
  return (
    <Paper look={PAGE} seed="your chain" tilt={-0.5} className="cg-chain">
      <h2 className="cg-page-title">Your chain</h2>
      <p className="cg-chain-sum">{chainText(rounds)}</p>
      <ol aria-label="How your seven players connect">
        {rounds.map((round, i) => (
          <li key={i} className="cg-chain-row" data-passed={round.status === "passed" || undefined}>
            {i < rounds.length - 1 && <Thread seed={`thread ${i}`} />}
            {round.answer ? <Head id={round.answer.id} size={wide ? 92 : 78} grey={round.status === "passed"} className="cg-chain-head" /> : <span />}
            <div className="cg-chain-words">
              <h3>{round.answer?.name ?? "?"}</h3>
              <p className="cg-chain-verdict">{verdictText(round, i)}</p>
              {round.links.map((link) => <p key={link.text} className="cg-chain-link">{linkSentence(round.answer?.name ?? "", link.text)}</p>)}
            </div>
            <b className="cg-chain-points">{round.points > 0 ? `+${formatPoints(round.points)}` : "0"}</b>
          </li>
        ))}
      </ol>
    </Paper>
  );
}
