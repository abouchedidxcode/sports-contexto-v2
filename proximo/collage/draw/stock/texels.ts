import type { Picture, StockPixels } from "../raster/picture";

/** A stock ready for a shader: red tone, green and blue the slope across and down, alpha the height. 0.5 is neutral everywhere. `dkStock` reads it. */
export function stockTexels(stock: StockPixels): Uint8Array<ArrayBuffer> {
  const { size, rows, tone, relief } = stock;
  const out = new Uint8Array(size * rows * 4).fill(128);
  if (!tone || !relief) return out;
  for (let y = 0; y < rows; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const [left, right] = [relief[y * size + ((x + size - 1) % size)] as number, relief[y * size + ((x + 1) % size)] as number];
    const [above, below] = [relief[((y + rows - 1) % rows) * size + x] as number, relief[((y + 1) % rows) * size + x] as number];
    out[i * 4] = tone[i] as number;
    out[i * 4 + 1] = Math.max(0, Math.min(255, 128 + (right - left) * 0.75));
    out[i * 4 + 2] = Math.max(0, Math.min(255, 128 + (below - above) * 0.75));
    out[i * 4 + 3] = relief[i] as number;
  }
  return out;
}

/** Gives the clear pixels next to a cut edge the colour of the edge, so no dark seam shows when a picture is filtered on the stage. */
export function bled(picture: Picture, steps = 3): Picture {
  const { width, height } = picture;
  const data = new Uint8ClampedArray(picture.data);
  const isKnown = new Uint8Array(width * height);
  for (let i = 0; i < isKnown.length; i++) isKnown[i] = data[i * 4 + 3] ? 1 : 0;
  for (let step = 0; step < steps; step++) {
    const fresh: number[] = [];
    for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
      if (isKnown[i]) continue;
      const beside = x > 0 && isKnown[i - 1] ? i - 1 : x < width - 1 && isKnown[i + 1] ? i + 1 : y > 0 && isKnown[i - width] ? i - width : y < height - 1 && isKnown[i + width] ? i + width : -1;
      if (beside < 0) continue;
      for (let channel = 0; channel < 3; channel++) data[i * 4 + channel] = data[beside * 4 + channel] as number;
      fresh.push(i);
    }
    for (const i of fresh) isKnown[i] = 1;
  }
  return { ...picture, data };
}
