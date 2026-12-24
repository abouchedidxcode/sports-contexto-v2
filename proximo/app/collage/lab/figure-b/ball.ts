import { DataTexture, LinearFilter } from "three";
import type { CutShape, Point } from "@/collage/contract/paper";

/** A seam drawing for the lab. The ball in the game belongs to the ball stream. */
export function basketball(): { shape: CutShape; flats: DataTexture; ink: DataTexture } {
  const n = 288,
    paint = new Uint8Array(n * n * 4),
    shade = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = 4 * (j * n + i),
        x = ((2 * i) / n - 1) / 0.91,
        y = ((2 * j) / n - 1) / 0.91;
      const r = Math.hypot(x, y);
      if (r > 1) continue;
      const z = Math.sqrt(1 - r * r);
      const line = Math.min(
        Math.abs(y - 0.23 * z),
        Math.abs(x + 0.38 * z),
        Math.abs(Math.abs(y - 0.14 * z) - 0.42 - 0.43 * (x + 0.5) ** 2),
      );
      paint.set([250, 106, 27, 0], k);
      shade.set([r > 0.94 || line < 0.033 ? 255 : 0, Math.max(0, Math.min(235, 98 + 121 * x - 115 * y - 73 * z)), 0, 255], k);
    }
  const ink = new DataTexture(shade, n, n),
    flats = new DataTexture(paint, n, n);
  for (const texture of [ink, flats]) {
    texture.minFilter = LinearFilter;
    texture.magFilter = LinearFilter;
    texture.needsUpdate = true;
  }
  const outline = Array.from({ length: 16 }, (_, i): Point => [
    0.5 + 0.499 * Math.cos((i * Math.PI) / 8),
    0.5 + 0.499 * Math.sin((i * Math.PI) / 8),
  ]);
  return { shape: { outline, aspect: 1 }, flats, ink };
}
