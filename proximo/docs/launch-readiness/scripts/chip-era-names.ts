/* QA: franchise chips use modern names; count chips where the shared seasons were under an older team name. */
import fs from "node:fs";
import crypto from "node:crypto";
import { loadUniverse } from "../../../engine/load";
import { practiceChain } from "../../../engine/chain";
import { explain, sharedStints } from "../../../engine/explain";
import { franchiseName, teamNameAt } from "../../../engine/franchises";
import type { Player } from "../../../engine/types";
const u = loadUniverse(process.cwd());
const bandFile = JSON.parse(fs.readFileSync("data/pack/gauntlet-bands.json", "utf8")) as { bands: string[][] };
const hash = (s: string): number => crypto.createHmac("sha256", "qa-sweep-throwaway-key-0001").update(s).digest().readUInt32BE(0);
let franchiseChips = 0, oldName = 0; const ex = new Set<string>();
for (let i = 1; i <= 5; i++) for (const id of practiceChain(u, bandFile.bands, `qa-sweep-${i}`, hash)) {
  const t = u.idx(id);
  for (const gi of u.guessable) {
    if (gi === t) continue;
    for (const r of explain(u, t, gi, 3, 100)) {
      if (r.kind !== "franchise") continue;
      franchiseChips++;
      const shared = sharedStints(u.players[t] as Player, u.players[gi] as Player);
      for (const [fr, years] of shared) { const era = teamNameAt(fr, Math.min(...years)); if (era !== franchiseName(fr) && !new Set(years.map((y) => teamNameAt(fr, y))).has(franchiseName(fr))) { oldName++; if (ex.size < 6) ex.add(`${(u.players[t] as Player).name} vs ${(u.players[gi] as Player).name}: chip "${r.text}" but shared seasons were the ${era}`); break; } }
    }
  }
}
process.stdout.write(JSON.stringify({ franchiseChips, chipsUsingModernNameForOlderSeasons: oldName, examples: [...ex] }, null, 1) + "\n");
