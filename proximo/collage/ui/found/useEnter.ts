"use client";
import { useEffect } from "react";

/** The Enter that sent the last guess must not turn the page as well. */
const DEAF_MS = 700;

/** On a keyboard, Enter goes on from anywhere on the page. Buttons and links keep their own Enter. */
export function useEnter(run: () => void, listening: boolean): void {
  useEffect(() => {
    if (!listening) return undefined;
    const since = performance.now();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Enter" || event.repeat || event.defaultPrevented || performance.now() - since < DEAF_MS) return;
      if (event.target instanceof Element && event.target.closest("button, a, input, dialog[open]")) return;
      event.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [run, listening]);
}
