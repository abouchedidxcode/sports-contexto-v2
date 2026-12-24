import type { Picture } from "./picture";

/** A finished picture as a canvas, for `drawImage`, a `CanvasTexture` or straight into the page. */
export function canvasOf(picture: Picture): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = picture.width;
  canvas.height = picture.height;
  canvas.getContext("2d")?.putImageData(new ImageData(picture.data, picture.width, picture.height), 0, 0);
  return canvas;
}

/** Puts a picture where its outline is, in the units of the context. */
export function stamp(context: CanvasRenderingContext2D, picture: Picture): void {
  context.drawImage(canvasOf(picture), picture.x, picture.y, picture.width / picture.scale, picture.height / picture.scale);
}
