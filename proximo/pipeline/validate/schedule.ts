import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { carryFor } from "../../engine/carryover";
import { dailyChain } from "../../engine/chain";
import { DAILY_POOL } from "../../engine/daily-pool";
import { sharedStints } from "../../engine/explain";
import { DEFAULT_EPOCH, dayNumber, isoForNumber } from "../../engine/schedule";
import { Universe } from "../../engine/similarity";
import type { BandFile, Hash32 } from "../../engine/gauntlet";
import type { Player } from "../../engine/types";
import { indexLedger, type LedgerIndex } from "./ledger";
import { finding, seasonLabel, type Finding, type Inputs } from "./types";

export const DEV_SECRET = "proximo-dev-secret-not-for-production";

export interface ScheduleParams { secretKind: "dev-secret" | "env-secret"; epoch: string; firstDay: number; days: number; bandsVersion: string; packVersion: string }
export interface LinkEvidence { kind: string; text: string; withName: string; evidence: string[]; inexact: boolean }
export interface RoundReport { round: number; name: string; summary: string; links: LinkEvidence[]; context: string }
export interface DayReport { day: number; date: string; rounds: RoundReport[] }

const hmac = (key: string): Hash32 => (s) => crypto.createHmac("sha256", key).update(s).digest().readUInt32BE(0);

const rowsFor = (ix: LedgerIndex, p: Player, seasons: number[]): string => {
  const rows = (ix.byPlayer.get(Number(p.nbaId)) ?? []).filter((r) => seasons.includes(r[2]));
  return rows.length ? rows.map((r) => `${seasonLabel(r[2])} ${r[3]} pos ${r[4] ?? "?"} age ${r[5] ?? "?"}`).join("; ") : "no ledger rows (editorial or legacy only)";
};

export function evidenceFor(u: Universe, ix: LedgerIndex, kind: string, anchor: Player, answer: Player): { lines: string[]; inexact: boolean } {
  const ai = u.indexById.get(anchor.id) as number;
  const bi = u.indexById.get(answer.id) as number;
  if (kind === "teammates") {
    const shared = sharedStints(anchor, answer);
    const edge = u.teammates[ai]?.get(bi);
    const counted = [...shared.values()].reduce((n, ys) => n + ys.length, 0);
    const lines = [`teammate table: ${edge ? `${edge.seasons} season(s), last together ${seasonLabel(edge.last)}` : "no edge"}; seasons re-derived from stints: ${counted}`];
    for (const [fr, ys] of shared) {
      lines.push(`${fr} ${ys.map(seasonLabel).join(", ")}`);
      lines.push(`  ${anchor.name}: ${rowsFor(ix, anchor, ys)}`);
      lines.push(`  ${answer.name}: ${rowsFor(ix, answer, ys)}`);
    }
    return { lines, inexact: edge !== undefined && counted !== edge.seasons };
  }
  if (kind === "college") return { lines: [`${anchor.name}: ${anchor.college} (debut ${anchor.debut}); ${answer.name}: ${answer.college} (debut ${answer.debut}); college is editorial/legacy`], inexact: false };
  if (kind === "country") return { lines: [`${anchor.name}: ${anchor.country}; ${answer.name}: ${answer.country} (editorial)`], inexact: false };
  if (kind === "class") return { lines: [`debut ${anchor.debut} vs ${answer.debut}; lc flags ${anchor.lc ?? false}/${answer.lc ?? false}; first ledger rows ${rowsFor(ix, anchor, [anchor.debut])} | ${rowsFor(ix, answer, [answer.debut])}`], inexact: false };
  if (kind === "family") return { lines: [`family edge ${u.family[ai]?.get(bi) ?? "?"}; debuts ${anchor.debut} (${anchor.name}) / ${answer.debut} (${answer.name}); family edges are editorial/legacy`], inexact: false };
  return { lines: [`honors ${anchor.name}: mvp ${anchor.honors.mvp} dpoy ${anchor.honors.dpoy}; ${answer.name}: mvp ${answer.honors.mvp} dpoy ${answer.honors.dpoy} (editorial)`], inexact: false };
}

