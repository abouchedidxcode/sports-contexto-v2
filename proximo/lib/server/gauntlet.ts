import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { loadUniverse } from "@/engine/load";
import { rankAll, zoneFor, type Ranking } from "@/engine/ranking";
import { explain } from "@/engine/explain";
import { buildHints } from "@/engine/hints";
import { metaOf, roundMeta, ROUND_COUNT, type BandFile, type Hash32 } from "@/engine/gauntlet";
import { dailyChain, practiceChain } from "@/engine/chain";
import { DAILY_POOL } from "@/engine/daily-pool";
import { answerCardFor, carryFor, fitsFor, otherChainIndexes } from "@/engine/carryover";
import { dayNumber, endOfPuzzleIso, etDate, isoForNumber, isPreLaunch, signRef, verifyRef } from "@/engine/schedule";
import type { Universe } from "@/engine/similarity";
import type { Player } from "@/engine/types";
import type { AnswerCard, CarryDTO, GauntletInfo, GauntletRef, GuessResult, HintResult, RevealResult } from "@/lib/shared/types";
import { HINT_COUNT } from "@/lib/shared/config";
import { SHOT_CLOCK_SECONDS } from "@/engine/scoring";
import currentTeams from "@/data/pack/current-teams.json";
import { issueProof, proofAllows } from "./progress";
import { calledDuring, calledIn, markGuess, readLedger, sealLedger } from "./foresight";
import { exampleChain, exampleSeed } from "./exampleChains";

const DEV_SECRET = "proximo-dev-secret-not-for-production";
/**
 * Fails closed: in production a missing PROXIMO_SECRET is a hard error, because the public dev secret would let anyone
 * compute every future gauntlet from the repository. Local `next dev` falls back to the dev secret.
 */
export function secret(): string {
  const s = process.env["PROXIMO_SECRET"];
  if (s && s.length >= 16) return s;
  if (process.env["NODE_ENV"] !== "production") return DEV_SECRET;
  throw new Error("PROXIMO_SECRET is not set (min 16 characters). Refusing to serve puzzles with a public secret.");
}

