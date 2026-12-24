"use client";
import type { RoundState } from "@/lib/client/gauntletState";
import type { Term } from "@/lib/client/keyTerms";
import type { LinkDTO } from "@/lib/shared/types";
import { Underline } from "../marks/Underline";
import { Head } from "../parts/Head";
import { clueLine, noteText, type ClueLine } from "../words/clue";

const Terms = ({ terms }: { terms: readonly Term[] }): React.ReactElement => (
  <>{terms.map((term, i) => (term.kind === "name" ? <Underline key={i} className="cg-clue-name">{term.text}</Underline> : term.kind === "strong" ? <b key={i}>{term.text}</b> : <span key={i} className={term.kind === "weak" ? "is-weak" : undefined}>{term.text}</span>))}</>
);

function Connection({ line, earlier, second, head }: { line: ClueLine; earlier: RoundState | undefined; second: boolean; head: number }): React.ReactElement {
  const known = earlier?.answer ?? null;
  return (
    <li className="cg-link">
      {known && <Head id={known.id} size={head} grey={earlier?.status === "passed"} className="cg-link-head" />}
      <p className="cg-link-words">
        {second && <span className="cg-link-also">Also linked</span>}
        <span className="cg-link-main"><Terms terms={line.main} /></span>
        {line.note.length > 0 && <span className="cg-link-note"> {noteText(line.note)}</span>}
      </p>
    </li>
  );
}

/** How a mystery player hangs together with somebody already found: the head of the one, the fact about the other. */
export function Connections({ links, rounds, head }: { links: readonly LinkDTO[]; rounds: readonly RoundState[]; head: number }): React.ReactElement {
  return (
    <ul className="cg-links" data-count={links.length}>
      {links.map((link, i) => <Connection key={`${link.kind}${link.withRound}${i}`} line={clueLine(link)} earlier={rounds[link.withRound - 1]} second={i > 0} head={head} />)}
    </ul>
  );
}
