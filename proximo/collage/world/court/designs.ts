import type { Palette } from "../../contract";
import { blend, over } from "../print/colour";

/** planks: long boards. paint: a painted slab outdoors. parquet: squares of strips. tiles: a clipped-together outdoor floor. chevron: boards in zigzag. */
export type FloorKind = "planks" | "paint" | "parquet" | "tiles" | "chevron";
export const FLOOR_KINDS: Record<FloorKind, number> = { planks: 0, paint: 1, parquet: 2, tiles: 3, chevron: 4 };
export type Drawing = "none" | "rays" | "rings" | "stripes" | "checks" | "dots";
export const DRAWINGS: Record<Drawing, number> = { none: 0, rays: 1, rings: 2, stripes: 3, checks: 4, dots: 5 };

/** One paper: its ink, the ink of every other board, how far they differ, how much wood shows, and a drawing in the second ink. */
export interface Band { ink: string; other: string; boards: number; grain: number; drawing?: Drawing; strength?: number }

export interface CourtDesign {
  floor: FloorKind;
  board: number;
  rays: number;
  /** far, deep, three, midrange, paint, rim, then the floor around the court. */
  bands: readonly [Band, Band, Band, Band, Band, Band, Band];
  cracks: readonly (readonly [number, number, number, number])[];
  /** The near edge of the page: how far its corners are gone, and how crooked the rip runs from left to right. */
  torn: readonly [number, number];
  /** How wild each edge is ripped: 1 by hand, near 0 cut with scissors. Same order, the page itself first. */
  rips: readonly [number, number, number, number, number, number];
}

const WOOD = "#f0dfbb";
const DARK_WOOD = "#d9b98a";
const KRAFT = "#cfae7c";

const band = (ink: string, other: string, boards: number, grain: number, drawing: Drawing = "none", strength = 0): Band => ({ ink, other, boards, grain, drawing, strength });
/** The same ink printed thin, so the paper lights it up from below. */
const thin = (ink: string, share: number, toward = "#ffe9b0"): string => blend(ink, toward, share);
const deep = (ink: string, share = 0.35): string => over(ink, "#c9857a", share);

const RIPS = [1, 1, 1, 0.12, 1, 0.9] as const;

