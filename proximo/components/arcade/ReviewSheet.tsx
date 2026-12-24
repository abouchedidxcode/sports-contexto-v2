import { Dialog } from "./Dialogs";
import { linkSentence } from "./linkText";
import { Jersey } from "./Jersey";
import { franchiseJersey } from "./jerseyTrim";
import { ZONE_LABEL } from "@/lib/shared/types";
import type { RoundState } from "@/lib/client/gauntletState";
import { ForesightTag } from "./RowTag";

/** Read-only look back at a finished round: who it was, how they connect, and the guesses that got you there. */
/** `called` lists guesses in this round that later turned out to be a solved player's answer (Foresight, D50). */
export function ReviewSheet({ round, index, onClose, called = [] }: { round: RoundState | null; index: number; onClose: () => void; called?: string[] }): React.ReactElement {
  const answer = round?.answer ?? null;
  const guesses = round ? [...round.guesses].sort((a, b) => a.rank - b.rank) : [];
  return (
    <Dialog open={round !== null && answer !== null} onClose={onClose} title={`Player ${index} review`}>
      {answer && round && (
        <>
          <div className="review-head"><Jersey {...franchiseJersey(answer.franchise)} label={answer.franchise} scale={4} /><div><p className="display reveal-name">{answer.name}</p><p className="dim">{answer.years ? `${answer.years} · ` : ""}{answer.teams.join(", ")}</p>{round.status === "passed" && <p className="dim">Passed (0 points)</p>}</div></div>
          {round.links.length > 0 && <ul className="review-links">{round.links.map((l, i) => <li key={i}>{linkSentence(answer.name, l.text)}</li>)}</ul>}
          <h3>Your guesses ({guesses.length})</h3>
          <ol className="review-guesses">{guesses.map((g) => <li key={g.guessId}><b className="num">#{g.rank.toLocaleString("en-US")}</b> {g.guessName} <span className="dim">{ZONE_LABEL[g.zone]}</span>{called.includes(g.guessId) && <> <ForesightTag /></>}</li>)}</ol>
        </>
      )}
    </Dialog>
  );
}
