import type { ReactElement } from "react";
import { fixed, pct, type AnalyticsView } from "@/lib/admin/view";
import { RANGES, type Analytics, type Range } from "@/lib/server/adminData";
import { Bar, Spark } from "./Bars";

const ENV_NAMES = "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL and KV_REST_API_TOKEN)";

function Funnel({ view }: { view: AnalyticsView }): ReactElement {
  const max = Math.max(1, ...view.funnel.map((row) => row.reached));
  return (
    <section aria-labelledby="ad-funnel">
      <h3 id="ad-funnel">Round funnel (daily)</h3>
      <div className="ad-scroll">
        <table>
          <thead><tr><th>Round</th><th>Reached</th><th></th><th>Cleared</th><th>Passed</th><th>Clear rate</th><th>Still playing</th></tr></thead>
          <tbody>
            {view.funnel.map((row) => (
              <tr key={row.round}>
                <th scope="row">{row.round}</th><td>{row.reached}</td><td><Bar value={row.reached} max={max} /></td>
                <td>{row.cleared}</td><td>{row.passed}</td><td>{pct(row.clearRate)}</td><td>{pct(row.retained)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Rounds({ view }: { view: AnalyticsView }): ReactElement {
  const max = Math.max(1, ...view.rounds.map((row) => row.avgGuesses ?? 0));
  return (
    <section aria-labelledby="ad-rounds">
      <h3 id="ad-rounds">Guesses and hints per round (daily)</h3>
      <div className="ad-scroll">
        <table>
          <thead><tr><th>Round</th><th>Avg guesses to clear</th><th></th><th>Hints used</th><th>Hint level per clear</th></tr></thead>
          <tbody>
            {view.rounds.map((row) => (
              <tr key={row.round}>
                <th scope="row">{row.round}</th><td>{fixed(row.avgGuesses)}</td><td><Bar value={row.avgGuesses} max={max} /></td>
                <td>{row.hintUses}</td><td>{fixed(row.hintsPerClear, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Grades({ view }: { view: AnalyticsView }): ReactElement {
  const max = Math.max(1, ...view.grades.map((grade) => grade.count));
  const total = view.grades.reduce((sum, grade) => sum + grade.count, 0);
  return (
    <section aria-labelledby="ad-grades">
      <h3 id="ad-grades">Score bands (daily completions)</h3>
      {total === 0 ? <p className="ad-note">No data yet.</p> : (
        <table>
          <tbody>
            {view.grades.map((grade) => (
              <tr key={grade.name}><th scope="row">{grade.name}</th><td>{grade.count}</td><td><Bar value={grade.count} max={max} /></td><td>{pct(grade.share)}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Days({ view }: { view: AnalyticsView }): ReactElement {
  const { totals } = view;
  return (
    <section aria-labelledby="ad-days">
      <h3 id="ad-days">Per day</h3>
      <p className="ad-kpis">
        <span><b>{totals.starts}</b> daily starts</span><span><b>{totals.completes}</b> completions</span>
        <span><b>{pct(totals.rate)}</b> completion rate</span><span><b>{totals.shares}</b> shares</span><span><b>{totals.practiceStarts}</b> practice starts</span>
      </p>
      <div className="ad-sparks">
        <figure><Spark values={view.days.map((day) => day.starts)} label="Daily starts per day" /><figcaption>Starts</figcaption></figure>
        <figure><Spark values={view.days.map((day) => day.completes)} label="Completions per day" /><figcaption>Completions</figcaption></figure>
        <figure><Spark values={view.days.map((day) => day.rate)} max={1} label="Completion rate per day" /><figcaption>Completion rate</figcaption></figure>
        <figure><Spark values={view.days.map((day) => day.shares)} label="Shares per day" /><figcaption>Shares</figcaption></figure>
      </div>
      <div className="ad-scroll">
        <table>
          <thead><tr><th>Day</th><th>Starts</th><th>Completions</th><th>Rate</th><th>Shares</th><th>Practice</th></tr></thead>
          <tbody>
            {[...view.days].reverse().map((day) => (
              <tr key={day.date}><th scope="row">{day.date}</th><td>{day.starts}</td><td>{day.completes}</td><td>{pct(day.rate)}</td><td>{day.shares}</td><td>{day.practiceStarts}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Misses({ misses }: { misses: { month: string; rows: { term: string; count: number }[] }[] }): ReactElement {
  return (
    <section aria-labelledby="ad-misses">
      <h3 id="ad-misses">Top search misses (likely missing aliases)</h3>
      <div className="ad-cols">
        {misses.map(({ month, rows }) => (
          <div key={month}>
            <h4>{month}</h4>
            {rows.length === 0 ? <p className="ad-note">No data yet.</p> : (
              <ol className="ad-misses">{rows.map((row) => <li key={row.term}><span>{row.term}</span><b>{row.count}</b></li>)}</ol>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function AnalyticsPanel({ data, range }: { data: Analytics; range: Range }): ReactElement {
  return (
    <section aria-labelledby="ad-analytics" className="ad-panel">
      <div className="ad-head">
        <h2 id="ad-analytics">Analytics</h2>
        <nav aria-label="Range">{RANGES.map((value) => <a key={value} href={`/admin?range=${value}`} aria-current={value === range ? "page" : undefined}>{value} days</a>)}</nav>
      </div>
      {data.status === "unconfigured" ? (
        <p className="ad-empty">Not connected: add the Upstash Redis integration. Set {ENV_NAMES} in the project environment, then redeploy.</p>
      ) : data.status === "error" ? (
        <p className="ad-empty">The store did not answer in time. Reload to try again.</p>
      ) : !data.view.hasData ? (
        <>
          <p className="ad-empty">No data yet. Counters appear after the first game events are recorded.</p>
          <Misses misses={data.misses} />
        </>
      ) : (
        <>
          <Days view={data.view} />
          <Funnel view={data.view} />
          <Rounds view={data.view} />
          <Grades view={data.view} />
          {data.view.sources.length > 0 ? <p className="ad-note">Sources: {data.view.sources.map((source) => `${source.name} ${source.count}`).join(", ")}</p> : null}
          <Misses misses={data.misses} />
        </>
      )}
    </section>
  );
}
