import { z } from "zod";
import { MAX_SCORE } from "@/engine/scoring";
import { json, limited, parse, safe } from "@/lib/server/http";
import { recordEvent } from "@/lib/server/analytics";

/**
 * First-party, cookie-less product events. Each event is one structured log line (visible in the host's log
 * viewer); no identifiers, no IPs, no guess contents beyond the player id of a missed search. See docs/ANALYTICS_PLAN.md.
 */
const schema = z.object({
  name: z.enum(["gauntlet_start", "round_cleared", "round_passed", "gauntlet_complete", "hint_used", "search_miss", "share_copied"]),
  mode: z.enum(["daily", "practice"]),
  round: z.number().int().min(1).max(7).optional(),
  guesses: z.number().int().min(0).max(1000).optional(),
  hints: z.number().int().min(0).max(8).optional(),
  score: z.number().int().min(0).max(MAX_SCORE).optional(),
  term: z.string().max(40).regex(/^[\p{L} .'-]*$/u).optional(),
  /** Optional campaign tag for a future link-source split. Counted per day, never joined to anything else. */
  src: z.string().max(24).regex(/^[a-z0-9_-]+$/).optional(),
});

export const POST = safe(async (req: Request): Promise<Response> => {
  if (limited(req, 60, "event")) return json({ ok: false }, 429);
  const body = await parse(req, schema);
  if (!body) return json({ ok: false }, 400);
  process.stdout.write(`${JSON.stringify({ evt: "proximo", ...body })}\n`);
  recordEvent(body);
  return json({ ok: true });
});
