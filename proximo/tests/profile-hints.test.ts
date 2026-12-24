import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadUniverse } from "@/engine/load";
import { Universe } from "@/engine/similarity";
import { buildHints, signatureFacts } from "@/engine/hints";
import { bodyClue, draftClue, profileFacts, styleClue } from "@/engine/profile-hints";
import { parseProfiles } from "@/pipeline/lib/profiles";
import { nameKey } from "@/pipeline/lib/text";
import { score, total } from "@/engine/similarity";
import type { Pack, Player } from "@/engine/types";

/** The pack as shipped now carries real profile data; the tests need a profile-free reference to compare against. */
function stripProfiles(universe: Universe): Universe {
  const pack = JSON.parse(JSON.stringify(universe.pack)) as Pack;
  for (const p of pack.players) { delete p.body; delete p.draft; delete p.avg; }
  return new Universe(pack);
}
const base = stripProfiles(loadUniverse());
const fixture = parseProfiles(fs.readFileSync(path.join(__dirname, "fixtures/bbref-profiles.fixture.tsv"), "utf8"));

/** A universe over a copy of the pack with fixture rows attached by name, the way pipeline/build.ts does. */
function withProfiles(rows: ReturnType<typeof parseProfiles>): Universe {
  const pack = JSON.parse(JSON.stringify(base.pack)) as Pack;
  for (const p of pack.players) Object.assign(p, rows.get(nameKey(p.name)) ?? {});
  return new Universe(pack);
}
const profiled = withProfiles(fixture);
const sigText = (u: Universe, name: string): string => (buildHints(u, u.findByName(name)).find((h) => h.level === 3) as { text: string }).text;
const player = (over: Partial<Player>): Player => ({ ...(base.players[0] as Player), debut: 2005, ...over });

describe("sidecar parsing", () => {
  it("takes the last row per name, tolerates blank cells, and ignores headers", () => {
    expect(fixture.get("stephen curry")?.avg).toEqual({ pts: 24.5, reb: 4.7, ast: 6.6, g: 901 });
    expect(fixture.get("nikola jokic")?.body).toEqual({ h: 83, w: null });
    expect(fixture.has("name")).toBe(false);
    expect(parseProfiles("").size).toBe(0);
    expect(parseProfiles("# only a header\n\n").size).toBe(0);
  });
  it("reads undrafted rows with empty year and pick", () => {
    const rows = parseProfiles("Some Guy|x|80||||U||||||s|a");
    expect(rows.get("some guy")).toEqual({ body: { h: 80, w: null }, draft: { y: null, r: "U", p: null } });
  });
});

describe("banding", () => {
  it("bands height in 2-inch steps with 6'8\" exact and 6'9\" in the same band", () => {
    expect(bodyClue({ h: 80, w: null })).toBe("Listed between 6'8\" and 6'10\".");
    expect(bodyClue({ h: 81, w: null })).toBe("Listed between 6'8\" and 6'10\".");
    expect(bodyClue({ h: 84, w: null })).toBe("Listed between 7'0\" and 7'2\".");
  });
  it("pairs weight in 20-lb bands with height in one sentence", () => {
    expect(bodyClue({ h: 81, w: 235 })).toBe("Listed around 6'9\" and 230 to 250 lbs.");
    expect(bodyClue({ h: 81, w: 249 })).toBe("Listed around 6'9\" and 230 to 250 lbs.");
    expect(bodyClue({ h: 81, w: 229 })).toBe("Listed around 6'9\" and 210 to 230 lbs.");
    expect(bodyClue({ h: 25, w: 200 })).toBeNull();
  });
  it("words draft position by round and pick", () => {
    const p = player({ debut: 2005 });
    expect(draftClue(p, { y: 2004, r: "U", p: null })?.text).toBe("Went undrafted.");
    expect(draftClue(p, { y: 2004, r: 1, p: 3 })?.text).toBe("A top-5 pick.");
    expect(draftClue(p, { y: 2004, r: 1, p: 12 })?.text).toBe("A lottery pick.");
    expect(draftClue(p, { y: 2004, r: 1, p: 22 })?.text).toBe("A first-round draft pick.");
    expect(draftClue(p, { y: 2004, r: 2, p: 40 })?.text).toBe("A second-round pick.");
    expect(draftClue(p, { y: 1975, r: 1, p: 9 })?.text).toBe("A first-round draft pick, drafted in the 1970s.");
  });
  it("adds the draft decade only when it differs from the debut decade", () => {
    expect(draftClue(player({ debut: 2000 }), { y: 1999, r: 1, p: 2 })?.text).toBe("A top-5 pick, drafted in the 1990s.");
    expect(draftClue(player({ debut: 1996 }), { y: 1996, r: 1, p: 2 })?.text).toBe("A top-5 pick.");
  });
  it("suppresses style under 300 games and states only clear thresholds", () => {
    expect(styleClue({ pts: 25, reb: 5, ast: 3, g: 299 })).toBeNull();
    expect(styleClue({ pts: 25, reb: 5, ast: 3, g: 300 })).toBe("A career 20-point scorer.");
    expect(styleClue({ pts: 12, reb: 4, ast: 6.5, g: 500 })).toBe("A pass-first playmaker by the numbers.");
    expect(styleClue({ pts: 9, reb: 9, ast: 1, g: 500 })).toBe("A high-volume rebounder by the numbers.");
    expect(styleClue({ pts: 15, reb: 4, ast: 3, g: 500 })).toBe("A career 15-point scorer.");
    expect(styleClue({ pts: 14.9, reb: 8.9, ast: 6.4, g: 900 })).toBeNull();
  });
});

