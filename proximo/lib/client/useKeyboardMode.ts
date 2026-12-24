"use client";
import { useCallback, useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { persistKeyboardChoice, readKeyboardMode } from "./keyboardFlag";

let active = false;
const listeners = new Set<() => void>();
const setActive = (next: boolean): void => { if (next !== active) { active = next; listeners.forEach((notify) => notify()); } };
const subscribe = (notify: () => void): (() => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; };

/** Read-only: true while the opt-in on-screen keyboard is active. Lets the round screen pick its compact layout. */
export function useCustomKeyboardActive(): boolean {
  return useSyncExternalStore(subscribe, () => active, () => false);
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Mount once at the top of the app: resolves the flag before the first paint and marks <html data-kbd> on every screen, so the compact shell never flashes in. */
export function useCalmShell(): boolean {
  const calm = useCustomKeyboardActive();
  useIsoLayoutEffect(() => { setActive(readKeyboardMode()); }, []);
  useIsoLayoutEffect(() => {
    if (!calm) return undefined;
    const root = document.documentElement;
    root.dataset["kbd"] = "custom";
    return () => { delete root.dataset["kbd"]; };
  }, [calm]);
  return calm;
}

interface KeyboardMode { custom: boolean; useSystem: () => void }

/** Resolves the flag, marks <html data-kbd> and keeps --kbd-dock-h in step with the fixed dock. Mount once, in the search box. */
export function useKeyboardMode(): KeyboardMode {
  const custom = useCustomKeyboardActive();
  useEffect(() => { setActive(readKeyboardMode()); }, []);
  useEffect(() => {
    if (!custom) return undefined;
    const root = document.documentElement;
    const dock = document.querySelector<HTMLElement>(".dock");
    const measure = (): void => { if (dock) root.style.setProperty("--kbd-dock-h", `${dock.offsetHeight}px`); };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (dock) observer?.observe(dock);
    return () => { observer?.disconnect(); root.style.removeProperty("--kbd-dock-h"); };
  }, [custom]);
  const useSystem = useCallback((): void => { persistKeyboardChoice("system");
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("kb")) { url.searchParams.delete("kb"); window.history.replaceState(window.history.state, "", url.toString()); }
    } catch {
      /* the URL is left as it is */
    }
    setActive(false); }, []);
  return { custom, useSystem };
}
