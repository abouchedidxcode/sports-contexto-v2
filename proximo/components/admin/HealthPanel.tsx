import type { ReactElement } from "react";
import type { Health } from "@/lib/server/adminHealth";

const REPO = "https://github.com/crock33/sports-contexto/actions/workflows";
const WORKFLOWS = [["Schedule health", "schedule-health.yml"], ["Data freshness", "data-freshness.yml"], ["SEO audit", "seo-audit.yml"], ["CI", "ci.yml"]] as const;

export function HealthPanel({ health }: { health: Health }): ReactElement {
  const { counts } = health;
  const rows: [string, string][] = [
    ["Puzzle", `#${health.puzzleNumber} on ${health.date} (ET)`],
    ["Epoch", health.epoch],
    ["Bands version", health.bandsVersion],
    ["Answer pool version", health.poolVersion],
    ["Pack version", health.packVersion],
    ["Players", `${counts.players} (${counts.guessable} guessable)`],
    ["Answer pool", String(counts.answerPool)],
    ["Profile coverage", `body ${counts.body}, draft ${counts.draft}, averages ${counts.avg} of ${counts.guessable}`],
    ["Store", health.store],
    ["Build", health.commit ?? "not available"],
  ];
  return (
    <section aria-labelledby="ad-health" className="ad-panel">
      <h2 id="ad-health">Health</h2>
      <dl className="ad-dl">{rows.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
      <h3>Environment (set or not set)</h3>
      <ul className="ad-env">{health.env.map((item) => <li key={item.name} data-set={item.present}>{item.name}: {item.present ? "set" : "not set"}</li>)}</ul>
      <h3>Workflows</h3>
      <ul className="ad-links">{WORKFLOWS.map(([label, file]) => <li key={file}><a href={`${REPO}/${file}`} rel="noreferrer">{label}</a></li>)}</ul>
    </section>
  );
}
