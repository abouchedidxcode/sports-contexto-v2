/* QA script (read-only): 60-day chain audit against the ledger. Run from proximo/: npx tsx docs/launch-readiness/scripts/chain-audit.ts */
import fs from "node:fs";
import crypto from "node:crypto";
import { loadUniverse } from "../../../engine/load";
import { dailyChain, MAX_LINKS_PER_TEAM, MAX_PER_FRANCHISE, openingMin, OPENING_MAX, RECENT_DAYS } from "../../../engine/chain";
import { linksFor } from "../../../engine/carryover";
import { buildHints } from "../../../engine/hints";
import { phraseLeaks, primaryLink, qualifierCount, linksBetween } from "../../../engine/connections";
import { earlierIndexes } from "../../../engine/carryover";
import { metaOf } from "../../../engine/gauntlet";
import { FRANCHISE_NAMES, teamNameAt } from "../../../engine/franchises";
import { sharedStints } from "../../../engine/explain";
import type { Player } from "../../../engine/types";

const DEV_SECRET = process.env["AUDIT_SECRET"] ?? "proximo-dev-secret-not-for-production"; // AUDIT_SECRET: throwaway test strings only, never a production secret
const TAG = process.env["AUDIT_TAG"] ?? "";
const u = loadUniverse(process.cwd());
const bandFile = JSON.parse(fs.readFileSync("data/pack/gauntlet-bands.json", "utf8")) as { version: string; bands: string[][] };
const hash = (s: string): number => crypto.createHmac("sha256", DEV_SECRET).update(s).digest().readUInt32BE(0);
const ledger = JSON.parse(fs.readFileSync("data/raw/ledger.json", "utf8")) as [number, string, number, string, string, number][];
const rows = new Map<string, Map<string, string>>(); // nbaId -> "season|team" -> "pos,age"
for (const [id, , season, team, pos, age] of ledger) {
  const k = String(id);
  if (!rows.has(k)) rows.set(k, new Map());
  (rows.get(k) as Map<string, string>).set(`${season}|${team}`, `${pos},${age}`);
}
const bandOf = new Map<string, number>();
bandFile.bands.forEach((b, i) => b.forEach((id) => bandOf.set(id, i)));
const fullYear = (start: number, two: number): number => { const c = Math.floor(start / 100) * 100 + two; return c <= start ? c + 100 : c; };
const nameToIds = new Map<string, string[]>();
for (const id of Object.keys(FRANCHISE_NAMES)) for (const y of [1950, 1965, 1975, 1985, 1996, 2000, 2005, 2010, 2020]) {
  const n = teamNameAt(id, y); const l = nameToIds.get(n) ?? []; if (!l.includes(id)) l.push(id); nameToIds.set(n, l);
}
const problems: string[] = []; const softNotes: string[] = [];
const flag = (day: number, round: number, msg: string): void => { problems.push(`day ${day} r${round}: ${msg}`); };

const days: string[][] = [];
for (let d = 1; d <= 60; d++) days.push(dailyChain(u, bandFile.bands, d, `${DEV_SECRET}:${bandFile.version}`, hash));
const md: string[] = ["| Day | R | Player | Link sentence | Ledger rows behind it |", "|---|---|---|---|---|"];
let linkCount = 0, teamLinks = 0, includingCount = 0, exactCount = 0;

