/* QA script (read-only): headless text sweep. Run from proximo/: npx tsx docs/launch-readiness/scripts/text-sweep.ts */
import fs from "node:fs";
import crypto from "node:crypto";
import { loadUniverse } from "../../../engine/load";
import { practiceChain } from "../../../engine/chain";
import { answerCardFor, carryFor, linksFor } from "../../../engine/carryover";
import { buildHints, careerPath } from "../../../engine/hints";
import { explain } from "../../../engine/explain";
import { rankAll } from "../../../engine/ranking";
import { linkPhrase, linksBetween, phraseLeaks } from "../../../engine/connections";
import type { Player } from "../../../engine/types";

const u = loadUniverse(process.cwd());
const bandFile = JSON.parse(fs.readFileSync("data/pack/gauntlet-bands.json", "utf8")) as { bands: string[][] };
const KEY = "qa-sweep-throwaway-key-0001";
const hash = (s: string): number => crypto.createHmac("sha256", KEY).update(s).digest().readUInt32BE(0);
const counts = new Map<string, number>(); const examples = new Map<string, string[]>(); let scanned = 0;
const RULES: [string, RegExp][] = [
  ["forbidden-word", /\b(wrong|invalid|failed|incorrect)\b|game over/i],
  ["undefined-null-nan", /\bundefined\b|\bnull\b|\bNaN\b|\[object/i],
  ["double-space", /\S {2,}\S/],
  ["leading-trailing-space", /^\s|\s$/],
  ["dup-team", /\b(\w[\w .]*?)(?:, | and | → | to )\1\b/],
  ["year-hyphen-range", /\b\d{4}-\d{2,4}\b/],
  ["year-long-range", /\b\d{4}–\d{4}\b/],
  ["allstar-exact-count", /\b\d+\s*[- ]?(?:time|times|x)?\s*All-?Stars?\b|All-?Star(?:s)?\s*(?:selections?|games?)?\s*\(?\d+|\b(?:one|two|three|four|five|six|seven|eight|nine|ten)[- ]times? All-?Stars?\b|All-?Star \d+ times/i],
  ["allstar-single", /\bone-time All-?Star|\ban All-?Star once|\bAll-?Star once|\bNamed an All-?Star\.|\b(a|an) All-?Star\b(?!.*multiple)/i],
  ["empty-parens", /\(\s*\)/],
  ["punct-glitch", /,,|\.\.(?!\.)|\s,|\s\./],
];
const note = (cat0: string, text: string, ctx: string): void => { const cat = `${cat0}@${ctx.split(" ")[0]}`; counts.set(cat, (counts.get(cat) ?? 0) + 1); const l = examples.get(cat) ?? []; if (l.length < 6 || /^(chip|chain|carry)/.test(ctx) && l.length < 40) l.push(`${ctx} :: ${text}`); examples.set(cat, l); };
function scan(text: string, ctx: string, answer?: Player): void {
  scanned++;
  for (const [cat, re] of RULES) if (re.test(text)) note(cat, text, ctx);
  if (answer) {
    if (phraseLeaks(text, answer)) note("name-token-leak", text, ctx);
    const parts = answer.name.replace(/\([^)]*\)/g, "").trim().split(/\s+/).filter((w) => !/^(jr\.?|sr\.?|ii|iii|iv)$/i.test(w));
    const sur = (parts[parts.length - 1] ?? "").toLowerCase().replace(/[^a-z]/g, "");
    if (sur.length >= 3 && new RegExp(`\\b${sur}\\b`, "i").test(text.replace(/^Initials .*?(?=\s[A-Z][a-z])/, ""))) note("surname-word-leak", text, ctx);
  }
}
const guessables = u.guessable;
// 1. hints for every guessable player (no carryover) and cards
for (const gi of guessables) {
  const p = u.players[gi] as Player;
  for (const h of buildHints(u, gi)) scan(h.text, `hint${h.level} ${p.name}`, p);
  void careerPath;
  const card = answerCardFor(u, p);
  scan([card.years, card.teams.join(", "), card.college, card.country].filter(Boolean).join(" "), `card ${p.name}`);
  if (!/^\d{4}–(\d{4}|present)$/.test(card.years)) note("card-years-format", card.years, p.name);
  if (card.teams.length === 0) note("card-no-teams", "", p.name);
  if (new Set(card.teams).size !== card.teams.length) note("card-dup-teams", card.teams.join(","), p.name);
  if (card.college !== null && /\b(Univ\.?|University of|State University)$|Rams$|Bulldogs$|Wildcats$/i.test(card.college)) note("college-suspect-suffix", card.college, p.name);
}
// 2. five random chains: every round, every guess chip, cards with chain context, carry text
const chains: string[][] = [];
for (let i = 1; i <= 5; i++) chains.push(practiceChain(u, bandFile.bands, `qa-sweep-${i}`, hash));
chains.forEach((ids, ci) => ids.forEach((id, ri) => {
  const t = u.indexById.get(id) as number; const tp = u.players[t] as Player; const round = ri + 1;
  const ranking = rankAll(u, t);
  for (const gi of guessables) {
    if (gi === t) continue;
    for (const r of explain(u, t, gi, 3, ranking.rankOf.get(gi) ?? 0)) scan(r.text, `chip c${ci + 1}r${round} ${tp.name} vs ${(u.players[gi] as Player).name}`, tp);
  }
  const card = answerCardFor(u, tp, { ids, round });
  for (const l of card.links) scan(l.text, `chainlink c${ci + 1}r${round} ${tp.name}`, tp);
  const carry = carryFor(u, ids, round);
  for (const l of carry.links) scan(l.text, `carry c${ci + 1}r${round}`, tp);
  scan(carry.context, `carry-context c${ci + 1}r${round}`, tp);
  for (const h of buildHints(u, t, new Set(ids.slice(0, ri).map((x) => u.indexById.get(x) as number)))) scan(h.text, `chainhint c${ci + 1}r${round}l${h.level}`, tp);
  void linksFor;
}));
// 3. every teammate edge as a link sentence (both directions, answer guessable)
const hedge = { total: 0, omitsTeamsNoHedge: 0, ex: [] as string[] };
for (const [a, b, seasons] of u.pack.teammates) {
  for (const [x, y] of [[a, b], [b, a]] as [number, number][]) {
    const ans = u.players[y] as Player; if (!ans.guessable) continue;
    const anchor = u.players[x] as Player;
    for (const l of linksBetween(u, x, y)) {
      if (l.strength < 60) continue;
      const text = linkPhrase(l, anchor.name, ans);
      scan(text, `edge ${anchor.name} -> ${ans.name}`, ans);
      if (l.kind === "teammates" && x === a) {
        hedge.total++;
        const frs = l.franchises?.length ?? 0;
        if (frs > 2 && !/including/.test(text)) { hedge.omitsTeamsNoHedge++; if (hedge.ex.length < 8) hedge.ex.push(`${text} (shared franchises ${frs}, table seasons ${seasons})`); }
      }
    }
  }
}
// 4. non-teammate links over random guessable pairs
let seed = 12345; const rnd = (n: number): number => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed % n; };
for (let i = 0; i < 400000; i++) {
  const x = guessables[rnd(guessables.length)] as number; const y = guessables[rnd(guessables.length)] as number;
  for (const l of linksBetween(u, x, y)) if (l.kind !== "teammates" && l.strength >= 60) scan(linkPhrase(l, (u.players[x] as Player).name, u.players[y] as Player), `pair ${(u.players[x] as Player).name} -> ${(u.players[y] as Player).name}`, u.players[y] as Player);
}
const out = { scanned, guessable: guessables.length, chains: chains.length, categories: Object.fromEntries([...counts.entries()].map(([k, v]) => [k, { count: v, examples: examples.get(k) }])), hedge };
fs.writeFileSync("docs/launch-readiness/text-sweep.json", JSON.stringify(out, null, 1));
process.stdout.write(JSON.stringify({ scanned, categories: Object.fromEntries([...counts.entries()]), hedge: { total: hedge.total, omitsTeamsNoHedge: hedge.omitsTeamsNoHedge } }, null, 1) + "\n");
