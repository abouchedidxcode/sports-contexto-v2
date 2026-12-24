import { describe, expect, it } from "vitest";
import type { Zone } from "@/lib/shared/types";
import { FIGURE_HEIGHT, MYSTERY_Z, rankDistance, statureFor, type StageFrame } from "../../contract";
import { restShot } from "../../director/shots";
import { createRandom } from "../../engine/random";
import { hidden, lensFor, outside } from "./lens";
import { findSeat, inTheWay, seatEverybody, whoStands, type Room, type Seated, type Sitter } from "./seats";
import { clippings, lyingOutline, mysteryOutline, standingOutline, tagWidth } from "./shapes";

const frame = (width: number, height: number, top: number, bottom: number, right = 0): StageFrame => ({ width, height, top, right, bottom, left: 0, keyboard: false });
const PHONE = frame(390, 844, 70, 276);
const WINDOWS: readonly [string, StageFrame][] = [
  ["390x844", PHONE], ["360x640", frame(360, 640, 66, 240)], ["430x932", frame(430, 932, 72, 280)],
  ["768x1024", frame(768, 1024, 80, 270)], ["1024x768", frame(1024, 768, 80, 190, 300)], ["1440x900", frame(1440, 900, 88, 200, 330)],
];
const RANGE: Record<Exclude<Zone, "target">, readonly [number, number]> = { rim: [2, 5], paint: [6, 15], midrange: [16, 40], three: [41, 120], deep: [121, 400], far: [401, 2435] };
const zoneOf = (rank: number): Zone => (Object.keys(RANGE) as Exclude<Zone, "target">[]).find((zone) => rank >= RANGE[zone][0] && rank <= RANGE[zone][1]) ?? "far";

/** A round the way people play it: mostly far away, with a few good ideas. Ranks never repeat. */
function round(seed: number, length: number): Sitter[] {
  const random = createRandom(seed);
  const used = new Set<number>();
  return Array.from({ length }, (_, i) => {
    let rank = 0;
    do rank = Math.max(2, Math.round(Math.exp(Math.log(2) + random() ** 0.62 * Math.log(1200)))); while (used.has(rank));
    used.add(rank);
    return { id: `player-${rank}`, rank, zone: zoneOf(rank), order: i + 1, tall: statureFor(180 + random() * 40), left: 0.4 + random() * 0.35, right: 0.4 + random() * 0.35, tag: tagWidth(rank) };
  });
}
const outlineOf = (room: Room, one: Seated): ReturnType<typeof standingOutline> => (one.standing ? standingOutline(room.lens, one.seat.x, one.seat.z, one, one.seat.side) : lyingOutline(room.lens, one.seat.x, one.seat.z, room.sticker));
const roomOf = (window: StageFrame): Room => ({ lens: lensFor(restShot(window), window), mystery: FIGURE_HEIGHT, covered: clippings(window, new Set([1])) });

/** Plays a round guess by guess, the way the game does it, and hands over the court after each. */
function playThrough(room: Room, sitters: readonly Sitter[], places: number, look: (seated: readonly Seated[]) => void): void {
  let seated: Seated[] = [];
  for (const sitter of sitters) {
    const up = whoStands([...seated, sitter], places);
    seated = seated.map((other) => ({ ...other, newest: false, standing: up.has(other.id) }));
    const newest: Seated = { ...sitter, standing: true, newest: true, seat: findSeat(room, sitter, true, true, seated) };
    const away = inTheWay(room, newest, seated);
    seated = [...seated.map((other) => (away.has(other.id) ? { ...other, standing: false } : other)), newest];
    look(seated);
  }
}

describe("seats", () => {
  it("keeps the exact distance the rank stands for", () => {
    for (const one of seatEverybody(roomOf(PHONE), round(1, 30), 6)) {
      expect(Math.hypot(one.seat.x, one.seat.z - MYSTERY_Z)).toBeCloseTo(rankDistance(one.rank, one.zone), 6);
    }
  });

  it("lets the newest and the closest stand", () => {
    const up = whoStands([{ id: "a", rank: 900, order: 1 }, { id: "b", rank: 5, order: 2 }, { id: "c", rank: 40, order: 3 }, { id: "d", rank: 700, order: 4 }], 2);
    expect([...up].sort()).toEqual(["b", "c", "d"]);
  });

  for (const [name, window] of WINDOWS) {
    it(`shows the newest guess and the mystery player at ${name}`, () => {
      const room = roomOf(window);
      const mystery = mysteryOutline(room.lens, room.mystery);
      const worst = { newestOut: 0, newestFace: 0, newestTag: 0, mysteryFace: 0 };
      for (let seed = 1; seed <= 12; seed++) playThrough(room, round(seed, 24), 6, (seated) => {
        const newest = outlineOf(room, seated[seated.length - 1] as Seated);
        worst.newestOut = Math.max(worst.newestOut, outside(newest.head, room.lens.free), outside(newest.tag, room.lens.free));
        for (const other of seated.slice(0, -1)) {
          const outline = outlineOf(room, other);
          if (!other.standing || outline.z < newest.z) continue;
          worst.newestFace = Math.max(worst.newestFace, hidden(outline.body, newest.head), hidden(outline.head, newest.head));
          worst.newestTag = Math.max(worst.newestTag, hidden(outline.body, newest.tag), hidden(outline.head, newest.tag));
        }
        for (const other of seated) if (other.standing) { const outline = outlineOf(room, other); worst.mysteryFace = Math.max(worst.mysteryFace, hidden(outline.body, mystery.head), hidden(outline.head, mystery.head)); }
      });
      expect(worst.newestOut).toBeLessThan(0.05);
      expect(worst.newestFace).toBeLessThan(0.2);
      expect(worst.newestTag).toBeLessThan(0.35);
      expect(worst.mysteryFace).toBeLessThan(0.12);
    });
  }
});