function ledgerEvidence(a: Player, b: Player, text: string): { evidence: string; ok: boolean; note: string } {
  const m = text.match(/\((.*)\)$/);
  if (!m) return { evidence: "no years printed", ok: true, note: "" };
  let inner = m[1] as string; const including = inner.startsWith("including "); inner = inner.replace(/^including /, "");
  const ev: string[] = []; let ok = true; let printed = 0; const soft: string[] = [];
  for (const part of inner.split(" and ")) {
    const mm = part.match(/^(.*?) (\d{4}.*)$/);
    if (!mm) { ok = false; ev.push(`UNPARSEABLE ${part}`); continue; }
    const ids = nameToIds.get(mm[1] as string) ?? [];
    for (const run of (mm[2] as string).split(", ")) {
      const r = run.match(/^(\d{4})–(\d{2})$/); if (!r) { ok = false; ev.push(`BAD YEAR FORMAT ${run}`); continue; }
      const s = Number(r[1]); const e = fullYear(s, Number(r[2]));
      for (let y = s; y < e; y++) {
        printed++;
        const fr = ids.find((id) => rows.get(a.nbaId ?? "")?.has(`${y}|${id}`) && rows.get(b.nbaId ?? "")?.has(`${y}|${id}`));
        const packFr = ids.find((id) => a.stints.some(([sy, sf]) => sy === y && sf === id) && b.stints.some(([sy, sf]) => sy === y && sf === id));
        if (!fr && y < 1970) { soft.push(`PRE-LEDGER ${mm[1]} ${y}`); ev.push(`PRE-1970 ${mm[1]} ${y} (ledger starts 1970; oracle only)`); }
        else if (!fr && packFr) { soft.push(`LEDGER-HOLE ${mm[1]} ${y}`); ev.push(`LEDGER HOLE ${packFr} ${y} (pack fills; one or both ledger rows absent)`); }
        else if (!fr) { ok = false; ev.push(`NO LEDGER OR PACK SUPPORT ${mm[1]} ${y}`); } else ev.push(`${fr} ${y}: ${a.name.split(" ").pop()} ${rows.get(a.nbaId ?? "")?.get(`${y}|${fr}`)}; ${b.name.split(" ").pop()} ${rows.get(b.nbaId ?? "")?.get(`${y}|${fr}`)}`);
      }
    }
  }
  // total shared in ledger
  let total = 0; const ra = rows.get(a.nbaId ?? ""); const rb = rows.get(b.nbaId ?? "");
  if (ra && rb) for (const k of ra.keys()) if (rb.has(k)) total++;
  const edge = u.teammates[u.indexById.get(a.id) as number]?.get(u.indexById.get(b.id) as number);
  const packTotal = [...sharedStints(a, b).values()].reduce((n, ys) => n + ys.length, 0);
  if (!including && (printed !== packTotal || (edge && edge.seasons !== printed))) { ok = false; ev.push(`EXACT CLAIM MISMATCH printed=${printed} packShared=${packTotal} ledgerTotal=${total} table=${edge?.seasons} (omitted teams or undercount without hedge)`); }
  if (soft.length) softNotes.push(`${a.name}/${b.name}: ${soft.join("; ")}`);
  if (including) includingCount++; else exactCount++;
  return { evidence: ev.join(" / ") + ` [ledger shared total ${total}, table seasons ${edge?.seasons}]`, ok, note: including ? "including" : "exact" };
}

