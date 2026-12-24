import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Zone } from "@/lib/shared/types";
import { statureFor, type StageFrame } from "../../contract";
import { createRandom } from "../../engine/random";
import { readLooks } from "../../looks";
import { createMoves } from "../../moves";
import { COSTUMES } from "../../set";
import { isAimed, roleFor, stillOf } from "../repertoire";
import { Chart, type Court } from "./chart";
import { hidden, outside, type Box } from "./lens";
import { outlineOf, type Seated, type Sitter } from "./plan";
import { averageBuild, buildOf, type Build } from "./silhouette";
import { clippings } from "./wall";

const frame = (width: number, height: number, top: number, bottom: number): StageFrame => ({ width, height, top, right: 0, bottom, left: 0, keyboard: false });
/** What the interface reports in each window, with one clue up. */
const WINDOWS: readonly [string, StageFrame][] = [
  ["390x844", frame(390, 844, 63, 287)], ["360x640", frame(360, 640, 63, 263)], ["430x932", frame(430, 932, 63, 287)],
  ["768x1024", frame(768, 1024, 63, 287)], ["1024x768", frame(1024, 768, 82, 204)], ["1440x900", frame(1440, 900, 82, 204)],
];
type Band = Exclude<Zone, "target">;
const RANGE: Record<Band, readonly [number, number]> = { rim: [2, 5], paint: [6, 15], midrange: [16, 40], three: [41, 120], deep: [121, 400], far: [401, 2435] };
const BANDS = Object.keys(RANGE) as Band[];

/* The real people of the example set, in the poses they really take. */
const moves = createMoves();
const looks = readLooks(JSON.parse(readFileSync("public/collage/looks.json", "utf8")) as unknown);
const built = new Map<string, Build>();
function sitter(at: number, rank: number, zone: Band, order: number): Sitter {
  const costume = COSTUMES[at % COSTUMES.length] as (typeof COSTUMES)[number];
  const key = `${costume.id} ${rank} ${zone}`;
  const look = looks.of({ id: costume.id, name: "", team: costume.team, group: "F" });
  const bones = moves.bonesFor(look);
  const name = roleFor({ id: costume.id, look, costume }, zone, []);
  const rims = isAimed(name) ? [-1.6, 0, 1.6] : [0];
  const drawn = rims.map((x) => moves.move(name, { hand: look.hand, ...(isAimed(name) ? { rim: [x, 3.05, -1] as const } : {}) }));
  const build = built.get(key) ?? buildOf(drawn, stillOf(drawn[0] as (typeof drawn)[number]), bones, statureFor(look.height), rank);
  built.set(key, build);
  return { id: `${costume.id}-${order}`, rank, zone, order, build };
}
function round(seed: number, bands: readonly Band[], length: number): Sitter[] {
  const random = createRandom(seed);
  const used = new Set<number>();
  const people: Sitter[] = [];
  for (let i = 0; people.length < length && i < 400; i++) {
    const zone = bands[Math.floor(random() * bands.length)] as Band;
    const [near, far] = RANGE[zone];
    const rank = Math.round(near + random() * (far - near));
    if (used.has(rank)) continue;
    used.add(rank);
    people.push(sitter(Math.floor(random() * 36), rank, zone, people.length + 1));
  }
  return people;
}

/** Pixels two boxes share in both directions, or nothing. */
const meet = (one: Box, other: Box): boolean => Math.min(one.right, other.right) - Math.max(one.left, other.left) > 0.5 && Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top) > 0.5;

interface Count { looks: number; faces: number; tags: number; paper: number; edge: number; mystery: number; gone: number; standing: number; lying: number }
function count(chart: Chart, court: Court, into: Count): void {
  const room = chart.room(court);
  const seen = chart.seated.filter((one) => one.posture !== "gone").map((one) => ({ one, outline: outlineOf(room, one) }));
  into.looks++;
  into.gone += chart.seated.length - seen.length;
  for (const { one, outline } of seen) {
    into[one.posture as "standing" | "lying"]++;
    if (outside(outline.face, room.lens.free) > 0 || outside(outline.tag, room.lens.free) > 0) into.edge++;
    for (const paper of clippings(court.frame, court.clues)) if (meet(paper, outline.face) || meet(paper, outline.tag)) into.paper++;
    for (const solid of [...outline.solid, outline.tag]) if ((one.posture === "standing" && outline.z > room.mystery.z) || one.posture === "lying") { if (meet(solid, room.mystery.face) || meet(solid, room.mystery.tag)) into.mystery++; }
    for (const { one: other, outline: over } of seen) {
      if (other === one) continue;
      const above = other.posture === one.posture ? over.z >= outline.z : other.posture === "standing";
      if (!above && one.posture === "standing") continue;
      if (one.posture === "lying" && other.posture === "standing" && false) continue;
      for (const solid of [...over.solid, over.tag]) { if (meet(solid, outline.face)) into.faces++; if (meet(solid, outline.tag)) into.tags++; }
    }
  }
}
const fresh = (): Count => ({ looks: 0, faces: 0, tags: 0, paper: 0, edge: 0, mystery: 0, gone: 0, standing: 0, lying: 0 });
const courtFor = (window: StageFrame, clues: readonly number[]): Court => ({ frame: clues.includes(2) && window.width < 900 ? { ...window, top: window.width >= 600 ? 103 : 100 } : window, clues: new Set(clues), calm: false, places: window.width > window.height ? 8 : 6, mystery: averageBuild(2.5) });
function play(court: Court, sitters: readonly Sitter[], into: Count): number {
  const chart = new Chart();
  let slowest = 0;
  for (const one of sitters) { const start = performance.now(); chart.welcome(court, one); slowest = Math.max(slowest, performance.now() - start); count(chart, court, into); }
  return slowest;
}
void hidden; void ([] as Seated[]);

describe("nobody covers a face or a number", () => {
  for (const [name, window] of WINDOWS) {
    it(`in every mix of zones at ${name}`, () => {
      const court = courtFor(window, [1]);
      const rows: string[] = [];
      const all = fresh();
      let slowest = 0;
      const add = (label: string, bands: readonly Band[], length: number, seeds: number): void => {
        const some = fresh();
        for (let seed = 1; seed <= seeds; seed++) slowest = Math.max(slowest, play(court, round(seed * 7919 + length, bands, length), some));
        rows.push(`${label.padEnd(22)} ${JSON.stringify(some)}`);
        for (const key of Object.keys(all) as (keyof Count)[]) all[key] += some[key];
      };
      for (const band of BANDS) add(band, [band], band === "rim" ? 4 : band === "paint" ? 10 : 14, 4);
      add("any", BANDS, 14, 12);
      add("far and deep", ["far", "deep"], 14, 6);
      add("close", ["rim", "paint", "midrange"], 14, 6);
      process.stdout.write(`${name} slowest ${slowest.toFixed(1)} ms\n${rows.join("\n")}\n`);
      expect({ faces: all.faces, tags: all.tags, paper: all.paper, edge: all.edge, mystery: all.mystery }).toEqual({ faces: 0, tags: 0, paper: 0, edge: 0, mystery: 0 });
    });
  }
});
