import type { Theme, ToneName } from "../../theme/theme";
import type { EdgeKind } from "../contour";
import { tape } from "../fixings";
import { contrast } from "../ink";
import type { Job, TapeSpot } from "../looks";
import type { Draw, Sheet } from "../press";

/** What every painter needs: sensible paper, tape in the corners and halftone dots. */
export type PartialSheet = Pick<Sheet, "corners" | "kinds" | "tint"> & Partial<Sheet>;
export const ALL_TORN: readonly EdgeKind[] = ["torn"];
export const FIBRE_WHITE = "#f3ede0";
const FIBRE_CREAM = "#eee4cc";

const isDark = (tint: string): boolean => contrast(tint, "#fffaf0") > 12;
export const isPale = (tint: string): boolean => contrast(tint, "#fffaf0") < 1.7 && contrast(tint, "#f4e9d0") < 1.4;

export function paper(job: Job, part: PartialSheet): Sheet {
  const pale = isPale(part.tint);
  return { tear: { depth: 5, fibre: pale ? 3.2 : 3.6 }, core: pale ? FIBRE_CREAM : FIBRE_WHITE, lift: 1, age: pale ? 0.85 : 0.35, creases: 1, wear: pale ? 0 : 0.5, dark: isDark(part.tint), seed: job.seed, ...part };
}

export function tapes(draw: Draw, job: Job, spots: readonly TapeSpot[] | undefined): void {
  spots?.forEach((spot, i) => {
    const long = spot.long ?? 52;
    const x = spot.corner === "tl" || spot.corner === "bl" ? 6 : spot.corner === "top" ? job.width / 2 : job.width - 6;
    const y = spot.corner === "bl" || spot.corner === "br" ? job.height - 5 : 4;
    const turn = spot.turn ?? (spot.corner === "top" ? -2 : spot.corner === "tl" || spot.corner === "br" ? -42 : 42);
    tape(draw, { at: [x + (spot.dx ?? 0), y + (spot.dy ?? 0)], long, wide: Math.min(17, 9 + long / 7), turn, tint: spot.tint ? toneOf(job.theme, spot.tint).paper : undefined, seed: job.seed + i * 17, scale: job.scale });
  });
}

export const toneOf = (theme: Theme, name: ToneName): { paper: string; ink: string } => theme[name];

/** Halftone shading that fades out from the lower right corner. */
export function dots(draw: Draw, width: number, height: number, tint: string, reach = 0.75, pitch = 3.7): void {
  const step = pitch * Math.SQRT1_2;
  draw.fillStyle = tint;
  draw.beginPath();
  for (let row = 0; row * step < height + pitch; row++) {
    for (let column = 0; column * pitch < width + pitch; column++) {
      const x = column * pitch + (row % 2 ? pitch / 2 : 0);
      const y = row * step;
      const share = 1 - Math.hypot((width - x) / width, (height - y) / height) / reach;
      const size = Math.sqrt(Math.max(0, share)) * pitch * 0.42;
      if (size < 0.24) continue;
      draw.moveTo(x + size, y);
      draw.arc(x, y, size, 0, Math.PI * 2);
    }
  }
  draw.fill();
}
