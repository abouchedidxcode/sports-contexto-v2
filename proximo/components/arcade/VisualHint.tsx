import type { HintResult } from "@/lib/shared/types";
import { eraHint, factHint, identifierHint, pathHint, type EraVisual, type FactVisual, type PathVisual } from "@/lib/client/visualHints";
import { GlossIcon } from "./GlossIcon";
import { Jersey } from "./Jersey";
import { franchiseJersey } from "./jerseyTrim";

function Tiles({ values }: { values: string[] }): React.ReactElement {
  return <span className="vh-tiles">{values.map((value, i) => <b key={i} className="vh-tile">{value}</b>)}</span>;
}

/** Position, debut and last season, each under its own caption so no value has to explain itself. */
function Career({ era }: { era: EraVisual }): React.ReactElement {
  const facts = [["Position", era.position], ["NBA debut", era.start], ["Last played", era.end]] as const;
  return <span className="vh-era">{facts.map(([caption, value]) => <span key={caption} className="vh-stat"><small>{caption}</small><b>{value}</b></span>)}</span>;
}

function Fact({ fact, size }: { fact: FactVisual; size: number }): React.ReactElement {
  return <span className="vh-fact">{fact.icon && <GlossIcon kind={fact.icon} size={size} />}<span>{fact.label}</span></span>;
}

/** Initials beside the extra clue that comes with them, captioned like the Basics hint. */
function Identity({ letters, fact }: { letters: string[]; fact: FactVisual }): React.ReactElement {
  return (
    <span className="vh-identity">
      <span className="vh-stat"><small>Initials</small><Tiles values={letters} /></span>
      {fact.label && <span className="vh-stat"><small>Also</small><Fact fact={fact} size={28} /></span>}
    </span>
  );
}

/** Jerseys in career order, no names: screen readers get those from the sentence. They shrink together so a path never breaks onto a second row. */
function Path({ path }: { path: PathVisual }): React.ReactElement {
  return (
    <span className="vh-path">
      {path.since1970 && <span className="vh-more">1970 on</span>}
      {path.teams.map(({ name, code }, i) => code === null
        ? <span key={i} className="vh-more">{name}</span>
        : <span key={i} className="vh-stop"><Jersey {...franchiseJersey(code)} label={code} scale={4} /></span>)}
    </span>
  );
}

function picture({ level, text }: HintResult): React.ReactElement | null {
  if (level === 1) {
    const era = eraHint(text);
    return era && <Career era={era} />;
  }
  const path = level === 2 ? pathHint(text) : null;
  if (path) return <Path path={path} />;
  const identifier = level === 4 ? identifierHint(text) : null;
  if (identifier) return <Identity letters={identifier.letters} fact={identifier.fact} />;
  const fact = factHint(text);
  return fact.icon && <Fact fact={fact} size={32} />;
}

/** A revealed hint drawn from its own words. Screen readers get the original sentence; unfamiliar wording is shown as written. */
export function VisualHint({ hint }: { hint: HintResult }): React.ReactElement {
  const drawn = picture(hint);
  if (!drawn) return <span>{hint.text}</span>;
  return <div className="vh"><span className="sr-only">{hint.text}</span><div aria-hidden="true">{drawn}</div></div>;
}
