"use client";
import { useCallback, useEffect, useState } from "react";
import { ApiError, api } from "@/lib/client/api";
import { store, storageWorks } from "@/lib/client/storage";
import { useGauntlet } from "@/lib/client/useGauntlet";
import { useCalmShell } from "@/lib/client/useKeyboardMode";
import { isComplete, totalPoints, type RoundState } from "@/lib/client/gauntletState";
import { roundMeta } from "@/engine/gauntlet";
import type { GauntletInfo } from "@/lib/shared/types";
import type { SearchItem } from "@/lib/shared/search";
import { StatsDialog } from "./Dialogs";
import { HowToScreen } from "./HowToScreen";
import { FinalResults } from "./FinalResults";
import { AppHeader } from "./AppHeader";
import { Hud } from "./Hud";
import { roundJerseys } from "./chipColors";
import { CalmBand } from "./CalmBand";
import { RoundClear } from "./RoundClear";
import { FoundCard } from "./FoundCard";
import { FinalCard } from "./FinalCard";
import { ReviewSheet } from "./ReviewSheet";
import { RoundScreen } from "./RoundScreen";
import { TitleScreen } from "./TitleScreen";

type Where = "title" | "daily" | "practice";
const METAS = roundMeta();
const bestRank = (r: RoundState | null): number | null => (r && r.guesses.length ? Math.min(...r.guesses.map((g) => g.rank)) : null);
const solvedMap = (rounds: RoundState[]): Map<string, number> => new Map(rounds.flatMap((r, i) => (r.answer ? [[r.answer.id, i + 1] as [string, number]] : [])));
const PRACTICE_INFO = "proximo:v3:practice-info";

