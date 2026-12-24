import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadUniverse } from "@/engine/load";
import { rankAll, zoneFor, type Ranking, type Zone } from "@/engine/ranking";
import { signRef } from "@/engine/schedule";
import type { Universe } from "@/engine/similarity";
import { searchPlayersWithMeta, type SearchItem } from "@/lib/shared/search";
import type { AnswerCard, GauntletInfo, GauntletRef, RevealResult } from "@/lib/shared/types";
import { costumeOf } from "../../set";
import { APP, CAPTURES } from "./stamp";

/**
 * Knows the answers so that a take can solve on purpose. Lives in the test process only: nothing here is ever sent to the page.
 */

/** The secret `next dev` falls back to, public in lib/server/gauntlet.ts. The bench's own builds are started with it too. */
export const DEV_SECRET = "proximo-dev-secret-not-for-production";

export interface Dealt { info: GauntletInfo; answers: AnswerCard[]; seed: string | null }

/** Asks the server from this process. Without a body it is a plain question. */
export async function ask<T>(base: string, url: string, body: unknown, address = "203.0.113.200", tries = 4): Promise<T> {
  const sent = { headers: { "content-type": "application/json", "x-forwarded-for": address }, ...(body === undefined ? {} : { method: "POST", body: JSON.stringify(body) }) };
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
 * The example set (collage/docs/EXAMPLE_SET.md): the page then offers 36 names and the server deals three fixed chains. A server says so by
 * dealing only people who have a costume. Chain 1 is also today's chain, 2 and 3 follow in the order of their first name.
 */
const SET_CHAINS = 3;
const deals = new Map<string, Dealt[]>();
let onlySet = false;
export const playsSet = (): boolean => onlySet;

const setChainFor = (seed: string): number => {
  const [name = "", step = "0"] = seed.split("+");
  return ((Number(/^chain-(\d)$/.exec(name)?.[1] ?? 1) - 1 + Number(step)) % SET_CHAINS) + 1;
};
const signed = (seed: string): GauntletRef => ({ mode: "practice", token: signRef({ s: seed, p: 2 }, process.env.PROXIMO_SECRET ?? DEV_SECRET) });
const fresh = (base: string): Promise<GauntletInfo> => ask<GauntletInfo>(base, "/api/gauntlet/practice", {}, oneOff());

export const todayOf = (base: string): Promise<GauntletInfo> => ask<GauntletInfo>(base, "/api/gauntlet", undefined, oneOff());

/** All three chains of the example set as this server deals them, or null when it plays the full game. */
async function setChains(base: string): Promise<Dealt[] | null> {
  const known = deals.get(base);
  if (known) return known;
  const found = new Map<string, Dealt>();
  for (let turn = 0; turn < 24 && found.size < SET_CHAINS; turn++) {
    const info = await fresh(base);
    const answers = await answersOf(base, info.ref);
    if (!answers.every(({ id }) => costumeOf(id) !== null)) return null;
    found.set(answers.map(({ id }) => id).join(), { info, answers, seed: null });
  }
  const today = await todayOf(base);
  const daily = (await answersOf(base, today.ref)).map(({ id }) => id).join();
  const rest = [...found.keys()].filter((key) => key !== daily).sort();
  const all = [daily, ...rest].map((key) => found.get(key)).filter((dealt): dealt is Dealt => dealt !== undefined);
  if (all.length < SET_CHAINS) throw new Error(`${base} deals ${found.size} different chains, three were expected`);
  deals.set(base, all);
  return all;
}

/**
 * The same seed always deals the same seven players, so takes of two builds can be laid side by side. A server with a secret of its own (the
 * production preview) does not accept a chain signed here, so there the first chain it deals for a seed is remembered for as long as it is valid.
 * With the example set on, every seed is chain 1 unless it is called `chain-2` or `chain-3`, and a second chain in the same take is the next one.
 */
export async function dealSeeded(base: string, seed: string): Promise<Dealt> {
  const set = await setChains(base);
  onlySet = set !== null;
  if (set) return { ...(set[setChainFor(seed) - 1] as Dealt), seed };
  const known = await answersOf(base, signed(seed)).catch((problem: unknown) => { if (String(problem).includes("bad-token")) return null; throw problem; });
  if (known) return { info: { ...(await fresh(base)), ref: signed(seed) }, answers: known, seed };
  const file = path.join(CHAINS, `${new URL(base).port}-${seed.replace(/[^a-z0-9+-]/gi, "_")}.json`);
  if (existsSync(file)) {
    const kept = JSON.parse(readFileSync(file, "utf8")) as Dealt;
    const still = await answersOf(base, kept.info.ref).catch(() => null);
    if (still) return { ...kept, answers: still };
  }
  const info = await fresh(base);
  const dealt: Dealt = { info, answers: await answersOf(base, info.ref), seed };
  mkdirSync(CHAINS, { recursive: true });
  writeFileSync(file, JSON.stringify(dealt));
  return dealt;
}

let universe: Universe | null = null;
let index: SearchItem[] | null = null;
const rankings = new Map<string, Ranking>();

export const players = (): Universe => (universe ??= loadUniverse(APP));
const everybody = (): SearchItem[] => (index ??= (JSON.parse(readFileSync(path.join(APP, "public/data/search-index.json"), "utf8")) as { items: SearchItem[] }).items);
/** The names the page offers. */
export const searchList = (): SearchItem[] => (onlySet ? everybody().filter(({ id }) => costumeOf(id) !== null) : everybody());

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

const pickable = (item: SearchItem, rank: number): Pickable => ({ id: item.id, name: item.n, rank, zone: zoneFor(rank), typed: typedFor(item) });
const rankIn = (answerId: string, id: string): number => rankingFor(answerId).rankOf.get(players().indexById.get(id) ?? -1) ?? 0;

/** How far two ranks are apart to a player: 3 and 6 are as different as 300 and 600. */
const apart = (one: number, two: number): number => Math.abs(Math.log(one / two));

/** Everybody who could still be guessed, with the rank they would get. */
function free(answerId: string, taken: ReadonlySet<string>): { item: SearchItem; rank: number }[] {
  return searchList().filter(({ id }) => id !== answerId && !taken.has(id)).map((item) => ({ item, rank: rankIn(answerId, item.id) })).filter(({ rank }) => rank > 1);
}

/** The player who would land on exactly this rank, or the one nearest to it who can be picked. */
export function atRank(answerId: string, rank: number, taken: ReadonlySet<string> = new Set()): Pickable {
  const best = free(answerId, taken).reduce<{ item: SearchItem; rank: number } | null>((nearest, one) => (!nearest || apart(one.rank, rank) < apart(nearest.rank, rank) ? one : nearest), null);
  if (!best) throw new Error(`Nobody left near rank ${rank}`);
  return pickable(best.item, best.rank);
}

const BANDS: Record<Exclude<Zone, "target">, readonly [number, number]> = { rim: [2, 5], paint: [6, 15], midrange: [16, 40], three: [41, 120], deep: [121, 400], far: [401, 1500] };

/**
 * Somebody a person might really name, from this zone. The same chain and count always give the same player. Among 36 names a zone can be
 * empty, then it is whoever comes nearest to it.
 */
export function inZone(answerId: string, zone: Exclude<Zone, "target">, taken: ReadonlySet<string>, nth = 0): Pickable {
  const [from, to] = BANDS[zone];
  const left = free(answerId, taken);
  const inside = left.filter(({ rank }) => rank >= from && rank <= to).sort((one, two) => two.item.w - one.item.w || one.rank - two.rank);
  const pick = inside[nth % Math.max(1, Math.min(inside.length, 12))];
  if (pick) return pickable(pick.item, pick.rank);
  return atRank(answerId, Math.sqrt(from * to), taken);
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
  const rank = rankIn(answerId, item.id);
  return { id: item.id, name: item.n, rank, zone: zoneFor(rank), typed: typedFor(item) };
}
