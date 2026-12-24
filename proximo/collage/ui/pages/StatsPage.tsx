"use client";
import type { Stats } from "@/lib/client/stats";
import { formatPoints } from "@/lib/shared/format";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { useTools } from "../parts/tools";
import { CloseButton } from "./CloseButton";
import { Sheet } from "./Sheet";

const PAGE: Look = { kind: "page", tone: "cream", torn: "left", staples: true };
const STREAK: Look = { kind: "scrap", tone: "top", tear: 6, wear: 0.4, lift: 1.1 };

/** The box score of a whole career. */
export function StatsPage({ open, stats }: { open: boolean; stats: Stats }): React.ReactElement {
  const { actions } = useTools();
  const average = stats.scored ? Math.round(stats.totalScore / stats.scored) : 0;
  const grades = Object.entries(stats.grades);
  return (
    <Sheet open={open} label="Your stats" onClose={actions.closeStats}>
      <Paper look={PAGE} seed="stats page" tilt={-0.5} className="cg-page cg-stats">
        <header className="cg-page-top"><h2 className="cg-page-title">Your stats</h2><CloseButton of="Your stats" onPress={actions.closeStats} /></header>
        <dl className="cg-stats-grid">
          <Paper look={STREAK} seed="streak cell" tilt={-2} className="cg-stat is-loud"><dt>Daily streak</dt><dd>{stats.streak}</dd></Paper>
          <div className="cg-stat"><dt>Chains</dt><dd>{stats.completed}</dd></div>
          <div className="cg-stat"><dt>Best score</dt><dd>{formatPoints(stats.bestScore)}</dd></div>
          <div className="cg-stat"><dt>Average</dt><dd>{formatPoints(average)}</dd></div>
        </dl>
        {grades.length > 0 && <ul className="cg-stats-grades">{grades.map(([name, times]) => <li key={name}><span>{name}</span> <b>x{times}</b></li>)}</ul>}
        <p className="cg-stats-note">Daily chains only. Random chains do not count. Stats live on this device only.</p>
      </Paper>
    </Sheet>
  );
}
