import { franchiseName } from "@/engine/franchises";
import { WATCH_SITE, type TvGame } from "@/lib/shared/games";
import type { AnswerCard } from "@/lib/shared/types";

export interface ChainMatch { name: string; team: string }
export interface TvRow { game: TvGame; /** the chain player whose team is in this game */ match: ChainMatch | null }
export interface TvCard { when: "today" | "tomorrow"; lead: TvRow | null; rows: TvRow[]; /** true when every row is on national TV */ national: boolean }

/** Games on the card, the lead included. More than this turns a results screen into a schedule. */
const MAX_GAMES = 4;

const etDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
const etClock = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" });
const nextDay = (day: string): string => new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

const matchFor = (game: TvGame, chain: readonly AnswerCard[]): ChainMatch | null => {
  const player = chain.find((card) => card.now === game.away || card.now === game.home);
  return player?.now ? { name: player.name, team: player.now } : null;
};

/**
 * What the card shows, or null for no card. Today's games that are not over yet; once they are (or on a day without any),
 * tomorrow's. A chain player's team leads, national TV first. Then other chain teams, then national games. With no match
 * and nothing national, the first games of the day.
 */
export function tvCard(games: readonly TvGame[], chain: readonly AnswerCard[], now: number): TvCard | null {
  const today = etDay.format(now);
  const left = games.filter((game) => Date.parse(game.end) > now);
  const todays = left.filter((game) => game.day === today);
  const when = todays.length > 0 ? "today" : "tomorrow";
  const slate = todays.length > 0 ? todays : left.filter((game) => game.day === nextDay(today));
  if (slate.length === 0) return null;
  const all: TvRow[] = slate.map((game) => ({ game, match: matchFor(game, chain) }));
  const byTv = (first: TvRow, second: TvRow): number => Number(second.game.channel !== null) - Number(first.game.channel !== null);
  const matches = all.filter((row) => row.match).sort(byTv);
  const national = all.filter((row) => !row.match && row.game.channel);
  const lead = matches[0] ?? null;
  const picked = [...matches.slice(1), ...national];
  const rows = (lead || picked.length > 0 ? picked : all).slice(0, MAX_GAMES - (lead ? 1 : 0));
  rows.sort((first, second) => Date.parse(first.game.start) - Date.parse(second.game.start));
  return { when, lead, rows, national: rows.every((row) => row.game.channel !== null) };
}

const possessive = (name: string): string => `${name}${/s$/i.test(name) ? "’" : "’s"}`;
/** "Luka Dončić’s Lakers play today" */
export const leadLine = (match: ChainMatch, when: TvCard["when"]): string => `${possessive(match.name)} ${franchiseName(match.team)} play ${when}`;
export const matchup = (game: TvGame): string => `${franchiseName(game.away)} ${game.neutral ? "vs." : "at"} ${franchiseName(game.home)}`;

/** "7:30 PM ET on ESPN". Leaves out what is not known: an unsettled time, or a game with no national channel. */
export function whenLine(game: TvGame, now: number): string {
  const time = !game.timeConfirmed ? "Time to be confirmed" : Date.parse(game.start) <= now ? "On now" : `${etClock.format(Date.parse(game.start)).replace(":00", "").replace(/\s/g, "\u00a0")}\u00a0ET`;
  return game.channel ? `${time} on ${game.channel}`.replace("On now on", "On now,") : time;
}

/** A Watch My Sports address tagged so its analytics can tell which part of this card was clicked. */
export function watchHref(path: string, spot: "match" | "slate" | "all"): string {
  const url = new URL(path, WATCH_SITE);
  url.search = new URLSearchParams({ utm_source: "proximo", utm_medium: "referral", utm_campaign: "results-card", utm_content: spot }).toString();
  return url.toString();
}
