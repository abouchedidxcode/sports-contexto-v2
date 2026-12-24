import { SectionLabel } from "./SectionLabel";

/** Shown in the compact layout before the first guess: a quiet preview of where guesses will land. */
export function GhostGuesses(): React.ReactElement {
  return (
    <section className="feed ghost-feed" aria-label="Your guesses (0)">
      <div className="feed-bar"><SectionLabel count="0">Guesses</SectionLabel></div>
      <ol>
        <li className="row ghost"><span className="who"><span className="nm">Your guesses will appear here</span></span></li>
        <li className="row ghost" aria-hidden="true"><span className="who"><span className="nm">&nbsp;</span></span></li>
        <li className="row ghost" aria-hidden="true"><span className="who"><span className="nm">&nbsp;</span></span></li>
      </ol>
    </section>
  );
}
