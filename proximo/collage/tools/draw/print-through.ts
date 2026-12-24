import type { Random } from "../../draw/seed";
import { clouds, Field } from "./field";

/**
 * The page on the other side: columns of words, back to front and soft, as they shine through newsprint. No letters, only their weight:
 * uprights, bowls and the gaps between words. 0 is bare paper, -1 is full ink.
 */
export function showThrough(size: number, random: Random): Field {
  const ink = new Field(size);
  const put = (x: number, y: number, wide: number, tall: number, strength: number): void => {
    for (let py = Math.floor(y); py < y + tall; py++) for (let px = Math.floor(x); px < x + wide; px++) {
      const cover = Math.min(1, px + 1 - x, x + wide - px) * Math.min(1, py + 1 - y, y + tall - py);
      if (cover > 0) { const at = ink.wrap(py) * size + ink.wrap(px); ink.data[at] = Math.max(ink.data[at] as number, cover * strength); }
    }
  };
  const columns = 2;
  const gutter = 18;
  const wide = size / columns;
  const pitch = size / 32;
  for (let column = 0; column < columns; column++) {
    const left = column * wide + gutter / 2;
    const measure = wide - gutter;
    for (let row = 0; row < 32; row++) {
      const last = random() < 0.16;
      const end = last ? measure * (0.3 + random() * 0.45) : measure;
      const tall = pitch * 0.42;
      const y = row * pitch + pitch * 0.3;
      let x = last ? 0 : random() < 0.12 ? pitch : 0;
      while (x < end - 4) {
        const letters = 2 + Math.floor(random() * random() * 9);
        for (let n = 0; n < letters && x < end; n++) {
          const kind = random();
          const step = 5.2 + random() * 2.4;
          const rise = kind < 0.2 ? tall * 0.55 : 0;
          const drop = kind > 0.9 ? tall * 0.5 : 0;
          put(left + measure - x - 1.6, y - rise, 1.5, tall + rise + drop, 1);
          if (kind > 0.25) put(left + measure - x - step + 1.3, y, 1.5, tall, 0.9);
          if (kind > 0.4) put(left + measure - x - step + 1.3, y + (random() < 0.5 ? 0 : tall - 1.3), step - 2.4, 1.3, 0.8);
          x += step;
        }
        x += 4.4 + random() * 1.6;
      }
    }
  }
  // Thin spots in the paper let more of it through.
  const thin = clouds(size, 7, 3, random).normal();
  return ink.blur(1.35).map((value, i) => -value * Math.max(0.25, Math.min(1.5, 0.85 + (thin.data[i] as number) * 0.4)));
}
