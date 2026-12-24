/**
 * Browser-only stand-in for the server API, used by the single-file preview build (see preview/build.mjs).
 * The engine runs inside the page, so the answers are NOT secret here. The real deployment keeps them on the server.
 */
import pack from "../data/pack/pack.json";
import bandFile from "../data/pack/gauntlet-bands.json";
import { Universe } from "../engine/similarity";
import { rankAll, zoneFor, type Ranking } from "../engine/ranking";
import { explain } from "../engine/explain";
import { buildHints } from "../engine/hints";
import { roundMeta, ROUND_COUNT, type Hash32 } from "../engine/gauntlet";
import { dailyChain, practiceChain } from "../engine/chain";
import { DAILY_POOL } from "../engine/daily-pool";
import { answerCardFor, carryFor, fitsFor, otherChainIndexes } from "../engine/carryover";
import type { Pack, Player } from "../engine/types";
import type { AnswerCard, CarryDTO, GauntletInfo, GauntletRef, GuessResult, HintResult } from "../lib/shared/types";
import { HINT_COUNT } from "../lib/shared/config";
import { SHOT_CLOCK_SECONDS } from "../engine/scoring";

export class ApiError extends Error {
  constructor(readonly status: number, url: string) { super(`${url} ${status}`); }
}

const EPOCH = "2026-10-12";
const universe = new Universe(pack as unknown as Pack);
const bands = (bandFile as { bands: string[][] }).bands;
const hash: Hash32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

const etDate = (): string => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const dayNumber = (iso: string): number => Math.floor((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${EPOCH}T00:00:00Z`)) / 86_400_000) + 1;
const nextMidnight = (): string => {
  const day = new Date(Date.parse(`${etDate()}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  for (const hour of [4, 5]) { const t = Date.parse(`${day}T0${hour}:00:00Z`); if (new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(t)) === day) return new Date(t).toISOString(); }
  return new Date(Date.parse(`${day}T05:00:00Z`)).toISOString();
};

function idsFor(ref: GauntletRef): string[] {
  if (ref.mode === "practice") return practiceChain(universe, DAILY_POOL.bands, atob(ref.token), hash);
  if (ref.n < 1 || ref.n > Math.max(1, dayNumber(etDate()))) throw new ApiError(400, "puzzle");
  return dailyChain(universe, bands, ref.n, `preview:${bandFile.version}`, hash, DAILY_POOL);
}

function info(ref: GauntletRef, number: number | null): GauntletInfo {
  return { ref, number, date: number === null ? null : etDate(), rounds: roundMeta(), hintCount: HINT_COUNT, shotClockSeconds: SHOT_CLOCK_SECONDS, nextResetIso: number === null ? null : nextMidnight() };
}

const cache = new Map<number, Ranking>();
const ranking = (idx: number): Ranking => { let r = cache.get(idx); if (!r) { r = rankAll(universe, idx); cache.set(idx, r); if (cache.size > 12) cache.delete(cache.keys().next().value as number); } return r; };

function target(ref: GauntletRef, round: number): { idx: number; ids: string[]; round: number } {
  if (!Number.isInteger(round) || round < 1 || round > ROUND_COUNT) throw new ApiError(400, "round");
  const ids = idsFor(ref);
  const id = ids[round - 1];
  const idx = id ? universe.indexById.get(id) : undefined;
  if (idx === undefined) throw new ApiError(400, "round");
  return { idx, ids, round };
}
const card = (p: Player, t: { ids: string[]; round: number }): AnswerCard => answerCardFor(universe, p, t);

export const api = {
  async today(): Promise<GauntletInfo> { const n = Math.max(1, dayNumber(etDate())); return info({ mode: "daily", n }, n); },
  async practice(): Promise<GauntletInfo> { return info({ mode: "practice", token: btoa(`${Math.random()}:${Date.now()}`) }, null); },
  async guess(ref: GauntletRef, round: number, guessId: string, _proof?: string | null): Promise<GuessResult> {
    const tg = target(ref, round);
    const t = tg.idx;
    const gi = universe.indexById.get(guessId);
    if (gi === undefined) throw new ApiError(400, "guess");
    const r = ranking(t);
    const rank = r.rankOf.get(gi) ?? r.order.length;
    const g = universe.players[gi] as Player;
    const solved = gi === t;
    return { guessId: g.id, guessName: g.name, rank, zone: zoneFor(rank), solved, reasons: solved ? [] : explain(universe, t, gi, 3, rank).map(({ kind, text }) => ({ kind, text })), ...(round > 1 ? { fits: fitsFor(universe, tg.ids, round, gi) } : {}), ...(solved ? { answer: card(g, tg) } : {}) };
  },
  async hint(ref: GauntletRef, round: number, level: number, _proof?: string | null): Promise<HintResult> {
    const tg = target(ref, round);
    const h = buildHints(universe, tg.idx, otherChainIndexes(universe, tg.ids, round)).find((x) => x.level === level);
    if (!h) throw new ApiError(400, "hint");
    return { level: h.level, label: h.label, text: h.text };
  },
  async reveal(ref: GauntletRef, round: number, _proof?: string | null): Promise<{ answer: AnswerCard; proof?: string }> { const tg = target(ref, round); return { answer: card(universe.players[tg.idx] as Player, tg) }; },
  async carry(ref: GauntletRef, round: number, _proof?: string | null): Promise<{ carry: CarryDTO }> { const tg = target(ref, round); return { carry: carryFor(universe, tg.ids, tg.round) }; },
  event(): void { /* no analytics in the preview */ },
};
