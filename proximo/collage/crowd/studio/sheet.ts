import { CELL, HEAD_VIEWS, type BodyEntry, type HeadEntry, type SheetTable } from "../print/table";
import { OUTFITS, stance } from "./bodies";
import { cutOut, type CutOut, type Tile } from "./cut";
import type { Darkroom } from "./darkroom";
import { CHIN_TO_CROWN, HEADS, whoseHead } from "./heads";
import { BODY_FRAME, HEAD_FRAME, SLOPE, bodyShot, headShot } from "./look";
import { POSES, posesOf, type Pose } from "./poses";

/** Photographs everybody in every pose and lays the cut-outs side by side on one sheet. */

const WIDTH = 2048;
const TALLEST = 4096;
const GAP = 2;
const DENSITY = { head: 150, body: 108 } as const;
const SAMPLES = 4;

interface Place { tile: Tile; x: number; y: number }

/** Shelves from tall to short, each tile on the shelf where it wastes least. */
function shelve(tiles: readonly Tile[]): { places: Map<Tile, Place>; height: number } {
  const order = tiles.map((tile, i) => ({ tile, i })).sort((one, two) => two.tile.height - one.tile.height || two.tile.width - one.tile.width || one.i - two.i);
  const shelves: { y: number; height: number; end: number }[] = [];
  const places = new Map<Tile, Place>();
  let height = 0;
  for (const { tile } of order) {
    const [wide, high] = [tile.width + GAP, tile.height + GAP];
    let best = shelves.filter((shelf) => shelf.end + wide <= WIDTH && shelf.height >= high).sort((one, two) => one.height - two.height || two.end - one.end)[0];
    if (!best) {
      best = { y: height, height: high, end: GAP };
      shelves.push(best);
      height += high;
    }
    places.set(tile, { tile, x: best.end, y: best.y });
    best.end += wide;
  }
  return { places, height };
}

const thousandths = (value: number): number => Math.round(value * 1000);

export interface MadeSheet { readonly table: SheetTable; readonly grey: Uint8Array; readonly filled: number }

export function printSheet(room: Darkroom): MadeSheet {
  const cuts: CutOut[] = [];
  const keep = (cut: CutOut): number => cuts.push(cut) - 1;
  const heads: HeadEntry[] = HEADS.map((head, i) => ({
    who: whoseHead(head), skin: head.skin, hat: head.hat !== undefined,
    views: HEAD_VIEWS.map((view) => keep(cutOut(room.expose("head", headShot(i, view, DENSITY.head, SAMPLES)), HEAD_FRAME, DENSITY.head, CHIN_TO_CROWN, true))),
  }));
  const bodies: BodyEntry[] = OUTFITS.map((outfit, i) => {
    const poses: Record<string, readonly [number, number, number, 0 | 1, number]> = {};
    for (const name of posesOf(i)) {
      const pose: Pose = POSES[name];
      const { neck } = stance(i, name);
      const cell = keep(cutOut(room.expose("body", bodyShot(i, name, DENSITY.body, SAMPLES)), BODY_FRAME, DENSITY.body, 1, false));
      poses[name] = [cell, thousandths(neck[0]), thousandths(neck[1] - neck[2] * SLOPE), pose.over ? 1 : 0, HEAD_VIEWS.indexOf(pose.head)];
    }
    return { who: outfit.who, poses };
  });

  const tiles = cuts.flatMap((cut) => [cut.photo, cut.far, ...(cut.colour ? [cut.colour] : [])]);
  const { places, height } = shelve(tiles);
  if (height > TALLEST) throw new Error(`the sheet is ${height} pixels tall, ${TALLEST} is the most`);
  const whole = Math.ceil(height / 256) * 256;
  const grey = new Uint8Array(WIDTH * whole);
  let filled = 0;
  for (const { tile, x, y } of places.values()) {
    filled += tile.width * tile.height;
    for (let row = 0; row < tile.height; row++) grey.set(tile.grey.subarray(row * tile.width, (row + 1) * tile.width), (y + row) * WIDTH + x);
  }
  const cells = cuts.flatMap((cut) => {
    const [photo, colour, far] = [places.get(cut.photo), cut.colour ? places.get(cut.colour) : undefined, places.get(cut.far)];
    if (!photo || !far) throw new Error("a tile was left out");
    const cell = [photo.x, photo.y, cut.photo.width, cut.photo.height, thousandths(cut.left), thousandths(cut.bottom), colour?.x ?? 0, colour?.y ?? 0, far.x, far.y];
    if (cell.length !== CELL) throw new Error("a cell has the wrong length");
    return cell;
  });
  return { table: { width: WIDTH, height: whole, density: DENSITY, heads, bodies, cells }, grey, filled: filled / (WIDTH * whole) };
}
