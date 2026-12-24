"use client";
import { useEffect, useRef, useState } from "react";

export interface ShotClockOptions {
  /** Changes whenever the clock should start over (a new round, or a new hint showing). */
  resetKey: string;
  seconds: number;
  /** False stops the clock without resetting it: tab hidden, a guess in flight, a dialog open, or no hints left. */
  running: boolean;
  onExpire: () => void;
  /** Changes on every guess. Like an offensive rebound, a guess tops the clock back up to `reboundSeconds` if it was lower (D48). */
  reboundKey?: string;
  reboundSeconds?: number;
}
export interface ShotClockView { remainingMs: number; fraction: number; expired: boolean }

/** Offensive-rebound rule (D48): after a guess at least `reboundSeconds` remain; a clock with more time left keeps it. */
export const reboundElapsed = (elapsedMs: number, totalMs: number, reboundSeconds: number): number => Math.min(elapsedMs, Math.max(0, totalMs - reboundSeconds * 1000));

/** 100 ms so the last five seconds can show tenths. */
const TICK_MS = 100;

/**
 * A shot clock that only counts while the player can see and use it. It never ends anything: on expiry it calls `onExpire`
 * once (the caller drops the next hint), then waits at zero until `resetKey` changes. Hidden tabs pause it (D45).
 */
export function useShotClock({ resetKey, seconds, running, onExpire, reboundKey, reboundSeconds }: ShotClockOptions): ShotClockView {
  const total = seconds * 1000;
  // Elapsed time is stored with the key it belongs to, so a new key reads as zero on its very first render: the expiry check can
  // never see the previous clock's "expired" value and drop a second hint (D45).
  const [clock, setClock] = useState<{ key: string; elapsed: number }>({ key: resetKey, elapsed: 0 });
  const elapsed = clock.key === resetKey ? clock.elapsed : 0;
  const firedFor = useRef<string | null>(null);
  const expire = useRef(onExpire);
  expire.current = onExpire;

  useEffect(() => {
    if (!running) return undefined;
    let last = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const step = document.hidden ? 0 : Math.min(now - last, 1000);
      last = now;
      setClock((prev) => ({ key: resetKey, elapsed: Math.min(total, (prev.key === resetKey ? prev.elapsed : 0) + step) }));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [running, total, resetKey]);

  const lastRebound = useRef(reboundKey);
  useEffect(() => {
    if (reboundKey === lastRebound.current) return;
    lastRebound.current = reboundKey;
    if (reboundSeconds === undefined) return;
    setClock((prev) => (prev.key === resetKey ? { key: resetKey, elapsed: reboundElapsed(prev.elapsed, total, reboundSeconds) } : prev));
  }, [reboundKey, reboundSeconds, total, resetKey]);

  useEffect(() => {
    if (elapsed >= total && running && firedFor.current !== resetKey) {
      firedFor.current = resetKey;
      expire.current();
    }
  }, [elapsed, total, running, resetKey]);

  const remainingMs = Math.max(0, total - elapsed);
  return { remainingMs, fraction: total > 0 ? remainingMs / total : 0, expired: remainingMs === 0 };
}
