import { ZONE_LABEL, type GuessResult, type Zone } from "@/lib/shared/types";
import { ClosenessMeter } from "./ClosenessMeter";
import { closenessLabel } from "@/lib/shared/closeness";
import { ZoneIcon } from "./ZoneIcon";

/** Badge shown when a guess also satisfies the round's connection clue (for example, a teammate of the solved player). */
export const FitsBadge = ({ guess }: { guess: GuessResult }): React.ReactElement | null =>
  guess.fits && guess.fits.length > 0 ? <b className="fits-badge">{guess.fits.length > 1 ? "FITS BOTH CLUES" : "FITS THE CLUE"}</b> : null;

export const ZONE_NOTE: Record<Zone, string> = {
  target: "That is the mystery player",
  rim: "Very close to the mystery player",
  paint: "Close to the mystery player",
  midrange: "Getting closer",
  three: "Still a way off, keep going",
  deep: "Far from the mystery player",
  far: "Far from the mystery player",
};

/** The newest guess: who, how close, and why. Your best guess is the top row of the history, so the card does not repeat it. */
export function LatestGuess({ guess }: { guess: GuessResult | null }): React.ReactElement | null {
  if (!guess) return null;
  return (
    <section className="latest plate has-rail" style={{ "--c": `var(--z-${guess.zone})` } as React.CSSProperties} aria-label="Latest guess">
      <div className="latest-top">
        <div className="latest-name"><h2>{guess.guessName}</h2><p className="zone-line"><ZoneIcon zone={guess.zone} /> {ZONE_LABEL[guess.zone]}<span className="zone-top">· {closenessLabel(guess.zone)}</span></p><FitsBadge guess={guess} /></div>
        <div className="latest-rank">
          <div className="rank num" aria-hidden="true" key={guess.guessId}>#{guess.rank.toLocaleString("en-US")}</div>
          <ClosenessMeter zone={guess.zone} label={false} />
        </div>
      </div>
      <p className="zone-note">{ZONE_NOTE[guess.zone]}</p>
      {guess.reasons.length > 0 ? (
        <>
          <p className="reasons-k">How {guess.guessName} relates to the mystery player</p>
          <ul className="reasons">{guess.reasons.map((reason) => <li key={reason.text} className={reason.kind === "contrast" ? "contrast" : ""}>{reason.text}</li>)}</ul>
        </>
      ) : <p className="dim">No direct link to the mystery player.</p>}
    </section>
  );
}
