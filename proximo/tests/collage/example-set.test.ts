import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MOVE_NAMES } from "@/collage/contract/figure";
import { COSTUMES, costumeOf, pickable } from "@/collage/set";
import { validateChain } from "@/engine/chain";
import { loadUniverse } from "@/engine/load";
import { EXAMPLE_CHAINS } from "@/lib/server/exampleChains";
import { guess, newPractice, resolveGauntlet, todayInfo, todayNumber } from "@/lib/server/gauntlet";

const universe = loadUniverse(process.cwd());
const list = (JSON.parse(fs.readFileSync("public/data/search-index.json", "utf8")) as { items: { id: string }[] }).items;
const idsOf = (reference: Parameters<typeof resolveGauntlet>[0]): string[] => {
  const found = resolveGauntlet(reference);
  if ("error" in found) throw new Error(found.error);
  return found.ids;
};
/** Teams that moved: the code the site uses for them, and the franchise the data files them under. */
const MOVED: Record<string, { franchise: string; until: number }> = { SEA: { franchise: "OKC", until: 2007 }, BUF: { franchise: "LAC", until: 1977 } };

afterEach(() => { vi.unstubAllEnvs(); });

describe("costumes of the example set", () => {
  it("lists everybody once, in alphabetical order, so the file says nothing about answers", () => {
    const ids = COSTUMES.map((costume) => costume.id);
    expect(ids).toEqual([...new Set(ids)].sort());
    expect(ids).toHaveLength(36);
  });

  it("shows a season the player really played for that team", () => {
    for (const { id, team, season } of COSTUMES) {
      const player = universe.players[universe.indexById.get(id) as number];
      const moved = MOVED[team];
      if (moved) expect(season, id).toBeLessThanOrEqual(moved.until);
      expect(player?.stints.some(([year, code]) => year === season && code === (moved?.franchise ?? team)), `${id} ${team} ${season}`).toBe(true);
    }
  });

  it("uses names from the search list, real moves and print colours", () => {
    const known = new Set(list.map((item) => item.id));
    for (const costume of COSTUMES) {
      expect(known.has(costume.id), costume.id).toBe(true);
      for (const move of [costume.stance, costume.finish, costume.after]) expect(MOVE_NAMES).toContain(move);
      for (const colour of [costume.jersey, costume.trim, costume.piping]) expect(colour).toMatch(/^#[0-9a-f]{6}$/);
      expect(new Set([costume.jersey, costume.trim]).size).toBe(2);
    }
  });
});

describe("chains of the example set", () => {
  it("pass the check every daily chain has to pass, and never share a player", () => {
    for (const chain of EXAMPLE_CHAINS) expect(validateChain(universe, [...chain])).toEqual([]);
    expect(new Set(EXAMPLE_CHAINS.flat()).size).toBe(21);
    for (const id of EXAMPLE_CHAINS.flat()) expect(costumeOf(id), id).not.toBeNull();
  });

  it("are played only when the switch is on", () => {
    const chains = EXAMPLE_CHAINS.map((chain) => chain.join());
    expect(chains).not.toContain(idsOf(newPractice(() => 0.42).ref).join());
    expect(pickable(list)).toHaveLength(list.length);
    vi.stubEnv("NEXT_PUBLIC_COLLAGE_SET", "1");
    const dealt = [1, 2, 3].map(() => idsOf(newPractice().ref).join());
    expect(new Set(dealt)).toEqual(new Set(chains));
    expect(pickable(list).map((item) => item.id).sort()).toEqual(COSTUMES.map((costume) => costume.id));
  });

  it("never tell the browser who is next", () => {
    vi.stubEnv("NEXT_PUBLIC_COLLAGE_SET", "1");
    const info = JSON.stringify([todayInfo(), newPractice()]);
    for (const id of EXAMPLE_CHAINS.flat()) expect(info).not.toContain(id);
    const answer = guess({ mode: "daily", n: todayNumber() }, 1, "larry-bird");
    expect("error" in answer).toBe(false);
    for (const id of (EXAMPLE_CHAINS[0] as readonly string[])) expect(JSON.stringify(answer)).not.toContain(id);
  });

  it("stay on the server: nothing that can reach the browser imports them", () => {
    const files = ["collage", "app/collage", "components", "lib/client", "lib/shared"].flatMap((folder) => fs.readdirSync(folder, { recursive: true, encoding: "utf8" }).filter((name) => /\.(ts|tsx|mjs)$/.test(name)).map((name) => path.join(folder, name)));
    expect(files.filter((file) => fs.readFileSync(file, "utf8").includes("exampleChains"))).toEqual([]);
  });
});
