import { z } from "zod";
import { hint } from "@/lib/server/gauntlet";
import { json, limited, parse, proofSchema, refSchema, roundSchema, safe } from "@/lib/server/http";

const schema = z.object({ ref: refSchema, round: roundSchema, proof: proofSchema, level: z.number().int().min(1).max(8) });

export const POST = safe(async (req: Request): Promise<Response> => {
  if (limited(req, 40, "hint")) return json({ error: "slow-down" }, 429);
  const body = await parse(req, schema);
  if (!body) return json({ error: "bad-request" }, 400);
  const out = hint(body.ref, body.round, body.level, new Date(), body.proof);
  return "error" in out ? json(out, out.error === "progress-required" ? 403 : 400) : json(out);
});
