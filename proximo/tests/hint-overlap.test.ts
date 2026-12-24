import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { loadUniverse } from "@/engine/load";
import { dailyChain } from "@/engine/chain";
import { carryFor, linksFor, otherChainIndexes } from "@/engine/carryover";
import { buildHints, signatureFacts } from "@/engine/hints";
import { ROUND_COUNT, type BandFile } from "@/engine/gauntlet";
import type { Player } from "@/engine/types";

const DEV_SECRET = "proximo-dev-secret-not-for-production";
const u = loadUniverse();
const bandFile = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/pack/gauntlet-bands.json"), "utf8")) as BandFile;
const hash = (text: string): number => crypto.createHmac("sha256", DEV_SECRET).update(text).digest().readUInt32BE(0);
const days = Array.from({ length: 60 }, (_, i) => dailyChain(u, bandFile.bands, i + 1, `${DEV_SECRET}:${bandFile.version}`, hash));

describe("hints never name another player of the same chain", () => {
  it("holds for days 1 to 60, every round and every level, using the same avoid set the server uses", () => {
    let checked = 0;
    for (const ids of days) {
      const idxs = ids.map((id) => u.idx(id));
      for (let round = 1; round <= ROUND_COUNT; round++) {
        const hints = buildHints(u, idxs[round - 1] as number, otherChainIndexes(u, ids, round));
        expect(hints).toHaveLength(4);
        for (const hint of hints) {
          idxs.forEach((other, i) => { if (i !== round - 1) expect(hint.text, `${ids.join(",")} round ${round} level ${hint.level}`).not.toContain((u.players[other] as Player).name); });
          checked += 1;
        }
      }
    }
    expect(checked).toBe(60 * ROUND_COUNT * 4);
  });

  it("the avoid set holds every other chain player, earlier and later", () => {
    const ids = days[0] as string[];
    const avoid = otherChainIndexes(u, ids, 3);
    expect(avoid.size).toBe(ROUND_COUNT - 1);
    expect(avoid.has(u.idx(ids[2] as string))).toBe(false);
    for (const id of ids.filter((_, i) => i !== 2)) expect(avoid.has(u.idx(id))).toBe(true);
  });

  it("a teammate or relative in the avoid set is never named", () => {
    let teammates = 0;
    for (const i of u.guessable.slice(0, 1500)) {
      const fact = signatureFacts(u, i).find((f) => f.kind === "teammate");
      if (!fact) continue;
      const name = /teammate of (.+)\.$/.exec(fact.text)?.[1];
      const hit = [...(u.teammates[i] ?? [])].find(([j]) => (u.players[j] as Player).name === name);
      if (!hit) continue;
      teammates += 1;
      const avoided = signatureFacts(u, i, new Set([hit[0]]));
      expect(avoided.map((f) => f.text).join(" | ")).not.toContain(name as string);
      if (teammates >= 25) break;
    }
    expect(teammates).toBeGreaterThan(5);
    let relatives = 0;
    for (const i of u.guessable) {
      const rel = [...(u.family[i] ?? [])][0];
      if (!rel) continue;
      const other = (u.players[rel[0]] as Player).name;
      const avoided = signatureFacts(u, i, new Set([rel[0]])).filter((f) => f.kind === "family").map((f) => f.text).join(" ");
      expect(avoided).not.toContain(other);
      expect(avoided).toMatch(/\.$/);
      relatives += 1;
      if (relatives >= 20) break;
    }
    expect(relatives).toBeGreaterThan(0);
  });

  it("clue text still names the earlier players it points to", () => {
    for (const ids of days.slice(0, 20)) {
      for (let round = 2; round <= ROUND_COUNT; round++) {
        const spine = linksFor(u, ids, round)[0];
        expect(spine?.withName).toBe((u.players[u.idx(ids[round - 2] as string)] as Player).name);
        expect(carryFor(u, ids, round).links[0]?.text).toContain(spine?.withName as string);
      }
    }
  });
});