const DESIGNS: readonly ((p: Palette) => CourtDesign)[] = [
  (p) => ({
    floor: "planks", board: 0.62, rays: 24, rips: RIPS, torn: [1.3, 0.05],
    bands: [
      band(WOOD, DARK_WOOD, 0.8, 1), band(thin(p.spot1, 0.18), p.spot1, 0.9, 0.7), band(p.spot2, blend(p.spot2, "#4fb3a6", 0.7), 0.75, 0.5), band(WOOD, DARK_WOOD, 0.95, 1),
      band(p.spot1, blend(p.spot1, "#f28a12", 0.55), 0.8, 0.5), band(p.spot2, deep(p.spot2), 0.5, 0.4), band(p.spot2, deep(p.spot2), 0.4, 0.3),
    ],
    cracks: [[-7.6, 7.2, -2.4, 6.1], [3.2, 4.6, 7.6, 5.6], [-6, -7, 7, -7.2]],
  }),
  (p) => ({
    floor: "paint", board: 1, rays: 20, rips: RIPS, torn: [1.6, -0.07],
    bands: [
      band(p.spot2, blend(p.spot2, p.cream, 0.42), 0.8, 0.1), band(KRAFT, "#e6cfa4", 0.9, 0.12), band(p.spot2, blend(p.spot2, p.spot1, 0.35), 0.8, 0.1), band(p.spot1, thin(p.spot1, 0.3), 0.75, 0.1),
      band(p.spot2, blend(p.spot2, p.cream, 0.3), 0.7, 0.1), band(p.spot1, deep(p.spot1), 0.6, 0.1), band(p.spot1, deep(p.spot1), 0.55, 0.1),
    ],
    cracks: [[-7.4, 9.8, 7.4, 8.2], [-4.2, 13, -1.8, 5.6], [2.2, 3.6, 7.6, 1.2]],
  }),
  (p) => ({
    floor: "parquet", board: 1.24, rays: 24, rips: RIPS, torn: [1.1, 0.09],
    bands: [
      band(p.spot2, blend(p.spot2, "#8c68dc", 0.8), 0.85, 0.5), band(WOOD, DARK_WOOD, 0.95, 1), band(p.spot2, blend(p.spot2, "#7f5cd2", 0.8), 0.9, 0.5), band(p.spot1, thin(p.spot1, 0.35), 0.9, 0.55),
      band(p.spot2, deep(p.spot2, 0.25), 0.7, 0.4), band(p.spot1, blend(p.spot1, "#9cc411", 0.6), 0.6, 0.4), band(p.spot2, deep(p.spot2, 0.3), 0.5, 0.3),
    ],
    cracks: [[-7.6, 5, -3.6, 4.4], [2.6, 7.6, 7.6, 8.6], [-5, -7, 6, -7.1]],
  }),
  (p) => ({
    floor: "planks", board: 0.56, rays: 24, rips: RIPS, torn: [1.4, 0.10],
    bands: [
      band(p.spot1, thin(p.spot1, 0.3, "#ffb45e"), 0.85, 0.6), band(WOOD, DARK_WOOD, 0.9, 1), band(p.spot2, blend(p.spot2, "#4a9dd6", 0.7), 0.85, 0.5), band("#f7941f", blend(p.spot1, "#f7941f", 0.25), 0.9, 0.6),
      band(p.spot1, deep(p.spot1, 0.3), 0.5, 0.4), band("#e4421a", "#f05a20", 0.6, 0.35), band(p.spot1, deep(p.spot1, 0.3), 0.45, 0.4),
    ],
    cracks: [[2.4, 4.4, 7.6, 5.3], [-7.6, 5.6, -2.2, 4.3], [-6.5, 11.2, -1, 12.4]],
  }),
  (p) => ({
    floor: "tiles", board: 0.74, rays: 18, rips: RIPS, torn: [1.7, 0.03],
    bands: [
      band(p.spot2, blend(p.spot2, "#6cc06a", 0.7), 0.8, 0), band(p.cream, blend(p.spot1, p.cream, 0.72), 0.7, 0, "stripes", 0.4), band(p.spot2, blend(p.spot2, "#7ccb62", 0.6), 0.7, 0), band(p.spot1, blend(p.spot1, "#f0709c", 0.7), 0.8, 0),
      band(p.spot2, over(p.spot2, "#c8e0a8", 0.7), 0.6, 0), band(p.spot1, deep(p.spot1), 0.5, 0), band(p.spot1, deep(p.spot1), 0.5, 0),
    ],
    cracks: [[-7.6, 3.4, -4, 2.6], [1.8, 11.8, 7.6, 10.4], [-4, -7, 7, -6.9]],
  }),
  (p) => ({
    floor: "paint", board: 1, rays: 28, rips: RIPS, torn: [1.2, -0.09],
    bands: [
      band(p.spot2, over(p.spot2, "#8f9adf", 0.6), 0.6, 0.1, "checks", 0.55), band(p.spot1, thin(p.spot1, 0.35), 0.8, 0.1), band(p.spot2, blend(p.spot2, "#5f74e6", 0.8), 0.8, 0.1), band(p.cream, "#e3d3a6", 0.8, 0.12),
      band(p.spot1, blend(p.spot1, "#f0a81a", 0.6), 0.7, 0.1), band(p.spot2, deep(p.spot2, 0.3), 0.5, 0.1), band(p.spot2, over(p.spot2, "#8f9adf", 0.7), 0.5, 0.1),
    ],
    cracks: [[-7.6, 11, -1.2, 9.4], [3.4, 6.6, 7.6, 7.8], [-7, -6.8, 5, -7.2]],
  }),
  (p) => ({
    floor: "chevron", board: 0.46, rays: 22, rips: RIPS, torn: [1.5, 0.06],
    bands: [
      band(p.spot1, deep(p.spot1, 0.35), 0.5, 0.4, "rays", 0.8), band(p.spot2, thin(p.spot2, 0.4), 0.9, 0.7), band(p.spot1, blend(p.spot1, "#ea5a3a", 0.8), 0.85, 0.5), band(WOOD, DARK_WOOD, 0.95, 1),
      band(p.spot2, blend(p.spot2, "#f7c648", 0.8), 0.8, 0.5), band(p.spot1, deep(p.spot1, 0.35), 0.55, 0.4), band(p.spot1, deep(p.spot1, 0.4), 0.5, 0.4),
    ],
    cracks: [[-7.6, 8.4, -3, 7.2], [2, 4.2, 7.6, 3.4], [-6, -7, 6, -7]],
  }),
];

export const courtDesign = (round: number, palette: Palette): CourtDesign => (DESIGNS[(Math.max(1, round) - 1) % DESIGNS.length] as (p: Palette) => CourtDesign)(palette);
