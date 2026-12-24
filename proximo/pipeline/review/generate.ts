/**
 * Generates docs/data/editorial-review-sheet.tsv: one row per player-facing editorial claim, sorted by risk.
 * Read-only on data/ and pipeline/editorial/. Run: npx tsx pipeline/review/generate.ts [--top60]
 */
import fs from "node:fs";
import path from "node:path";
import { buildContext, ROOT } from "./context";
import { honorClaims, collegeClaim, countryClaim, positionClaim, tagClaim } from "./attributes";
import { careerPathClaim, eraClaim, stintClaims } from "./stints";
import { legacyCollegeClaims } from "./legacy";
import { aliasClaims, familyClaims } from "./relations";
import { riskLabel, type Claim } from "./types";
import { clean } from "./shared";

const ctx = buildContext();
const claims: Claim[] = [];
for (const j of ctx.joined) {
  claims.push(...honorClaims(ctx, j), ...collegeClaim(ctx, j), ...countryClaim(ctx, j), ...positionClaim(ctx, j), ...tagClaim(ctx, j));
  claims.push(...stintClaims(ctx, j), ...eraClaim(ctx, j), ...careerPathClaim(ctx, j));
}
claims.push(...familyClaims(ctx));
const aliases = aliasClaims(ctx);
claims.push(...aliases.claims, ...legacyCollegeClaims(ctx));
claims.sort((a, b) => b.score - a.score || a.player.localeCompare(b.player) || a.field.localeCompare(b.field));

const header = ["rank", "risk", "score", "player", "field", "claimed_value", "where_shown", "ledger_corroborated", "evidence_and_crosschecks", "lookup_checklist", "recent_confirm_before_bug", "verifier", "verdict", "source"];
const lines = claims.map((c, i) => [i + 1, riskLabel(c.score), c.score, c.player, c.field, c.claimed, c.shown, c.corroborated, c.evidence, c.checklist, c.recent ? "CONFIRM-BEFORE-BUG" : "", "", "", ""].map((v) => clean(String(v))).join("\t"));
const out = path.join(ROOT, "docs/data/editorial-review-sheet.tsv");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `${header.join("\t")}\n${lines.join("\n")}\n`);

const count = (f: (c: Claim) => boolean): number => claims.filter(f).length;
const summary = {
  editorialRows: ctx.rows.length, joinedToPack: ctx.joined.length, unjoined: ctx.unjoined.map((r) => `${r.names[0]} (${r.debut})`),
  aliasLinesUnresolved: aliases.unresolved, totalClaims: claims.length,
  risk: { high: count((c) => riskLabel(c.score) === "high"), med: count((c) => riskLabel(c.score) === "med"), low: count((c) => riskLabel(c.score) === "low") },
  corroboratedNo: count((c) => c.corroborated === "no"), recentRows: count((c) => c.recent),
};
process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
const CAPS: Record<string, number> = { era: 16, family: 12, honors: 14, stint: 6, college: 5, country: 3, alias: 2, pos: 1, legacy: 3 };
const classOf = (field: string): string =>
  field.startsWith("debut") ? "era" : field.startsWith("family") ? "family" : field.startsWith("honors") ? "honors" : field === "extra stint" || field.startsWith("career") ? "stint"
  : field.startsWith("college (legacy") ? "legacy" : field.startsWith("college") ? "college" : field === "country" ? "country" : field === "aliases" ? "alias" : "pos";
const top: Claim[] = [];
const used: Record<string, number> = {};
for (const c of claims) {
  const k = classOf(c.field);
  if (top.length < 60 && (used[k] ?? 0) < (CAPS[k] ?? 0)) { top.push(c); used[k] = (used[k] ?? 0) + 1; }
}
if (process.argv.includes("--top60-md")) {
  const esc = (s: string): string => clean(s).replace(/\|/g, "/");
  top.forEach((c, i) => process.stdout.write(`| ${i + 1} | ${claims.indexOf(c) + 1} | ${esc(c.player)} | ${esc(c.field)} | ${esc(c.claimed.slice(0, 70))} | ${c.corroborated} | ${c.recent ? "CONFIRM-BEFORE-BUG" : ""} | ${esc(c.evidence.slice(0, 150))} | ${esc(c.checklist)} |\n`));
}
