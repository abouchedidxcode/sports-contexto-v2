import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import type { Zone } from "@/lib/shared/types";
import { BOARD_Z, FIGURE_HEIGHT, MYSTERY_Z, RIM_HEIGHT, statureFor, ZONE_BAND, type Shot, type StageFrame } from "@/collage/contract";
import { lonelyShot } from "@/collage/director/lonely";
import { standing } from "@/collage/director/path";
import { ACCENTS, BOARD_SEEN, courtShot, foundShot, landingShot, mixShot, restShot, type CourtView } from "@/collage/director/shots";
import { DrivenClock } from "@/collage/engine/clock";
import { freeHeight, freeWidth } from "@/collage/engine/framing";
import { createMotions } from "@/collage/engine/motions";
import { createRig } from "@/collage/engine/rig";

const window = (width: number, height: number, top: number, bottom: number, more: Partial<StageFrame> = {}): StageFrame => ({ width, height, top, right: 0, bottom, left: 0, keyboard: false, ...more });
/** Every size the bar names and what Safari leaves of an iPhone, with what the interface really covers there, and phones with their keyboard open. */
const WINDOWS: readonly (readonly [string, StageFrame])[] = [
  ["a phone", window(390, 844, 73, 291)], ["an iPhone in Safari", window(390, 664, 73, 267)], ["a small phone", window(360, 640, 73, 267)], ["a large phone", window(430, 932, 73, 291)],
  ["a tablet", window(768, 1024, 73, 271)], ["a tablet on its side", window(1024, 768, 90, 204, { right: 258 })], ["a laptop", window(1440, 900, 90, 204, { right: 338 })],
  ["a phone with its keyboard open", window(390, 844, 0, 480, { keyboard: true })], ["a small phone with its keyboard open", window(360, 640, 0, 400, { keyboard: true })],
  ["a phone on its side", window(844, 390, 73, 0, { right: 397 })],
];
const ZONES: readonly Zone[] = ["rim", "paint", "midrange", "three", "deep", "far"];

/** Where a point is in the free part of the window: 0 and 1 are its edges. */
function placeIn(frame: StageFrame, shot: Shot, points: readonly Vector3[]): { x: number; y: number }[] {
  const rig = createRig(createMotions(new DrivenClock()), { x: 0, y: 0, moving: false, dispose: () => undefined }, frame, true);
  rig.set(shot);
  rig.update(new DrivenClock());
  return points.map((point) => { const at = rig.screenOf(point); return { x: (at.x - frame.left) / freeWidth(frame), y: (at.y - frame.top) / freeHeight(frame) }; });
}
const inside = (places: readonly { x: number; y: number }[], slack = 0.012): boolean => places.every(({ x, y }) => x >= -slack && x <= 1 + slack && y >= -slack && y <= 1 + slack);

const HOOP = [new Vector3(-0.6, RIM_HEIGHT, 0), new Vector3(0.6, RIM_HEIGHT, 0), new Vector3(0, RIM_HEIGHT + 0.8, BOARD_Z)];
/** As tall as anybody gets. Whoever fits, everybody shorter fits too. */
const GIANT = statureFor(231);
const personAt = (x: number, z: number): Vector3[] => [new Vector3(x, 0, z), new Vector3(x, GIANT, z), new Vector3(x - 0.45, GIANT / 2, z), new Vector3(x + 0.45, GIANT / 2, z)];
const MYSTERY = personAt(0, MYSTERY_Z);
const viewWith = (guess: Vector3 | null, nearness: number, front: number, company: readonly Vector3[] = []): CourtView => ({ guess, focus: null, company, front, nearness, heat: 0 });
const BOARD = new Vector3(0, BOARD_SEEN, BOARD_Z);
const heightOf = (frame: StageFrame, shot: Shot): number => { const [feet, head] = placeIn(frame, shot, [new Vector3(0, 0, MYSTERY_Z), new Vector3(0, FIGURE_HEIGHT, MYSTERY_Z)]); return (feet?.y ?? 0) - (head?.y ?? 0); };
/** Places all over a zone that a guess may land on. */
const spotsIn = (zone: Zone, side: number): Vector3[] => {
  const [near, far] = ZONE_BAND[zone];
  return [near + 0.4, (near + far) / 2, Math.min(far - 0.3, 13)].flatMap((distance) => [-1, 0, 1].map((turn) => {
    const x = Math.max(-side, Math.min(side, turn * distance * 0.7));
    return new Vector3(x, 0, Math.max(MYSTERY_Z + Math.sqrt(Math.max(distance * distance - x * x, 0)), 0.6));
  }));
};

