"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { leadLine, matchup, tvCard, watchHref, whenLine, type TvCard } from "@/lib/client/tvGames";
import type { TvGame } from "@/lib/shared/games";
import type { AnswerCard } from "@/lib/shared/types";
import { Mark } from "../marks/Mark";
import { PaperJersey } from "../marks/PaperJersey";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";

const CLIPPING: Look = { kind: "scrap", tone: "news", tear: 8, wear: 0, dots: true };
const LEAD: Look = { kind: "scrap", tone: "cream", tear: 5, wear: 0 };
const NewTab = (): React.ReactElement => <span className="cg-sr"> (opens in a new tab)</span>;

const heading = ({ lead, national, when }: TvCard): string => {
  const day = when === "today" ? "Today" : "Tomorrow";
  return lead ? "From your chain" : national ? `${day} on national TV` : `${day} in the NBA`;
};

/** The TV page of the paper: who plays next, with the teams of your chain first. */
export function GamesClipping({ games, chain, now }: { games: readonly TvGame[]; chain: readonly AnswerCard[]; now: number }): React.ReactElement | null {
  const card = tvCard(games, chain, now);
  if (!card) return null;
  const { lead, rows, when } = card;
  return (
    <Paper as="section" look={CLIPPING} seed="tv page" tilt={0.8} className="cg-games" aria-label={`NBA games on TV ${when}`}>
      <h2 className="cg-games-title"><Mark name="tv" size={30} />{heading(card)}</h2>
      {lead?.match && (
        <Paper look={LEAD} seed="tv lead" tilt={-1} className="cg-game-lead">
          <PaperJersey team={lead.match.team} label={lead.match.team} size={62} />
          <div><h3>{leadLine(lead.match, when)}</h3><p>{matchup(lead.game)}, {whenLine(lead.game, now)}</p></div>
          <a className="cg-game-link" href={watchHref(lead.game.path, "match")} target="_blank" rel="noopener">Where to watch<span className="cg-sr"> {matchup(lead.game)}</span><NewTab /></a>
        </Paper>
      )}
      {rows.length > 0 && (
        <ul aria-label={lead ? "More games" : "Games"}>
          {rows.map(({ game, match }) => (
            <li key={game.path}>
              <a className="cg-game" href={watchHref(game.path, "slate")} target="_blank" rel="noopener">
                <span className="cg-game-teams"><PaperJersey team={game.away} label={game.away} size={38} /><PaperJersey team={game.home} label={game.home} size={38} /></span>
                <span className="cg-game-words"><b>{matchup(game)}</b><span>{whenLine(game, now)}</span>{match && <i>{match.name} was in your chain</i>}</span>
                <Mark name="right" size={19} /><NewTab />
              </a>
            </li>
          ))}
        </ul>
      )}
      <a className="cg-game-link" href={watchHref("/nba/tonight/", "all")} target="_blank" rel="noopener">How to watch NBA {when === "today" ? "tonight" : "tomorrow"}<NewTab /></a>
    </Paper>
  );
}

/** Asks for the games once. Shows nothing until they are here, and nothing at all if they never come. */
export function Games({ chain }: { chain: readonly AnswerCard[] }): React.ReactElement | null {
  const [loaded, setLoaded] = useState<{ games: TvGame[]; now: number } | null>(null);
  useEffect(() => {
    let left = false;
    api.games().then((reply) => { if (!left) setLoaded({ games: reply.games, now: Date.now() }); }).catch(() => undefined);
    return () => { left = true; };
  }, []);
  return loaded && <GamesClipping {...loaded} chain={chain} />;
}
