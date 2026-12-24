"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, api } from "./api";
import { store } from "./storage";
import { emptyStats, loadStats, recordGauntlet, saveStats, type Stats } from "./stats";
import { advance, applyGuess, applyHint, applyPass, currentRound, emptyGauntlet, isComplete, nextHintLevel, totalPoints, withCarry, type GauntletState, type RoundState } from "./gauntletState";
import { parseSavedGauntlet } from "./gauntletValidate";
import { ROUND_COUNT } from "@/engine/gauntlet";
import type { GauntletInfo } from "@/lib/shared/types";
import { keyboardSrc } from "./keyboardFlag";

const keyFor = (info: GauntletInfo): string => (info.number !== null ? `proximo:v4:run:daily:${info.number}:${info.date ?? ""}` : "proximo:v4:run:practice");
/** Pre-launch preview (number 0) and practice never count toward stats or streaks. */
const countedNumber = (info: GauntletInfo): number | null => (info.number !== null && info.number > 0 ? info.number : null);
const RECORDED_KEY = "proximo:v3:recorded";
const mode = (info: GauntletInfo): "daily" | "practice" => (countedNumber(info) !== null ? "daily" : "practice");
const messageFor = (e: unknown, what: string): string =>
  e instanceof ApiError && e.status === 429 ? "Too many requests in a short time. Wait a few seconds and try again." : `Could not ${what}. Your progress is saved on this device. Try again in a moment.`;

/** How far along a run is: used to decide which of two saved copies (two tabs) to keep. */
const progressOf = (s: GauntletState): number => {
  const r = currentRound(s);
  return s.current * 1000 + (r ? (r.status === "playing" ? 0 : 500) + Math.min(r.guesses.length, 400) : 0);
};

export interface UseGauntlet {
  state: GauntletState;
  round: RoundState | null;
  ready: boolean;
  busy: boolean;
  error: string | null;
  stats: Stats;
  submit: (id: string) => Promise<void>;
  requestHint: () => Promise<void>;
  pass: () => Promise<void>;
  next: () => void;
}

