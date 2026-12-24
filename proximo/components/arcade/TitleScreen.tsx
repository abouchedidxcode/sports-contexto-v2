"use client";
import { formatPoints } from "@/lib/shared/format";
import Link from "next/link";
import { SourceCredit } from "@/components/seo/SourceCredit";
import type { JerseyColors } from "./jerseyTrim";
import { SlotJersey } from "./SlotJersey";
import { GlossIcon } from "./GlossIcon";
import { effectiveStreak, type Stats } from "@/lib/client/stats";
import { currentRound, isComplete, totalPoints, type GauntletState } from "@/lib/client/gauntletState";
import { ROUND_TITLES } from "@/engine/gauntlet";
import { MODE_NAME } from "@/lib/shared/config";

export interface TitleProps {
  dailyReady: boolean;
  dailyNumber: number | null;
  daily: GauntletState;
  practice: GauntletState | null;
  stats: Stats;
  error: string | null;
  onDaily: () => void;
  onPractice: () => void;
  onResumePractice: () => void;
  onHelp: () => void;
}

const kit = (body: string, trim: string, trim2: string): JerseyColors => ({ body, trim, trim2 });
/** Seven invented kits for the attract row; never today's answers. */
const KITS: JerseyColors[] = [
  kit("#e03a3e", "#111111", "#ffffff"), kit("#7ea6d6", "#142a57", "#ffc72c"), kit("#142a57", "#ffc72c", "#ffffff"), kit("#e56020", "#5b2d90", "#ffffff"),
  kit("#1d4fb3", "#ffffff", "#e03a3e"), kit("#ffc72c", "#6f3fb5", "#ffffff"), kit("#1f9d55", "#ffffff", "#ffd21f"),
];
const started = (s: GauntletState): boolean => s.current > 1 || (currentRound(s)?.guesses.length ?? 0) > 0;

/** One primary action that always does the obvious thing, one How to play button, and at most one quiet extra. */
export function TitleScreen(p: TitleProps): React.ReactElement {
  const dailyDone = isComplete(p.daily);
  const randomActive = p.practice !== null && !isComplete(p.practice) && started(p.practice);
  const streak = effectiveStreak(p.stats, p.dailyNumber);
  let primary: { label: string; run: () => void; caption: string };
  if (!dailyDone) primary = { label: started(p.daily) ? `Continue: player ${p.daily.current} of 7` : `Play ${MODE_NAME}`, run: p.onDaily, caption: "" };
  else if (randomActive) primary = { label: "Continue random chain", run: p.onResumePractice, caption: `Random chain: player ${p.practice?.current ?? 1} of 7. You finished today's chain with ${formatPoints(totalPoints(p.daily))} pts.` };
  else primary = { label: "Play another chain", run: p.onPractice, caption: `You finished today's chain with ${formatPoints(totalPoints(p.daily))} pts. A new one unlocks at midnight Eastern.` };
  return (
    <main className="title">
      <section className="plate title-card">
        <div className="title-intro">
        <h1 className="display tagline"><span>Guess the NBA player.</span> <span>Connect the seven.</span></h1>
        <ol className="lineup" aria-label="Seven connected players">
          {KITS.map((colors, i) => (
            <li key={i}><SlotJersey colors={[colors, KITS[(i + 3) % KITS.length] as JerseyColors]} label={String(i + 1)} scale={3.7} delay={i * 0.45} /><span className="sr-only">{ROUND_TITLES[i]}</span></li>
          ))}
        </ol>
        <p className="lede">Seven mystery NBA players, linked in one chain. Solve each one to unlock a clue to the next.</p>
        </div>
        <div className="title-actions">
        <div className="menu">
          <button className="btn go big" onClick={primary.run} disabled={!p.dailyReady}>{p.dailyReady ? primary.label : "Loading..."}</button>
          {primary.caption && <p className="dim center caption">{primary.caption}</p>}
          {!dailyDone && randomActive && <button className="btn title-sub" onClick={p.onResumePractice}>Continue random chain</button>}
          {!dailyDone && !randomActive && <button className="btn title-sub" onClick={p.onPractice}>Play a random chain</button>}
          {dailyDone && <button className="btn title-sub" onClick={p.onDaily}>View today's results</button>}
          <button className="btn quiet small" onClick={p.onHelp}>How to play</button>
        </div>
        {streak > 0 && <p className="streak num"><GlossIcon kind="flame" size={22} /> Streak {streak}</p>}
        </div>
      </section>
      {p.error && <p className="error" role="alert">{p.error}</p>}
      <p className="legal">Independent fan game. Not affiliated with or endorsed by the NBA, any team or any player. No accounts, no ads; your streak and stats stay on this device.<span className="legal-sources"><SourceCredit /></span></p>
      <nav className="legal legal-links" aria-label="Site pages">
        <Link href="/how-to-play">How to play</Link>
        <Link href="/hoops/players">Players</Link>
        <Link href="/games-like-poeltl">Games like Poeltl</Link>
        <Link href="/legal">Legal</Link>
      </nav>
    </main>
  );
}
