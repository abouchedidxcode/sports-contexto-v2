"use client";
import { useEffect, useRef, useState } from "react";
import { ForesightStrip, foresightBeats } from "./ForesightStrip";
import { sfx } from "@/lib/client/sfx";
import { clockHints, type RoundState } from "@/lib/client/gauntletState";
import { shotTier } from "@/engine/scoring";
import { ROUND_COUNT, type RoundMeta } from "@/engine/gauntlet";
import { linkSentence } from "./linkText";
import { ClueLine } from "./ClueLine";
import { Jersey } from "./Jersey";
import { LOCKED_JERSEY } from "./chipColors";
import { SectionLabel } from "./SectionLabel";
import { GlossIcon } from "./GlossIcon";
import { formatPoints } from "@/lib/shared/format";

const plural = (n: number): string => `${n} guess${n === 1 ? "" : "es"}`;

/** The compact between-rounds card: who it was, how you did, one line on the connection, and the next clue. Details are one tap away. */
export function FoundCard({ meta, round, last, onNext, palette }: { meta: RoundMeta; round: RoundState; last: boolean; onNext: () => void; palette: string[] }): React.ReactElement {
  const answer = round.answer;
  const solved = round.status === "solved";
  const [open, setOpen] = useState(false);
  const name = useRef<HTMLElement>(null);
  useEffect(() => { if (solved) sfx.clear(); name.current?.focus({ preventScroll: true }); }, [solved]);
  const linked = round.links.filter((link, i) => round.links.findIndex((other) => other.withName === link.withName) === i);
  const mine = palette[meta.index - 1] ?? LOCKED_JERSEY;
  const next = round.nextCarry;
  const hints = clockHints(round);
  const tier = shotTier(hints);
  const teams = answer ? `${answer.years ? `${answer.years} · ` : ""}${answer.teams.join(", ")}` : "";
  return (
    <section className="found" role="status" aria-label={solved ? "Player found" : "Player passed"}>
      <div className="found-card plate thin">
        <div className="found-head">
          {solved && <span className="found-trophy" aria-hidden="true"><GlossIcon kind="trophy" size={40} /></span>}
          <div className="found-title">
            <p className="sec-label found-kicker">{solved ? `${tier.label} · ${plural(round.guesses.length)}` : "Passed"}</p>
            <p className="found-line">
              <span className="found-jersey" aria-hidden="true"><Jersey body={mine} label={String(meta.index)} scale={1.7} /></span>
              <b ref={name} className="reveal-name" tabIndex={-1}>{answer?.name ?? "Mystery player"}</b>
            </p>
          </div>
          <p className="found-points num" aria-label={`${round.points} points`}>+{formatPoints(round.points)} pts</p>
        </div>
        <p className="found-break">{solved ? tier.line : "Passing earns 0 points. Keep going."}</p>
        {foresightBeats(round).map((beat) => <ForesightStrip key={beat.kind} beat={beat} compact />)}
        <div className="found-sub">
          <p className="found-link">
            {linked.length > 0 ? <>Linked to {linked.map((link, i) => <span key={link.withName} className="linked-item">{i > 0 && ", "}<i className="linked-dot" style={{ background: palette[link.withRound - 1] ?? LOCKED_JERSEY }} aria-hidden="true" />{link.withName}</span>)}</> : teams}
          </p>
          <button type="button" className="found-more" aria-expanded={open} onClick={() => setOpen((value) => !value)}>{open ? "Less" : "Details"} &#9662;</button>
        </div>
        {open && answer && (
          <div className="found-details">
            {linked.length > 0 && <p>{teams}</p>}
            {round.links.map((link, i) => <p key={i}>{linkSentence(answer.name, link.text)}</p>)}
            {answer.note && <p>{answer.note}</p>}
          </div>
        )}
        {!last && next && (
          <div className="found-next">
            <SectionLabel><span className="next-chip" aria-hidden="true">{meta.index + 1}</span>Next up · player {meta.index + 1} of {ROUND_COUNT}</SectionLabel>
            <p className="clue-line">{next.links.length > 0 ? next.links.map((link, i) => <span key={i}>{i > 0 && <br />}<ClueLine link={link} color={palette[link.withRound - 1] ?? LOCKED_JERSEY} /></span>) : "A new mystery player."}</p>
          </div>
        )}
      </div>
      <div className="continue-bar"><button type="button" className="btn go big" onClick={() => { sfx.click(); onNext(); }}>{last ? "See your chain" : "Next player"}</button></div>
    </section>
  );
}
