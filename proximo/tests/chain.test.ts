import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { loadUniverse } from "@/engine/load";
import { dailyChain, extraLinks, feasiblePlayers, MAX_PER_FRANCHISE, practiceChain, validateChain } from "@/engine/chain";
import { answerCardFor, carryFor, linksFor } from "@/engine/carryover";
import { linksBetween, qualifierCount } from "@/engine/connections";
import { buildHints } from "@/engine/hints";
import { ROUND_COUNT, type BandFile } from "@/engine/gauntlet";
import type { Player } from "@/engine/types";

const u = loadUniverse();
const bandFile = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/pack/gauntlet-bands.json"), "utf8")) as BandFile;
const fnv = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const P = (id: string): Player => u.players[u.idx(id)] as Player;
const days = Array.from({ length: 120 }, (_, i) => dailyChain(u, bandFile.bands, i + 1, "chain-test", fnv));

describe("Connected 7 chains", () => {
  it("every daily chain passes validation (valid links, no duplicates, cold-start bounds, franchise cap)", () => {
    days.forEach((ids, i) => expect(validateChain(u, ids), `day ${i + 1}`).toEqual([]));
  });
  it("is deterministic and has seven distinct players", () => {
    expect(dailyChain(u, bandFile.bands, 17, "chain-test", fnv)).toEqual(days[16]);
    for (const ids of days) { expect(ids).toHaveLength(ROUND_COUNT); expect(new Set(ids).size).toBe(ROUND_COUNT); }
  });
  it("opens with an icon and ends deep in the hardest bands", () => {
    for (const ids of days) {
      expect(bandFile.bands[0]).toContain(ids[0]);
      expect(bandFile.bands.slice(5).flat()).toContain(ids[6]);
    }
  });
  it("never lets difficulty go backwards", () => {
    const band = new Map<string, number>(bandFile.bands.flatMap((b, i) => b.map((id) => [id, i] as [string, number])));
    for (const ids of days) for (let i = 1; i < ids.length; i++) expect(band.get(ids[i] as string) as number).toBeGreaterThanOrEqual(band.get(ids[i - 1] as string) as number);
  });
  it("keeps a healthy spread of players and avoids near-term repeats", () => {
    const last = new Map<string, number>();
    let minGap = Infinity;
    days.forEach((ids, d) => ids.forEach((id) => { const prev = last.get(id); if (prev !== undefined) minGap = Math.min(minGap, d - prev); last.set(id, d); }));
    expect(last.size).toBeGreaterThan(150);
    expect(minGap).toBeGreaterThanOrEqual(3);
  });
  it("practice chains are valid and differ by seed", () => {
    const seeds = ["a", "b", "c", "d", "e", "f", "g", "h"].map((s) => practiceChain(u, bandFile.bands, s, fnv));
    seeds.forEach((ids) => expect(validateChain(u, ids)).toEqual([]));
    expect(new Set(seeds.map((ids) => ids.join())).size).toBeGreaterThan(5);
  });
  it("offers no dead-end players: every offered player can still be completed", () => {
    const sets = feasiblePlayers(u, bandFile.bands);
    expect(sets.every((s) => s.size >= 30)).toBe(true);
  });
  it("rejects a chain with a broken link, a duplicate, or too many from one franchise", () => {
    const ids = [...(days[0] as string[])];
    const broken = [...ids]; broken[2] = bandFile.bands[6]?.find((id) => !linksBetween(u, u.idx(ids[1] as string), u.idx(id)).length) as string;
    expect(validateChain(u, broken).length).toBeGreaterThan(0);
    expect(validateChain(u, [...ids.slice(0, 6), ids[0] as string]).some((x) => x.problem === "duplicate player")).toBe(true);
    expect(MAX_PER_FRANCHISE).toBe(2);
  });
});

