import { CELL, HEAD_VIEWS, KIND, type BodyEntry, type GuestEntry, type HeadEntry, type SheetTable } from "../print/table";
import { OUTFITS, stance } from "./bodies";
import { cutOut, type CutOut, type Tile } from "./cut";
import type { Darkroom } from "./darkroom";
import { GUESTS } from "./guests";
import { CHIN_TO_CROWN, HEADS, headNumbers, whoseHead } from "./heads";
import { ABOVE_FRAME, BELOW_FRAME, BODY_FRAME, GUEST_HEAD as GUEST_HEAD_SIZE, HEAD_FRAME, SLOPE, THING_FRAME, bodyShot, guestNumbers, headShot } from "./look";
import { shelve } from "./pack";
import { POSES, posesOf, type Pose } from "./poses";

/** Photographs everybody in every pose and lays the cut-outs side by side on one sheet. */

const WIDTH = 2048;
const TALLEST = 4096;
/** Photo pixels in one world unit. Guests stand nearer, so they are photographed closer. Legs are mostly dark cloth. */
const DENSITIES = [100, 138, 162, 200, 106] as const;
const [BODY, HEAD, GUEST, GUEST_HEAD, LEGS] = [0, 1, 2, 3, 4] as const;
const SAMPLES = 4;
/** From an ankle to the floor. */
const SOLE = 0.092;

const thousandths = (value: number): number => Math.round(value * 1000);

export interface MadeSheet { readonly table: SheetTable; readonly grey: Uint8Array; readonly filled: number }
interface Taken { readonly cut: CutOut; readonly density: number; readonly kind: number }

export function printSheet(room: Darkroom): MadeSheet {
  const taken: Taken[] = [];
  const keep = (cut: CutOut, density: number, kind: number): number => taken.push({ cut, density, kind }) - 1;
  const face = (numbers: Parameters<typeof headShot>[0], density: number, size = CHIN_TO_CROWN): number =>
    keep(cutOut(room.expose("head", headShot(numbers, DENSITIES[density] ?? 0, SAMPLES, size)), HEAD_FRAME, DENSITIES[density] ?? 0, size, true), density, KIND.figure);
  const body = (frame: Parameters<typeof bodyShot>[0], numbers: Parameters<typeof bodyShot>[1], density: number, kind: number): number =>
    keep(cutOut(room.expose("body", bodyShot(frame, numbers, DENSITIES[density] ?? 0, SAMPLES)), frame, DENSITIES[density] ?? 0, 1, false), density, kind);

  const heads: HeadEntry[] = HEADS.map((head, i) => ({ who: whoseHead(head), skin: head.skin, hat: head.hat !== undefined, views: HEAD_VIEWS.map((view) => face(headNumbers(i, view), HEAD)) }));
  const bodies: BodyEntry[] = OUTFITS.map((outfit, i) => {
    const poses: Record<string, BodyEntry["poses"][string]> = {};
    for (const name of posesOf(i)) {
      const pose: Pose = POSES[name];
      const { neck, numbers } = stance(i, name);
      poses[name] = [body(BODY_FRAME, numbers, BODY, KIND.bench), thousandths(neck[0]), thousandths(neck[1] - neck[2] * SLOPE), pose.over ? 1 : 0, HEAD_VIEWS.indexOf(pose.head)];
    }
    return { who: outfit.who, poses };
  });
  const guests: GuestEntry[] = GUESTS.map((guest) => {
    const numbers = guestNumbers(guest);
    const own = new Map(Object.keys(guest.looks).map((view) => [view, face(numbers.head(view as (typeof HEAD_VIEWS)[number]), GUEST_HEAD, GUEST_HEAD_SIZE)]));
    const poses: Record<string, GuestEntry["poses"][string]> = {};
    for (const [name, pose] of Object.entries(guest.poses)) {
      const { neck, numbers: joints } = numbers.above(name);
      const [x, y, z] = pose.thing ?? [0, 0, 0];
      poses[name] = [body(ABOVE_FRAME, joints, GUEST, KIND.figure), thousandths(neck[0]), thousandths(neck[1] - neck[2] * SLOPE), pose.over ? 1 : 0, HEAD_VIEWS.indexOf(pose.head), thousandths(x), thousandths(y - z * SLOPE)];
    }
    const stands = body(BELOW_FRAME, numbers.below(false), LEGS, KIND.figure);
    return {
      name: guest.name, skin: guest.head.skin, views: HEAD_VIEWS.map((view) => own.get(view) ?? own.get("court") ?? 0), poses,
      legs: [stands, guest.leaps ? body(BELOW_FRAME, numbers.below(true), LEGS, KIND.figure) : stands],
      sole: thousandths(Math.min(guest.stands.left[1][1], guest.stands.right[1][1]) - SOLE),
      things: Object.fromEntries(Object.entries(guest.things ?? {}).map(([kind, shapes]) => [kind, shapes.map((_, i) => body(THING_FRAME, numbers.thing(kind, i), GUEST, KIND.thing))])),
    };
  });

  const { places, height } = shelve(taken.flatMap(({ cut }) => [cut.photo, cut.far, ...(cut.colour ? [cut.colour] : [])]), WIDTH);
  if (height > TALLEST) throw new Error(`the sheet is ${height} pixels tall, ${TALLEST} is the most, the tiles alone need ${Math.ceil([...places.keys()].reduce((sum, tile) => sum + tile.width * tile.height, 0) / WIDTH)}`);
  const whole = Math.ceil(height / 256) * 256;
  const grey = new Uint8Array(WIDTH * whole);
  let filled = 0;
  for (const [tile, { x, y }] of places) {
    filled += tile.width * tile.height;
    for (let row = 0; row < tile.height; row++) grey.set(tile.grey.subarray(row * tile.width, (row + 1) * tile.width), (y + row) * WIDTH + x);
  }
  const cells = taken.flatMap(({ cut, density, kind }) => {
    const [photo, colour, far] = [places.get(cut.photo), cut.colour ? places.get(cut.colour) : undefined, places.get(cut.far)];
    if (!photo || !far) throw new Error("a tile was left out");
    const cell = [photo.x, photo.y, cut.photo.width, cut.photo.height, thousandths(cut.left), thousandths(cut.bottom), colour?.x ?? 0, colour?.y ?? 0, far.x, far.y, density, kind];
    if (cell.length !== CELL) throw new Error("a cell has the wrong length");
    return cell;
  });
  return { table: { width: WIDTH, height: whole, densities: DENSITIES, heads, bodies, guests, cells }, grey, filled: filled / (WIDTH * whole) };
}
