"use client";
import { linkSentence } from "@/components/arcade/linkText";
import { PLAYER_MAX, SHOT_TIERS } from "@/engine/scoring";
import { clockHints, type RoundState } from "@/lib/client/gauntletState";
import { formatPoints } from "@/lib/shared/format";
import { TEST_ID } from "../../contract";
import { Mark } from "../marks/Mark";
import { Headline } from "../marks/Headline";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { Head } from "../parts/Head";
import { useTools } from "../parts/tools";
import { calledIn, careerText, howText } from "../words/found";
import { inOrder, zoneText } from "../words/guess";
import { rankText } from "../words/titles";
import { CloseButton } from "./CloseButton";
import { Sheet } from "./Sheet";

const PAGE: Look = { kind: "page", tone: "cream", torn: "left", staples: true };
const PORTRAIT: Look = { kind: "scrap", tone: "top", tear: 7, wear: 0.4, dots: true };
const RESULT: Look = { kind: "snip", tone: "night", wear: 0.4 };

/** What every solve was worth, with this one marked. */
function Ladder({ round }: { round: RoundState }): React.ReactElement {
  const mine = round.status === "solved" ? Math.min(clockHints(round), SHOT_TIERS.length - 1) : null;
  return (
    <ol className="cg-worths" aria-label="Points by hints showing when you found the player">
      {SHOT_TIERS.map(({ hints, points }) => (
        <li key={hints} className={mine === hints ? "is-mine" : undefined} style={{ "--tall": points / PLAYER_MAX } as React.CSSProperties}>
          <b>{points}</b><span>{hints === 0 ? "No hints" : `${hints} hint${hints === 1 ? "" : "s"}`}</span>{mine === hints && <i>You</i>}
        </li>
      ))}
    </ol>
  );
}

/** Looking back at a player: who it was, how they connect, and the guesses that got you there. */
export function ReviewPage({ rounds, index }: { rounds: readonly RoundState[]; index: number | null }): React.ReactElement {
  const { actions } = useTools();
  const round = index === null ? null : rounds[index - 1] ?? null;
  const answer = round?.answer ?? null;
  const close = (): void => actions.review(null);
  return (
    <Sheet open={round !== null && answer !== null} label={`Player ${index ?? ""} review`} onClose={close} testId={TEST_ID.review} className="cg-review">
      {round && answer && index !== null && (
        <Paper look={PAGE} seed={`review ${index}`} tilt={-0.5} className="cg-page cg-review-page">
          <header className="cg-page-top"><h2 className="cg-kicker">Player {index} review</h2><CloseButton of={`Player ${index} review`} onPress={close} /></header>
          <div className="cg-review-who">
            <Paper look={PORTRAIT} seed={answer.id} tilt={-3} className="cg-review-photo"><Head id={answer.id} size={132} grey={round.status === "passed"} /></Paper>
            <div className="cg-review-name"><Headline text={answer.name} one={44} two={39} /><Paper as="p" look={RESULT} seed="review result" tilt={-1.5} className="cg-review-result">{round.status === "passed" ? "Passed (0 points)" : `${howText(round)}`}</Paper></div>
          </div>
          <p className="cg-review-career">{careerText(answer)}</p>
          {round.links.length > 0 && <ul className="cg-review-links">{round.links.map((link) => <li key={link.text}><Mark name="right" size={17} />{linkSentence(answer.name, link.text)}</li>)}</ul>}
          {answer.note && <p className="cg-review-note">{answer.note}</p>}
          <Ladder round={round} />
          <h3 className="cg-review-title">Your guesses ({round.guesses.length})</h3>
          <ol className="cg-review-guesses">
            {inOrder(round.guesses, "closest").map((guess) => (
              <li key={guess.guessId}><b>{rankText(guess.rank)}</b><span>{guess.guessName}{calledIn(rounds, index).includes(guess.guessId) && <em> Foresight +100</em>}</span><small>{zoneText(guess)}</small></li>
            ))}
          </ol>
          <p className="cg-sr">{formatPoints(round.points)} points</p>
        </Paper>
      )}
    </Sheet>
  );
}
