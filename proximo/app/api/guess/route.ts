import { z } from "zod";
import { guess } from "@/lib/server/gauntlet";
import { json, ledgerSchema, limited, parse, proofSchema, refSchema, roundSchema, safe } from "@/lib/server/http";

const schema = z.object({ ref: refSchema, round: roundSchema, proof: proofSchema, ledger: ledgerSchema, guessId: z.string().min(1).max(120) });

export const POST = safe(async (req: Request): Promise<Response> => {
  if (limited(req, 90, "guess")) return json({ error: "slow-down" }, 429);
  const body = await parse(req, schema);
  if (!body) return json({ error: "bad-request" }, 400);
  const out = guess(body.ref, body.round, body.guessId, new Date(), body.proof, body.ledger);
  return "error" in out ? json(out, out.error === "progress-required" ? 403 : 400) : json(out);
});
