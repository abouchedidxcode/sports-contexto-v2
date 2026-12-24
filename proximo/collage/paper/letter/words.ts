import { Group } from "three";
import type { LetterOptions, Piece, Print } from "../../contract/paper";
import type { Palette } from "../../contract/palettes";
import { snipped } from "../cut/outline";
import type { PressRoom } from "../piece";
import { createPiece } from "../piece";
import type { Random } from "../seed";
import { hashText, seeded } from "../seed";
import { createPlate, fitText, proportion } from "./canvas";
import type { Box, Pen, Plate } from "./canvas";
import { BLOCK, CLIPPED } from "./faces";
import type { Face } from "./faces";

const DOTS = 192;
const WHITE = "#ffffff";
const BLACK = "#000000";

/** How one letter was printed in the magazine it comes from. `colour` letters are a spot ink with a black line and a black shadow. */
interface Clipping { paper: string; ink: string; colour?: 1 | 2; dotted?: boolean }

const clippings = (palette: Palette): readonly Clipping[] => [
  { paper: palette.spot1, ink: palette.on1 },
  { paper: palette.cream, ink: palette.ink },
  { paper: palette.night, ink: palette.cream },
  { paper: palette.spot2, ink: palette.on2 },
  { paper: palette.news, ink: palette.ink, dotted: true },
  { paper: palette.cream, ink: palette.ink, colour: 1 },
  { paper: palette.night, ink: palette.spot1 },
  { paper: palette.cream, ink: palette.ink, colour: 2 },
];

/** Rows of round dots that shrink from one corner to the other, as behind a headline on cheap paper. */
function rows(pen: Pen, width: number, height: number): void {
  const pitch = height / 15;
  pen.fillStyle = "#9b9b9b";
  for (let row = 0; row * pitch * 0.5 < height + pitch; row++) {
    for (let column = 0; column * pitch < width + pitch; column++) {
      const [x, y] = [(column + (row % 2) / 2) * pitch, row * pitch * 0.5];
      const share = Math.min(1, Math.max(0, (x / width + y / height) / 2));
      pen.beginPath();
      pen.arc(x, y, pitch * (0.06 + 0.36 * share), 0, Math.PI * 2);
      pen.fill();
    }
  }
}

/** The black plate, and for a letter in a spot ink the colour plate that goes under it. */
function press(letter: string, face: Face, clipping: Clipping, box: Box, width: number, height: number): { ink: Plate; key: Plate | null } {
  const line = height * 0.045;
  const ink = createPlate(width, height, WHITE, (pen) => {
    if (clipping.dotted) rows(pen, width, height);
    const { x, y } = fitText(pen, letter, face, box);
    pen.lineJoin = "round";
    if (clipping.dotted) { pen.strokeStyle = WHITE; pen.lineWidth = line * 2.4; pen.strokeText(letter, x, y); }
    pen.fillStyle = BLACK;
    if (!clipping.colour) { pen.fillText(letter, x, y); return; }
    pen.strokeStyle = BLACK;
    pen.lineWidth = line;
    pen.fillText(letter, x + line * 1.5, y + line * 1.5);
    pen.strokeText(letter, x + line * 1.5, y + line * 1.5);
    pen.strokeText(letter, x, y);
    pen.fillStyle = WHITE;
    pen.fillText(letter, x, y);
  });
  if (!clipping.colour) return { ink, key: null };
  const key = createPlate(width, height, BLACK, (pen) => {
    const { x, y } = fitText(pen, letter, face, box);
    pen.fillStyle = clipping.colour === 1 ? "#00ff00" : "#0000ff";
    pen.fillText(letter, x, y);
  });
  return { ink, key };
}

/** Never the same one twice in a row, and all of them before any comes back. */
function deck(size: number, random: Random): () => number {
  let left: number[] = [];
  let last = -1;
  return () => {
    if (!left.length) left = Array.from({ length: size }, (_, i) => i);
    let at = Math.floor(random() * left.length);
    if (left[at] === last && left.length > 1) at = (at + 1) % left.length;
    last = left.splice(at, 1)[0] as number;
    return last;
  };
}

/** Ransom-note lettering: every letter from another magazine, cut out with scissors or ripped out. */
export function createLetters(room: PressRoom, word: string, options: LetterOptions): { object: Group; letters: Piece[] } {
  const { size, palette } = options;
  const random = seeded(hashText(word) + hashText(palette.id));
  const papers = clippings(palette);
  const [nextFace, nextPaper] = [deck(CLIPPED.length, random), deck(papers.length, random)];
  const object = new Group();
  const letters: Piece[] = [];
  let at = 0;
  [...word].forEach((letter, index) => {
    if (letter === " ") { at += size * 0.42; return; }
    const face = CLIPPED[nextFace()] as Face;
    const clipping = papers[nextPaper()] as Clipping;
    /* A rip eats into the paper from every side, so those scraps are bigger around the same letter. */
    const ripped = random() < 0.28;
    const spare = ripped ? 1.2 : 1;
    const height = size * (0.94 + random() * 0.24) * spare;
    const fill = (0.66 + random() * 0.10) / spare;
    const wide = Math.min(1.25, Math.max(0.2, proportion(letter, face)));
    const width = height * (fill * wide + (ripped ? 0.36 : 0.24) + random() * 0.06);
    const [across, high] = [(DOTS * width) / height, DOTS];
    const side = ripped ? 0.15 : 0.08;
    const box: Box = { x: across * side, y: (high * (1 - fill)) / 2, width: across * (1 - side * 2), height: high * fill };
    const plates = press(letter, face, clipping, box, across, high);
    const print: Partial<Print> = { ink: plates.ink.texture, key: plates.key?.texture ?? null, paper: clipping.paper, inkTone: clipping.ink, spots: [palette.spot1, palette.spot2, palette.spot1], slip: 0.35, loud: 1, stock: "cream" };
    const cut = ripped ? { width, height, torn: ["top", "right", "bottom", "left"] as const } : { shape: { aspect: width / height, outline: snipped(0.05 + random() * 0.05, random() * 1e9) }, height };
    const piece = createPiece(room, { ...cut, origin: [0.5, 0.5], thickness: 0.02, flex: 3, crease: 0.5, print });
    const dispose = piece.dispose.bind(piece);
    piece.dispose = () => { plates.ink.dispose(); plates.key?.dispose(); dispose(); };
    piece.object.position.set(at + width / 2, (random() - 0.5) * size * 0.14, index * 0.004);
    piece.object.rotation.z = (random() - 0.5) * 0.18;
    at += width * 0.93;
    object.add(piece.object);
    letters.push(piece);
  });
  for (const piece of letters) piece.object.position.x -= at / 2;
  return { object, letters };
}

/** Block letters for a chest: white paper, black ink. */
export const jerseyPlate = (code: string): Plate => createPlate(256, 128, WHITE, (pen, width, height) => {
  const text = code.slice(0, 3).toUpperCase();
  const box: Box = { x: 12, y: 14, width: width - 24, height: height - 28 };
  const { x, y } = fitText(pen, text, BLOCK, box);
  pen.fillStyle = BLACK;
  pen.strokeStyle = BLACK;
  pen.lineJoin = "miter";
  pen.lineWidth = height * 0.035;
  pen.strokeText(text, x, y);
  pen.fillText(text, x, y);
});
