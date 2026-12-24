import crypto from "node:crypto";
import { carryFor, otherChainIndexes } from "../../engine/carryover";
import { dailyChain, MAX_PER_FRANCHISE, OPENING_MAX, openingMin, RECENT_DAYS, validateChain } from "../../engine/chain";
import { DAILY_POOL } from "../../engine/daily-pool";
import { phraseLeaks, primaryLink, qualifierCount } from "../../engine/connections";
import { BAND_NAMES, metaOf, ROUND_COUNT, type BandFile, type Hash32 } from "../../engine/gauntlet";
import { buildHints } from "../../engine/hints";
import { isoForNumber } from "../../engine/schedule";
import type { Universe } from "../../engine/similarity";
import type { Player } from "../../engine/types";

/**
 * Schedule health: replays the daily chains with the real secret and checks each one. Nothing in the result may identify
 * an answer: only booleans, counts, band labels, link kinds, round numbers, fixed problem texts and keyed hashes.
 */
export interface RoundHealth {
  round: number;
  band: string;
  /** Qualifying players the opening clue leaves (null for the opener, which has no link). */
  qualifying: number | null;
  withinRange: boolean;
  linkKind: string | null;
  guessable: boolean;
  hintCount: number;
  nameLeak: boolean;
  carryOk: boolean;
}
export interface HealthIssue { round: number; problem: string }
export interface DayHealth { day: number; date: string; ok: boolean; chainHash: string; rounds: RoundHealth[]; issues: HealthIssue[] }
export interface HealthSummary { days: number; okDays: number; failDays: number; issues: number; nameLeaks: number; roundsOutOfRange: number; repeatsInWindow: number }
export interface HealthResult { days: DayHealth[]; summary: HealthSummary; driftKey: string }
export interface CheckInput { universe: Universe; bands: BandFile; secret: string; epochDay: number; days: number }

const hmacHex = (secret: string, text: string): string => crypto.createHmac("sha256", secret).update(text).digest("hex");

/** Problem texts from validateChain may carry an id ("unknown player <id>"); everything else is already name-free. */
export const sanitizeProblem = (problem: string): string => problem.replace(/^unknown player .*$/, "unknown player");

const HINT_TOTAL = 4;

function roundHealth(u: Universe, ids: string[], i: number): RoundHealth {
  const round = i + 1;
  const idx = u.indexById.get(ids[i] as string);
  if (idx === undefined) return { round, band: BAND_NAMES[i] as string, qualifying: null, withinRange: false, linkKind: null, guessable: false, hintCount: 0, nameLeak: false, carryOk: false };
  const answer = u.players[idx] as Player;
  const prev = i > 0 ? u.indexById.get(ids[i - 1] as string) : undefined;
  const q = prev === undefined ? null : qualifierCount(u, prev, idx);
  const link = prev === undefined ? null : primaryLink(u, prev, idx);
  const withinRange = i === 0 || (q !== null && (q.kind === "family" || (q.count >= openingMin(round) && q.count <= OPENING_MAX)));
  const hints = buildHints(u, idx, otherChainIndexes(u, ids, round));
  const carry = carryFor(u, ids, round);
  const texts = [...hints.map((h) => h.text), carry.context, ...carry.links.map((l) => l.text)];
  return {
    round, band: BAND_NAMES[i] as string, qualifying: q?.count ?? null, withinRange, linkKind: link?.kind ?? null,
    guessable: answer.guessable,
    hintCount: hints.filter((h) => h.text.length > 0).length,
    nameLeak: texts.some((text) => phraseLeaks(text, answer)),
    carryOk: round === 1 || carry.links.length >= 1,
  };
}

/** Round-level failures as fixed, name-free problem texts. */
function roundIssues(r: RoundHealth): HealthIssue[] {
  const out: HealthIssue[] = [];
  if (!r.guessable) out.push({ round: r.round, problem: "answer is not guessable" });
  if (r.hintCount !== HINT_TOTAL) out.push({ round: r.round, problem: `${r.hintCount} of ${HINT_TOTAL} hints present` });
  if (r.nameLeak) out.push({ round: r.round, problem: "a hint or carry text contains part of the answer's name" });
  if (!r.carryOk) out.push({ round: r.round, problem: "no carry link for this round" });
  if (!r.withinRange) out.push({ round: r.round, problem: "qualifying count outside the allowed range" });
  return out;
}

/** Window rules: no sit-out repeats and the franchise cap, across the days checked. */
function windowIssues(u: Universe, chains: { day: number; ids: string[] }[]): Map<number, HealthIssue[]> {
  const out = new Map<number, HealthIssue[]>();
  const add = (day: number, issue: HealthIssue): void => { out.set(day, [...(out.get(day) ?? []), issue]); };
  const lastSeen = new Map<string, number>();
  for (const { day, ids } of chains) {
    const perFranchise = new Map<string, number>();
    ids.forEach((id, i) => {
      const before = lastSeen.get(id);
      if (before !== undefined && day - before <= RECENT_DAYS) add(day, { round: i + 1, problem: `a player repeats ${day - before} day(s) after last use (sit-out is ${RECENT_DAYS})` });
      lastSeen.set(id, day);
      const idx = u.indexById.get(id);
      if (idx !== undefined) { const fr = metaOf(u.players[idx] as Player).franchise; perFranchise.set(fr, (perFranchise.get(fr) ?? 0) + 1); }
    });
    for (const n of perFranchise.values()) if (n > MAX_PER_FRANCHISE) add(day, { round: 0, problem: `${n} players share a primary franchise (max ${MAX_PER_FRANCHISE})` });
  }
  return out;
}

export function checkSchedule(input: CheckInput): HealthResult {
  const { universe: u, bands, secret, epochDay, days } = input;
  const hash: Hash32 = (text) => crypto.createHmac("sha256", secret).update(text).digest().readUInt32BE(0);
  const first = Math.max(1, epochDay);
  const chains = Array.from({ length: Math.max(0, days) }, (_, k) => ({ day: first + k, ids: dailyChain(u, bands.bands, first + k, `${secret}:${bands.version}`, hash, DAILY_POOL) }));
  const window = windowIssues(u, chains);
  const results = chains.map(({ day, ids }): DayHealth => {
    const rounds = ids.map((_, i) => roundHealth(u, ids, i));
    const seen = new Set<string>();
    const dedupe = (issue: HealthIssue): boolean => { const key = `${issue.round}|${issue.problem}`; if (seen.has(key)) return false; seen.add(key); return true; };
    const issues = [
      ...validateChain(u, ids).map((x) => ({ round: x.round, problem: sanitizeProblem(x.problem) })),
      ...rounds.flatMap(roundIssues),
      ...(window.get(day) ?? []),
    ].filter(dedupe);
    return { day, date: isoForNumber(day), ok: issues.length === 0 && ids.length === ROUND_COUNT, chainHash: hmacHex(secret, ids.join(",")).slice(0, 10), rounds, issues };
  });
  const allRounds = results.flatMap((d) => d.rounds);
  const summary: HealthSummary = {
    days: results.length, okDays: results.filter((d) => d.ok).length, failDays: results.filter((d) => !d.ok).length,
    issues: results.reduce((n, d) => n + d.issues.length, 0), nameLeaks: allRounds.filter((r) => r.nameLeak).length,
    roundsOutOfRange: allRounds.filter((r) => !r.withinRange).length,
    repeatsInWindow: [...window.values()].flat().filter((x) => x.problem.startsWith("a player repeats")).length,
  };
  return { days: results, summary, driftKey: hmacHex(secret, results.map((d) => d.chainHash).join(",")).slice(0, 16) };
}