describe("profile facts in the hint ladder", () => {
  const fillerNames = base.guessable.map((i) => base.players[i] as Player).filter((p) => buildHints(base, base.indexById.get(p.id) as number)[2]?.text.startsWith("Appeared in")).slice(0, 40).map((p) => p.name);
  const withRow = (name: string, row: string): Universe => withProfiles(parseProfiles(`${name}|x|${row}`));

  it("has filler players to test against", () => {
    expect(fillerNames.length).toBeGreaterThan(5);
  });
  it("replaces the filler with the strongest profile fact and keeps the ladder shape", () => {
    const name = fillerNames[0] as string;
    const u = withRow(name, "79|230||2012|2|35|8.8|7.3|3.9|800|s|a");
    const hs = buildHints(u, u.findByName(name));
    expect(hs.map((h) => [h.level, h.label])).toEqual([[1, "Era & Position"], [2, "Career Path"], [3, "Signature"], [4, "Identifier"]]);
    expect(hs[2]?.text).toBe("Listed around 6'7\" and 230 to 250 lbs.");
    expect(hs[2]?.strong).toBe(false);
    expect(hs[3]?.text).toContain("A second-round pick");
  });
  it("gives exactly today's output when the profile data is absent", () => {
    const empty = withProfiles(parseProfiles(""));
    for (const i of base.guessable.slice(0, 300)) expect(buildHints(empty, i)).toEqual(buildHints(base, i));
    for (const name of fillerNames) expect(sigText(base, name)).toMatch(/^Appeared in/);
  });
  it("keeps real honors above profile facts", () => {
    for (const name of ["Michael Jordan", "Nikola Jokic", "Stephen Curry"]) {
      expect(sigText(profiled, name)).toBe(sigText(base, name));
      const kinds = signatureFacts(profiled, profiled.findByName(name)).map((f) => f.kind);
      expect(["body", "draft", "style"]).not.toContain(kinds[0]);
    }
  });
  it("only a notable draft story may outrank a non-profile fact; body, style and round labels never do", () => {
    const sample = base.guessable.slice(0, 400);
    const rows = new Map(sample.map((i) => [nameKey((base.players[i] as Player).name), parseProfiles("x|x|84|300||2|2|30|10|8|900|s|a").get("x") ?? {}]));
    const u = withProfiles(rows);
    for (const i of sample) {
      const original = signatureFacts(base, i);
      if (original.length > 0) expect(signatureFacts(u, i)[0]?.text).toBe(original[0]?.text);
    }
  });
  it("lets an undrafted, top-5 or lottery story compete with college and country facts but not with the top honors", () => {
    const named = (name: string, draft: string): Universe => withProfiles(new Map([[nameKey(name), parseProfiles(`x|x|80|220||${draft}|20|5|3|800|s|a`).get("x") ?? {}]]));
    const top = signatureFacts(named("Michael Jordan", "1984|1|3"), profiled.findByName("Michael Jordan"))[0];
    expect(top?.kind).not.toBe("draft");
    const facts = signatureFacts(named("Austin Reaves", "|U|"), profiled.findByName("Austin Reaves"));
    expect(facts.find((f) => f.text === "Went undrafted.")?.strength).toBeGreaterThan(facts.find((f) => f.kind === "college")?.strength ?? 0);
  });
  it("never contains a token of the answer's name and is deterministic", () => {
    const rows = new Map(base.guessable.slice(0, 600).map((i) => [nameKey((base.players[i] as Player).name), { body: { h: 80, w: 240 }, draft: { y: 1990, r: 1 as const, p: 4 }, avg: { pts: 21, reb: 5, ast: 3, g: 800 } }]));
    const u = withProfiles(rows);
    for (const i of base.guessable.slice(0, 600)) {
      const p = u.players[i] as Player;
      const tokens = p.name.toLowerCase().replace(/\([^)]*\)/g, "").split(/[^a-z]+/).filter((t) => t.length >= 4 && t !== "junior");
      const text = [...buildHints(u, i), ...profileFacts(p)].map((h) => h.text.toLowerCase()).join(" ");
      for (const t of tokens) expect(text.includes(t), `${p.name}: ${text}`).toBe(false);
      expect(buildHints(u, i)).toEqual(buildHints(u, i));
    }
  });
});

describe("profile data is display and hint data only", () => {
  it("does not change any pairwise score", () => {
    const pairs = [["Michael Jordan", "Draymond Green"], ["Nikola Jokic", "Stephen Curry"], ["Michael Jordan", "Stephen Curry"]];
    for (const [a, b] of pairs) expect(total(score(profiled, profiled.findByName(a as string), profiled.findByName(b as string)))).toBe(total(score(base, base.findByName(a as string), base.findByName(b as string))));
  });
});
