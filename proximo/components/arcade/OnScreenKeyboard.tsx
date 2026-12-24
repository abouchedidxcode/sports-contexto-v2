"use client";
import { useEffect, useRef, useState } from "react";
import { BACKSPACE_ROW, LETTER_ROWS, type KeyPress } from "@/lib/client/keyboardInput";
import { keyHaptic } from "@/lib/client/haptics";

const HOLD_DELAY_MS = 400;
const HOLD_REPEAT_MS = 70;
const CALLOUT_HEIGHT = 58;

interface Props { onKey: (key: KeyPress) => void; onEnter: () => void; ready: boolean }
interface Callout { label: string; left: number; top: number; width: number }

const keyOf = (target: EventTarget | null): HTMLButtonElement | null => (target instanceof Element ? target.closest<HTMLButtonElement>("button[data-key]") : null);

/**
 * An iOS-style keyboard in the arcade palette. The whole keyboard listens for pointer events, so a finger can slide from key to key:
 * the pop-up callout follows it and the key under the finger on release is the one typed, as on iOS. Backspace repeats while held.
 * Keys are real buttons, so keyboard users can still tab to them and press Enter or Space (click with detail 0).
 */
export function OnScreenKeyboard({ onKey, onEnter, ready }: Props): React.ReactElement {
  const area = useRef<HTMLDivElement>(null);
  const down = useRef<string | null>(null);
  const delay = useRef<number | undefined>(undefined);
  const repeat = useRef<number | undefined>(undefined);
  const [pressed, setPressed] = useState<string | null>(null);
  const [callout, setCallout] = useState<Callout | null>(null);
  const stopRepeat = (): void => { window.clearTimeout(delay.current); window.clearInterval(repeat.current); };
  useEffect(() => stopRepeat, []);

  const act = (id: string): void => {
    if (id.length === 1) onKey({ kind: "char", char: id });
    else if (id === "space") onKey({ kind: "space" });
    else if (id === "guess") { if (ready) onEnter(); }
  };
  const release = (): void => { stopRepeat(); down.current = null; setPressed(null); setCallout(null); };
  const press = (button: HTMLButtonElement): void => {
    const id = button.dataset["key"] as string;
    down.current = id;
    setPressed(id);
    if (id.length !== 1 || !area.current) { setCallout(null); return; }
    const key = button.getBoundingClientRect();
    const box = area.current.getBoundingClientRect();
    const width = key.width + 24;
    const left = Math.max(0, Math.min(box.width - width, key.left - box.left - 12));
    setCallout({ label: id, left, top: key.top - box.top - CALLOUT_HEIGHT - 6, width });
  };
  const startDelete = (): void => {
    stopRepeat();
    onKey({ kind: "backspace" });
    let tick = 0;
    delay.current = window.setTimeout(() => { repeat.current = window.setInterval(() => { tick += 1; if (tick % 2 === 0) keyHaptic(true); onKey({ kind: "backspace" }); }, HOLD_REPEAT_MS); }, HOLD_DELAY_MS);
  };

  const key = (id: string, label: React.ReactNode, className: string, name: string, extra?: React.ButtonHTMLAttributes<HTMLButtonElement>): React.ReactElement => (
    <button
      key={id}
      type="button"
      data-key={id}
      aria-label={name}
      className={`osk-key ${className}${pressed === id ? " is-down" : ""}`}
      onClick={(event) => { if (event.detail === 0) { if (id === "backspace") onKey({ kind: "backspace" }); else act(id); } }}
      {...extra}
    >{label}</button>
  );

  return (
    <div className="osk-wrap" ref={area}>
      <div
        className="osk"
        role="group"
        aria-label="On-screen keyboard"
        onMouseDown={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          const button = keyOf(event.target);
          if (!button) return;
          event.preventDefault();
          try { button.releasePointerCapture(event.pointerId); } catch { /* the pointer was not captured */ }
          keyHaptic();
          press(button);
          if (button.dataset["key"] === "backspace") startDelete();
        }}
        onPointerMove={(event) => {
          if (down.current === null) return;
          const under = keyOf(document.elementFromPoint(event.clientX, event.clientY));
          if (!under) { release(); return; }
          if (under.dataset["key"] !== down.current) { stopRepeat(); press(under); }
        }}
        onPointerUp={() => { const id = down.current; release(); if (id) act(id); }}
        onPointerCancel={release}
        onPointerLeave={release}
      >
        {LETTER_ROWS.map((row, index) => (
          <div className={`osk-row${index === 1 ? " is-inset-1" : index === 2 ? " is-inset-2" : ""}`} key={row}>
            {[...row].map((char) => key(char, char, "osk-letter", char))}
            {index === BACKSPACE_ROW && key("backspace", <>&#9003;</>, "osk-fn osk-wide", "Backspace")}
          </div>
        ))}
        <div className="osk-row">
          {key("space", "space", "osk-fn osk-space", "Space")}
          {key("guess", "Guess", `osk-fn osk-go${ready ? " is-ready" : ""}`, "Guess", { "aria-disabled": !ready })}
        </div>
      </div>
      {callout && <div className="osk-pop" aria-hidden="true" style={{ left: callout.left, top: callout.top, width: callout.width }}>{callout.label}</div>}
    </div>
  );
}
