import { CanvasTexture, LinearFilter, type Texture } from "three";

/** Block letters as lines on a grid four wide and six high, corners cut like on a team shirt. */
const LETTERS: Record<string, readonly string[]> = {
  A: ["06 01 10 30 41 46", "03.5 43.5"], B: ["00 30 41 42 33 44 45 36 06 00", "03 33"], C: ["41.5 41 30 10 01 05 16 36 45 44.5"], D: ["00 30 41 45 36 06 00"],
  E: ["40 00 06 46", "03 33"], F: ["40 00 06", "03 33"], G: ["41.4 41 30 10 01 05 16 36 45 43.3 2.33.3"], H: ["00 06", "40 46", "03 43"], I: ["20 26"], J: ["40 45 36 16 05 04.2"],
  K: ["00 06", "40 03.7", "1.62.7 46"], L: ["00 06 46"], M: ["06 00 23.2 40 46"], N: ["06 00 46 40"], O: ["10 30 41 45 36 16 05 01 10"], P: ["06 00 30 41 42.6 33.6 03.6"],
  Q: ["10 30 41 45 36 16 05 01 10", "2.64.4 46"], R: ["06 00 30 41 42.4 33.4 03.4", "2.23.4 46"], S: ["41.4 41 30 10 01 02 13 33 44 45 36 16 05 04.6"], T: ["00 40", "20 26"],
  U: ["00 05 16 36 45 40"], V: ["00 26 40"], W: ["00 16 22.8 36 40"], X: ["00 46", "40 06"], Y: ["00 23 40", "23 26"], Z: ["00 40 06 46"],
};
const WIDE = 512; const HIGH = 200;
/** Width over height of the box the letters are drawn in. */
export const LETTER_BOX = WIDE / HIGH;
const GRID = 25; const TALL = 24;
const wideOf = (letter: string): number => (letter === "I" ? 0 : 4) * GRID;

/** "2.43.4" is x 2.4, y 3.4. */
function spot(text: string): readonly [number, number] {
  const cut = /^(\d(?:\.\d)?)(\d(?:\.\d)?)$/.exec(text);
  return cut ? [Number(cut[1]), Number(cut[2])] : [0, 0];
}

/** A code of up to three letters. Red is the letter, green its outline. */
export function letterTexture(code: string): Texture {
  const canvas = document.createElement("canvas"); canvas.width = WIDE; canvas.height = HIGH;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = "#000"; pen.fillRect(0, 0, WIDE, HIGH);
    pen.lineJoin = "miter"; pen.miterLimit = 3;
    const word = [...code.toUpperCase().slice(0, 3)]; const gap = 58;
    const total = word.reduce((sum, letter) => sum + wideOf(letter), 0) + gap * (word.length - 1);
    for (const [width, colour] of [[47, "#0f0"], [30, "#f00"]] as const) {
      pen.strokeStyle = colour; pen.lineWidth = width;
      pen.lineCap = width > 40 ? "square" : "butt";
      let left = (WIDE - total) / 2;
      for (const letter of word) {
        for (const line of LETTERS[letter] ?? []) {
          pen.beginPath();
          line.split(" ").forEach((mark, at, all) => {
            const [x, y] = spot(mark); let px = left + (letter === "I" ? 0 : x * GRID); let py = (HIGH - 6 * TALL) / 2 + y * TALL;
            /* The fill ends flat, a little short of the outline. */
            if (width < 40 && (at === 0 || at === all.length - 1)) { const [nx, ny] = spot(all[at === 0 ? 1 : at - 1] as string); const dx = (x - nx) * GRID; const dy = (y - ny) * TALL; const size = Math.hypot(dx, dy) || 1; px += (dx / size) * 15; py += (dy / size) * 15; }
            if (at === 0) pen.moveTo(px, py); else pen.lineTo(px, py);
          });
          pen.stroke();
        }
        left += wideOf(letter) + gap;
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearFilter; texture.magFilter = LinearFilter; texture.generateMipmaps = false;
  return texture;
}

/** Codes are few and come back all the time. */
export class LetterBox {
  private readonly made = new Map<string, Texture>();
  take(code: string): Texture {
    let texture = this.made.get(code);
    if (!texture) { texture = letterTexture(code); this.made.set(code, texture); }
    return texture;
  }
  dispose(): void { for (const texture of this.made.values()) texture.dispose(); this.made.clear(); }
}
