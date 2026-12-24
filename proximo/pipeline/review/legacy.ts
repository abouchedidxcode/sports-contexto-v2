import type { Context } from "./context";
import type { Claim } from "./types";
import { isRecent } from "./shared";
import { noticeability } from "./shared";
import type { Player } from "../../engine/types";

const MASCOT = /\b(bluejays|golden|cyclones|hawks|shockers|thundering herd|wolf pack|runnin|nittany lions|hilltoppers|49ers|commodores|buffaloes|waves|college|madison|bulldogs|tigers)\b/i;
const fold = (s: string): string => s.toLowerCase().replace(/[^a-z ]/g, "").trim();

/**
 * Colleges that did NOT come from the editorial layer (legacy snapshot) but still reach players through hint 3/4 and the
 * college chain link. Not editorial claims, but unreviewed and player-facing, so the sheet lists the malformed-looking ones.
 */
export function legacyCollegeClaims(ctx: Context): Claim[] {
  const counts = new Map<string, number>();
  ctx.u.players.forEach((p) => { if (p.college) counts.set(p.college, (counts.get(p.college) ?? 0) + 1); });
  const canonical = new Set(ctx.joined.map((j) => j.player.college).filter((c): c is string => Boolean(c)));
  const canonicalFolded = new Map([...canonical].map((c) => [fold(c), c]));
  const out: Claim[] = [];
  for (const p of ctx.u.players as Player[]) {
    if (!p.college || p.honors.known || !p.guessable) continue;
    const f = fold(p.college);
    const twin = canonicalFolded.get(f);
    const trimmed = [...canonicalFolded].find(([cf]) => f.startsWith(`${cf} `) && MASCOT.test(f.slice(cf.length)));
    const reasons: string[] = [];
    if (p.college.length <= 3 && !canonical.has(p.college)) reasons.push("string of 3 characters or fewer");
    if (twin && twin !== p.college) reasons.push(`differs only in case/punctuation from editorial '${twin}', so college links will not join`);
    if (trimmed) reasons.push(`looks like '${trimmed[1]}' plus a mascot/word, so college links will not join`);
    if (/ a m$/i.test(p.college)) reasons.push("mangled ampersand");
    if (reasons.length === 0) continue;
    out.push({
      player: p.name, playerId: p.id, field: "college (legacy-derived, malformed?)", claimed: p.college,
      shown: `hint 3/4 'Played college basketball at ${p.college}.' if it is a top fact; explain 'Both went to ${p.college}'`,
      corroborated: "n-a", evidence: reasons.join("; "),
      checklist: "Fix by normalization or by adding the player to the editorial layer; check actual college on Basketball-Reference",
      score: Math.round(60 + noticeability(p) + 10), recent: isRecent(p),
    });
  }
  return out;
}
