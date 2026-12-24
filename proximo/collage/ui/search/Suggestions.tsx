"use client";
import { memo } from "react";
import { yearsLabel, type SearchItem } from "@/lib/shared/search";
import { TEST_ID } from "../../contract";
import { Mark } from "../marks/Mark";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";

const POSITION = { G: "Guard", F: "Forward", C: "Center" } as const;
const TILT = [-0.5, 0.6, -0.35, 0.45, -0.6, 0.3, -0.4] as const;
const REST: Look = { kind: "scrap", tone: "cream", tear: 4, sides: "ends", wear: 0, lift: 1.1 };
const BEST: Look = { kind: "scrap", tone: "top", tear: 4, sides: "ends", wear: 0.35, lift: 1.4 };
const SAYS: Look = { kind: "scrap", tone: "news", tear: 3, sides: "ends", wear: 0, lift: 0.9 };

export interface SuggestionsProps {
  id: string;
  rows: readonly SearchItem[];
  active: number;
  more: number;
  fuzzy: boolean;
  /** Say how many are left out. There is no room for it above a phone's keyboard. */
  counted: boolean;
  guessed: ReadonlySet<string>;
  solved: ReadonlyMap<string, number>;
  onPick: (item: SearchItem, row: HTMLElement) => void;
  onPoint: (row: number) => void;
}

interface RowProps { item: SearchItem; row: number; id: string; active: boolean; used: string | null; onPick: SuggestionsProps["onPick"]; onPoint: SuggestionsProps["onPoint"] }

function Row({ item, row, id, active, used, onPick, onPoint }: RowProps): React.ReactElement {
  return (
    <Paper as="li" look={active ? BEST : REST} seed={`suggestion ${row}`} tilt={TILT[row] ?? 0} id={`${id}-${row}`} role="option" aria-selected={active} aria-disabled={used !== null} data-testid={TEST_ID.suggestion}
      className={`cg-suggestion${active ? " is-active" : ""}${used ? " is-used" : ""}`} style={{ "--row": row } as React.CSSProperties}
      onMouseDown={(event) => { event.preventDefault(); if (event.button === 0) onPick(item, event.currentTarget); }}
      onMouseMove={() => { if (!active) onPoint(row); }}>
      <span className="cg-suggestion-name">{item.n}</span>
      <span className="cg-suggestion-sub">{POSITION[item.g]} · {item.t} · {yearsLabel(item.y)}</span>
      {used && <span className="cg-suggestion-used"><Mark name="check" size={15} />{used}</span>}
    </Paper>
  );
}

/** Names that fit, stacked upwards from the line you type on: the best one sits right above it. */
export const Suggestions = memo(function Suggestions({ id, rows, active, more, fuzzy, counted, guessed, solved, onPick, onPoint }: SuggestionsProps): React.ReactElement {
  const usedAs = (item: SearchItem): string | null => (solved.has(item.id) ? `solved: player ${solved.get(item.id)}` : guessed.has(item.id) ? "guessed" : null);
  return (
    <ul id={id} role="listbox" className="cg-suggestions" aria-label="Matching players">
      {rows.length === 0
        ? <Paper as="li" look={SAYS} seed="nobody" tilt={-0.4} role="option" aria-selected={false} aria-disabled className="cg-suggestion-says">No player found. Try a last name or a nickname.</Paper>
        : rows.map((item, row) => <Row key={row} item={item} row={row} id={id} active={row === active} used={usedAs(item)} onPick={onPick} onPoint={onPoint} />)}
      {rows.length > 0 && fuzzy && <Paper as="li" look={SAYS} seed="spellings" tilt={0.5} role="presentation" className="cg-suggestion-says is-small">Closest spellings</Paper>}
      {counted && more > 0 && <Paper as="li" look={SAYS} seed="more" tilt={-0.6} role="presentation" className="cg-suggestion-says is-small">+{more} more: keep typing to narrow</Paper>}
    </ul>
  );
});
