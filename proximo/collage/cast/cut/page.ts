import type { Texture } from "three";
import type { Piece, Point, StageContext } from "../../contract";
import { createRandom } from "../../engine/random";
import { drawn } from "./board";
import type { Sides } from "./sides";

/** A page out of the magazine, in court units. The player stands on the lower line, in the middle. */
export const PAGE = { width: 2.3, below: 0.3, above: 2.75 } as const;
const PAGE_TALL = PAGE.below + PAGE.above;
const PIXELS = 170;
const [WIDE, TALL] = [Math.round(PAGE.width * PIXELS), Math.round(PAGE_TALL * PIXELS)];

/** Columns of text nobody can read: bars where the words would be. */
function columns(pen: CanvasRenderingContext2D, random: () => number): void {
  pen.fillStyle = "#17120f";
  const bar = (x: number, y: number, width: number, height: number): void => { pen.fillRect(x, y, width, height); };
  let at = 16;
  while (at < WIDE - 40) { const word = 24 + random() * 60; bar(at, 18, Math.min(word, WIDE - 16 - at), 20); at += word + 12; }
  bar(16, 48, WIDE - 32, 3);
  pen.globalAlpha = 0.62;
  for (const left of [14, WIDE - 74]) for (let y = 66; y < TALL - 40; y += 9) {
    if (random() < 0.07) { y += 6; continue; }
    let x = left;
    while (x < left + 52) { const word = 5 + random() * 15; bar(x, y, Math.min(word, left + 60 - x), 4); x += word + 4; }
  }
  pen.globalAlpha = 1;
  bar(16, TALL - 24, WIDE - 32, 2);
}

/** First spot in green, second spot in blue: a block of colour behind the player and a stripe across it. */
function colours(pen: CanvasRenderingContext2D): void {
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, WIDE, TALL);
  pen.fillStyle = "#00ff00";
  pen.beginPath();
  pen.moveTo(88, 78); pen.lineTo(WIDE - 80, 64); pen.lineTo(WIDE - 90, TALL - 46); pen.lineTo(82, TALL - 34);
  pen.fill();
  pen.fillStyle = "#0000ff";
  pen.beginPath();
  pen.moveTo(80, TALL * 0.62); pen.lineTo(WIDE - 84, TALL * 0.46); pen.lineTo(WIDE - 86, TALL * 0.63); pen.lineTo(80, TALL * 0.79);
  pen.fill();
}

export interface PagePrint { ink: Texture | null; key: Texture | null; dispose(): void }
export function printPage(): PagePrint {
  const ink = drawn(WIDE, TALL, "page ink", (pen) => { pen.fillStyle = "#fff"; pen.fillRect(0, 0, WIDE, TALL); columns(pen, createRandom(77)); });
  const key = drawn(WIDE, TALL, "page colours", colours);
  return { ink, key, dispose: () => { ink?.dispose(); key?.dispose(); } };
}

/** The two halves of the page that are left over when the scissors have gone around the player. */
export function layPage(stage: StageContext, print: PagePrint, sides: Sides, seed: number): { left: Piece; right: Piece } {
  const random = createRandom(seed);
  const fraction = ([x, y]: Point): Point => [(x + PAGE.width / 2) / PAGE.width, (PAGE.above - y) / PAGE_TALL];
  const inside = ([x, y]: Point): Point => [Math.min(Math.max(x, -PAGE.width / 2 + 0.04), PAGE.width / 2 - 0.04), Math.min(Math.max(y, -PAGE.below + 0.04), PAGE.above - 0.04)];
  const middleTop = sides.left[0]?.[0] ?? 0;
  const middleBottom = sides.left[sides.left.length - 1]?.[0] ?? 0;
  /* The page was torn out of the magazine on its left side. */
  const torn = Array.from({ length: 17 }, (_, i): Point => [0.004 + random() * 0.022, 1 - i / 16]);
  const leftShape: Point[] = [...torn, fraction([middleTop, PAGE.above]), ...sides.left.map(inside).map(fraction), fraction([middleBottom, -PAGE.below])];
  const rightShape: Point[] = [fraction([middleTop, PAGE.above]), [1, 0], [1, 1], fraction([middleBottom, -PAGE.below]), ...[...sides.right].reverse().map(inside).map(fraction)];
  const make = (outline: readonly Point[]): Piece => stage.paper.piece({
    shape: { aspect: PAGE.width / PAGE_TALL, outline }, height: PAGE_TALL, origin: fraction([0, 0]), thickness: 0.008, flex: 5, back: "news",
    print: { stock: "news", ink: print.ink, key: print.key, spots: [stage.palette.spot1, stage.palette.spot2, stage.palette.cream] },
  });
  return { left: make(leftShape), right: make(rightShape) };
}
