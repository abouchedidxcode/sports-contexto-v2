"use client";
import { useEffect, useRef, useState } from "react";
import { howToSlides } from "@/lib/client/howto";
import { ClueDemo, GuessDemo, ScoreDemo } from "./howto/HowToDemos";

const DEMOS = [GuessDemo, ClueDemo, ScoreDemo];
const SWIPE_PX = 40;

const Line = ({ text, className }: { text: string; className?: string }): React.ReactElement => (
  <p className={className}>{text.split("**").map((part, i) => (i % 2 === 1 ? <b key={i}>{part}</b> : part))}</p>
);

interface HowToProps {
  open: boolean;
  /** true when opened from the title screen or on a first visit: finishing starts today's chain */
  startsGame: boolean;
  onClose: () => void;
  onFinish: () => void;
}

/**
 * Three slides, one small demo each. A native modal dialog (focus is trapped and Escape closes it); the slides are
 * stacked in one grid cell so the dialog never changes size between them. Tab wraps inside it. Next/Back, dots, arrow keys and swipes move
 * between slides; Skip and Escape leave. Reopening starts on slide 1.
 */
export function HowToScreen({ open, startsGame, onClose, onFinish }: HowToProps): React.ReactElement {
  const slides = howToSlides();
  const [slide, setSlide] = useState(0);
  const ref = useRef<HTMLDialogElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const last = slide === slides.length - 1;
  const go = (to: number): void => setSlide(Math.max(0, Math.min(slides.length - 1, to)));

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) { setSlide(0); dialog.showModal(); primary.current?.focus(); }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === "Tab") {
      const stops = Array.from(ref.current?.querySelectorAll<HTMLElement>("button") ?? []);
      const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
      if (edge && document.activeElement === edge) { event.preventDefault(); (event.shiftKey ? stops[stops.length - 1] : stops[0])?.focus(); }
    }
    if (event.key === "ArrowRight") { event.preventDefault(); go(slide + 1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); go(slide - 1); }
  };
  const onTouchEnd = (event: React.TouchEvent): void => {
    const start = touchStart.current;
    touchStart.current = null;
    const end = event.changedTouches[0];
    if (!start || !end) return;
    const dx = end.clientX - start.x;
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(end.clientY - start.y)) go(slide + (dx < 0 ? 1 : -1));
  };

  return (
    <dialog ref={ref} className="howto" role="dialog" aria-modal="true" aria-label="How to play" onClose={onClose} onKeyDown={onKeyDown}
      onClick={(event) => { if (event.target === ref.current) onClose(); }}>
      <div className="howto-sheet">
        <p className="howto-eyebrow">How to play <span className="num">{slide + 1}/{slides.length}</span></p>
        <div className="howto-slides" onTouchStart={(event) => { const t = event.touches[0]; touchStart.current = t ? { x: t.clientX, y: t.clientY } : null; }} onTouchEnd={onTouchEnd}>
          {open && slides.map((copy, i) => {
            const Demo = DEMOS[i] as () => React.ReactElement;
            return (
              <section key={copy.title} className={`howto-slide${i === slide ? " on" : ""}`} aria-label={`Slide ${i + 1} of ${slides.length}`}>
                <h2>{copy.title}</h2>
                {copy.lines.map((line) => <Line key={line} text={line} />)}
                <Demo />
                {copy.note && <Line text={copy.note} className="ht-note" />}
              </section>
            );
          })}
        </div>
        <div className="howto-dots" role="group" aria-label="Slides">
          {open && slides.map((copy, i) => (
            <button key={copy.title} className={i === slide ? "on" : ""} aria-label={`Go to slide ${i + 1}: ${copy.title}`} aria-current={i === slide ? "step" : undefined} onClick={() => go(i)} />
          ))}
        </div>
        <div className="howto-nav">
          <button className="btn quiet" onClick={onClose}>Skip</button>
          <span className="howto-nav-main">
            {slide > 0 && <button className="btn" onClick={() => go(slide - 1)}>Back</button>}
            <button ref={primary} className="btn go" onClick={() => (last ? onFinish() : go(slide + 1))}>{last ? (startsGame ? "Play" : "Got it") : "Next"}</button>
          </span>
        </div>
      </div>
    </dialog>
  );
}
