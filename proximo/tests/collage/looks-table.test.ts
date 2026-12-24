import { existsSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { afterEach, expect, it, vi } from "vitest";
import { cutFor, readLooks, sources, styles } from "../../collage/looks";
import { untangle } from "../../collage/tools/looks/families";
import { build, roster } from "../../collage/tools/looks/table";
import { indexFacts, leftShots, readFacts, selected } from "../../collage/tools/looks/wikidata";

const players = roster();
const json = readFileSync("public/collage/looks.json", "utf8");
const rows: [string, number, number, number, number, number, 1?][] = JSON.parse(json);
const looks = readLooks(rows);
const unknown = { id: "future", name: "", group: "G", team: "" } as const;
const cache = "../../art-src/looks/facts.json";

it("covers exactly the public roster in id order, in under 60 KB", () => {
  expect(players).toHaveLength(2435);
  expect(rows.map(row => row[0])).toEqual(players.map(p => p.id));
  expect(gzipSync(json).length).toBeLessThan(60_000);
  const left = leftShots(players);
  expect(left.size).toBe(70);
  const counts = { profile: 0, open: 0, typical: 0 };
  for (const p of players) {
    const look = looks.of({ ...p, team: "" });
    expect(look.id).toBe(p.id);
    expect(look.height).toBeGreaterThanOrEqual(160);
    expect(look.height).toBeLessThanOrEqual(235);
    expect(look.weight).toBeGreaterThanOrEqual(60);
    expect(look.weight).toBeLessThanOrEqual(160);
    expect(look.hand).toBe(left.has(p.id) ? "L" : "R");
    expect(look.cut).toBe(cutFor(p.year));
    expect(styles).toContain(look.style);
    expect(sources).toContain(look.source);
    expect(Array.isArray(look.gear)).toBe(true);
    expect(look.gear.includes("longSocks")).toBe(p.year >= 1970 && p.year <= 1979);
    if (p.year < 2013) expect(look.gear).not.toContain("legSleeves");
    counts[look.source]++;
    if (!p.body) continue;
    expect(look.source).toBe("profile");
    expect(look.height).toBe(p.body.h * 2.54);
    expect(look.weight).toBe(p.body.w * 0.45359237);
  }
  expect(counts).toEqual({ profile: 480, open: 1671, typical: 284 });
});

it("gives fathers and sons their own bodies", () => {
  const of = (id: string): ReturnType<typeof looks.of> => looks.of({ ...unknown, id });
  const inches = (id: string): number => Math.round(of(id).height / 2.54);
  expect([inches("larry-nance"), inches("larry-nance-jr")]).toEqual([82, 78]);
  expect([inches("tim-hardaway"), inches("tim-hardaway-jr")]).toEqual([72, 77]);
  expect(of("tim-hardaway").source).toBe("profile");
  expect(of("tim-hardaway-jr").source).toBe("open");
  const source = "Al Old|a|80|200|\nBo Old|b|75|180|";
  const same = { h: 70, w: 170 };
  const family = [{ name: "Al Old", body: same }, { name: "Al Old Jr.", body: same }, { name: "Bo Old", body: same }, { name: "Bo Old II", body: { h: 71, w: 171 } }, { name: "Cy New" }, { name: "Cy New III" }];
  expect(untangle(family, source).map((player) => player.body)).toEqual([{ h: 80, w: 200 }, undefined, same, { h: 71, w: 171 }, undefined, undefined]);
});

it("uses the jersey stint and inclusive cut boundaries", () => {
  expect([1965, 1966, 1989, 1990, 1999, 2000, 2012, 2013].map(cutFor))
    .toEqual(["belted", "short", "short", "loose", "loose", "baggy", "baggy", "slim"]);
  expect(players.find(p => p.id === "michael-jordan")?.year).toBe(2001);
  expect(players.find(p => p.id === "andre-drummond")?.year).toBe(2025);
});

it("keeps shooting hand distinct from writing hand and handles extremes", () => {
  const of = (id: string): ReturnType<typeof looks.of> => looks.of({ ...unknown, id });
  expect(of("lebron-james").hand).toBe("R");
  expect(of("james-harden").hand).toBe("L");
  expect(of("bill-russell")).toMatchObject({ hand: "L", cut: "belted", style: "tower" });
  expect(of("stephen-curry").style).toBe("shooter");
  expect(of("michael-jordan").style).toBe("flyer");
  expect(of("victor-wembanyama")).toMatchObject({ height: 224, weight: 108, source: "open" });
  expect(of("juan-toscano-anderson")).toMatchObject({ height: 198, source: "typical" });
  expect(of("muggsy-bogues").height).toBeLessThan(of("manute-bol").height);
  expect(of("shaquille-o-neal").weight).toBeGreaterThan(of("yao-ming").weight);
});

it("builds identically twice with no network, including estimates", () => {
  const left = leftShots(players);
  const inputs = new Map([["victor-wembanyama", { height: 224, weight: 108 }]]);
  expect(build(players, inputs, left)).toBe(build(roster(), inputs, left));
});

it.runIf(existsSync(cache))("replays the external snapshot byte for byte, regardless of statement order", () => {
  const facts = readFacts(players, cache);
  const left = leftShots(players);
  expect(build(players, selected(facts), left)).toBe(json);
  const data = JSON.parse(readFileSync(cache, "utf8"));
  expect(build(players, selected(indexFacts(players, data.results.bindings.reverse())), left)).toBe(json);
});

it("joins only by NBA id, normalizes units and refuses ambiguous ids", () => {
  const player = players.find(p => p.id === "victor-wembanyama")!;
  const statement = {
    id: { value: player.nbaId! }, p: { value: "Q123" },
    h: { value: "84" }, u: { value: "Q218593" }, w: { value: "240" }, v: { value: "Q100995" },
  };
  const metric = { ...statement, h: { value: "2.14" }, u: { value: "Q11573" }, w: { value: "109" }, v: { value: "Q11570" } };
  const rows = [metric, statement, { ...statement, id: { value: player.name } }];
  const indexed = indexFacts([player], rows);
  expect(indexed.size).toBe(1);
  expect(indexed.get(player.id)?.heights).toEqual([84 * 2.54, 214]);
  expect(indexed.get(player.id)?.weights).toEqual([240 * 0.45359237, 109]);
  expect(() => indexFacts([player], [statement, { ...metric, p: { value: "Q234" } }])).toThrow(/Ambiguous/);
  expect(() => indexFacts([player], [{ ...metric, u: { value: "Q0" } }])).toThrow(/unit/);
});

it("retains partial heights and estimates mass from nearby complete pairs of the same group and period", () => {
  const base = players[0]!;
  const group = ["a", "b", "c", "d", "e", "f", "g"].map(id => ({
    ...base, body: undefined, id, year: id === "e" ? 1974 : 2018,
    group: id === "f" ? "C" as const : "F" as const,
  }));
  const values = new Map([
    ["a", { height: 198, weight: 90 }], ["b", { height: 200, weight: 92 }],
    ["c", { height: 211, weight: 112 }], ["d", { height: 199 }],
    ["e", { height: 198, weight: 80 }], ["f", { height: 198, weight: 119 }],
  ]);
  const built = readLooks(JSON.parse(build(group, values)));
  expect(built.of({ ...unknown, id: "d" })).toMatchObject({ height: 199, weight: 91, source: "typical" });
  expect(built.of({ ...unknown, id: "g" })).toMatchObject({ height: 203, weight: 92, source: "typical" });
});

it("falls back per pick for missing and malformed rows", () => {
  expect(looks.of(unknown)).toMatchObject({ ...readLooks(null).of(unknown), source: "typical", hand: "R" });
  const damaged = readLooks([null, ["future", 1800, 0, 1, 1984, 2], rows[0]]);
  expect(damaged.of(unknown)).toEqual(looks.of(unknown));
  expect(damaged.of({ ...unknown, group: "C" }).height).toBeGreaterThan(looks.of(unknown).height);
  expect(damaged.of({ ...unknown, id: "a-c-green" }).source).toBe("profile");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it.each(["ok", "missing", "offline", "broken"])("loads once when %s", async state => {
  const request = vi.fn(async (): Promise<Response> => {
    if (state === "offline") throw new Error("offline");
    return new Response(state === "broken" ? "{" : json, { status: state === "missing" ? 404 : 200 });
  });
  vi.stubGlobal("fetch", request);
  const { loadLooks } = await import("../../collage/looks");
  const [first, second] = await Promise.all([loadLooks(), loadLooks()]);
  expect(first).toBe(second);
  expect(request).toHaveBeenCalledOnce();
  expect(request).toHaveBeenCalledWith("/collage/looks.json", expect.anything());
  expect(first.of({ ...unknown, id: "a-c-green" }).source).toBe(state === "ok" ? "profile" : "typical");
});
