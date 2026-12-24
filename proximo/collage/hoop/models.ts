import type { Palette } from "../contract/palettes";
import type { Inks } from "./press/material";
import type { NetInks } from "./net/material";
import type { NetPlan } from "./net/shape";

/** What is different from round to round, besides the drawing of the board. */
export interface HoopModel {
  /** Width of the tower and of its foot, 1 is the big arena. */
  slim: number;
  foot: number;
  net: Omit<NetPlan, "deep">;
  board(palette: Palette): Inks;
  ropes(palette: Palette): NetInks;
  /** Torn paper rays behind the board. */
  rays: boolean;
}

const WOOD = "#cf9c5f";
const STEEL = "#b9b8b2";
const GLASS = "#1d2650";

const print = (palette: Palette, spot2: string, more: Partial<Inks> = {}): Inks => ({ paper: palette.cream, ink: palette.ink, spot1: palette.spot1, spot2, dot: "#94897b", shine: "#fffaf0", ...more });
const rope = (palette: Palette, more: Partial<NetInks> = {}): NetInks => ({ paper: palette.cream, ink: palette.ink, rope: "#fdf5e3", rim: palette.spot1, chain: false, ...more });
const model = (more: Partial<HoopModel>): HoopModel => ({
  slim: 1, foot: 1, net: { long: 1, wide: 1 }, rays: false, board: (palette) => print(palette, palette.spot2), ropes: (palette) => rope(palette), ...more,
});

const MODELS: readonly HoopModel[] = [
  model({ slim: 0.72, foot: 0.86, net: { long: 0.94, wide: 1.02 }, board: (palette) => print(palette, WOOD), ropes: (palette) => rope(palette, { rope: "#efe2c4" }) }),
  model({ slim: 0.5, foot: 0.74, net: { long: 0.9, wide: 1.04 }, board: (palette) => print(palette, STEEL), ropes: (palette) => rope(palette, { rope: "#d3d1c9", chain: true }) }),
  model({ slim: 0.8, foot: 0.88 }),
  model({}),
  model({ slim: 0.92, foot: 1.12 }),
  model({ slim: 0.84, foot: 0.96, board: (palette) => print(palette, GLASS, { dot: "#0c1130", shine: "#6d83ea" }) }),
  model({ slim: 1.06, foot: 1.12, rays: true }),
];
export const modelFor = (round: number): HoopModel => MODELS[Math.min(7, Math.max(1, round)) - 1] as HoopModel;
