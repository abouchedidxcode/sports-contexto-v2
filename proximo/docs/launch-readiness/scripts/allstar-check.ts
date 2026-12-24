/* QA: positive control for the All-Star hint wording. */
import { loadUniverse } from "../../../engine/load";
import { buildHints, signatureFacts } from "../../../engine/hints";
import type { Player } from "../../../engine/types";
const u = loadUniverse(process.cwd());
let multi = 0, single = 0, singleStated = 0, anyAS = 0, relatives = 0; const odd: string[] = [];
for (const gi of u.guessable) {
  const p = u.players[gi] as Player;
  const texts = buildHints(u, gi).map((h) => h.text); const facts = signatureFacts(u, gi).map((f) => f.text);
  const all = [...texts, ...facts].join(" | ");
  if (/All-Star/.test(all)) anyAS++;
  if (/Named an All-Star multiple times\./.test(all)) multi++;
  if (/multiple-time All-Star/.test(all)) relatives++;
  if (p.honors.known && p.honors.allStar === 1) { single++; if (/All-Star/.test(all)) { singleStated++; odd.push(`${p.name}: ${all.slice(0, 160)}`); } }
  if (p.honors.known && p.honors.allStar > 1 && !/All-Star multiple times/.test(facts.join(" "))) { /* fact exists but may be sorted away */ }
}
process.stdout.write(JSON.stringify({ guessable: u.guessable.length, playersWithAllStarText: anyAS, multipleStatements: multi, relativeDescriptors: relatives, singleSelectionPlayers: single, singleSelectionStated: singleStated, odd }, null, 1) + "\n");
const c = u.players[u.findByName("Elden Campbell")] as Player;
process.stdout.write(`Elden Campbell honors allStar=${c.honors.allStar}: ${buildHints(u, u.findByName("Elden Campbell")).map((h) => h.text).join(" | ")}\n`);
