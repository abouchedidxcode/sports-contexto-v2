import { NextResponse } from "next/server";
import { FEED_SECONDS, loadGames } from "@/lib/server/games";
import { json, limited, safe } from "@/lib/server/http";
import type { GamesReply } from "@/lib/shared/games";

/** Upcoming NBA games for the results screen. The same for everyone, so the CDN answers most requests. */
export const GET = safe(async (req: Request): Promise<Response> => {
  if (limited(req, 60, "games")) return json({ error: "slow-down" }, 429);
  const body: GamesReply = { games: await loadGames() };
  const seconds = body.games.length > 0 ? FEED_SECONDS : 60;
  return NextResponse.json(body, { headers: { "Cache-Control": `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=${seconds}` } });
});
