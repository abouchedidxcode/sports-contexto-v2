import type { LinkDTO } from "@/lib/shared/types";
import type { Term } from "@/lib/client/keyTerms";
import { clueTerms } from "@/lib/client/keyTerms";
import { Jersey } from "./Jersey";
import { Terms } from "./Terms";
import { franchiseJersey } from "./jerseyTrim";

const TEAM_NOTE_START = " (";

/** The sentence is the engine's wording, minus "including"; the trailing team note ("(Nuggets 2008-11)") moves to its own quieter line. */
function splitNote(terms: Term[]): { main: Term[]; note: Term[] } {
  const at = terms.findIndex((term) => term.kind === "plain" && term.text === TEAM_NOTE_START);
  return at < 0 ? { main: terms, note: [] } : { main: terms.slice(0, at), note: terms.slice(at) };
}

/**
 * One link on the connection card: the earlier player's jersey, a fact line where the player is bold and
 * the fact (team, college, "roster") is bright against dimmer connector words, and the team note underneath.
 */
export function ConnectionRow({ link, spine }: { link: LinkDTO; spine: boolean }): React.ReactElement {
  const jersey = franchiseJersey(link.withFranchise);
  const { main, note } = splitNote(clueTerms(link.text.replace(" (including ", " ("), link.withName));
  return (
    <li className={spine ? "spine" : "chord"}>
      <span className="carry-jersey"><Jersey {...jersey} label={String(link.withRound)} scale={3} /></span>
      <span className="carry-text">
        {!spine && <span className="carry-who">Also linked</span>}
        <span className="carry-fact">
          {main.map((term, i) => term.kind === "name" ? <b key={i} className="clue-name">{term.text}</b> : <Terms key={i} terms={[term]} />)}
        </span>
        {note.length > 0 && <span className="carry-note"><Terms terms={note} /></span>}
      </span>
    </li>
  );
}
