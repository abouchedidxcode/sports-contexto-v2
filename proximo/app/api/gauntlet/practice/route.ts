import { newPractice } from "@/lib/server/gauntlet";
import { json, limited, safe } from "@/lib/server/http";

export const POST = safe((req: Request): Response => {
  if (limited(req, 40, "practice")) return json({ error: "slow-down" }, 429);
  return json(newPractice());
});
