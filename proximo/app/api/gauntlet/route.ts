import { todayInfo } from "@/lib/server/gauntlet";
import { json, limited, safe } from "@/lib/server/http";

export const GET = safe((req: Request): Response => {
  if (limited(req, 120, "gauntlet")) return json({ error: "slow-down" }, 429);
  return json(todayInfo());
});
