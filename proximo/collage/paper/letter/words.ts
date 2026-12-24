import { Group } from "three";
import type { Texture } from "three";
import type { LetterOptions, Piece } from "../../contract/paper";
import { snipped } from "../cut/outline";
import type { PressRoom } from "../piece";
import { createPiece } from "../piece";
import { STOCK_TINT, INK } from "../press/material";
import { hashText, seeded } from "../seed";
import { createPlate, writeCentred } from "./canvas";

const HAND = (size: number): string => `700 ${size}px "Marker Felt", "Comic Sans MS", cursive`;
const FACES: readonly ((size: number) => string)[] = [
  (size) => `900 ${size}px "Arial Black", Impact, sans-serif`,
  (size) => `700 ${size}px Georgia, "Times New Roman", serif`,
  (size) => `400 ${size}px Impact, "Arial Narrow Bold", sans-serif`,
  (size) => `700 ${size}px "Courier New", monospace`,
  (size) => `italic 900 ${size}px "Helvetica Neue", Arial, sans-serif`,
];

const tagPlate = (text: string, ratio: number): Texture => {
  const plate = createPlate(128 * ratio, 128);
  writeCentred(plate, text, HAND, { x: plate.canvas.width * 0.12, y: 26, width: plate.canvas.width * 0.76, height: 76 }, "#17120f");
  return plate.texture;
};

const writing = new WeakMap<Piece, Texture>();

export function createTag(room: PressRoom, text: string, options: { height?: number; tint?: string } = {}): Piece {
  const height = options.height ?? 0.42;
  const width = height * (0.9 + Math.max(2, text.length) * 0.42);
  const ink = tagPlate(text, width / height);
  const piece = createPiece(room, { height, width, origin: [0.5, 0.5], torn: ["top", "right", "bottom", "left"], thickness: 0.012, print: { ink, paper: options.tint ?? STOCK_TINT.cream } });
  writing.set(piece, ink);
  const dispose = piece.dispose.bind(piece);
  piece.dispose = () => { writing.get(piece)?.dispose(); dispose(); };
  return piece;
}

export function rewriteTag(tag: Piece, text: string): void {
  const ink = tagPlate(text, tag.width / tag.height);
  tag.print({ ink });
  writing.get(tag)?.dispose();
  writing.set(tag, ink);
}

/** Ransom-note lettering: every letter from another magazine. */
export function createLetters(room: PressRoom, word: string, options: LetterOptions): { object: Group; letters: Piece[] } {
  const { size, palette } = options;
  const random = seeded(hashText(word));
  const papers = [[palette.spot1, palette.on1], [palette.cream, INK], [palette.spot2, palette.on2], [palette.night, palette.cream], [palette.news, INK]] as const;
  const object = new Group();
  const letters: Piece[] = [];
  let at = 0;
  let last = -1;
  [...word].forEach((letter, index) => {
    if (letter === " ") { at += size * 0.42; return; }
    let face = Math.floor(random() * FACES.length);
    if (face === last) face = (face + 1) % FACES.length;
    last = face;
    const [paper, inkTone] = papers[(index + Math.floor(random() * 2)) % papers.length] as (typeof papers)[number];
    const height = size * (0.92 + random() * 0.22);
    const width = height * (letter === "I" || letter === "1" ? 0.55 : letter === "W" || letter === "M" ? 1.05 : 0.82);
    const plate = createPlate((160 * width) / height, 160);
    writeCentred(plate, letter, FACES[face] as (size: number) => string, { x: plate.canvas.width * 0.14, y: 24, width: plate.canvas.width * 0.72, height: 112 });
    const piece = createPiece(room, { shape: { aspect: width / height, outline: snipped(0.07, random() * 1e9) }, height, origin: [0.5, 0.5], thickness: 0.02, flex: 3, print: { ink: plate.texture, paper, inkTone, loud: 1 } });
    const dispose = piece.dispose.bind(piece);
    piece.dispose = () => { plate.texture.dispose(); dispose(); };
    piece.object.position.set(at + width / 2, (random() - 0.5) * size * 0.12, index * 0.004);
    piece.object.rotation.z = (random() - 0.5) * 0.16;
    at += width * 0.94;
    object.add(piece.object);
    letters.push(piece);
  });
  for (const piece of letters) piece.object.position.x -= at / 2;
  return { object, letters };
}

/** Block letters for a chest: white paper, black ink. */
export function jerseyPlate(code: string): Texture {
  const plate = createPlate(256, 128);
  writeCentred(plate, code.slice(0, 3).toUpperCase(), (size) => `900 ${size}px "Arial Black", Impact, sans-serif`, { x: 12, y: 14, width: 232, height: 100 });
  return plate.texture;
}