export function GauntletApp(): React.ReactElement {
  const calm = useCalmShell();
  const [where, setWhere] = useState<Where>("title");
  const [dailyInfo, setDailyInfo] = useState<GauntletInfo | null>(null);
  const [practiceInfo, setPracticeInfo] = useState<GauntletInfo | null>(null);
  const [items, setItems] = useState<SearchItem[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [help, setHelp] = useState<"title" | "menu" | null>(null);
  const [statsOpen, setStatsOpen] = useState(false);
  const [reviewing, setReviewing] = useState<number | null>(null);
  const [noStorage, setNoStorage] = useState(false);
  const daily = useGauntlet(dailyInfo);
  const practice = useGauntlet(practiceInfo);

  const loadIndex = useCallback((): void => {
    fetch("/data/search-index.json").then((res) => { if (!res.ok) throw new Error("index"); return res.json(); })
      .then((json: { items: SearchItem[] }) => { if (!Array.isArray(json.items)) throw new Error("index"); setItems(json.items); })
      .catch(() => setProblem("The player list did not load. Refresh to try again."));
  }, []);

  useEffect(() => {
    api.today().then(setDailyInfo).catch((e: unknown) => setProblem(e instanceof ApiError && e.status >= 500 ? "The game is temporarily unavailable. Please try again later." : "We could not load today's chain. Check your connection and refresh."));
    loadIndex();
    setNoStorage(!storageWorks());
    const saved = store.get<{ info?: GauntletInfo } | null>(PRACTICE_INFO, null);
    if (saved?.info?.ref?.mode === "practice") setPracticeInfo(saved.info);
    if (!store.get<boolean>("proximo:v3:seen-howto", false)) { setHelp("title"); store.set("proximo:v3:seen-howto", true); }
  }, [loadIndex]);

  useEffect(() => {
    const check = (): void => {
      if (dailyInfo?.nextResetIso && Date.now() > Date.parse(dailyInfo.nextResetIso)) api.today().then((next) => { if (next.number !== dailyInfo.number) setDailyInfo(next); }).catch(() => undefined);
    };
    const id = window.setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", check); };
  }, [dailyInfo]);

  const startPractice = useCallback(async (): Promise<void> => {
    try {
      const info = await api.practice();
      store.set(PRACTICE_INFO, { info });
      setPracticeInfo(info);
      setWhere("practice");
    } catch { setProblem("Could not start a random chain. Try again in a moment."); }
  }, []);

  const finishHelp = (): void => {
    const startsGame = help === "title";
    setHelp(null);
    if (startsGame) setWhere("daily");
  };

  const run = where === "daily" ? daily : practice;
  const info = where === "daily" ? dailyInfo : practiceInfo;
  const dialogs = (
    <>
      <HowToScreen open={help !== null} startsGame={help === "title"} onClose={() => setHelp(null)} onFinish={finishHelp} />
      <StatsDialog open={statsOpen} onClose={() => setStatsOpen(false)} stats={daily.stats} />
    </>
  );

  const header = <AppHeader onHelp={() => setHelp(where === "title" ? "title" : "menu")} onStats={() => setStatsOpen(true)} onHome={() => setWhere("title")} compact={where !== "title"} />;
  if (where === "title" || !info || !run.ready) {
    return (
      <div className="app">
        {header}
        <TitleScreen
          dailyReady={daily.ready} dailyNumber={dailyInfo?.number ?? null} daily={daily.state}
          practice={practiceInfo && practice.ready ? practice.state : null} stats={daily.stats} error={problem || (noStorage ? "Saving is off in this browser, so progress will not be kept." : null)}
          onDaily={() => setWhere("daily")} onPractice={() => void startPractice()}
          onResumePractice={() => setWhere("practice")} onHelp={() => setHelp("title")}
        />
        {dialogs}
      </div>
    );
  }

  const { state, round } = run;
  const meta = METAS[Math.min(state.current, METAS.length) - 1] ?? METAS[0];
  const key = `${where}:${state.current}`;
  return (
    <div className="app">
      {header}
      <Hud rounds={state.rounds} current={state.current} title={isComplete(state) ? meta?.title ?? "" : where === "practice" ? "Random" : ""} score={totalPoints(state)} best={bestRank(round)} onReview={setReviewing} tint={calm} over={isComplete(state)} now={isComplete(state) ? "Chain complete" : meta ? `Player ${meta.index} of ${METAS.length} · ${meta.title.charAt(0)}${meta.title.slice(1).toLowerCase()}` : undefined}>
        {calm && meta ? <CalmBand meta={meta} round={isComplete(state) ? (state.rounds[METAS.length - 1] as RoundState) : (round as RoundState)} state={isComplete(state) ? state : undefined} /> : null}
      </Hud>
      <main className="screen" key={key + (round?.status ?? "end")}>
        {isComplete(state) ? (
          calm ? <FinalCard info={info} state={state} stats={daily.stats} onPractice={() => void startPractice()} onTitle={() => setWhere("title")} onStats={() => setStatsOpen(true)} />
            : <FinalResults info={info} state={state} stats={daily.stats} onPractice={() => void startPractice()} onTitle={() => setWhere("title")} />
        ) : round && meta && round.status !== "playing" ? (
          calm ? <FoundCard palette={roundJerseys(state.rounds, state.current)} meta={meta} round={round} last={state.current === METAS.length} onNext={run.next} />
            : <RoundClear meta={meta} round={round} last={state.current === METAS.length} onNext={run.next} />
        ) : round && meta ? (
          <RoundScreen palette={roundJerseys(state.rounds, state.current)} meta={meta} round={round} items={items} solved={solvedMap(state.rounds)} busy={run.busy} error={run.error} mode={where === "daily" ? "daily" : "practice"} onGuess={(id) => void run.submit(id)} onHint={() => void run.requestHint()} onPass={() => void run.pass()} paused={help !== null || statsOpen || reviewing !== null} />
        ) : null}
      </main>
      <ReviewSheet round={reviewing ? state.rounds[reviewing - 1] ?? null : null} index={reviewing ?? 0} onClose={() => setReviewing(null)} called={state.rounds.filter((r) => r.status === "solved" && r.foresight === reviewing).map((r) => r.answer?.id ?? "")} />
      {dialogs}
    </div>
  );
}
