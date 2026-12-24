import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, SRGBColorSpace, type Texture } from "three";

/** Draws a small picture once and hands it over as a texture. Null where there is no canvas, such as in a test. */
export function drawn(width: number, height: number, name: string, draw: (pen: CanvasRenderingContext2D) => void, colour = false): Texture | null {
  if (typeof document === "undefined") return null;
  const board = document.createElement("canvas");
  [board.width, board.height] = [width, height];
  const pen = board.getContext("2d");
  if (!pen) return null;
  pen.lineCap = "round";
  pen.lineJoin = "round";
  draw(pen);
  const texture = new CanvasTexture(board);
  texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  texture.name = name;
  return texture;
}
