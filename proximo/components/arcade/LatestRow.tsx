import type { GuessResult } from "@/lib/shared/types";
import { ClueTag } from "./RowTag";

/**
 * The newest guess pinned above the history, drawn exactly like its outlined twin in the list below, so you can see
 * where it landed at a glance (the Contexto pattern).
 */
export function LatestRow({ guess }: { guess: GuessResult | null }): React.ReactElement | null {
  if (!guess) return null;
  return (
    <section className="latest-row" aria-label="Latest guess">
      <div className="row is-latest" style={{ "--c": `var(--z-${guess.zone})` } as React.CSSProperties}>
        <b className={`num rk${guess.rank >= 1000 ? " long" : ""}`}>#{guess.rank.toLocaleString("en-US")}</b>
        <span className="who">
          <span className="nm">{guess.guessName}</span>
          <span className="why">{guess.reasons[0]?.text ?? (guess.solved ? "The mystery player" : "No direct link")}</span>
        </span>
        <ClueTag guess={guess} />
      </div>
    </section>
  );
}
