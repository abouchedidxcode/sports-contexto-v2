import { z } from "zod";
import { carry } from "@/lib/server/gauntlet";
import { json, limited, parse, proofSchema, refSchema, roundSchema, safe } from "@/lib/server/http";

const schema = z.object({ ref: refSchema, round: roundSchema, proof: proofSchema });

export const POST = safe(async (req: Request): Promise<Response> => {
  if (limited(req, 60, "carry")) return json({ error: "slow-down" }, 429);
  const body = await parse(req, schema);
  if (!body) return json({ error: "bad-request" }, 400);
  const out = carry(body.ref, body.round, new Date(), body.proof);
  return "error" in out ? json(out, out.error === "progress-required" ? 403 : 400) : json(out);
});