export function buildSchedule(inp: Inputs, root: string, firstDay: number, days: number, env: NodeJS.ProcessEnv = process.env): { params: ScheduleParams; days: DayReport[] } {
  const u = new Universe(inp.pack);
  const bands = JSON.parse(fs.readFileSync(path.join(root, "data/pack/gauntlet-bands.json"), "utf8")) as BandFile;
  const envSecret = env["PROXIMO_SECRET"];
  const secret = envSecret && envSecret.length >= 16 ? envSecret : DEV_SECRET;
  const hash = hmac(secret);
  const ix = indexLedger(inp.ledger);
  const out: DayReport[] = [];
  for (let n = firstDay; n < firstDay + days; n++) {
    const ids = dailyChain(u, bands.bands, n, `${secret}:${bands.version}`, hash, DAILY_POOL);
    const rounds = ids.map((id, i): RoundReport => {
      const p = u.players[u.indexById.get(id) as number] as Player;
      const carry = carryFor(u, ids, i + 1);
      const links = carry.links.map((l): LinkEvidence => {
        const anchor = u.players[u.indexById.get(ids[l.withRound - 1] as string) as number] as Player;
        const ev = evidenceFor(u, ix, l.kind, anchor, p);
        return { kind: l.kind, text: l.text, withName: l.withName, evidence: ev.lines, inexact: ev.inexact };
      });
      return { round: i + 1, name: p.name, summary: `${p.debut}-${p.last} tier ${p.tier} stature ${p.stature} honors(known=${p.honors.known}) AS ${p.honors.allStar} C ${p.honors.champs} college ${p.college ?? "-"} country ${p.country ?? "-"}`, links, context: carry.context };
    });
    out.push({ day: n, date: isoForNumber(n), rounds });
  }
  return { params: { secretKind: secret === DEV_SECRET ? "dev-secret" : "env-secret", epoch: env["PROXIMO_EPOCH"] ?? DEFAULT_EPOCH, firstDay, days, bandsVersion: bands.version, packVersion: inp.pack.version }, days: out };
}

export const todayDay = (iso: string): number => Math.max(1, dayNumber(iso));

export function checkSchedule(sched: { params: ScheduleParams; days: DayReport[] }): Finding[] {
  const links = sched.days.flatMap((d) => d.rounds.flatMap((r) => r.links.map((l) => ({ d, r, l }))));
  const inexact = links.filter((x) => x.l.inexact);
  const mates = links.filter((x) => x.l.kind === "teammates");
  const onlyEditorial = links.filter((x) => x.l.kind !== "teammates" && x.l.kind !== "family");
  return [
    finding({ id: "8.schedule-caveat", check: 8, severity: "high", kind: "review", title: `Daily chain preview uses the ${sched.params.secretKind}; the production chain depends on PROXIMO_SECRET and PROXIMO_EPOCH, which are not in the repo`, count: 1, players: [], evidence: [`params: ${JSON.stringify(sched.params)}`, "Same code, different secret gives a different seven players per day. Re-run `PROXIMO_SECRET=<prod> PROXIMO_EPOCH=<prod> npm run data:validate` locally (the secret is never written to the report) to list the real schedule."], why: "A human can verify exactly what players see first only with the production secret." }),
    finding({ id: "8.schedule-inexact", check: 8, severity: inexact.length ? "med" : "low", kind: "review", title: "Link sentences in the previewed days whose printed years may undercount the teammate table", count: inexact.length, players: [], evidence: [`${inexact.length} of ${mates.length} teammate links, ${links.length} links total over ${sched.days.length} days`, ...inexact.slice(0, 12).map((x) => `day ${x.d.day} round ${x.r.round}: ${x.l.text}`)], why: "These sentences read 'including ...' or list fewer years than the table counts." }),
    finding({ id: "8.schedule-unverifiable-kinds", check: 8, severity: "low", kind: "review", title: "Previewed links resting on editorial/legacy fields (college, country, class, award)", count: onlyEditorial.length, players: [], evidence: onlyEditorial.slice(0, 12).map((x) => `day ${x.d.day} round ${x.r.round}: ${x.l.text}`), why: "Cannot be checked against the ledger; they need a human glance." }),
  ];
}
