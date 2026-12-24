import type { SearchItem } from "@/lib/shared/search";
import { rankDistance, type GuessView, type PickView, type Zone } from "@/collage/contract";
import { TUNING } from "@/collage/cast/tuning";
import { createRandom } from "@/collage/engine/random";

/** Players of every size and period, for looking at bodies next to each other. */
export const FAMILIAR = [
  "muggsy-bogues", "allen-iverson", "michael-jordan", "kevin-durant", "shaquille-oneal", "yao-ming", "manute-bol", "stephen-curry", "larry-bird", "magic-johnson",
  "dennis-rodman", "hakeem-olajuwon", "lebron-james", "nikola-jokic", "kobe-bryant", "charles-barkley", "wilt-chamberlain", "bill-russell", "tim-duncan", "reggie-miller",
] as const;

let list: Promise<SearchItem[]> | null = null;
export const everybody = (): Promise<SearchItem[]> => (list ??= fetch("/data/search-index.json").then((reply) => reply.json()).then((file: { items: SearchItem[] }) => file.items));

export async function picks(ids: readonly string[]): Promise<PickView[]> {
  const items = new Map((await everybody()).map((item) => [item.id, item]));
  return ids.flatMap((id) => { const item = items.get(id); return item ? [{ id, name: item.n, team: item.t, group: item.g as PickView["group"] }] : []; });
}

/** `?tune=bodyDots:0.016,throat:0.01` changes matters of taste for one look, to compare. */
export function tune(query: URLSearchParams): void {
  const dials = TUNING as unknown as Record<string, number>;
  for (const [name, value] of (query.get("tune") ?? "").split(",").map((pair) => pair.split(":"))) if (name && name in dials) dials[name] = Number(value);
}

const RANGE: readonly (readonly [Zone, number, number])[] = [["rim", 2, 5], ["paint", 6, 15], ["midrange", 16, 40], ["three", 41, 120], ["deep", 121, 400], ["far", 401, 2435]];
export const zoneOf = (rank: number): Zone => RANGE.find(([, low, high]) => rank >= low && rank <= high)?.[0] ?? "far";
export const labDistance = (rank: number): number => rankDistance(rank, zoneOf(rank));

/** Guesses the way people play: many far away, a few good ones. Always the same for the same seed. */
export async function guesses(count: number, seed = 7): Promise<GuessView[]> {
  const random = createRandom(seed);
  const known = (await everybody()).filter((item) => item.w > 55);
  const used = new Set<number>();
  const chosen = new Set<string>();
  let best = Infinity;
  return Array.from({ length: count }, (_, i) => {
    let rank = 0;
    do rank = Math.max(2, Math.round(Math.exp(Math.log(2) + random() ** 0.62 * Math.log(1200)))); while (used.has(rank));
    used.add(rank);
    let item = known[0] as SearchItem;
    do item = known[Math.floor(random() * known.length)] as SearchItem; while (chosen.has(item.id));
    chosen.add(item.id);
    const closest = rank < best;
    best = Math.min(best, rank);
    return { id: item.id, name: item.n, team: item.t, group: item.g as PickView["group"], rank, zone: zoneOf(rank), order: i + 1, best: closest, fits: 0 };
  });
}
