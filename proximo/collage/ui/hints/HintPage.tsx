"use client";
import { DECK_TABS } from "@/components/arcade/ClueDeck";
import { eraHint, factHint, identifierHint, pathHint } from "@/lib/client/visualHints";
import { HINT_LABELS } from "@/lib/shared/config";
import type { HintResult } from "@/lib/shared/types";
import { Letters } from "../marks/Letters";
import { Mark } from "../marks/Mark";
import { PaperJersey } from "../marks/PaperJersey";
import { CloseButton } from "../pages/CloseButton";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";

const PAGE: Look = { kind: "page", tone: "cream", torn: "left", staples: true };

const Fact = ({ text }: { text: string }): React.ReactElement => {
  const fact = factHint(text);
  return <span className="cg-big-fact">{fact.icon && <Mark name={fact.icon} size={44} />}<span>{fact.label}</span></span>;
};

/** The same hint with its captions, as large as the page allows. */
function Drawing({ hint }: { hint: HintResult }): React.ReactElement {
  const era = hint.level === 1 ? eraHint(hint.text) : null;
  if (era) return <dl className="cg-big-era">{([["Position", era.position], ["NBA debut", era.start], ["Last played", era.end]] as const).map(([caption, value]) => <div key={caption}><dt>{caption}</dt><dd>{value}</dd></div>)}</dl>;
  const path = hint.level === 2 ? pathHint(hint.text) : null;
  if (path) {
    return (
      <span className="cg-big-teams" data-count={path.teams.length}>
        {path.since1970 && <b className="cg-team-more">1970 on</b>}
        {path.teams.map(({ name, code }, i) => (code === null ? <b key={i} className="cg-team-more">{name}</b> : <PaperJersey key={i} team={code} label={code} size={path.teams.length <= 4 ? 64 : 54} />))}
      </span>
    );
  }
  const known = hint.level === 4 ? identifierHint(hint.text) : null;
  if (known) {
    return (
      <span className="cg-big-initials">
        <span><small>Initials</small><Letters word={known.letters.join("")} size={58} seed={hint.text} /></span>
        {known.fact.label && <span><small>Also</small><span className="cg-big-fact">{known.fact.icon && <Mark name={known.fact.icon} size={34} />}<span>{known.fact.label}</span></span></span>}
      </span>
    );
  }
  return hint.level === 3 ? <Fact text={hint.text} /> : <span className="cg-big-plain">{hint.text}</span>;
}

/** Everything pinned up so far on one page, large. What is still to come stays shut. */
export function HintPage({ hints, chosen, onClose }: { hints: readonly HintResult[]; chosen: number; onClose: () => void }): React.ReactElement {
  return (
    <Paper look={PAGE} seed="hints page" tilt={0.4} className="cg-page cg-hint-page">
      <header className="cg-page-top"><h2 className="cg-page-title">Hints</h2><CloseButton of="Hints" onPress={onClose} /></header>
      <ol className="cg-big-hints">
        {DECK_TABS.map((name, i) => {
          const hint = hints.find((shown) => shown.level === i + 1);
          return (
            <li key={name} className={`cg-big-hint${hint ? "" : " is-shut"}${chosen === i + 1 ? " is-chosen" : ""}`}>
              <h3 className="cg-big-name" aria-label={`${HINT_LABELS[i]}${hint ? "" : ", not revealed yet"}`}>{!hint && <Mark name="lock" size={17} />}<span aria-hidden="true">{name}</span></h3>
              {hint && <div className="cg-big-body"><span className="cg-sr">{hint.text}</span><div aria-hidden="true"><Drawing hint={hint} /></div></div>}
            </li>
          );
        })}
      </ol>
    </Paper>
  );
}
