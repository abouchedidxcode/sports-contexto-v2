import type { PlayerPage } from "@/lib/seo/playerPageTypes";
import { teamsAnswer, teammatesAnswer } from "@/lib/seo/playerPages";
import { PlayerName } from "./PlayerName";

const seasonsText = (count: number): string => `${count} season${count === 1 ? "" : "s"}`;

/** Each run of seasons stays on one line, so "2019-20" never splits at the hyphen. */
function Seasons({ text }: { text: string }): React.ReactElement {
  return <>{text.split(", ").map((run) => <span key={run}>, <span className="info-nowrap">{run}</span></span>)}</>;
}

export function TeamsSection({ page }: { page: PlayerPage }): React.ReactElement {
  return (
    <section>
      <h2>{page.inLatestSeason ? `What teams has ${page.name} played for?` : `What teams did ${page.name} play for?`}</h2>
      <p>{teamsAnswer(page)}</p>
      <table className="info-table">
        <thead><tr><th scope="col">Team</th><th scope="col">Seasons</th></tr></thead>
        <tbody>
          {page.teams.map((row) => <tr key={`${row.team} ${row.seasons}`}><td>{row.team}</td><td>{row.seasons}</td></tr>)}
        </tbody>
      </table>
    </section>
  );
}

export function TeammatesSection({ page }: { page: PlayerPage }): React.ReactElement | null {
  if (page.teammates.length === 0) return null;
  return (
    <section>
      <h2>{page.inLatestSeason ? `Who has ${page.name} played with?` : `Who were ${page.name}'s teammates?`}</h2>
      <p>{teammatesAnswer(page)}</p>
      <table className="info-table">
        <thead><tr><th scope="col">Teammate</th><th scope="col">Together</th><th scope="col">Games</th></tr></thead>
        <tbody>
          {page.teammates.map((row) => (
            <tr key={row.id}>
              <td><PlayerName id={row.id} name={row.name} /></td>
              <td>{row.teams}<Seasons text={row.seasons} /> <span className="info-dim info-nowrap">({seasonsText(row.count)})</span></td>
              <td>{row.games?.toLocaleString("en-US") ?? "n/a"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function MatchesSection({ page }: { page: PlayerPage }): React.ReactElement {
  return (
    <section>
      <h2>Players most like {page.name}</h2>
      <p>In Proximo Hoops every guess gets warmer or colder by how much two careers share: teammates, teams, era, college and role. These players sit closest to {page.name}, and this is why.</p>
      <ul>
        {page.matches.map((match) => (
          <li key={match.id}><strong><PlayerName id={match.id} name={match.name} /></strong>{match.why && `: ${match.why}`}</li>
        ))}
      </ul>
    </section>
  );
}
