import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from "three";
import { fontOf, whenFacesArrive } from "./faces";
import type { Face } from "./faces";

export type Pen = CanvasRenderingContext2D;
export interface Box { x: number; y: number; width: number; height: number }

/** A small picture drawn on a 2D canvas and used as a printing plate. It is drawn again when the typefaces arrive. */
export interface Plate { readonly texture: CanvasTexture; dispose(): void }

export function createPlate(width: number, height: number, ground: string, paint: (pen: Pen, width: number, height: number) => void): Plate {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.round(width));
  canvas.height = Math.max(2, Math.round(height));
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("no 2d canvas");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  const draw = (): void => {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = ground;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    paint(pen, canvas.width, canvas.height);
    texture.needsUpdate = true;
  };
  draw();
  const forget = whenFacesArrive(draw);
  return { texture, dispose: () => { forget(); texture.dispose(); } };
}

let ruler: Pen | null = null;
/** How wide a letter is for its height, in its own typeface. */
export function proportion(text: string, face: Face): number {
  ruler ??= document.createElement("canvas").getContext("2d");
  if (!ruler) return 0.7;
  ruler.font = fontOf(face, 100);
  const seen = ruler.measureText(text);
  const wide = seen.actualBoundingBoxLeft + seen.actualBoundingBoxRight;
  const high = seen.actualBoundingBoxAscent + seen.actualBoundingBoxDescent;
  return high > 0 ? wide / high : 0.7;
}

/** Set the pen so that the text fills the box as far as its proportions allow. Gives the point to write it at, for `textAlign` left. */
export function fitText(pen: Pen, text: string, face: Face, box: Box): { x: number; y: number; size: number } {
  pen.textAlign = "left";
  pen.textBaseline = "alphabetic";
  pen.font = fontOf(face, 100);
  let seen = pen.measureText(text);
  const wide = Math.max(1, seen.actualBoundingBoxLeft + seen.actualBoundingBoxRight);
  const high = Math.max(1, seen.actualBoundingBoxAscent + seen.actualBoundingBoxDescent);
  const size = 100 * Math.min(box.width / wide, box.height / high);
  pen.font = fontOf(face, size);
  seen = pen.measureText(text);
  return {
    x: box.x + box.width / 2 + (seen.actualBoundingBoxLeft - seen.actualBoundingBoxRight) / 2,
    y: box.y + box.height / 2 + (seen.actualBoundingBoxAscent - seen.actualBoundingBoxDescent) / 2,
    size,
  };
}
