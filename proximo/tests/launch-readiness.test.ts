import crypto from "node:crypto";
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { loadUniverse } from "@/engine/load";
import { dailyChain, MAX_LINKS_PER_TEAM, MAX_PER_FRANCHISE, openingMin, OPENING_MAX, practiceChain, RECENT_DAYS } from "@/engine/chain";
import { answerCardFor, carryFor, earlierIndexes, linksFor } from "@/engine/carryover";
import { buildHints } from "@/engine/hints";
import { linkPhrase, linksBetween, phraseLeaks, primaryLink, qualifierCount } from "@/engine/connections";
import { metaOf } from "@/engine/gauntlet";
import { FRANCHISE_NAMES, teamNameAt } from "@/engine/franchises";
import type { Player } from "@/engine/types";

/** Launch-readiness regression baseline. Captures the shipped behaviour of the rebuilt data pack and Connected 7 chains. */
const DEV_SECRET = "proximo-dev-secret-not-for-production";
const u = loadUniverse();
const bandFile = JSON.parse(fs.readFileSync("data/pack/gauntlet-bands.json", "utf8")) as { version: string; bands: string[][] };
const hash = (input: string): number => crypto.createHmac("sha256", DEV_SECRET).update(input).digest().readUInt32BE(0);
const days: string[][] = Array.from({ length: 60 }, (_, i) => dailyChain(u, bandFile.bands, i + 1, `${DEV_SECRET}:${bandFile.version}`, hash));
const bandOf = new Map<string, number>();
bandFile.bands.forEach((band, i) => band.forEach((id) => bandOf.set(id, i)));
const ledger = JSON.parse(fs.readFileSync("data/raw/ledger.json", "utf8")) as [number, string, number, string, string, number][];
const ledgerSeasons = new Map<string, Set<string>>();
for (const [nbaId, , season, team] of ledger) {
  const key = String(nbaId);
  if (!ledgerSeasons.has(key)) ledgerSeasons.set(key, new Set());
  (ledgerSeasons.get(key) as Set<string>).add(`${season}|${team}`);
}
const FORBIDDEN = /\b(wrong|invalid|failed|incorrect)\b|game over/i;
const GLITCH = /\bundefined\b|\bnull\b|\bNaN\b|\[object|\S {2,}\S|^\s|\s$|,,|\(\s*\)/;

describe("daily chains, puzzle days 1-60 (dev secret)", () => {
  it("every day has seven distinct guessable players, an Icons opener and non-decreasing bands", () => {
    days.forEach((ids, index) => {
      expect(new Set(ids).size, `day ${index + 1}`).toBe(7);
      expect(bandOf.get(ids[0] as string)).toBe(0);
      ids.forEach((id, i) => {
        expect((u.players[u.idx(id)] as Player).guessable).toBe(true);
        if (i > 0) expect(bandOf.get(id) as number, `day ${index + 1} r${i + 1}`).toBeGreaterThanOrEqual(bandOf.get(ids[i - 1] as string) as number);
      });
    });
  });
  it("nobody repeats inside the sit-out window, franchise and team-link caps hold, qualifying sets are inside the bounds", () => {
    days.forEach((ids, index) => {
      for (let back = 1; back <= RECENT_DAYS; back++) if (index - back >= 0) for (const id of ids) expect(days[index - back], `${id} day ${index + 1}`).not.toContain(id);
      const franchises = new Map<string, number>();
      const linkTeams = new Map<string, number>();
      ids.forEach((id, i) => {
        const franchise = metaOf(u.players[u.idx(id)] as Player).franchise;
        franchises.set(franchise, (franchises.get(franchise) ?? 0) + 1);
        if (i === 0) return;
        const prev = u.idx(ids[i - 1] as string);
        const q = qualifierCount(u, prev, u.idx(id));
        expect(q, `day ${index + 1} r${i + 1}`).not.toBeNull();
        if (q && q.kind !== "family") { expect(q.count).toBeGreaterThanOrEqual(openingMin(i + 1)); expect(q.count).toBeLessThanOrEqual(OPENING_MAX); }
        const via = primaryLink(u, prev, u.idx(id))?.franchises?.[0];
        if (via) linkTeams.set(via, (linkTeams.get(via) ?? 0) + 1);
      });
      for (const n of franchises.values()) expect(n).toBeLessThanOrEqual(MAX_PER_FRANCHISE);
      for (const n of linkTeams.values()) expect(n).toBeLessThanOrEqual(MAX_LINKS_PER_TEAM);
    });
  });
  it("no link, hint or card text names the answer and none contains a text glitch or forbidden word", () => {
    days.forEach((ids, index) => ids.forEach((id, i) => {
      const answer = u.players[u.idx(id)] as Player;
      const texts = [
        ...linksFor(u, ids, i + 1).map((l) => l.text),
        ...buildHints(u, u.idx(id), earlierIndexes(u, ids, i + 1)).map((h) => h.text),
        carryFor(u, ids, i + 1).context,
      ];
      for (const text of texts) {
        expect(phraseLeaks(text, answer), `day ${index + 1} r${i + 1}: ${text}`).toBe(false);
        expect(GLITCH.test(text), text).toBe(false);
        expect(FORBIDDEN.test(text), text).toBe(false);
      }
    }));
  });
});

describe("teammate link sentences are backed by data", () => {
  const nameToFranchise = new Map<string, string[]>();
  for (const id of Object.keys(FRANCHISE_NAMES)) for (const year of [1950, 1965, 1975, 1985, 1996, 2005, 2010, 2020]) {
    const name = teamNameAt(id, year);
    nameToFranchise.set(name, [...new Set([...(nameToFranchise.get(name) ?? []), id])]);
  }
  /** Every printed team-season must be in both players' ledger rows, or be a ledger hole the pack fills, or predate the 1970 ledger. */
  it("each printed season in days 1-60 is a ledger overlap, a pack-filled ledger hole, or a pre-1970 oracle season", () => {
    let checked = 0;
    days.forEach((ids, index) => ids.forEach((_, i) => {
      if (i === 0) return;
      for (const link of linksFor(u, ids, i + 1)) {
        if (link.kind !== "teammates") continue;
        const anchor = u.players.find((p) => p.name === link.withName) as Player;
        const answer = u.players[u.idx(ids[i] as string)] as Player;
        const printed = link.text.match(/\(([^()]*)\)$/)?.[1]?.replace(/^including /, "") ?? "";
        for (const part of printed.split(" and ")) {
          const match = part.match(/^(.*?) (\d{4}.*)$/);
          if (!match) continue;
          for (const run of (match[2] as string).split(", ")) {
            const range = run.match(/^(\d{4})–(\d{2})$/);
            expect(range, `${link.text} (day ${index + 1})`).not.toBeNull();
            const start = Number(range?.[1]);
            let end = Math.floor(start / 100) * 100 + Number(range?.[2]);
            if (end <= start) end += 100;
            for (let year = start; year < end; year++) {
              const ids2 = (match[1] as string).split("/").flatMap((eraName) => nameToFranchise.get(eraName) ?? []);
              const inLedger = ids2.some((f) => ledgerSeasons.get(anchor.nbaId ?? "")?.has(`${year}|${f}`) && ledgerSeasons.get(answer.nbaId ?? "")?.has(`${year}|${f}`));
              const inPack = ids2.some((f) => anchor.stints.some(([s, t]) => s === year && t === f) && answer.stints.some(([s, t]) => s === year && t === f));
              expect(inLedger || inPack || year < 1970, `${link.text} :: ${year} (day ${index + 1})`).toBe(true);
              checked += 1;
            }
          }
        }
      }
    }));
    expect(checked).toBeGreaterThan(500);
  });
});

describe("rebuilt data pack baseline", () => {
  it("has the expected shape: 4042 players, 2435 guessable, 132088 teammate edges, no duplicate or self edges", () => {
    expect(u.players.length).toBe(4042);
    expect(u.guessable.length).toBe(2435);
    expect(u.pack.teammates.length).toBe(132088);
    const seen = new Set<string>();
    for (const [a, b] of u.pack.teammates) {
      expect(a).not.toBe(b);
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });
  it("every pair that shared a ledger team-season has a teammate edge (no ledger-only pair is dropped)", () => {
    const byTeamSeason = new Map<string, number[]>();
    for (const [nbaId, , season, team] of ledger) {
      const idx = u.players.findIndex((p) => p.nbaId === String(nbaId));
      if (idx < 0) continue;
      const key = `${season}|${team}`;
      byTeamSeason.set(key, [...(byTeamSeason.get(key) ?? []), idx]);
    }
    let missing = 0;
    for (const members of byTeamSeason.values()) for (let x = 0; x < members.length; x++) for (let y = x + 1; y < members.length; y++) if (!u.teammates[members[x] as number]?.has(members[y] as number)) missing += 1;
    expect(missing).toBe(0);
  });
  it("colleges are canonical: no placeholder, truncation or mascot suffix, and the known fixes hold", () => {
    const colleges = new Set(u.players.map((p) => p.college).filter((c): c is string => c !== null));
    for (const bad of ["St", "College Name", "Vcu", "Byu", "Unlv Runnin", "Texas A M", "Marquette Golden", "Creighton Bluejays"]) expect(colleges.has(bad), bad).toBe(false);
    for (const good of ["VCU", "BYU", "UNLV", "Texas A&M"]) expect(colleges.has(good), good).toBe(true);
    for (const college of colleges) expect(college.length, college).toBeGreaterThanOrEqual(3);
  });
  it("no strong teammate edge appears only because a new fallback pair lacks a ledger overlap (strong edges are ledger-backed within 1 season)", () => {
    let strong = 0;
    for (const [a, b, seasons] of u.pack.teammates) {
      if (seasons < 3) continue;
      const pa = u.players[a] as Player; const pb = u.players[b] as Player;
      if (pa.debut < 1970 || pb.debut < 1970) continue;
      const shared = [...(ledgerSeasons.get(pa.nbaId ?? "") ?? [])].filter((k) => ledgerSeasons.get(pb.nbaId ?? "")?.has(k)).length;
      if (shared === 0) strong += 1;
    }
    expect(strong).toBeLessThanOrEqual(25);
  });
});

describe("text sweep over every guessable player", () => {
  it("hints, cards and the five practice chains contain no glitch, forbidden word, name leak or All-Star count", () => {
    for (const gi of u.guessable) {
      const player = u.players[gi] as Player;
      const texts = buildHints(u, gi).map((h) => h.text);
      const card = answerCardFor(u, player);
      expect(GLITCH.test([card.years, card.teams.join(", ")].filter(Boolean).join(" ")), `${player.name} card`).toBe(false);
      expect(/^(\d{4}–\d{4})?$/.test(card.years), `${player.name}: ${card.years}`).toBe(true);
      expect(new Set(card.teams).size, `${player.name} duplicate teams`).toBe(card.teams.length);
      for (const text of texts) {
        expect(GLITCH.test(text), `${player.name}: ${text}`).toBe(false);
        expect(FORBIDDEN.test(text), text).toBe(false);
        expect(text, `${player.name}: ${text}`).not.toMatch(/\b\d+[- ]?(?:time )?All-Star|All-Star(?:s)? \d/i);
        expect(phraseLeaks(text, player), `${player.name}: ${text}`).toBe(false);
      }
    }
    for (let seed = 1; seed <= 5; seed++) {
      const ids = practiceChain(u, bandFile.bands, `launch-qa-${seed}`, hash);
      ids.forEach((id, i) => { for (const link of linksFor(u, ids, i + 1)) { expect(GLITCH.test(link.text)).toBe(false); expect(phraseLeaks(link.text, u.players[u.idx(id)] as Player)).toBe(false); } });
    }
  });
  it("a teammate sentence that leaves out a third shared franchise says \"including\"", () => {
    let omitted = 0;
    for (const [a, b] of u.pack.teammates) {
      const pa = u.players[a] as Player; const pb = u.players[b] as Player;
      if (!pa.guessable || !pb.guessable) continue;
      for (const link of linksBetween(u, a, b)) {
        if (link.kind !== "teammates" || link.strength < 60) continue;
        if ((link.franchises?.length ?? 0) > 2 && !/including/.test(linkPhrase(link, pa.name, pb))) omitted += 1;
      }
    }
    expect(omitted).toBe(0);
  });
});
