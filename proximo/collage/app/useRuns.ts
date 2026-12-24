"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, api } from "@/lib/client/api";
import { store, storageWorks } from "@/lib/client/storage";
import { useGauntlet, type UseGauntlet } from "@/lib/client/useGauntlet";
import type { SearchItem } from "@/lib/shared/search";
import type { GauntletInfo } from "@/lib/shared/types";
import { pickable } from "../set";
import type { Lookup } from "./convert";

const PRACTICE_INFO = "proximo:v3:practice-info";
const SEEN_HOWTO = "proximo:v3:seen-howto";
const RESET_CHECK_MS = 30_000;

export interface Runs {
  dailyInfo: GauntletInfo | null;
  practiceInfo: GauntletInfo | null;
  daily: UseGauntlet;
  practice: UseGauntlet;
  items: SearchItem[] | null;
  lookup: Lookup;
  problem: string | null;
  savingOff: boolean;
  /** Deals a fresh random chain. Resolves to false when it could not. */
  dealPractice: () => Promise<boolean>;
}

/** Today's chain, the random chain and the player list, loaded exactly as the current site loads them (same storage, same messages). */
export function useRuns(onFirstVisit: () => void): Runs {
  const [dailyInfo, setDailyInfo] = useState<GauntletInfo | null>(null);
  const [practiceInfo, setPracticeInfo] = useState<GauntletInfo | null>(null);
  const [items, setItems] = useState<SearchItem[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [savingOff, setSavingOff] = useState(false);
  const daily = useGauntlet(dailyInfo);
  const practice = useGauntlet(practiceInfo);

  useEffect(() => {
    api.today().then(setDailyInfo).catch((error: unknown) => setProblem(error instanceof ApiError && error.status >= 500
      ? "The game is temporarily unavailable. Please try again later."
      : "We could not load today's chain. Check your connection and refresh."));
    fetch("/data/search-index.json")
      .then((reply) => { if (!reply.ok) throw new Error("index"); return reply.json() as Promise<{ items: SearchItem[] }>; })
      .then((json) => { if (!Array.isArray(json.items)) throw new Error("index"); setItems(pickable(json.items)); })
      .catch(() => setProblem("The player list did not load. Refresh to try again."));
    setSavingOff(!storageWorks());
    const saved = store.get<{ info?: GauntletInfo } | null>(PRACTICE_INFO, null);
    if (saved?.info?.ref?.mode === "practice") setPracticeInfo(saved.info);
    if (!store.get<boolean>(SEEN_HOWTO, false)) { store.set(SEEN_HOWTO, true); onFirstVisit(); }
    // Runs once on arrival, like the current site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const check = (): void => {
      if (!dailyInfo?.nextResetIso || Date.now() <= Date.parse(dailyInfo.nextResetIso)) return;
      api.today().then((next) => { if (next.number !== dailyInfo.number) setDailyInfo(next); }).catch(() => undefined);
    };
    const timer = window.setInterval(check, RESET_CHECK_MS);
    document.addEventListener("visibilitychange", check);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", check); };
  }, [dailyInfo]);

  const dealPractice = useCallback(async (): Promise<boolean> => {
    try {
      const info = await api.practice();
      store.set(PRACTICE_INFO, { info });
      setPracticeInfo(info);
      return true;
    } catch {
      setProblem("Could not start a random chain. Try again in a moment.");
      return false;
    }
  }, []);

  const lookup = useMemo<Lookup>(() => new Map((items ?? []).map((item) => [item.id, item])), [items]);
  return { dailyInfo, practiceInfo, daily, practice, items, lookup, problem, savingOff, dealPractice };
}