const universe = (): Universe => loadUniverse(process.cwd());
let bandFile: BandFile | null = null;
const bands = (): BandFile => (bandFile ??= JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/pack/gauntlet-bands.json"), "utf8")) as BandFile);
const hash32 = (): Hash32 => { const key = secret(); return (s) => crypto.createHmac("sha256", key).update(s).digest().readUInt32BE(0); };

/** Today's Eastern date. PROXIMO_FAKE_TODAY pins it for tests and is ignored in production. */
export const currentDate = (now: Date = new Date()): string => {
  const fake = process.env["PROXIMO_FAKE_TODAY"];
  return fake && process.env["NODE_ENV"] !== "production" ? fake : etDate(now);
};
/** 0 means "pre-launch preview" (a throwaway gauntlet that never consumes a scheduled one). */
export const todayNumber = (now: Date = new Date()): number => {
  const n = dayNumber(currentDate(now));
  if (!Number.isFinite(n)) throw new Error("PROXIMO_EPOCH is not a valid YYYY-MM-DD date");
  return Math.max(0, n);
};

const endOfDayIso = (iso: string): string => {
  const next = new Date(Date.parse(`${iso}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  for (const hour of [4, 5]) {
    const t = Date.parse(`${next}T0${hour}:00:00Z`);
    if (etDate(new Date(t)) === next && etDate(new Date(t - 1)) !== next) return new Date(t).toISOString();
  }
  return new Date(Date.parse(`${next}T05:00:00Z`)).toISOString();
};

const idsCache = new Map<string, string[]>();
export type Resolved = { ids: string[]; info: GauntletInfo } | { error: string };

function infoFor(ref: GauntletRef, number: number | null, date: string | null, next: string | null): GauntletInfo {
  return { ref, number, date, rounds: roundMeta(), hintCount: HINT_COUNT, shotClockSeconds: SHOT_CLOCK_SECONDS, nextResetIso: next };
}

const dailyInfo = (n: number, today: string): GauntletInfo =>
  infoFor({ mode: "daily", n }, n, n === 0 ? today : isoForNumber(n), n === 0 ? endOfDayIso(today) : endOfPuzzleIso(n));

/** What the title screen needs. Never builds the chain, so the Play button does not wait on a cold server. Still fails closed without a secret. */
export function todayInfo(now: Date = new Date()): GauntletInfo {
  secret();
  return dailyInfo(todayNumber(now), currentDate(now));
}

export function resolveGauntlet(ref: GauntletRef, now: Date = new Date()): Resolved {
  const cacheKey = JSON.stringify(ref);
  if (ref.mode === "daily") {
    const n = ref.n;
    if (!Number.isInteger(n) || n < 0 || !(n <= todayNumber(now))) return { error: "puzzle-not-available" };
    const today = currentDate(now);
    if (n === 0 && !isPreLaunch(today)) return { error: "puzzle-not-available" };
    const key = n === 0 ? `${cacheKey}:${today}` : cacheKey;
    let ids = idsCache.get(key);
    if (!ids) {
      const base = `${secret()}:${bands().version}`;
      ids = exampleChain(null) ?? (n === 0 ? practiceChain(universe(), DAILY_POOL.bands, `preview:${today}`, hash32()) : dailyChain(universe(), bands().bands, n, base, hash32(), DAILY_POOL));
      idsCache.set(key, ids);
      if (idsCache.size > 200) idsCache.delete(idsCache.keys().next().value as string);
    }
    return { ids, info: dailyInfo(n, today) };
  }
  const claims = verifyRef(ref.token, secret());
  if (!claims || typeof claims["s"] !== "string") return { error: "bad-token" };
  let ids = idsCache.get(cacheKey);
  if (!ids) {
    // Tokens issued before the pool change carry no "p" and keep the chain they started with.
    ids = exampleChain(claims["s"]) ?? practiceChain(universe(), claims["p"] === 2 ? DAILY_POOL.bands : bands().bands, claims["s"], hash32());
    idsCache.set(cacheKey, ids);
  }
  return { ids, info: infoFor(ref, null, null, null) };
}

export function newPractice(rng: () => number = Math.random): GauntletInfo {
  const seed = exampleSeed() ?? `${Math.floor(rng() * 1e12)}:${Math.floor(rng() * 1e12)}`;
  const token = signRef({ s: seed, p: 2 }, secret());
  const r = resolveGauntlet({ mode: "practice", token });
  if ("error" in r) throw new Error(r.error);
  return r.info;
}

const rankingCache = new Map<number, Ranking>();
function rankingFor(targetIdx: number): Ranking {
  const hit = rankingCache.get(targetIdx);
  if (hit) {
    rankingCache.delete(targetIdx);
    rankingCache.set(targetIdx, hit);
    return hit;
  }
  const r = rankAll(universe(), targetIdx);
  rankingCache.set(targetIdx, r);
  if (rankingCache.size > 40) rankingCache.delete(rankingCache.keys().next().value as number);
  return r;
}

/**
 * Rounds after the first are only served to a caller holding the proof issued when the previous round ended, so the
 * later answers, clues and hints cannot be read ahead of play. The first round stays open.
 */
function target(ref: GauntletRef, round: number, now: Date, proof?: string): { idx: number; ids: string[]; round: number } | { error: string } {
  if (!Number.isInteger(round) || round < 1 || round > ROUND_COUNT) return { error: "bad-round" };
  const r = resolveGauntlet(ref, now);
  if ("error" in r) return r;
  if (!proofAllows(ref, round, proof, secret(), currentDate(now), now)) return { error: "progress-required" };
  const id = r.ids[round - 1];
  const idx = id ? universe().indexById.get(id) : undefined;
  return idx === undefined ? { error: "bad-round" } : { idx, ids: r.ids, round };
}

/** The proof that opens the round after `round`, handed out only when `round` is solved or passed. */
const nextProof = (ref: GauntletRef, round: number, now: Date): { proof?: string } => {
  const proof = issueProof(ref, round + 1, secret(), currentDate(now), now);
  return proof ? { proof } : {};
};

const answerCard = (p: Player, chain?: { ids: string[]; round: number }): AnswerCard => {
  const now = (currentTeams as Record<string, string>)[p.id];
  return { ...answerCardFor(universe(), p, chain), ...(now ? { now } : {}) };
};
const othersSet = (ids: string[], round: number): Set<number> => otherChainIndexes(universe(), ids, round);

export type GuessOutcome = GuessResult | { error: string };

export function guess(ref: GauntletRef, round: number, guessId: string, now: Date = new Date(), proof?: string, ledger?: string): GuessOutcome {
  const t = target(ref, round, now, proof);
  if ("error" in t) return t;
  const u = universe();
  const gi = u.indexById.get(guessId);
  if (gi === undefined || !(u.players[gi] as Player).guessable) return { error: "unknown-player" };
  const ranking = rankingFor(t.idx);
  const rank = ranking.rankOf.get(gi) ?? ranking.order.length;
  const solved = gi === t.idx;
  const g = u.players[gi] as Player;
  const today = currentDate(now);
  const marks = markGuess(readLedger(ref, ledger, secret(), today, now), t.ids, t.round, g.id);
  const called = solved ? calledIn(marks, t.round) : 0;
  const early = solved ? calledDuring(marks, t.round) : 0;
  return {
    guessId: g.id, guessName: g.name, rank, zone: zoneFor(rank), solved,
    reasons: solved ? [] : explain(u, t.idx, gi, 3, rank).map(({ kind, text }) => ({ kind, text })),
    ...(t.round > 1 ? { fits: fitsFor(u, t.ids, t.round, gi) } : {}),
    ...(solved ? { answer: answerCard(g, { ids: t.ids, round: t.round }), ...nextProof(ref, t.round, now) } : {}),
    ...(called > 0 ? { foresight: called } : {}),
    ...(early > 0 ? { early } : {}),
    ledger: sealLedger(ref, marks, secret(), today, now),
  };
}

export function hint(ref: GauntletRef, round: number, level: number, now: Date = new Date(), proof?: string): HintResult | { error: string } {
  const t = target(ref, round, now, proof);
  if ("error" in t) return t;
  const h = buildHints(universe(), t.idx, othersSet(t.ids, t.round)).find((x) => x.level === level);
  return h ? { level: h.level, label: h.label, text: h.text } : { error: "no-such-hint" };
}

export function reveal(ref: GauntletRef, round: number, now: Date = new Date(), proof?: string, ledger?: string): RevealResult | { error: string } {
  const t = target(ref, round, now, proof);
  if ("error" in t) return t;
  const early = calledDuring(readLedger(ref, ledger, secret(), currentDate(now), now), t.round);
  return { answer: answerCard(universe().players[t.idx] as Player, { ids: t.ids, round: t.round }), ...nextProof(ref, t.round, now), ...(early > 0 ? { early } : {}) };
}

export function carry(ref: GauntletRef, round: number, now: Date = new Date(), proof?: string): { carry: CarryDTO } | { error: string } {
  const t = target(ref, round, now, proof);
  if ("error" in t) return t;
  return { carry: carryFor(universe(), t.ids, t.round) };
}
