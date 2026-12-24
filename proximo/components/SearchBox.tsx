"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { searchPlayersWithMeta, yearsLabel, type SearchItem } from "@/lib/shared/search";
import { applyKey, MAX_QUERY_LENGTH, type KeyPress } from "@/lib/client/keyboardInput";
import { useKeyboardMode } from "@/lib/client/useKeyboardMode";
import { OnScreenKeyboard } from "@/components/arcade/OnScreenKeyboard";
import { SectionLabel } from "@/components/arcade/SectionLabel";
import { keyHaptic } from "@/lib/client/haptics";

const POS = { G: "Guard", F: "Forward", C: "Center" } as const;

export function SearchBox({ items, guessed, solved, disabled, onPick, onMiss, costNote, foldDock }: {
  costNote?: string; foldDock?: boolean; items: SearchItem[] | null; guessed: Set<string>; solved?: Map<string, number>; disabled: boolean; onPick: (id: string) => void; onMiss: (term: string) => void;
}): React.ReactElement {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const found = useMemo(() => (items ? searchPlayersWithMeta(items, value, 40) : { items: [], fuzzy: false }), [items, value]);
  const all = found.items;
  const { custom, useSystem } = useKeyboardMode();
  const results = all.slice(0, custom ? 3 : 7);
  const [dockOpen, setDockOpen] = useState(false);
  useEffect(() => { if (foldDock) setDockOpen(false); }, [foldDock]);
  useEffect(() => setActive(0), [value]);
  useEffect(() => { if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus(); }, [custom]);
  // On a touch device, while a query is being typed (the suggestion list is open) the page sheds everything but the clue, the input and
  // the suggestions so they stay above the on-screen keyboard (see html[data-kb="typing"] in arcade.css). Otherwise the full page shows.
  // While the field is focused on a touch device the input is released from the bottom of the screen (html[data-kbfocus]), because that
  // sticky position sits underneath the keyboard. When the list closes after a guess the input is scrolled back to the top so the
  // result stays visible above the keyboard.
  const [focused, setFocused] = useState(false);
  const raise = (): void => { (document.querySelector<HTMLElement>(".dock") ?? inputRef.current)?.scrollIntoView({ block: "start", behavior: "smooth" }); };
  const showList = open && value.trim().length >= 2;
  const typing = !custom && focused && showList && typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  useEffect(() => {
    if (!typing) { delete document.documentElement.dataset["kb"]; return; }
    document.documentElement.dataset["kb"] = "typing";
    const timers = [window.setTimeout(raise, 60), window.setTimeout(raise, 320)];
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", raise);
    return () => { timers.forEach((t) => window.clearTimeout(t)); viewport?.removeEventListener("resize", raise); };
  }, [typing]);
  const wasTyping = useRef(false);
  useEffect(() => {
    if (wasTyping.current && !typing && focused) {
      const timers = [window.setTimeout(raise, 60), window.setTimeout(raise, 320)];
      wasTyping.current = false;
      return () => timers.forEach((t) => window.clearTimeout(t));
    }
    wasTyping.current = typing;
    return undefined;
  }, [typing, focused]);
  const touchFocus = !custom && focused && typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  useEffect(() => {
    if (touchFocus) document.documentElement.dataset["kbfocus"] = "1"; else delete document.documentElement.dataset["kbfocus"];
  }, [touchFocus]);
  useEffect(() => () => { delete document.documentElement.dataset["kb"]; delete document.documentElement.dataset["kbfocus"]; }, []);

  /* The field stays editable while a guess is being checked: making a focused input read-only makes iOS drop the keyboard, and it
     then does not come back on the next tap because the field never loses focus. `choose` ignores picks until the check is done. */
  const choose = (item: SearchItem | undefined): void => {
    if (!item || guessed.has(item.id) || solved?.has(item.id) || disabled) return;
    onPick(item.id);
    setValue("");
    setOpen(false);
    setDockOpen(false);
    inputRef.current?.focus();
  };

  const enter = (): void => {
    if (results[active]) choose(results[active]);
    else if (items && value.trim().length >= 2) onMiss(value.trim());
  };
  const press = (key: KeyPress): void => { setValue((current) => applyKey(current, key)); setOpen(true); };
  const ready = value.trim().length > 0;
  useEffect(() => {
    if (!custom || !dockOpen) return undefined;
    document.documentElement.dataset["kbdOpen"] = "1";
    return () => { delete document.documentElement.dataset["kbdOpen"]; };
  }, [custom, dockOpen]);
  const barAction = (): void => { if (dockOpen) setDockOpen(false); else if (value.trim().length >= 2) enter(); else setDockOpen(true); };

  const head = (
    <div className="guess-head">
      <SectionLabel>Your guess</SectionLabel>
      {costNote && !dockOpen && <span className="guess-note">{costNote}</span>}
      {dockOpen && <button type="button" className="osk-toggle" onMouseDown={(e) => e.preventDefault()} onClick={useSystem}>Use phone keyboard</button>}
    </div>
  );
  const field = (
    <div className={`search${custom && !dockOpen && value === "" ? " is-empty" : ""}`}>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
        aria-label="Guess an NBA player"
        placeholder={items ? (custom ? "Tap to type a player" : "Guess the player") : "Loading players…"}
        autoComplete="off"
        autoCapitalize="words"
        autoCorrect="off"
        name="player-guess"
        data-1p-ignore
        data-lpignore="true"
        enterKeyHint="go"
        inputMode={custom ? "none" : undefined}
        maxLength={custom ? MAX_QUERY_LENGTH : undefined}
        spellCheck={false}
        aria-busy={disabled}
        value={value}
        onChange={(e) => { setValue(e.target.value); setOpen(true); if (custom) setDockOpen(true); }}
        onClick={() => { if (custom) setDockOpen(true); }}
        onFocus={() => { window.clearTimeout(closeTimer.current); setFocused(true); setOpen(true); }}
        onBlur={() => { setFocused(false); closeTimer.current = window.setTimeout(() => setOpen(false), 120); }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(results.length - 1, a + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
          else if (e.key === "Enter") {
            e.preventDefault();
            enter();
          } else if (e.key === "Escape") { setOpen(false); setDockOpen(false); }
        }}
      />
      {showList && (
        <ul id={listId} role="listbox" className="suggest" aria-label="Matching players">
          {results.length === 0 && items ? (
            <li className="none" role="option" aria-selected="false" aria-disabled="true">No player found. Try a last name or a nickname.</li>
          ) : (
            [found.fuzzy ? <li key="fuzzy" className="none fuzzy-note" role="presentation">Closest spellings</li> : null, ...results.map((r, i) => (
              <li
                key={r.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                aria-disabled={guessed.has(r.id) || solved?.has(r.id) === true}
                onMouseDown={(e) => { e.preventDefault(); choose(r); }}
                onMouseMove={() => { if (active !== i) setActive(i); }}
              >
                <span><span className="nm">{r.n}</span><br /><span className="sub">{POS[r.g]} {"·"} {r.t} {"·"} {yearsLabel(r.y)}</span></span>
                {guessed.has(r.id) && <span className="badge">guessed</span>}{solved?.has(r.id) && <span className="badge">solved: player {solved.get(r.id)}</span>}
              </li>
            ))]
          )}
          {!custom && all.length > results.length && <li className="none more" role="presentation">+{all.length - results.length} more: keep typing to narrow</li>}
        </ul>
      )}
      {custom && (
        <button type="button" className={`guess-go${ready && !dockOpen ? " is-ready" : ""}`} onMouseDown={(e) => e.preventDefault()} onPointerDown={() => keyHaptic()} onClick={barAction} aria-label={dockOpen ? "Done, hide the on-screen keyboard" : "Guess"} aria-disabled={dockOpen ? undefined : !ready}>{dockOpen ? "Done" : "Guess"}</button>
      )}
    </div>
  );

  return (
    <>
    {custom ? <div className={`guess-group${guessed.size === 0 ? " first" : ""}`}>{head}{field}</div> : field}
    {custom && dockOpen && <OnScreenKeyboard onKey={press} onEnter={enter} ready={ready} />}
    </>
  );
}
