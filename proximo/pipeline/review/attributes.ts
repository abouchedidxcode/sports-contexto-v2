import type { Context, Joined } from "./context";
import type { Claim, Corroboration } from "./types";
import { hintSlot, isRecent, joinText, noticeability, seasonCount, type FactKind } from "./shared";
import { normalizeCollege } from "../lib/college";

const base = (j: Joined, field: string, claimed: string, shown: string, corroborated: Corroboration, evidence: string, checklist: string, score: number): Claim => ({
  player: j.player.name, playerId: j.player.id, field, claimed, shown, corroborated, evidence, checklist, score: Math.round(score), recent: isRecent(j.player),
});

interface HonorSpec { field: string; kind: FactKind | null; claim: (n: number) => string; extra: string; look: string }

const HONORS: Record<string, HonorSpec> = {
  mvp: { field: "honors.MVP", kind: "mvp", claim: (n) => `${n} MVP`, extra: "link 'also an NBA MVP' and explain 'Both MVPs' vs another MVP", look: "regular-season MVP seasons count" },
  champs: { field: "honors.champs", kind: "title", claim: (n) => `${n} championships`, extra: "explain 'Both multiple-time champions' when both have 3 or more", look: "NBA/BAA titles won as a player (not as coach, not ABA)" },
  dpoy: { field: "honors.DPOY", kind: "dpoy", claim: (n) => `${n} DPOY`, extra: "link 'also a Defensive Player of the Year', explain 'Both Defensive Players of the Year', auto-adds the defender tag", look: "Defensive Player of the Year awards (award began 1982-83)" },
  allStar: { field: "honors.AS", kind: "allstar", claim: (n) => `${n} All-Star selections`, extra: "same-surname relative descriptor 'a N-time All-Star'", look: "All-Star selections; README says NBA+ABA and approximate, but hint text states it as a plain count (decide: NBA only, or NBA+ABA, then fix wording)" },
  hof: { field: "honors.HOF", kind: "hof", claim: () => "Hall of Fame member", extra: "explain 'Both Hall of Famers'", look: "Naismith Hall of Fame enshrinement (player category)" },
  fmvp: { field: "honors.FMVP", kind: null, claim: (n) => `${n} Finals MVP`, extra: "explain 'Both Finals MVPs' only", look: "Finals MVP awards" },
};

function honorCheck(j: Joined, key: string, value: number): { c: Corroboration; evidence: string; penalty: number } {
  const h = j.player.honors;
  const span = j.player.last - Math.min(j.row.debut, j.player.debut) + 1;
  const seasons = Math.max(seasonCount(j.player), span);
  const issues: string[] = [];
  if (key === "allStar" && value > seasons) issues.push(`AS ${value} exceeds the ${seasons}-season career span`);
  if (key === "champs" && value > seasons) issues.push(`champs ${value} exceeds ${seasons} seasons`);
  if (key === "mvp" && value > h.allStar) issues.push(`MVP ${value} but only ${h.allStar} All-Stars`);
  if (key === "fmvp" && value > h.champs) issues.push(`Finals MVP ${value} but only ${h.champs} titles`);
  if (key === "dpoy" && value > seasons) issues.push("DPOY exceeds seasons");
  if (key === "hof" && j.player.active && seasons < 12) issues.push("HOF flag on an active short career");
  if (issues.length > 0) return { c: "no", evidence: `internal inconsistency: ${issues.join(", ")}`, penalty: 40 };
  return { c: "n-a", evidence: `ledger has no honors; internally consistent with a ${seasons}-season career span`, penalty: 0 };
}

export function honorClaims(ctx: Context, j: Joined): Claim[] {
  const h = j.row;
  const values: Record<string, number> = { mvp: h.mvp, champs: h.champs, dpoy: h.dpoy, allStar: h.allStar, hof: h.hof ? 1 : 0, fmvp: h.fmvp };
  const out: Claim[] = [];
  for (const [key, spec] of Object.entries(HONORS)) {
    const value = values[key] ?? 0;
    if (value <= 0) continue;
    const slot = spec.kind ? hintSlot(ctx, j, spec.kind) : { text: "", exposure: 0 };
    const check = honorCheck(j, key, value);
    const statedBonus = key === "allStar" || key === "champs" ? 8 : 0;
    const exposure = Math.max(slot.exposure, 12) + (spec.extra ? 4 : 0);
    out.push(base(j, spec.field, spec.claim(value), joinText([slot.text, spec.extra]), check.c, check.evidence,
      `Basketball-Reference player page (${spec.look}); confirm count = ${value}`, exposure + statedBonus + noticeability(j.player) + check.penalty));
  }
  return out;
}