/** How far to the side anybody stands on this window. */
const side = (frame: StageFrame): number => 1.75 * Math.max(1, Math.min(2.2, freeWidth(frame) / freeHeight(frame)));

describe.each(WINDOWS)("the picture on %s", (_, frame) => {
  const aside = Math.min(1.75, side(frame));

  it("holds the hoop and the mystery player of an empty court", () => {
    expect(inside(placeIn(frame, restShot(frame), [...HOOP, ...MYSTERY]))).toBe(true);
  });

  it.each(ZONES)("holds hoop, mystery player and the newest guess in the %s zone, however close the round is", (zone) => {
    for (const nearness of [0, 0.5, 1]) for (const feet of spotsIn(zone, aside)) {
      const shot = courtShot(frame, viewWith(feet, nearness, Math.max(feet.z, 8)));
      expect(inside(placeIn(frame, shot, [...HOOP, ...MYSTERY, ...personAt(feet.x, feet.z)])), `${zone} at ${feet.toArray().map((n) => n.toFixed(1)).join()}, nearness ${nearness}`).toBe(true);
    }
  });

  it.each(ZONES)("keeps them while the camera answers a landing in the %s zone", (zone) => {
    const { push, yaw, pitch, lens } = ACCENTS[zone];
    for (const feet of spotsIn(zone, aside)) {
      const home = courtShot(frame, viewWith(feet, 0, feet.z));
      const close = landingShot(frame, feet, { yaw: yaw * Math.max(-1, Math.min(1, feet.x / 1.5)), pitch, lens });
      expect(inside(placeIn(frame, mixShot(home, close, push), [...HOOP, ...MYSTERY, ...personAt(feet.x, feet.z)]), 0.05), `${zone} at ${feet.toArray().map((n) => n.toFixed(1)).join()}`).toBe(true);
    }
  });
});

describe("the mystery player", () => {
  it.each(WINDOWS)("is big enough to be the star on %s", (_, frame) => {
    expect(heightOf(frame, restShot(frame))).toBeGreaterThan(0.17);
  });
});

/** Everything with room for a sheet below, where the pictures that stay are looked at. */
const TABLES = WINDOWS.filter(([, frame]) => !frame.keyboard);
describe.each(TABLES)("a picture that stays, on %s", (_, frame) => {
  const crowded = [new Vector3(-side(frame), 0, 14.2), new Vector3(side(frame), 0, 13), new Vector3(0.5, 0, 8), new Vector3(-1.4, 0, 3), new Vector3(1.4, 0, 2.4)];

  it("holds everybody on the court, with the board at the top and no empty wall above it", () => {
    const shot = courtShot(frame, viewWith(crowded[4] ?? null, 1, 14.2, crowded));
    expect(inside(placeIn(frame, shot, crowded.flatMap((feet) => personAt(feet.x, feet.z))))).toBe(true);
    expect(placeIn(frame, shot, [BOARD])[0]?.y).toBeLessThan(0.1);
  });

  it.each([-1, 1])("shows how far half court is, on side %i, without making the mystery player tiny", (turn) => {
    const feet = new Vector3(turn * side(frame), 0, 14.4);
    const shot = lonelyShot(frame, feet);
    expect(inside(placeIn(frame, shot, [...personAt(feet.x, feet.z), ...MYSTERY]))).toBe(true);
    expect(placeIn(frame, shot, [BOARD])[0]?.y).toBeLessThan(0.06);
    expect(heightOf(frame, shot) / heightOf(frame, restShot(frame))).toBeGreaterThan(0.6);
  });

  it("shows whoever was found from head to shoes with air above the hair, even the tallest", () => {
    const shot = foundShot(frame, [standing(new Vector3(0, 0, MYSTERY_Z), GIANT).body("end", "end", "whole")], GIANT);
    const [head, shoes] = placeIn(frame, shot, [new Vector3(0, GIANT, MYSTERY_Z), new Vector3(0, 0, MYSTERY_Z)]);
    expect(head?.y).toBeGreaterThan(0.06);
    expect(shoes?.y).toBeLessThan(0.97);
    expect((shoes?.y ?? 0) - (head?.y ?? 0)).toBeGreaterThan(0.6);
  });
});
