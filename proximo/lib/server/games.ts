import { z } from "zod";
import { franchiseName, FRANCHISE_NAMES } from "@/engine/franchises";
import { WATCH_SITE, type TvGame } from "@/lib/shared/games";

/** The NBA schedule published by Watch My Sports, our other site (sports-watchtower, site/src/lib/nba-feed.ts). */
const FEED_URL = `${WATCH_SITE}/nba-games.json`;
const FEED_TIMEOUT_MS = 3000;
/** Watch My Sports rebuilds hourly, so a copy up to 15 minutes old is as good as a new one. */
export const FEED_SECONDS = 900;
/** A feed this old means the other site has stopped updating; times and channels can no longer be trusted. */
const STALE_MS = 36 * 3_600_000;

const gameSchema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start: z.string().datetime(),
  end: z.string().datetime(),
  timeConfirmed: z.boolean(),
  away: z.string().max(60),
  home: z.string().max(60),
  neutral: z.boolean(),
  channel: z.string().min(1).max(40).nullable(),
  path: z.string().max(160).regex(/^\/nba\/[a-z0-9-]+\/$/),
});
const feedSchema = z.object({ generatedAt: z.string().datetime(), games: z.array(z.unknown()).max(200) });

const NBA_IDS = Object.keys(FRANCHISE_NAMES).filter((id) => !id.startsWith("ABA-"));
/** "Portland Trail Blazers" to "POR"; null for a team that is not an NBA franchise (an exhibition opponent). */
export const franchiseOf = (fullName: string): string | null => NBA_IDS.find((id) => fullName.endsWith(` ${franchiseName(id)}`)) ?? null;

/** Checks the feed game by game: one malformed or unknown game is skipped, an unreadable or stale feed gives an empty list. */
export function parseFeed(raw: unknown, now: Date = new Date()): TvGame[] {
  const feed = feedSchema.safeParse(raw);
  if (!feed.success || now.getTime() - Date.parse(feed.data.generatedAt) > STALE_MS) return [];
  return feed.data.games.flatMap((item) => {
    const game = gameSchema.safeParse(item);
    if (!game.success) return [];
    const [away, home] = [franchiseOf(game.data.away), franchiseOf(game.data.home)];
    return away && home ? [{ ...game.data, away, home }] : [];
  });
}

/** Never throws: the card is an extra, so any trouble reaching the feed just leaves it off the screen. */
export async function loadGames(now: Date = new Date()): Promise<TvGame[]> {
  try {
    const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(FEED_TIMEOUT_MS), next: { revalidate: FEED_SECONDS } });
    return res.ok ? parseFeed(await res.json(), now) : [];
  } catch {
    return [];
  }
}
