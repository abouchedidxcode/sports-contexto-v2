import { describe, expect, it } from "vitest";
import { normalizeCollege } from "@/pipeline/lib/college";
import { teamNameAt } from "@/engine/franchises";
import { loadUniverse } from "@/engine/load";
import { signatureFacts } from "@/engine/hints";
import type { Player } from "@/engine/types";

describe("college normalization", () => {
  it("folds truncated and duplicated legacy spellings into one name", () => {
    for (const raw of ["VCU", "Vcu", "Virginia Commonwealth"]) expect(normalizeCollege(raw)).toBe("VCU");
    for (const raw of ["BYU", "Byu"]) expect(normalizeCollege(raw)).toBe("BYU");
    expect(normalizeCollege("Unlv Runnin")).toBe("UNLV");
    expect(normalizeCollege("Texas A M")).toBe("Texas A&M");
    expect(normalizeCollege("Marquette Golden")).toBe("Marquette");
    expect(normalizeCollege("Creighton Bluejays")).toBe("Creighton");
  });
  it("drops placeholders and truncations that name no school", () => {
    expect(normalizeCollege("St")).toBeNull();
    expect(normalizeCollege("College Name")).toBeNull();
  });
});

describe("Sacramento franchise names", () => {
  it("is the Royals only until the 1972 move, then the Kings", () => {
    expect(teamNameAt("SAC", 1970)).toBe("Royals");
    expect(teamNameAt("SAC", 1971)).toBe("Royals");
    expect(teamNameAt("SAC", 1972)).toBe("Kings");
    expect(teamNameAt("SAC", 1990)).toBe("Kings");
  });
});

describe("All-Star hint wording", () => {
  const u = loadUniverse();
  it("never states an exact count and never states a single selection", () => {
    for (const player of u.players as Player[]) {
      if (!player.honors.known) continue;
      const idx = u.indexById.get(player.id) as number;
      const text = signatureFacts(u, idx).filter((f) => f.kind === "allstar").map((f) => f.text).join(" ");
      expect(text).not.toMatch(/\d/);
      if (player.honors.allStar === 1) expect(text).toBe("");
    }
  });
});

describe("ledger teammate fallback", () => {
  it("links ledger teammates the oracle table omitted (Gary Grant and Loy Vaught, Clippers 1990-95)", () => {
    const u = loadUniverse();
    const a = u.players.findIndex((p) => p.name === "Gary Grant");
    const b = u.players.findIndex((p) => p.name === "Loy Vaught");
    expect(a).toBeGreaterThanOrEqual(0);
    expect(b).toBeGreaterThanOrEqual(0);
    expect(u.teammates[a]?.get(b)?.seasons ?? 0).toBeGreaterThanOrEqual(3);
  });
});

describe("verified years, current teams and softened honors", () => {
  const u = loadUniverse();
  const by = (name: string): Player => u.players.find((p) => p.name === name) as Player;
  it("applies Basketball-Reference career-span corrections and the editorial year for pre-ledger reviewed players", () => {
    expect(by("Kareem Abdul-Jabbar").debut).toBe(1969);
    expect(by("Chet Walker").debut).toBe(1962);
    expect(by("Seth Curry").debut).toBe(2013);
    expect(by("Kenyon Martin").last).toBe(2014);
  });
  it("records a verified current team without changing the ledger stints", () => {
    const lebron = by("LeBron James");
    expect(lebron.ct).toBe("PHI");
    expect(lebron.stints[lebron.stints.length - 1]?.[0]).toBeLessThanOrEqual(2025);
  });
  it("never states exact MVP or championship counts or 'still active' in hints", () => {
    for (const player of u.players) {
      const idx = u.indexById.get(player.id) as number;
      const text = signatureFacts(u, idx).map((f) => f.text).join(" | ");
      expect(text).not.toMatch(/MVP award \d|Won \d+ NBA|still active|Born outside/);
    }
  });
});


describe("current teams", () => {
  it("are never given to a retired player who shares a name with an active one (Larry Nance and Larry Nance Jr.)", () => {
    const players = loadUniverse().players;
    expect(players.filter((player) => player.ct && !player.active).map((player) => player.name)).toEqual([]);
    expect(players.find((player) => player.name === "Larry Nance Jr.")?.ct).toBe("IND");
  });
});
