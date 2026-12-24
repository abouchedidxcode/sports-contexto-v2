import { ConnectionRow } from "./ConnectionRow";
import type { RoundState } from "@/lib/client/gauntletState";
import { ClampText } from "./ClampText";
import { ClueLine } from "./ClueLine";
import { LOCKED_JERSEY } from "./chipColors";
import { SectionLabel } from "./SectionLabel";

/** The starting clue: how this round's mystery player connects to players you have already solved. The free era line is hint 1 in the ladder (default layout). */
export function CarryCard({ round, index, compact = false, palette = [] }: { round: RoundState; index: number; compact?: boolean; palette?: string[] }): React.ReactElement | null {
  const links = round.carry?.links ?? [];
  if (index === 1) {
    const clue = round.hints.find((hint) => hint.level === 1)?.text ?? round.carry?.context ?? "";
    if (compact && round.guesses.length === 0) {
      return (
        <section className="carry hero plate" aria-label="Where to start">
          <h2 className="hero-h">Name any NBA player</h2>
          {clue && <div className="hero-clue"><SectionLabel>The mystery player</SectionLabel><p>{clue}</p></div>}
          <p className="hero-pointer">Type your first guess below <span aria-hidden="true">&darr;</span></p>
        </section>
      );
    }
    if (compact) {
      return (
        <section className="carry plate thin" aria-label="Where to start">
          <SectionLabel>The mystery player</SectionLabel>
          {clue && <p className="clue-line"><ClampText>{clue}</ClampText></p>}
        </section>
      );
    }
    return null;
  }
  if (links.length === 0) return null;
  if (compact) {
    return (
      <section className="carry plate thin" aria-label="Connection to a solved player">
        <SectionLabel>The mystery player</SectionLabel>
        <p className="clue-line">
          <ClampText>
            {links.map((link, i) => (
              <span key={link.kind + link.withRound + i}>
                {i > 0 && <br />}
                <ClueLine link={link} color={palette[link.withRound - 1] ?? LOCKED_JERSEY} />
              </span>
            ))}
            {round.carry?.context && <span className="clue-era"> · {round.carry.context}</span>}
          </ClampText>
        </p>
      </section>
    );
  }
  return (
    <section className="carry plate thin" aria-label="Connection to a solved player">
      <p className="carry-k display">The connection</p>
      <ul className="carry-links">
        {links.map((link, i) => <ConnectionRow key={link.kind + link.withRound + i} link={link} spine={i === 0} />)}
      </ul>
    </section>
  );
}
