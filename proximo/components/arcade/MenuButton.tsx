"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { hapticsEnabled, setHapticsEnabled, subscribeHaptics } from "@/lib/client/haptics";
import { useCustomKeyboardActive } from "@/lib/client/useKeyboardMode";
import { loadSound, setSound } from "@/lib/client/sfx";
import { GlossIcon } from "./GlossIcon";

interface Props { onHelp: () => void; onStats: () => void; onHome: () => void; showHome: boolean }

/** One clearly labelled menu button (three bars) that holds How to, Stats and Sound. Closes on Escape or an outside click. */
export function MenuButton({ onHelp, onStats, onHome, showHome }: Props): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [sound, setSoundOn] = useState(false);
  const customKeyboard = useCustomKeyboardActive();
  const haptics = useSyncExternalStore(subscribeHaptics, hapticsEnabled, () => true);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => setSoundOn(loadSound()), []);
  useEffect(() => { if (open) first.current?.focus(); }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => { if (event.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const onDown = (event: MouseEvent): void => { if (wrap.current && !wrap.current.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, [open]);

  const choose = (action: () => void): void => { setOpen(false); action(); };
  return (
    <div className="menu-wrap" ref={wrap}>
      <button ref={button} className="menu-btn" aria-label="Menu" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className="menu-bars" aria-hidden="true"><i /><i /><i /></span>
      </button>
      {open && (
        <div className="menu-pop" role="menu" aria-label="Game menu">
          <button ref={first} role="menuitem" className="menu-item" onClick={() => choose(onHelp)}><span className="num mi-q" aria-hidden="true">?</span>How to</button>
          <button role="menuitem" className="menu-item" onClick={() => choose(onStats)}><GlossIcon kind="trophy" size={18} />Stats</button>
          <button role="menuitemcheckbox" aria-checked={sound} className="menu-item" onClick={() => { setSound(!sound); setSoundOn(!sound); }}>
            <GlossIcon kind={sound ? "speaker" : "speakerOff"} size={18} plain />Sound: {sound ? "on" : "off"}
          </button>
          {customKeyboard && (
            <button role="menuitemcheckbox" aria-checked={haptics} className="menu-item" onClick={() => setHapticsEnabled(!haptics)}>
              <span className="num mi-q" aria-hidden="true">~</span>Keyboard haptics: {haptics ? "on" : "off"}
            </button>
          )}
          {showHome && <button role="menuitem" className="menu-item" onClick={() => choose(onHome)}>Title screen</button>}
        </div>
      )}
    </div>
  );
}