days.forEach((ids, di) => {
  const day = di + 1;
  if (new Set(ids).size !== 7) flag(day, 0, "not 7 distinct players");
  if (bandOf.get(ids[0] as string) !== 0) flag(day, 1, "opener not from Icons band");
  for (let j = di - RECENT_DAYS; j < di; j++) if (j >= 0) for (const id of ids) if ((days[j] as string[]).includes(id)) flag(day, ids.indexOf(id) + 1, `${id} also used on day ${j + 1} (within ${RECENT_DAYS}-day window)`);
  const fr = new Map<string, number>(); const lt = new Map<string, number>();
  ids.forEach((id, i) => {
    const idx = u.indexById.get(id) as number; const p = u.players[idx] as Player; const round = i + 1;
    if (!p.guessable) flag(day, round, `${p.name} not guessable`);
    const f = metaOf(p).franchise; fr.set(f, (fr.get(f) ?? 0) + 1);
    if (i > 0 && (bandOf.get(id) as number) < (bandOf.get(ids[i - 1] as string) as number)) flag(day, round, "band decreases");
    const hints = buildHints(u, idx, earlierIndexes(u, ids, round));
    for (const h of hints) if (phraseLeaks(h.text, p)) flag(day, round, `hint ${h.level} leaks answer name: ${h.text}`);
    if (i === 0) { if (day <= 10) md.push(`| ${day} | 1 | ${p.name} | (opener, no link) | |`); return; }
    const prev = u.players[u.indexById.get(ids[i - 1] as string) as number] as Player;
    const q = qualifierCount(u, u.indexById.get(prev.id) as number, idx);
    if (!q) { flag(day, round, "no qualifier"); return; }
    if (q.kind !== "family" && (q.count < openingMin(round) || q.count > OPENING_MAX)) flag(day, round, `qualifier count ${q.count} outside ${openingMin(round)}-${OPENING_MAX}`);
    const spine = primaryLink(u, u.indexById.get(prev.id) as number, idx);
    const via = spine?.franchises?.[0]; if (via) lt.set(via, (lt.get(via) ?? 0) + 1);
    const links = linksFor(u, ids, round);
    links.forEach((l, li) => {
      linkCount++;
      if (phraseLeaks(l.text, p)) flag(day, round, `link leaks answer: ${l.text}`);
      if (/undefined|null|NaN|  /.test(l.text)) flag(day, round, `link text defect: ${l.text}`);
      const anchor = u.players.find((x) => x.name === l.withName) as Player;
      let ev = "";
      if (l.kind === "teammates") { teamLinks++; const r = ledgerEvidence(anchor, p, l.text); ev = r.evidence; if (!r.ok) flag(day, round, `TEAM LINK not ledger-true: ${l.text} :: ${r.evidence}`); }
      else if (l.kind === "college") { ev = `college: ${anchor.college} / ${p.college}`; if (anchor.college !== p.college || !anchor.college) flag(day, round, "college mismatch"); }
      else if (l.kind === "country") { ev = `country: ${anchor.country} / ${p.country}`; if (anchor.country !== p.country) flag(day, round, "country mismatch"); }
      else if (l.kind === "class") { ev = `debut ${anchor.debut} / ${p.debut}`; if (anchor.debut !== p.debut || anchor.lc || p.lc) flag(day, round, "class mismatch"); }
      else if (l.kind === "family") ev = `family table: ${u.family[u.indexById.get(anchor.id) as number]?.get(idx)}`;
      else ev = `honors MVP ${anchor.honors.mvp}/${p.honors.mvp} DPOY ${anchor.honors.dpoy}/${p.honors.dpoy}`;
      if (day <= 10) md.push(`| ${day} | ${round}${li ? " (chord)" : ""} | ${p.name} | ${l.text} (${l.kind}, with R${l.withRound}) | ${ev.replace(/\|/g, "/")} |`);
    });
    if (links.length === 0) flag(day, round, "no links rendered");
    void linksBetween;
  });
  for (const [f, n] of fr) if (n > MAX_PER_FRANCHISE) flag(day, 0, `${n} players on ${f}`);
  for (const [f, n] of lt) if (n > MAX_LINKS_PER_TEAM) flag(day, 0, `${n} links on ${f}`);
});
// repeat stats
const lastSeen = new Map<string, number>(); let minGap = 999; const gaps: number[] = [];
days.forEach((ids, di) => ids.forEach((id) => { const l = lastSeen.get(id); if (l !== undefined) { gaps.push(di - l); minGap = Math.min(minGap, di - l); } lastSeen.set(id, di); }));
const distinct = new Set(days.flat()).size;
const summary = { days: 60, links: linkCount, teammateLinks: teamLinks, exact: exactCount, including: includingCount, distinctPlayers: distinct, minRepeatGapDays: minGap, softNotes: [...new Set(softNotes)], repeatsWithinWindow: gaps.filter((g) => g <= RECENT_DAYS).length, problems };
fs.writeFileSync(`docs/launch-readiness/chain-audit${TAG}.json`, JSON.stringify({ summary, days: days.map((d, i) => ({ day: i + 1, players: d.map((id) => (u.players[u.indexById.get(id) as number] as Player).name) })) }, null, 1));
fs.writeFileSync(`docs/launch-readiness/chain-days-1-10${TAG}.md`, md.join("\n") + "\n");
process.stdout.write(JSON.stringify(summary, null, 1) + "\n");
