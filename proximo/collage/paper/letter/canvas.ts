import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from "three";

/** A picture drawn on a 2D canvas and used as an ink plate: white paper, black ink. */
export interface Plate { readonly canvas: HTMLCanvasElement; readonly pen: CanvasRenderingContext2D; readonly texture: CanvasTexture }

export function createPlate(width: number, height: number): Plate {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.round(width));
  canvas.height = Math.max(2, Math.round(height));
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("no 2d canvas");
  pen.fillStyle = "#ffffff";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  return { canvas, pen, texture };
}

/** Write one line as large as the box allows, in the middle. */
export function writeCentred(plate: Plate, text: string, font: (size: number) => string, box: { x: number; y: number; width: number; height: number }, ink = "#000000"): void {
  const { pen } = plate;
  let size = box.height * 1.3;
  pen.font = font(size);
  let measured = pen.measureText(text);
  const tall = (): number => measured.actualBoundingBoxAscent + measured.actualBoundingBoxDescent || size;
  size *= Math.min(box.width / Math.max(1, measured.width), box.height / tall());
  pen.font = font(size);
  measured = pen.measureText(text);
  pen.fillStyle = ink;
  pen.textBaseline = "alphabetic";
  pen.textAlign = "center";
  pen.fillText(text, box.x + box.width / 2, box.y + box.height / 2 + (measured.actualBoundingBoxAscent - measured.actualBoundingBoxDescent) / 2);
}
