"use client";
import { useEffect, useMemo, useState } from "react";
import { searchPlayersWithMeta, type SearchItem } from "@/lib/shared/search";

const DEEP = 40;
/** The list opens with the second letter, as it always has. */
export const LETTERS_TO_OPEN = 2;

export interface SearchState {
  value: string;
  /** Best match first. */
  rows: SearchItem[];
  /** How many more there are. */
  more: number;
  /** Nothing matched as typed, these are spelling corrections. */
  fuzzy: boolean;
  /** The list has something to show or to say. */
  listed: boolean;
  active: number;
  write: (value: string) => void;
  /** Steps through the list, around the end and back to the start. */
  step: (by: number) => void;
  point: (row: number) => void;
}

/** Letters in, names out. The same search as everywhere else on the site. */
export function useSearch(items: SearchItem[] | null, most: number): SearchState {
  const [value, setValue] = useState("");
  const [active, setActive] = useState(0);
  const found = useMemo(() => (items ? searchPlayersWithMeta(items, value, DEEP) : { items: [], fuzzy: false }), [items, value]);
  const rows = useMemo(() => found.items.slice(0, most), [found, most]);
  useEffect(() => setActive(0), [value, most]);
  return {
    value, rows, active, fuzzy: found.fuzzy, more: found.items.length - rows.length,
    listed: items !== null && value.trim().length >= LETTERS_TO_OPEN,
    write: setValue,
    step: (by) => setActive((now) => (rows.length === 0 ? 0 : (now + by + rows.length) % rows.length)),
    point: setActive,
  };
}
