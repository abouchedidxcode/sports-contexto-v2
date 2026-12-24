"use client";
import { useEffect, useRef, useState } from "react";
import { howToSlides, type HowToSlideCopy } from "@/lib/client/howto";
import { TEST_ID } from "../../contract";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { Sheet } from "../pages/Sheet";
import { Press } from "../parts/Press";
import { useTools } from "../parts/tools";
import { ClueDemo, GuessDemo, ScoreDemo } from "./Demos";

const PAGES: readonly Look[] = [{ kind: "page", tone: "cream", torn: "left", staples: true }, { kind: "page", tone: "cream", torn: "left", staples: true }, { kind: "page", tone: "cream", torn: "left", staples: true }];
const NEXT: Look = { kind: "label", top: "top", under: "under", tape: false };
const BACK: Look = { kind: "snip", tone: "night", wear: 0.5 };
const DEMOS = [GuessDemo, ClueDemo, ScoreDemo] as const;
const SWIPE = 40;

const Line = ({ text, className }: { text: string; className?: string }): React.ReactElement => (
  <p className={className}>{text.split("**").map((part, i) => (i % 2 === 1 ? <b key={i}>{part}</b> : part))}</p>
);

function Slide({ copy, at, now, count, headingRef }: { copy: HowToSlideCopy; at: number; now: number; count: number; headingRef: React.Ref<HTMLHeadingElement> | undefined }): React.ReactElement {
  const Demo = DEMOS[at] ?? GuessDemo;
  const here = at === now;
  return (
    <section className="cg-slide" data-at={here ? "now" : at < now ? "past" : "next"} style={{ zIndex: count - at }} aria-label={`Slide ${at + 1} of ${count}`} aria-hidden={!here} inert={!here}>
      <Paper look={PAGES[at] as Look} seed={`how to ${at}`} className="cg-slide-page">
        <p className="cg-slide-count">How to play <b>{at + 1}/{count}</b></p>
        <h2 ref={headingRef} tabIndex={-1} className="cg-slide-title">{copy.title}</h2>
        <div className="cg-slide-lines">{copy.lines.map((line) => <Line key={line} text={line} />)}</div>
        <Demo />
        {copy.note && <Line text={copy.note} className="cg-slide-note" />}
      </Paper>
    </section>
  );
}

/** Three pages out of the magazine, one thing on each. Turn them with the buttons, the arrow keys or a finger. */
export function HowTo({ help }: { help: "title" | "menu" | null }): React.ReactElement {
  const { actions, play } = useTools();
  const [now, setNow] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [startsGame, setStartsGame] = useState(help === "title");
  const slides = howToSlides();
  const last = now === slides.length - 1;
  useEffect(() => { if (help) { setNow(0); setStartsGame(help === "title"); } }, [help]);
  const go = (to: number): void => {
    const next = Math.max(0, Math.min(slides.length - 1, to));
    if (next !== now) play("paper.page", { pan: next > now ? -0.4 : 0.4 });
    setNow(next);
  };
  const drag = (x: number): void => { stack.current?.style.setProperty("--drag", `${Math.round(x)}px`); };
  const onward = (): void => { if (last) actions.finishHelp(); else go(now + 1); };
  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === "Enter" && event.target === heading.current) { event.preventDefault(); onward(); }
    if (event.key === "ArrowRight") { event.preventDefault(); go(now + 1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); go(now - 1); }
  };
  const onTouchMove = (event: React.TouchEvent): void => {
    const from = touch.current;
    const to = event.touches[0];
    if (!from || !to) return;
    const across = to.clientX - from.x;
    if (Math.abs(across) > Math.abs(to.clientY - from.y)) drag((last && across < 0) || (now === 0 && across > 0) ? across * 0.18 : across);
  };
  const onTouchEnd = (event: React.TouchEvent): void => {
    const from = touch.current;
    const to = event.changedTouches[0];
    touch.current = null;
    drag(0);
    if (!from || !to) return;
    const across = to.clientX - from.x;
    if (Math.abs(across) >= SWIPE && Math.abs(across) > Math.abs(to.clientY - from.y)) go(now + (across < 0 ? 1 : -1));
  };
  return (
    <Sheet open={help !== null} label="How to play" onClose={actions.closeHelp} className="cg-howto" testId={TEST_ID.howTo} onKeyDown={onKeyDown} first={heading}>
      <div className="cg-howto-sheet">
        <div className="cg-slides" ref={stack} onTouchStart={(event) => { const at = event.touches[0]; touch.current = at ? { x: at.clientX, y: at.clientY } : null; }} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={() => { touch.current = null; drag(0); }}>
          {slides.map((copy, at) => <Slide key={copy.title} copy={copy} at={at} now={now} count={slides.length} headingRef={at === 0 ? heading : undefined} />)}
        </div>
        <div className="cg-howto-foot">
          <Press className="cg-inked cg-skip" cue="ui.close" testId={TEST_ID.howToSkip} onPress={actions.closeHelp}>Skip</Press>
          <div className="cg-dots" role="group" aria-label="Slides">
            {slides.map((copy, at) => <button key={copy.title} type="button" className="cg-dot" aria-label={`Go to slide ${at + 1}: ${copy.title}`} aria-current={at === now ? "step" : undefined} onClick={() => go(at)} />)}
          </div>
          {now > 0 && <Press look={BACK} seed="back" tilt={1} className="cg-back" cue={null} onPress={() => go(now - 1)}>Back</Press>}
          <Press look={NEXT} seed="onwards" tilt={-1.4} className="cg-onwards" cue={last ? "ui.pick" : null} testId={TEST_ID.howToNext} onPress={onward}>{last ? (startsGame ? "Play" : "Got it") : "Next"}</Press>
        </div>
      </div>
    </Sheet>
  );
}