export function collegeClaim(ctx: Context, j: Joined): Claim[] {
  const college = j.player.college;
  if (!j.row.college || !college) return [];
  const legacy = ctx.legacyCollege.get(j.player.legacyIds[0] ?? "");
  const partners = ctx.sameCollegePartners.get(j.idx) ?? 0;
  const slot = hintSlot(ctx, j, "college");
  const fold = (v: string): string => v.toLowerCase().replace(/[^a-z ]/g, "").trim();
  const [lf, cf] = [fold(legacy ?? ""), fold(normalizeCollege(college) ?? college)];
  const disagree = Boolean(legacy) && !(lf.startsWith(cf) || cf.startsWith(lf) || lf.includes(cf));
  const evidence = legacy ? (disagree ? `legacy snapshot says "${legacy}" (DISAGREES beyond spelling; legacy strings are noisy, so this may be a legacy error, e.g. junior college prefixes)` : "legacy snapshot agrees (also unverified)") : "no legacy college on file";
  const link = partners > 0 ? `chain link 'Went to ${college}, like X' (${partners} guessable same-college players within 15 debut years); explain 'Both went to ${college}'` : `explain 'Both went to ${college}'`;
  const exposure = Math.max(slot.exposure, partners > 0 ? 48 : 12) + (partners > 0 ? 6 : 0);
  return [base(j, "college", college, joinText([slot.text, link]), "n-a", evidence,
    `Basketball-Reference colleges line: confirm last school played for${disagree ? ` and resolve the legacy disagreement ("${legacy}")` : ""}; also check name spelling matches other players' ${college} entries so links join`, exposure + noticeability(j.player) + (disagree ? 14 : 0))];
}

export function countryClaim(ctx: Context, j: Joined): Claim[] {
  const country = j.player.country;
  if (!country || country === "USA") return [];
  const slot = hintSlot(ctx, j, "country");
  const shared = ctx.u.players.filter((q) => q.country === country && q.guessable).length - 1;
  return [base(j, "country", country, joinText([slot.text, `hint wording 'Born outside the United States, in ${country}'`, `explain 'Both from ${country}' (${shared} other guessable players share it)`]), "n-a",
    "ledger has no birthplace; hint text asserts BIRTH country, editorial field may mean nationality",
    `Basketball-Reference birth place AND national team; if they differ (e.g. born abroad but US-raised, or naturalized), decide which the hint should state`, Math.max(slot.exposure, 14) + 10 + noticeability(j.player))];
}

export function positionClaim(ctx: Context, j: Joined): Claim[] {
  const p = j.player;
  const word = { G: "guard", F: "forward", C: "center" }[p.group];
  const ledger = p.nbaId ? ctx.ledgerGroup.get(p.nbaId) : undefined;
  const c: Corroboration = ledger ? (ledger === p.group ? "yes" : "no") : "n-a";
  return [base(j, "pos", `${j.row.positions.join("/") || "(none)"} -> ${word}`, "hint 1 (free first clue): 'A " + word + " who debuted in...'; explain contrast 'Different position'", c,
    ledger ? `ledger modal position group ${ledger}, pack group ${p.group}` : "no ledger record to compare",
    "Basketball-Reference position line; confirm the guard/forward/center bucket reads right to a fan", 28 + noticeability(p) * 0.6 + (c === "no" ? 12 : 0))];
}

export function tagClaim(_ctx: Context, j: Joined): Claim[] {
  const shared = j.row.tags.filter((t) => ["defender", "shooter", "dunker", "6moy", "cultfav", "clutch", "rolep"].includes(t));
  if (shared.length === 0) return [];
  return [base(j, "tags", shared.join(","), "guess feedback 'Similar role: ...' when both players carry the tag; raises similarity", "n-a", "no source data",
    "Judgment check: would a fan agree each tag fits (shooter, defender, high-flyer, sixth man, fan favorite, clutch, role player)? 6moy means Sixth Man of the Year: confirm award", 14 + noticeability(j.player) * 0.5)];
}
