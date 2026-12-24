import file from "../../data/pack/player-pages.json";
import { listText } from "../shared/listText";
import type { PlayerPage, PlayerPageFile } from "./playerPageTypes";

const DATA: PlayerPageFile = file;

export const PLAYER_PAGES: readonly PlayerPage[] = DATA.pages;
export const DATA_THROUGH: string = DATA.dataThrough;

export const playerPath = (slug: string): string => `/hoops/players/${slug}`;

const bySlug = new Map(PLAYER_PAGES.map((page) => [page.slug, page]));
const slugById = new Map(PLAYER_PAGES.map((page) => [page.id, page.slug]));

export const findPlayerPage = (slug: string): PlayerPage | null => bySlug.get(slug) ?? null;
/** Set when a player has a page of their own, so names can link to each other. */
export const pathForId = (id: string): string | null => {
  const slug = slugById.get(id);
  return slug ? playerPath(slug) : null;
};

const theTeams = (page: PlayerPage): string => listText(page.teamNames.map((team) => `the ${team}`));

export function teamsAnswer(page: PlayerPage): string {
  const when = page.seasonCount === 1 ? `in ${page.span}` : `from ${page.span}`;
  const base = `${page.name} ${page.inLatestSeason ? "has played" : "played"} for ${theTeams(page)} ${when}.`;
  return page.movedTo ? `${base} Next stop: the ${page.movedTo}.` : base;
}

export function teammatesAnswer(page: PlayerPage): string {
  const top = page.topTeammate;
  const verb = page.inLatestSeason ? "has played" : "played";
  const most = top ? `${page.name} ${verb} ${top.certain ? "the most games with" : `${top.games.toLocaleString("en-US")} games with`} ${top.name}${top.certain ? `: ${top.games.toLocaleString("en-US")}, with the ${top.teams}` : `, with the ${top.teams}`}.` : "";
  const known = page.knownTeammates.length > 0 ? `Well-known teammates include ${listText(page.knownTeammates)}.` : "";
  return [most, known].filter(Boolean).join(" ");
}

export function playerDescription(page: PlayerPage): string {
  const teams = page.teamNames.length > 2 ? `${page.teamNames.slice(0, 2).join(", ")} and ${page.teamNames.length - 2} more` : listText(page.teamNames);
  return `Every NBA team ${page.name} played for (${teams}), with years, most frequent teammates and similar players.`;
}

export const playerTitle = (page: PlayerPage): string => `${page.name}: NBA teams and teammates`;
