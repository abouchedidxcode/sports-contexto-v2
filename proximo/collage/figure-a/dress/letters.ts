import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Vector3, type Texture, type Vector4 } from "three";
import type { Paint } from "../../contract";
import { cloth, rgb } from "../print/colour";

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
    const word = [...code.toUpperCase().slice(0, 3)]; const gap = 62;
    const total = word.reduce((sum, letter) => sum + wideOf(letter), 0) + gap * (word.length - 1);
    for (const [width, colour] of [[56, "#0f0"], [35, "#f00"]] as const) {
      pen.strokeStyle = colour; pen.lineWidth = width;
      pen.lineCap = width > 45 ? "square" : "butt";
      let left = (WIDE - total) / 2;
      for (const letter of word) {
        for (const line of LETTERS[letter] ?? []) {
          pen.beginPath();
          line.split(" ").forEach((mark, at, all) => {
            const [x, y] = spot(mark); let px = left + (letter === "I" ? 0 : x * GRID); let py = (HIGH - 6 * TALL) / 2 + y * TALL;
            /* The fill ends flat, a little short of the outline. */
            if (width < 45 && (at === 0 || at === all.length - 1)) { const [nx, ny] = spot(all[at === 0 ? 1 : at - 1] as string); const dx = (x - nx) * GRID; const dy = (y - ny) * TALL; const size = Math.hypot(dx, dy) || 1; px += (dx / size) * 17; py += (dy / size) * 17; }
            if (at === 0) pen.moveTo(px, py); else pen.lineTo(px, py);
          });
          pen.stroke();
        }
        left += wideOf(letter) + gap;
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter; texture.magFilter = LinearFilter; texture.anisotropy = 4;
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

const CREAM = "#f7efdc"; const INK = "#1c1a19";
/** Lightness as the eye sees it, the way contrast is measured on the web. */
const lightness = (colour: Vector3): number => [colour.x, colour.y, colour.z].reduce((sum, value, i) => sum + ([0.2126, 0.7152, 0.0722][i] as number) * (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4), 0);
export const contrast = (a: Vector3, b: Vector3): number => { const [x, y] = [lightness(a), lightness(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Letters have to be read from the last row. */
export const READABLE = 4.5;

const probe = new Vector3();

/**
 * The team's own colours when they can be read on the shirt, otherwise cream, or ink on a light shirt. The fourth number says whether the outline is
 * ink (around light letters) or bare paper (around dark ones on a coloured shirt). Returns letter against shirt.
 */
export function letterColour(paint: Paint, shirt: Vector3, into: Vector4): number {
  const take = (): number => { into.set(probe.x, probe.y, probe.z, lightness(probe) > 0.1 || lightness(shirt) > 0.7 ? 1 : 0); return contrast(probe, shirt); };
  for (const hex of [paint.trim, paint.piping]) { cloth(hex, probe); if (contrast(probe, shirt) >= READABLE) return take(); }
  rgb(CREAM, probe);
  if (contrast(probe, shirt) >= 3) return take();
  rgb(INK, probe);
  return take();
}
