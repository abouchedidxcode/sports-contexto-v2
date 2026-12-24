"use client";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/shantell-sans/bnce.css";
import { band, freehand, scrap, scribble, sheet, smoothPoints, starry, tick, zigzag } from "@/collage/draw";
import type { Point } from "@/collage/draw";
import type { Palette } from "@/collage/contract/palettes";
import { Bench } from "../Bench";
import type { Paint } from "../Bench";
import { fillWith, tableOf } from "./tools";

const curve = (points: readonly Point[]): Point[] => smoothPoints(points, 12);
const HAND = "'Shantell Sans Variable'";
const LETTER = "'Archivo Variable'";

function words(context: CanvasRenderingContext2D, text: string, x: number, y: number, turn: number, size: number, colour: string, family = LETTER): void {
  context.save();
  context.translate(x, y);
  context.rotate((turn * Math.PI) / 180);
  context.font = `${family === HAND ? 700 : 800} ${size}px ${family}`;
  if (family === LETTER) context.fontStretch = "semi-condensed";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = colour;
  context.fillText(text, 0, 0);
  context.restore();
}

/** The approved phone page, built from this kit alone and at the same places, so both can lie side by side. The people and the hoop belong to others. */
const page = ({ spot1, spot2, on1, on2, ink }: Palette): Paint => (context, store, scale) => {
  fillWith(context, store, { stock: "black", wear: 1, seed: "wall" });
  const table = tableOf(context, store, scale);
  const lines = (points: readonly Point[], width: number): void => {
    context.save();
    context.strokeStyle = ink;
    context.lineWidth = width;
    context.beginPath();
    points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.stroke();
    context.restore();
  };
  // The floor: sheets torn along curves, each one lying on the one before.
  table.paper(0, 0, 0, band(curve([[-12, 204], [90, 196], [220, 201], [402, 195]]), [[402, 560], [-12, 560]], { seed: "floor", depth: 5, lip: 2.4 }), { tint: spot1, wear: 1, folds: 1, seed: 4 });
  table.paper(0, 0, 0, band(curve([[402, 510], [300, 494], [200, 488], [92, 500], [-12, 526]]), [[-12, 226], [402, 226]], { seed: "boards", depth: 7, lip: 6 }), { stock: "maple", wear: 0.7, folds: 1, seed: 5 });
  table.paper(0, 0, 0, band(curve([[402, 352], [330, 400], [214, 428], [92, 402], [-12, 340]]), [[-12, 226], [402, 226]], { seed: "outer", depth: 8, lip: 6 }), { tint: spot2, wear: 1, folds: 2, seed: 9 });
  table.paper(0, 0, 0, band(curve([[310, 226], [306, 290], [262, 322], [196, 336], [126, 312], [84, 226]]), [[84, 226], [310, 226]], { seed: "key", depth: 8, lip: 5 }), { tint: spot1, wear: 1, folds: 2, seed: 14 });
  lines(curve([[42, 226], [28, 290], [100, 356], [200, 380], [300, 354], [366, 286], [346, 226]]), 2.6);
  table.paper(0, 0, 0, band(curve([[-12, 552], [120, 540], [236, 506], [330, 498], [402, 484]]), [[402, 700], [-12, 700]], { seed: "night", depth: 8, lip: 5 }), { stock: "black", wear: 1, seed: 21 });
  table.ink(14, 306, 0, scribble(74, 50, { width: 2.6, seed: 4, passes: 4, nib: "pen" }), { dense: 0.9 });
  table.ink(340, 274, 0, scribble(28, 30, { width: 2.2, seed: 9, passes: 4, nib: "pen" }), { dense: 0.9 });
  table.ink(301, 72, 0, zigzag(58, 48, { width: 2.4, seed: 3, peaks: 3 }), { colour: spot2 });
  // The chain at the top.
  table.sheet(60, -8, 0, { width: 268, height: 56, seed: "chain", edges: { left: "torn", right: "torn", bottom: "torn" }, depth: 5, lip: 2.4 }, { wear: 0.5, seed: 31 });
  for (let i = 0; i < 7; i++) {
    const [x, y] = [89 + i * 35.2, 22];
    const dashes = Array.from({ length: 9 }, (_, dash) => Array.from({ length: 5 }, (__, step): Point => { const turn = (dash + step * 0.15) * ((Math.PI * 2) / 9) + i; return [11 + Math.cos(turn) * 11, 11 + Math.sin(turn) * 11]; }));
    const ring = (): void => table.ink(x - 11, y - 11, 0, freehand(dashes, { width: 2.1, seed: i + 1 }), { dense: 0.96 });
    if (i === 0) ring();
    if (i === 0) table.paper(x, y, -4, scrap(starry(0, 0, 15, 6.6).line, ["cut"], { seed: 3 }), { tint: spot2, wear: 0.4, lift: 0.5 });
    if (i === 1) table.paper(x - 12, y - 12, 0, scrap(Array.from({ length: 14 }, (_, k): Point => [12 + Math.cos(k * 0.449) * 12, 12 + Math.sin(k * 0.449) * 12]), ["cut"], { seed: 9 }), { tint: spot2, wear: 0.4, lift: 0.4 });
    if (i > 0) ring();
    if (i < 2) table.ink(x - 6, y - 11, 0, tick(16, { width: 4, seed: i + 3 }));
  }
  // The clock, the label and the tags.
  table.sheet(25, 63, -2, { width: 76, height: 66, seed: "clock", depth: 5, lip: 2.6 }, { tint: spot1, wear: 1, folds: 1 });
  table.sheet(31, 69, -2, { width: 65, height: 54, seed: 71, edges: "cut" }, { stock: "black", wear: 0.8, lift: 0.4 });
  table.tape(12, 78, -40, { length: 36, width: 17, seed: 4 });
  table.tape(76, 126, -38, { length: 38, width: 17, seed: 7 });
  table.paper(24, 136, 0, scrap([[2, 14], [112, 0], [115, 22], [104, 34], [102, 52], [28, 68], [23, 46], [0, 40]], ["torn"], { seed: "guard", depth: 6, lip: 4.6 }), { tint: spot2, wear: 1, folds: 3, seed: 8 });
  words(context, "Shooting", 81, 160, -6, 21, on2);
  words(context, "guard", 86, 181, -6, 21, on2);
  table.sheet(302, 162, -4, { width: 42, height: 28, seed: 38, depth: 3, lip: 1.5 }, { wear: 0.4 });
  table.tape(327, 164, -38, { length: 30, width: 14, seed: 12 });
  words(context, "#2", 321, 177, -4, 17, ink, HAND);
  table.sheet(64, 270, -2, { width: 42, height: 27, seed: 6, depth: 3, lip: 1.5 }, { wear: 0.4 });
  words(context, "#6", 84, 284, -3, 17, ink, HAND);
  table.sheet(53, 409, -4, { width: 55, height: 30, seed: 510, depth: 3, lip: 1.5 }, { wear: 0.4 });
  table.tape(40, 420, -36, { length: 28, width: 14, seed: 22 });
  words(context, "#510", 80, 424, -4, 18, ink, HAND);
  table.paper(340, 388, 6, scrap(starry(0, 0, 20, 11.4, 14).line, ["cut"], { seed: 5 }), { tint: spot1, thin: 0.35, wear: 0.4, lift: 0.7 });
  // The form.
  table.sheet(17, 512, 0, { width: 354, height: 200, seed: "form", edges: { top: "torn", left: "torn", right: "torn", bottom: "straight" }, depth: 7, lip: 3 }, { wear: 0.6, folds: 1, seed: 40, lift: 1.4 });
  table.tape(31, 505, -1, { length: 86, width: 27, seed: 6, crumple: 1.4, ends: "hand" });
  table.staple(35, 534, -46, { seed: 3 });
  table.staple(354, 534, 42, { seed: 4 });
  table.staple(29, 666, 88, { seed: 5 });
  table.sheet(44, 541, 0.4, { width: 300, height: 55, seed: "field", depth: 3, lip: 1.8 }, { stock: "black", wear: 0.8, lift: 0.8 });
  table.sheet(49, 545, 0.2, { width: 291, height: 46, seed: 81, edges: { top: "torn", bottom: "torn" }, depth: 2.4, lip: 1 }, { lift: 0.4 });
  words(context, "Guess the player", 195, 570, -0.5, 33, ink);
  table.sheet(199, 610, 1, { width: 154, height: 64, seed: "hint", depth: 5, lip: 2.4 }, { tint: spot2, wear: 1, folds: 1 });
  table.sheet(209, 617, -1.4, { width: 133, height: 50, seed: 91, edges: "cut" }, { tint: spot1, wear: 1, folds: 2, lift: 0.7, rubbed: 0.7, ear: { corner: "ne", size: 15 } });
  words(context, "Hint", 276, 642, -2, 33, on1);
  table.tape(182, 644, -40, { length: 40, width: 18, seed: 14 });
  table.tape(318, 676, -40, { length: 42, width: 18, seed: 15 });
};

export const Spread = ({ palette }: { palette: Palette }): React.ReactElement => <Bench width={390} height={693} paint={page(palette)} />;
