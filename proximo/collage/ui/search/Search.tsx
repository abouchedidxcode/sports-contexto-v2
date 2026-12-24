"use client";
import { memo, useCallback, useEffect, useId, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { SearchItem } from "@/lib/shared/search";
import { TEST_ID } from "../../contract";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { useTools } from "../parts/tools";
import { Flight, type Throw } from "./Flight";
import { focusQuietly } from "./focus";
import { Suggestions } from "./Suggestions";
import { LETTERS_TO_OPEN, useSearch } from "./useSearch";

const SLOT: Look = { kind: "slot" };
/** Long enough for a tap on a name to arrive after the input let go. */
const CLOSE_MS = 120;

export interface SearchProps {
  items: SearchItem[] | null;
  guessed: ReadonlySet<string>;
  solved: ReadonlyMap<string, number>;
  busy: boolean;
  /** How many names the page has room for. */
  most: number;
  counted: boolean;
  calm: boolean;
  /** Put the cursor in at once. Only where that does not open a keyboard over the page. */
  eager: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onFocused: (focused: boolean) => void;
  onListed: (listed: boolean) => void;
}

/** The line to write on, and the names that fit above it. The keyboard stays open from guess to guess. */
export const Search = memo(function Search({ items, guessed, solved, busy, most, counted, calm, eager, inputRef, onFocused, onListed }: SearchProps): React.ReactElement {
  const { actions, play, air } = useTools();
  const listId = useId();
  const search = useSearch(items, most);
  const [open, setOpen] = useState(false);
  const [throws, setThrows] = useState<Throw[]>([]);
  const closing = useRef<number | undefined>(undefined);
  const count = useRef(0);
  const listed = open && search.listed;
  useEffect(() => { onListed(listed); }, [listed, onListed]);
  useEffect(() => { if (eager) inputRef.current?.focus({ preventScroll: true }); }, [eager, inputRef]);
  useEffect(() => () => window.clearTimeout(closing.current), []);

  const write = (value: string): void => {
    if (value.length !== search.value.length) play("ui.key", { power: 0.5, pan: (value.length % 5) * 0.08 - 0.16 });
    search.write(value);
    setOpen(true);
    actions.typing(value.trim().length);
  };
  const { write: put } = search;
  const pick = useCallback((item: SearchItem, row: HTMLElement | null): void => {
    if (guessed.has(item.id) || solved.has(item.id)) { play("ui.empty"); return; }
    const from = (row ?? inputRef.current)?.getBoundingClientRect();
    if (from) setThrows((now) => [...now, { key: ++count.current, name: item.n, left: from.left, top: from.top, width: from.width, height: from.height }]);
    play("ui.pick");
    actions.guess(item.id);
    actions.typing(0);
    put("");
    setOpen(false);
    inputRef.current?.focus({ preventScroll: true });
  }, [actions, guessed, inputRef, play, put, solved]);
  const land = useCallback((key: number): void => setThrows((now) => now.filter((thrown) => thrown.key !== key)), []);

  const enter = (): void => {
    const best = listed ? search.rows[search.active] : undefined;
    if (best) pick(best, document.getElementById(`${listId}-${search.active}`));
    else if (items && search.value.trim().length >= LETTERS_TO_OPEN) actions.miss(search.value.trim());
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "ArrowUp") { event.preventDefault(); setOpen(true); search.step(1); }
    else if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); search.step(-1); }
    else if (event.key === "Enter") { event.preventDefault(); enter(); }
    else if (event.key === "Escape" && listed) { event.preventDefault(); setOpen(false); }
  };

  return (
    <div className="cg-search">
      {listed && <Suggestions id={listId} rows={search.rows} active={search.active} more={search.more} fuzzy={search.fuzzy} counted={counted} guessed={guessed} solved={solved} onPick={pick} onPoint={search.point} />}
      <Paper look={SLOT} seed="slot" className="cg-slot">
        <input
          ref={inputRef} type="text" role="combobox" className="cg-input" data-testid={TEST_ID.input}
          aria-expanded={listed} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={listed && search.rows[search.active] ? `${listId}-${search.active}` : undefined}
          aria-label="Guess an NBA player" placeholder={items ? "Guess the player" : "Loading players…"} aria-busy={busy}
          autoComplete="off" autoCapitalize="words" autoCorrect="off" spellCheck={false} name="player-guess" enterKeyHint="go" data-1p-ignore data-lpignore="true"
          value={search.value}
          onChange={(event) => write(event.target.value)}
          onTouchEnd={(event) => focusQuietly(event)}
          onFocus={() => { window.clearTimeout(closing.current); setOpen(true); onFocused(true); }}
          onBlur={() => { onFocused(false); closing.current = window.setTimeout(() => setOpen(false), CLOSE_MS); }}
          onKeyDown={onKeyDown}
        />
      </Paper>
      {throws.length > 0 && air.current && createPortal(throws.map((thrown) => <Flight key={thrown.key} thrown={thrown} calm={calm} onEnd={land} />), air.current)}
    </div>
  );
});
