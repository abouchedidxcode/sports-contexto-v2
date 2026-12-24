import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, type Texture } from "three";

/** Block letters, each a few straight strokes on a grid four wide and six high. */
type Strokes = readonly (readonly number[])[];
const ALPHABET: Readonly<Record<string, Strokes>> = {
  A: [[0, 0, 0, 4.6, 1.4, 6, 2.6, 6, 4, 4.6, 4, 0], [0, 2.4, 4, 2.4]],
  B: [[0, 0, 0, 6, 3, 6, 4, 5.2, 4, 3.9, 3.1, 3.1, 0, 3.1], [3.1, 3.1, 4, 2.3, 4, 0.8, 3, 0, 0, 0]],
  C: [[4, 4.2, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0, 4, 1, 4, 1.8]],
  D: [[0, 0, 0, 6, 2.8, 6, 4, 4.8, 4, 1.2, 2.8, 0, 0, 0]],
  E: [[4, 6, 0, 6, 0, 0, 4, 0], [0, 3, 3.1, 3]],
  F: [[4, 6, 0, 6, 0, 0], [0, 3, 3.1, 3]],
  G: [[4, 4.5, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0, 4, 1, 4, 2.8, 2.4, 2.8]],
  H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]],
  I: [[2, 0, 2, 6], [0.9, 0, 3.1, 0], [0.9, 6, 3.1, 6]],
  J: [[4, 6, 4, 1, 3, 0, 1, 0, 0, 1, 0, 1.9]],
  K: [[0, 0, 0, 6], [4, 6, 0, 2.3], [1.5, 3.6, 4, 0]],
  L: [[0, 6, 0, 0, 4, 0]],
  M: [[0, 0, 0, 6, 2, 3, 4, 6, 4, 0]],
  N: [[0, 0, 0, 6, 4, 0, 4, 6]],
  O: [[1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 1, 3, 0, 1, 0, 0, 1]],
  P: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 3.6, 3, 2.6, 0, 2.6]],
  Q: [[1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 1, 3, 0, 1, 0, 0, 1], [2.4, 1.8, 4.2, -0.2]],
  R: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 3.6, 3, 2.6, 0, 2.6], [2, 2.6, 4, 0]],
  S: [[4, 4.6, 4, 5, 3, 6, 1, 6, 0, 5, 0, 4, 1, 3.1, 3, 2.9, 4, 2, 4, 1, 3, 0, 1, 0, 0, 1, 0, 1.4]],
  T: [[0, 6, 4, 6], [2, 6, 2, 0]],
  U: [[0, 6, 0, 1, 1, 0, 3, 0, 4, 1, 4, 6]],
  V: [[0, 6, 2, 0, 4, 6]],
  W: [[0, 6, 0.9, 0, 2, 3.6, 3.1, 0, 4, 6]],
  X: [[0, 0, 4, 6], [0, 6, 4, 0]],
  Y: [[0, 6, 2, 3, 4, 6], [2, 3, 2, 0]],
  Z: [[0, 6, 4, 6, 0, 0, 4, 0]],
};
const WIDE = 256;
const HIGH = 128;

/** The franchise codes, drawn once each. Red is the letter, green the letter with its outline. */
export class Letters {
  private readonly known = new Map<string, Texture>();

  of(code: string): Texture {
    const found = this.known.get(code);
    if (found) return found;
    const canvas = document.createElement("canvas");
    canvas.width = WIDE;
    canvas.height = HIGH;
    const pen = canvas.getContext("2d");
    if (pen) {
      const letters = [...code.toUpperCase()].map((letter) => ALPHABET[letter]).filter((strokes): strokes is Strokes => strokes !== undefined);
      const advance = 6.3;
      const unit = Math.min(11.4, (WIDE - 34) / (advance * letters.length));
      pen.globalCompositeOperation = "lighter";
      pen.lineJoin = "miter";
      pen.miterLimit = 3;
      pen.lineCap = "square";
      const left = (WIDE - (advance * letters.length - 2.3) * unit) / 2;
      for (const [colour, width] of [["#00ff00", 2.7], ["#ff0000", 1.55]] as const) {
        pen.strokeStyle = colour;
        pen.lineWidth = width * unit;
        pen.beginPath();
        letters.forEach((strokes, index) => {
          for (const stroke of strokes) for (let i = 0; i < stroke.length; i += 2) {
            const x = left + ((stroke[i] as number) + index * advance) * unit;
            const y = HIGH / 2 - ((stroke[i + 1] as number) - 3) * unit;
            if (i === 0) pen.moveTo(x, y); else pen.lineTo(x, y);
          }
        });
        pen.stroke();
      }
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = NoColorSpace;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.anisotropy = 4;
    this.known.set(code, texture);
    return texture;
  }

  dispose(): void { for (const texture of this.known.values()) texture.dispose(); this.known.clear(); }
}
