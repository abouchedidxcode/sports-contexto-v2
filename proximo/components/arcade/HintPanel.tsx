import { HINT_COUNT, HINT_LABELS } from "@/lib/shared/config";
import { VisualHint } from "./VisualHint";
import { GlossIcon } from "./GlossIcon";
import { clockHints, nextHintLevel, type RoundState } from "@/lib/client/gauntletState";
import { stakesFor } from "@/lib/client/stakes";

/**
 * The four-step hint ladder, vague to specific. Hints arrive from the shot clock (D45); "Hint now" skips the rest of the
 * current clock, which costs exactly what waiting would. Revealed steps show their clue in place.
 */
export function HintPanel({ round, busy, onHint, part = "all", brief }: { round: RoundState; busy: boolean; onHint: () => void; part?: "all" | "row" | "texts"; /** The name on the next tab of the hint box; draws the console's Reveal button. */ brief?: string }): React.ReactElement | null {
  const next = nextHintLevel(round);
  const stakes = stakesFor(clockHints(round), round.hints.length);
  const drop = stakes.afterNextHint === null ? 0 : stakes.worthNow - stakes.afterNextHint;
  const nowLabel = next === null ? "" : `Hint ${next}: ${HINT_LABELS[next - 1]} now. Worth ${stakes.worthNow} points now, ${stakes.afterNextHint ?? 0} after this hint.`;
  if (part === "row") {
    if (next === null) return null;
    if (brief) {
      const label = HINT_LABELS[next - 1] as string;
      return (
        <section className="hints-reveal is-named" aria-label="Next hint">
          <button className="btn hint-btn reveal-named" onClick={onHint} disabled={busy} aria-label={`Reveal Hint: ${label}. Hint ${next}: ${label}. Worth ${stakes.worthNow} now, ${stakes.afterNextHint ?? 0} after.`}>
            <GlossIcon kind="bulb" size={20} /><span>Reveal {brief}</span><small>&minus;{drop} pts</small>
          </button>
        </section>
      );
    }
    return (
      <section className="hints-reveal" aria-label="Hints">
        <button className="btn hint-btn reveal-all" onClick={onHint} disabled={busy} aria-label={nowLabel}>
          <span className="reveal-glyph" aria-hidden="true"><GlossIcon kind="bulb" size={20} /></span>
          <span className="reveal-text">Hint now</span>
          <span className="cost-pill">-{drop}</span>
        </button>
      </section>
    );
  }
  /* The free era line is hint 1. The opening clue card carries it, so the ladder leaves it out. */
  const inHero = (level: number): boolean => level === 1 && round.carryFree;
  if (part === "texts" && !round.hints.some((h) => !inHero(h.level))) return null;
  return (
    <section className={`hints plate thin${part === "all" ? "" : " hints-texts"}`} aria-label="Hints">
      {part === "all" && (
        <div className="hint-head">
          <h3 className="display hint-title">Hints</h3>
          <span className="hint-count">{round.hints.length}/{HINT_COUNT}</span>
        </div>
      )}
      <ol className="hint-ladder">
        {Array.from({ length: HINT_COUNT }, (_, i) => {
          const level = i + 1;
          const hint = round.hints.find((h) => h.level === level);
          if (hint && !inHero(level)) {
            return (
              <li key={level} className="hint open">
                <i className="hint-n" aria-hidden="true">{level}</i>
                <div className="hint-body"><b>{HINT_LABELS[level - 1] ?? hint.label}</b><VisualHint hint={hint} /></div>
              </li>
            );
          }
          if (level === next && part === "all") {
            return (
              <li key={level} className="hint next">
                <i className="hint-n" aria-hidden="true">{level}</i>
                <div className="hint-body">
                  <p className="hint-name">{HINT_LABELS[i]}</p>
                  <button className="btn hint-btn" onClick={onHint} disabled={busy} aria-label={nowLabel}>
                    <span>Hint now</span><small>-{drop} pts</small>
                  </button>
                </div>
              </li>
            );
          }
          return null;
        })}
      </ol>
    </section>
  );
}
