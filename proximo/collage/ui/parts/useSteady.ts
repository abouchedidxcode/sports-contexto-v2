"use client";
import { useMemo, useRef } from "react";

type Calls = { [name: string]: (...values: never[]) => unknown };

/** The same functions on every render, always calling the newest version. Keeps a clock that ticks ten times a second from redrawing the page. */
export function useSteady<T extends object>(calls: T): T {
  const latest = useRef(calls);
  latest.current = calls;
  return useMemo(() => {
    const steady: Calls = {};
    for (const name of Object.keys(calls)) steady[name] = (...values: never[]) => (latest.current as unknown as Calls)[name]?.(...values);
    return steady as unknown as T;
    // The set of names never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