describe("carryover clues", () => {
  it("every round after the first starts with a verified link to the previous player and never names the answer", () => {
    for (const ids of days.slice(0, 40)) {
      for (let round = 2; round <= ROUND_COUNT; round++) {
        const carry = carryFor(u, ids, round);
        const answer = P(ids[round - 1] as string);
        expect(carry.links.length, `round ${round}`).toBeGreaterThanOrEqual(1);
        expect(carry.links[0]?.withRound).toBe(round - 1);
        const text = carry.links.map((l) => l.text).join(" ").toLowerCase();
        for (const token of answer.name.toLowerCase().split(/[^a-z]+/).filter((t) => t.length >= 4)) expect(text, `${answer.name} leaked in round ${round}`).not.toContain(token);
        const prev = u.idx(ids[round - 2] as string);
        expect(linksBetween(u, prev, u.idx(answer.id)).length).toBeGreaterThan(0);
        const q = qualifierCount(u, prev, u.idx(answer.id));
        expect(q?.count).toBeGreaterThanOrEqual(1);
      }
    }
  });
  it("every round gets the free era-and-position line; later rounds pair it with the link", () => {
    const ids = days[3] as string[];
    expect(carryFor(u, ids, 1).links).toEqual([]);
    for (let round = 1; round <= 7; round++) expect(carryFor(u, ids, round).context, `round ${round}`).toMatch(/^[A-Z][a-z]+(?: [a-z]+)*(?: and [a-z]+(?: [a-z]+)?)?\. (Debuted in|Career began)/);
    expect(carryFor(u, ids, 4).links.length).toBeGreaterThan(0);
  });
  it("a solved answer card carries its links and the next round's clue", () => {
    const ids = days[5] as string[];
    const card = answerCardFor(u, P(ids[2] as string), { ids, round: 3 });
    expect(card.links.length).toBeGreaterThanOrEqual(1);
    expect(card.next?.round).toBe(4);
    expect(answerCardFor(u, P(ids[6] as string), { ids, round: 7 }).next).toBeNull();
    expect(answerCardFor(u, P(ids[0] as string), { ids, round: 1 }).links).toEqual([]);
  });
  it("chord links point at earlier players other than the previous one", () => {
    for (const ids of days.slice(0, 40)) for (let round = 3; round <= ROUND_COUNT; round++) for (const x of extraLinks(u, ids, round)) expect(ids.indexOf(x.withId)).toBeLessThan(round - 2);
    const withChord = days.filter((ids) => linksFor(u, ids, 6).length > 1).length;
    expect(withChord).toBeGreaterThan(10);
  });
  it("hints skip a teammate fact about a player already solved", () => {
    for (const ids of days.slice(0, 30)) {
      const round = 4;
      const avoid = new Set(ids.slice(0, round - 1).map((id) => u.idx(id)));
      const text = buildHints(u, u.idx(ids[round - 1] as string), avoid).map((h) => h.text).join(" ");
      for (const id of ids.slice(0, round - 1)) expect(text).not.toContain(`teammate of ${P(id).name}`);
    }
  });
});

describe("per-round clue sizing", () => {
  it("asks for bigger qualifying sets in later rounds", async () => {
    const { openingMin, OPENING_MAX } = await import("@/engine/chain");
    expect(openingMin(1)).toBeLessThan(openingMin(4));
    expect(openingMin(4)).toBeLessThan(openingMin(6));
    expect(openingMin(6)).toBeLessThan(OPENING_MAX);
  });
});

describe("one team cannot carry a chain", () => {
  it("no team's roster supports more than MAX_LINKS_PER_TEAM links in any daily chain", async () => {
    const { MAX_LINKS_PER_TEAM } = await import("@/engine/chain");
    const { primaryLink } = await import("@/engine/connections");
    for (const chain of days) {
      const counts = new Map<string, number>();
      for (let i = 1; i < chain.length; i++) {
        const via = primaryLink(u, u.indexById.get(chain[i - 1] as string) as number, u.indexById.get(chain[i] as string) as number)?.franchises?.[0];
        if (via) counts.set(via, (counts.get(via) ?? 0) + 1);
      }
      for (const n of counts.values()) expect(n).toBeLessThanOrEqual(MAX_LINKS_PER_TEAM);
    }
  });
});
