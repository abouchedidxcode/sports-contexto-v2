"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { leadLine, matchup, tvCard, watchHref, whenLine, type TvRow } from "@/lib/client/tvGames";
import type { TvGame } from "@/lib/shared/games";
import type { AnswerCard } from "@/lib/shared/types";
import { Jersey } from "./Jersey";
import { franchiseJersey } from "./jerseyTrim";
import { SectionLabel } from "./SectionLabel";

const TeamJersey = ({ team, scale }: { team: string; scale: number }): React.ReactElement => <Jersey {...franchiseJersey(team)} label={team} scale={scale} />;

function GameRow({ row, now }: { row: TvRow; now: number }): React.ReactElement {
  return (
    <li>
      <a className="tv-row" href={watchHref(row.game.path, "slate")} target="_blank" rel="noopener">
        <span className="tv-pair"><TeamJersey team={row.game.away} scale={2.4} /><TeamJersey team={row.game.home} scale={2.4} /></span>
        <span className="tv-text">
          <b className="tv-match">{matchup(row.game)}</b>
          <span className="tv-when">{whenLine(row.game, now)}</span>
          {row.match && <span className="tv-chain">{row.match.name} was in your chain</span>}
        </span>
        <span className="tv-go" aria-hidden="true">&rsaquo;</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </li>
  );
}

/** The card itself, given its games. `now` is the moment the results were opened. */
export function TvGames({ games, chain, now }: { games: readonly TvGame[]; chain: readonly AnswerCard[]; now: number }): React.ReactElement | null {
  const card = tvCard(games, chain, now);
  if (!card) return null;
  const { lead, rows, when } = card;
  const day = when === "today" ? "Today" : "Tomorrow";
  return (
    <section className="tv-card" aria-label={`NBA games on TV ${when}`}>
      <SectionLabel>{lead ? "From your chain" : card.national ? `${day} on national TV` : `${day} in the NBA`}</SectionLabel>
      {lead?.match && (
        <div className="tv-lead">
          <TeamJersey team={lead.match.team} scale={5} />
          <div className="tv-text">
            <h3 className="tv-head">{leadLine(lead.match, when)}</h3>
            <p className="tv-when">{matchup(lead.game)}, {whenLine(lead.game, now)}</p>
          </div>
          <a className="btn tv-btn" href={watchHref(lead.game.path, "match")} target="_blank" rel="noopener">Where to watch<span className="sr-only"> {matchup(lead.game)} (opens in a new tab)</span></a>
        </div>
      )}
      {rows.length > 0 && <ul className="tv-rows" aria-label={lead ? "More games" : "Games"}>{rows.map((row) => <GameRow key={row.game.path} row={row} now={now} />)}</ul>}
      <p className="tv-foot"><a href={watchHref("/nba/tonight/", "all")} target="_blank" rel="noopener">How to watch NBA {when === "today" ? "tonight" : "tomorrow"}<span className="sr-only"> (opens in a new tab)</span></a></p>
    </section>
  );
}

/** Loads the games once when the daily results open. Shows nothing until they arrive, and nothing at all if they do not. */
export function TvGamesCard({ chain }: { chain: readonly AnswerCard[] }): React.ReactElement | null {
  const [loaded, setLoaded] = useState<{ games: TvGame[]; now: number } | null>(null);
  useEffect(() => {
    let open = true;
    api.games().then((reply) => { if (open) setLoaded({ games: reply.games, now: Date.now() }); }).catch(() => undefined);
    return () => { open = false; };
  }, []);
  return loaded ? <TvGames {...loaded} chain={chain} /> : null;
}