export function useGauntlet(info: GauntletInfo | null): UseGauntlet {
  const [state, setStateRaw] = useState<GauntletState>(emptyGauntlet);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats>(emptyStats);
  const infoRef = useRef(info);
  infoRef.current = info;
  const stateRef = useRef(state);
  const busyRef = useRef(false);

  const setState = useCallback((next: GauntletState) => { stateRef.current = next; setStateRaw(next); }, []);
  const persist = useCallback((next: GauntletState) => {
    const cur = infoRef.current;
    if (!cur) return;
    store.set(keyFor(cur), cur.ref.mode === "practice" ? { ...next, token: cur.ref.token } : next);
  }, []);
  const loadSaved = useCallback((cur: GauntletInfo): GauntletState | null => {
    const raw = store.get<unknown>(keyFor(cur), null);
    if (cur.ref.mode === "practice" && (typeof raw !== "object" || raw === null || (raw as { token?: string }).token !== cur.ref.token)) return null;
    const saved = parseSavedGauntlet(raw);
    const open = saved ? currentRound(saved) : null;
    return saved && open && saved.current > 1 && !open.proof ? null : saved; // a run saved before progress proofs cannot continue past round 1
  }, []);

  useEffect(() => setStats(loadStats()), []);

  useEffect(() => {
    if (!info) return;
    setError(null);
    setState(loadSaved(info) ?? emptyGauntlet());
    setStats(loadStats());
    setReady(true);
  }, [info, loadSaved, setState]);

  useEffect(() => {
    const onStorage = (e: StorageEvent): void => {
      const cur = infoRef.current;
      if (!cur || e.key !== keyFor(cur)) return;
      const saved = loadSaved(cur);
      if (saved && progressOf(saved) > progressOf(stateRef.current)) { setState(saved); setStats(loadStats()); }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [loadSaved, setState]);

  /** Records a finished daily gauntlet once per puzzle number (even if two tabs finish it). */
  const completedPractice = useRef<Set<string>>(new Set());
  const recordIfFinished = useCallback((s: GauntletState) => {
    const cur = infoRef.current;
    const last = s.rounds[ROUND_COUNT - 1];
    if (!cur || !last || last.status === "playing") return;
    const n = countedNumber(cur);
    if (n === null) {
      const key = JSON.stringify(cur.ref);
      if (completedPractice.current.has(key)) return;
      completedPractice.current.add(key);
      api.event("gauntlet_complete", { mode: "practice", score: totalPoints(s) });
      return;
    }
    const recorded = store.get<unknown>(RECORDED_KEY, []);
    const done = Array.isArray(recorded) ? (recorded as unknown[]).filter((x): x is number => typeof x === "number") : [];
    if (done.includes(n)) return;
    api.event("gauntlet_complete", { mode: "daily", score: totalPoints(s) });
    store.set(RECORDED_KEY, [...done.slice(-400), n]);
    const updated = recordGauntlet(loadStats(), { dailyNumber: n, score: totalPoints(s) });
    saveStats(updated);
    setStats(updated);
  }, []);

  const carryAsked = useRef<string | null>(null);
  const roundNow = currentRound(state);
  const needsCarry = ready && roundNow !== null && roundNow.status === "playing" && roundNow.carry === null;
  useEffect(() => {
    const cur = infoRef.current;
    if (!needsCarry || !cur) return;
    const key = `${JSON.stringify(cur.ref)}:${state.current}`;
    if (carryAsked.current === key) return;
    carryAsked.current = key;
    api.carry(cur.ref, state.current, roundNow.proof).then(({ carry }) => { const latest = stateRef.current; const next = withCarry(latest, carry); if (next !== latest) { setState(next); persist(next); } }).catch(() => { carryAsked.current = null; });
  }, [needsCarry, state.current, persist, setState, state]);

  const commit = useCallback((next: GauntletState) => { setState(next); persist(next); recordIfFinished(next); }, [persist, recordIfFinished, setState]);

  const guard = useCallback(async (what: string, work: () => Promise<void>): Promise<void> => {
    if (!infoRef.current || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try { await work(); } catch (e) { setError(messageFor(e, what)); } finally { busyRef.current = false; setBusy(false); }
  }, []);

  const submit = useCallback((id: string) => guard("reach the game server", async () => {
    const cur = infoRef.current as GauntletInfo;
    const before = stateRef.current;
    const round = before.current;
    const res = await api.guess(cur.ref, round, id, currentRound(before)?.proof ?? null, before.ledger);
    const prev = stateRef.current;
    if (prev.current !== round) return; // another tab moved on while this request was in flight
    const r = currentRound(prev);
    if (r && prev.current === 1 && r.guesses.length === 0 && round === 1) api.event("gauntlet_start", { mode: mode(cur), ...keyboardSrc() });
    const next = applyGuess(prev, res);
    if (next === prev) return;
    commit(next);
    if (res.solved) api.event("round_cleared", { mode: mode(cur), round, guesses: (currentRound(next)?.guesses.length ?? 0) });
  }), [commit, guard]);

  const requestHint = useCallback(() => guard("load a hint", async () => {
    const cur = infoRef.current as GauntletInfo;
    const r = currentRound(stateRef.current);
    const level = r ? nextHintLevel(r) : null;
    if (!r || level === null || r.status !== "playing") return;
    const h = await api.hint(cur.ref, stateRef.current.current, level, r.proof);
    api.event("hint_used", { mode: mode(cur), round: stateRef.current.current, hints: level });
    commit(applyHint(stateRef.current, h));
  }), [commit, guard]);

  const pass = useCallback(() => guard("load the answer", async () => {
    const cur = infoRef.current as GauntletInfo;
    const r = currentRound(stateRef.current);
    if (!r || r.status !== "playing") return;
    const { answer, proof, early } = await api.reveal(cur.ref, stateRef.current.current, r.proof, stateRef.current.ledger);
    api.event("round_passed", { mode: mode(cur), round: stateRef.current.current, guesses: r.guesses.length });
    commit(applyPass(stateRef.current, answer, proof ?? null, early ?? 0));
  }), [commit, guard]);

  const next = useCallback(() => { commit(advance(stateRef.current)); }, [commit]);

  return { state, round: currentRound(state), ready, busy, error, stats, submit, requestHint, pass, next };
}

export { isComplete };
