import type { Piece } from "../../contract/paper";
import type { PressRoom } from "../piece";
import { createPiece } from "../piece";
import { INK, STOCK_TINT } from "../press/material";
import { hashText, seeded } from "../seed";
import { createPlate } from "./canvas";
import type { Pen, Plate } from "./canvas";
import { fontOf, HAND } from "./faces";

/** Letters are 128 dots high on their plate, enough for a tag held close to the camera. */
const DOTS = 128;

/** Write a line by hand: every letter sits, leans and is as big as it happens to be. */
function write(pen: Pen, text: string, width: number, height: number): void {
  const random = seeded(hashText(text) + 7);
  pen.fillStyle = "#000000";
  pen.textBaseline = "alphabetic";
  pen.textAlign = "left";
  pen.font = fontOf(HAND, 100);
  const letters = [...text];
  const step = (letter: string): number => pen.measureText(letter).width * 0.97;
  const long = letters.reduce((sum, letter) => sum + step(letter), 0);
  const size = 100 * Math.min((width * 0.80) / Math.max(1, long), (height * 0.60) / 74);
  let at = (width - (long * size) / 100) / 2;
  const base = height * 0.5 + size * 0.355;
  for (const letter of letters) {
    pen.font = fontOf(HAND, 100);
    const wide = (step(letter) * size) / 100;
    pen.save();
    pen.translate(at + wide / 2, base + (random() - 0.5) * size * 0.07);
    pen.rotate((random() - 0.5) * 0.10);
    pen.font = fontOf(HAND, size * (0.96 + random() * 0.10));
    pen.fillText(letter, -wide / 2, 0);
    pen.restore();
    at += wide;
  }
}

const tagPlate = (text: string, ratio: number): Plate => createPlate(DOTS * ratio, DOTS, "#ffffff", (pen, width, height) => write(pen, text, width, height));
const writing = new WeakMap<Piece, Plate>();

/** A scrap ripped off a sheet with a word written on it in marker. */
export function createTag(room: PressRoom, text: string, options: { height?: number; tint?: string } = {}): Piece {
  const height = options.height ?? 0.42;
  const width = height * (0.72 + Math.max(2, text.length) * 0.40);
  const plate = tagPlate(text, width / height);
  const piece = createPiece(room, { height, width, origin: [0.5, 0.5], torn: ["top", "right", "bottom", "left"], thickness: 0.012, print: { ink: plate.texture, paper: options.tint ?? STOCK_TINT.cream, inkTone: INK } });
  writing.set(piece, plate);
  const dispose = piece.dispose.bind(piece);
  piece.dispose = () => { writing.get(piece)?.dispose(); writing.delete(piece); dispose(); };
  return piece;
}

export function rewriteTag(tag: Piece, text: string): void {
  const plate = tagPlate(text, tag.width / tag.height);
  tag.print({ ink: plate.texture });
  writing.get(tag)?.dispose();
  writing.set(tag, plate);
}
