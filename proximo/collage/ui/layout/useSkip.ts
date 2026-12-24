"use client";
import { useEffect } from "react";

/** A picture nobody has seen yet can not be skipped, and the tap that started it does not count. */
const DEAF_MS = 450;
const KEYS = ["Enter", " ", "Escape"];

/** While something plays, a tap anywhere but on a control hurries it along. With `keys` a keyboard can do it too. */
export function useSkip(playing: boolean, skip: () => void, keys: boolean): void {
  useEffect(() => {
    if (!playing) return undefined;
    const since = performance.now();
    const free = (event: Event): boolean => performance.now() - since > DEAF_MS && !(event.target instanceof Element && event.target.closest("button, a, input, dialog[open], .cg-panel"));
    const onTap = (event: PointerEvent): void => { if (free(event)) skip(); };
    const onKey = (event: KeyboardEvent): void => { if (keys && !event.repeat && KEYS.includes(event.key) && free(event)) skip(); };
    window.addEventListener("pointerdown", onTap);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("pointerdown", onTap); window.removeEventListener("keydown", onKey); };
  }, [playing, skip, keys]);
}
