/** One NBA game on the results screen's TV card. Teams are franchise ids ("LAL"). */
export interface TvGame {
  /** Eastern calendar day, YYYY-MM-DD */
  day: string;
  start: string;
  end: string;
  /** false while the start time is not settled: show no time */
  timeConfirmed: boolean;
  away: string;
  home: string;
  neutral: boolean;
  /** national channel or streaming service; null when only the teams' own channels carry it */
  channel: string | null;
  /** the game's page on Watch My Sports, starting with "/" */
  path: string;
}
export interface GamesReply { games: TvGame[] }

export const WATCH_SITE = "https://watchmysports.com";
