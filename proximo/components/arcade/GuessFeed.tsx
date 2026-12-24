"use client";
import { useState } from "react";
import { ZONE_LABEL, type GuessResult } from "@/lib/shared/types";
import { ZoneIcon } from "./ZoneIcon";
import { ClueTag } from "./RowTag";
import { SectionLabel } from "./SectionLabel";
import { Terms } from "./Terms";
import { reasonTerms } from "@/lib/client/keyTerms";

type Order = "closest" | "newest";

/**
 * The full guess history for a round, including the latest guess (outlined, matching the pinned row above). It reads the
 * same `guesses` array as the pinned row, so the two can never drift apart. Closest first by default; newest first on request.
 */
export function GuessFeed({ guesses, latestId, compact = false, earlier = false }: { guesses: GuessResult[]; latestId: string | null; compact?: boolean; /** The latest guess is pinned above, so this lists only the ones before it. */ earlier?: boolean }): React.ReactElement | null {
  const [order, setOrder] = useState<Order>("closest");
  const [open, setOpen] = useState<string | null>(null);
  if (guesses.length === 0) return null;
  const rows = order === "closest" ? [...guesses].sort((a, b) => a.rank - b.rank) : [...guesses].reverse();
  if (compact) {
    return (
      <section className="feed" aria-label={`Your guesses (${guesses.length})`}>
        <div className="feed-bar">
          <SectionLabel count={String(guesses.length)}>Guesses</SectionLabel>
          <button type="button" className="sort-ctl" onClick={() => setOrder(order === "closest" ? "newest" : "closest")} aria-label={`Sorted ${order === "closest" ? "closest first" : "newest first"}. Switch to ${order === "closest" ? "newest" : "closest"} first`}>{order === "closest" ? "Closest" : "Newest"} &#9662;</button>
        </div>
        <ol>
          {rows.map((g) => {
            const latest = g.guessId === latestId;
            const expanded = latest || open === g.guessId;
            return (
              <li key={g.guessId} className={`row${latest ? " is-latest" : ""}${expanded ? " open" : ""}`} style={{ "--c": `var(--z-${g.zone})` } as React.CSSProperties}>
                <button type="button" className="row-btn" aria-expanded={expanded} onClick={() => setOpen(open === g.guessId ? null : g.guessId)}>
                  <b className="num rk">#{g.rank.toLocaleString("en-US")}</b>
                  <span className="who">
                    <span className="nm">{g.guessName}</span>
                    {expanded && <span className="why"><Terms terms={reasonTerms(g.reasons[0]?.text ?? (g.solved ? "The mystery player" : "No direct link"))} /></span>}
                    {expanded && g.fits && g.fits.length > 0 && <span className="fits-line">{g.fits.length > 1 ? "Fits both clues" : "Fits the clue"}</span>}
                  </span>
                  <span className="zl"><ZoneIcon zone={g.zone} />{ZONE_LABEL[g.zone]}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }
  return (
    <section className="feed" aria-label={`Your guesses (${guesses.length})`}>
      <div className="feed-bar">
        <h3 className="display feed-h">{earlier ? "Earlier guesses" : `Guesses ${guesses.length}`}</h3>
        {(!earlier || guesses.length > 1) && <div className="seg" role="group" aria-label="Sort guesses">
          <button className="btn small" aria-pressed={order === "closest"} onClick={() => setOrder("closest")}>Closest</button>
          <button className="btn small" aria-pressed={order === "newest"} onClick={() => setOrder("newest")}>Newest</button>
        </div>}
      </div>
      <ol>
        {rows.map((g) => (
          <li key={g.guessId} className={`row${g.guessId === latestId ? " is-latest" : ""}`} style={{ "--c": `var(--z-${g.zone})` } as React.CSSProperties}>
            <b className={`num rk${g.rank >= 1000 ? " long" : ""}`}>#{g.rank.toLocaleString("en-US")}</b>
            <span className="who"><span className="nm">{g.guessName}</span><span className="why">{g.reasons[0]?.text ?? (g.solved ? "The mystery player" : "No direct link")}</span></span>
            <ClueTag guess={g} />
            <span className="zl"><ZoneIcon zone={g.zone} />{ZONE_LABEL[g.zone]}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
