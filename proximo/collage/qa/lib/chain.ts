import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadUniverse } from "@/engine/load";
import { rankAll, zoneFor, type Ranking, type Zone } from "@/engine/ranking";
import { signRef } from "@/engine/schedule";
import type { Universe } from "@/engine/similarity";
import { searchPlayersWithMeta, type SearchItem } from "@/lib/shared/search";
import type { AnswerCard, GauntletInfo, GauntletRef, RevealResult } from "@/lib/shared/types";
import { APP, CAPTURES } from "./stamp";

/**
 * Knows the answers so that a take can solve on purpose. Lives in the test process only: nothing here is ever sent to the page.
 */

/** The secret `next dev` falls back to, public in lib/server/gauntlet.ts. The bench's own builds are started with it too. */
export const DEV_SECRET = "proximo-dev-secret-not-for-production";

export interface Dealt { info: GauntletInfo; answers: AnswerCard[]; seed: string | null }

export async function ask<T>(base: string, url: string, body: unknown, address = "203.0.113.200", tries = 4): Promise<T> {
  const sent = { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": address }, body: JSON.stringify(body) };
  /* The development server sometimes drops a kept connection while it compiles. */
  const reply = await fetch(`${base}${url}`, sent).catch(async (problem: unknown) => {
    if (tries <= 1) throw problem;
    await new Promise((resolve) => setTimeout(resolve, 400));
    return null;
  });
  if (!reply) return ask(base, url, body, address, tries - 1);
  if (!reply.ok) throw new Error(`${url} answered ${reply.status}: ${(await reply.text()).slice(0, 200)}`);
  return (await reply.json()) as T;
}

const oneOff = (): string => `198.18.${Math.floor(Math.random() * 256)}.${1 + Math.floor(Math.random() * 254)}`;

/** Asks the local server for all seven answers of a chain, one round after the other, the way a player who passes everything would get them. */
export async function answersOf(base: string, ref: GauntletRef): Promise<AnswerCard[]> {
  const address = oneOff();
  const answers: AnswerCard[] = [];
  let proof: string | undefined;
  for (let round = 1; round <= 7; round++) {
    const reply: RevealResult = await ask(base, "/api/reveal", { ref, round, ...(proof ? { proof } : {}) }, address);
    answers.push(reply.answer);
    proof = reply.proof;
  }
  return answers;
}

const CHAINS = path.join(CAPTURES, ".chains");

/**
 * The same seed always deals the same seven players, so takes of two builds can be laid side by side. A server with a secret of its own (the
 * production preview) does not accept a chain signed here, so there the first chain it deals for a seed is remembered for as long as it is valid.
 */
export async function dealSeeded(base: string, seed: string): Promise<Dealt> {
  const signed: GauntletRef = { mode: "practice", token: signRef({ s: seed, p: 2 }, process.env.PROXIMO_SECRET ?? DEV_SECRET) };
  const fresh = async (): Promise<GauntletInfo> => ask<GauntletInfo>(base, "/api/gauntlet/practice", {}, oneOff());
  const known = await answersOf(base, signed).catch((problem: unknown) => { if (String(problem).includes("bad-token")) return null; throw problem; });
  if (known) return { info: { ...(await fresh()), ref: signed }, answers: known, seed };
  const file = path.join(CHAINS, `${new URL(base).port}-${seed.replace(/[^a-z0-9+-]/gi, "_")}.json`);
  if (existsSync(file)) {
    const kept = JSON.parse(readFileSync(file, "utf8")) as Dealt;
    const still = await answersOf(base, kept.info.ref).catch(() => null);
    if (still) return { ...kept, answers: still };
  }
  const info = await fresh();
  const dealt: Dealt = { info, answers: await answersOf(base, info.ref), seed };
  mkdirSync(CHAINS, { recursive: true });
  writeFileSync(file, JSON.stringify(dealt));
  return dealt;
}

let universe: Universe | null = null;
let index: SearchItem[] | null = null;
const rankings = new Map<string, Ranking>();

export const players = (): Universe => (universe ??= loadUniverse(APP));
export const searchList = (): SearchItem[] => (index ??= (JSON.parse(readFileSync(path.join(APP, "public/data/search-index.json"), "utf8")) as { items: SearchItem[] }).items);

function rankingFor(answerId: string): Ranking {
  const known = rankings.get(answerId);
  if (known) return known;
  const target = players().indexById.get(answerId);
  if (target === undefined) throw new Error(`No player with id ${answerId}`);
  const made = rankAll(players(), target);
  rankings.set(answerId, made);
  return made;
}

export interface Pickable { id: string; name: string; rank: number; zone: Zone; typed: string }

/** The fewest letters somebody would type to get this player as the first suggestion: a surname where that is enough, else the full name. */
export function typedFor(item: SearchItem): string {
  const words = item.n.split(" ");
  const surname = words.slice(1).join(" ") || item.n;
  for (const text of [surname, item.n]) {
    for (let letters = Math.min(4, text.length); letters <= text.length; letters++) {
      const typed = text.slice(0, letters).trimEnd();
      if (typed.length >= 3 && searchPlayersWithMeta(searchList(), typed, 5).items[0]?.id === item.id) return typed;
    }
  }
  return item.n;
}

const itemsById = (): Map<string, SearchItem> => (byId ??= new Map(searchList().map((item) => [item.id, item])));
let byId: Map<string, SearchItem> | null = null;

function itemAt(answerId: string, rank: number): SearchItem | null {
  const at = rankingFor(answerId).order[rank - 1];
  const player = at === undefined ? undefined : players().players[at];
  return (player && itemsById().get(player.id)) ?? null;
}
const pickable = (item: SearchItem, rank: number): Pickable => ({ id: item.id, name: item.n, rank, zone: zoneFor(rank), typed: typedFor(item) });

/** The player who would land on exactly this rank, or on the nearest free one behind it. */
export function atRank(answerId: string, rank: number, taken: ReadonlySet<string> = new Set()): Pickable {
  for (let step = 0; step < 60; step++) {
    const item = itemAt(answerId, rank + step);
    if (item && !taken.has(item.id)) return pickable(item, rank + step);
  }
  throw new Error(`Nobody left near rank ${rank}`);
}

const BANDS: Record<Exclude<Zone, "target">, readonly [number, number]> = { rim: [2, 5], paint: [6, 15], midrange: [16, 40], three: [41, 120], deep: [121, 400], far: [401, 1500] };

/** Somebody a person might really name, from this zone. The same chain and count always give the same player. */
export function inZone(answerId: string, zone: Exclude<Zone, "target">, taken: ReadonlySet<string>, nth = 0): Pickable {
  const [from, to] = BANDS[zone];
  const free: { item: SearchItem; rank: number }[] = [];
  for (let rank = from; rank <= to; rank++) { const item = itemAt(answerId, rank); if (item && !taken.has(item.id)) free.push({ item, rank }); }
  free.sort((one, two) => two.item.w - one.item.w || one.rank - two.rank);
  const pick = free[nth % Math.max(1, Math.min(free.length, 12))];
  if (!pick) throw new Error(`Nobody left in ${zone}`);
  return pickable(pick.item, pick.rank);
}

/** Does the slow sums before a take, so that this process never stalls while the camera runs. */
export function warmUp(answers: readonly { id: string }[]): void {
  for (const { id } of answers) for (const zone of Object.keys(BANDS) as (keyof typeof BANDS)[]) inZone(id, zone, new Set([id]));
}

export function byName(answerId: string, name: string): Pickable {
  const wanted = name.trim().toLowerCase();
  const item = searchList().find((other) => other.n.toLowerCase() === wanted) ?? searchPlayersWithMeta(searchList(), name, 1).items[0];
  const at = item ? players().indexById.get(item.id) : undefined;
  if (!item || at === undefined) throw new Error(`No player called "${name}"`);
  const rank = rankingFor(answerId).rankOf.get(at) ?? 0;
  return { id: item.id, name: item.n, rank, zone: zoneFor(rank), typed: typedFor(item) };
}
