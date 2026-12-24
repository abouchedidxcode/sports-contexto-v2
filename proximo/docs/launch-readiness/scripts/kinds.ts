/* QA: link-kind mix and runs of same-college links across 60 days for several secrets. */
import fs from "node:fs";
import crypto from "node:crypto";
import { loadUniverse } from "../../../engine/load";
import { dailyChain } from "../../../engine/chain";
import { linksFor } from "../../../engine/carryover";
import type { Player } from "../../../engine/types";
const u = loadUniverse(process.cwd());
const bandFile = JSON.parse(fs.readFileSync("data/pack/gauntlet-bands.json", "utf8")) as { version: string; bands: string[][] };
const out: Record<string, unknown> = {};
for (const secret of ["proximo-dev-secret-not-for-production", ...[1, 2, 3, 4, 5].map((i) => `qa-throwaway-secret-${i}-abcdef`)]) {
  const hash = (s: string): number => crypto.createHmac("sha256", secret).update(s).digest().readUInt32BE(0);
  const kinds: Record<string, number> = {}; let run3 = 0, run4 = 0, maxRun = 0, allCollege = 0, family = 0; const examples: string[] = []; let openerHist: Record<string, number> = {};
  for (let d = 1; d <= 60; d++) {
    const ids = dailyChain(u, bandFile.bands, d, `${secret}:${bandFile.version}`, hash);
    openerHist[ids[0] as string] = (openerHist[ids[0] as string] ?? 0) + 1;
    let run = 0; let best = 0; let spines = 0;
    for (let r = 2; r <= 7; r++) {
      const spine = linksFor(u, ids, r)[0]; if (!spine) continue;
      kinds[spine.kind] = (kinds[spine.kind] ?? 0) + 1; if (spine.kind === "family") family++;
      if (spine.kind === "college") { run++; best = Math.max(best, run); spines++; } else run = 0;
    }
    maxRun = Math.max(maxRun, best); if (best >= 3) run3++; if (best >= 4) run4++; if (spines === 6) allCollege++;
    if (best >= 4 && examples.length < 3) examples.push(`day ${d}: ${ids.map((id) => (u.players[u.idx(id)] as Player).name).join(" > ")}`);
  }
  out[secret.slice(0, 22)] = { kinds, daysWithRunOf3PlusCollegeLinks: run3, daysWithRunOf4Plus: run4, longestRun: maxRun, daysAllSixLinksCollege: allCollege, examples, distinctOpeners: Object.keys(openerHist).length };
}
process.stdout.write(JSON.stringify(out, null, 1) + "\n");
