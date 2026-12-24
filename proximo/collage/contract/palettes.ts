/**
 * Two loud spot colours per spread over cream paper, black ink and black construction paper.
 * `on1` and `on2` are the ink that stays readable on top of each spot.
 */
export interface Palette {
  id: string;
  spot1: string;
  spot2: string;
  on1: string;
  on2: string;
  cream: string;
  news: string;
  ink: string;
  night: string;
}

const paper = { cream: "#f4e9d0", news: "#ddd0b4", ink: "#17120f", night: "#1b1917" } as const;
const pair = (id: string, spot1: string, on1: string, spot2: string, on2: string): Palette => ({ id, spot1, spot2, on1, on2, ...paper });

export const COVER_PALETTE: Palette = pair("cover", "#f2661f", paper.ink, "#1a7fc4", paper.cream);

/** One per round, in order. Neighbours never share a colour. */
export const ROUND_PALETTES: readonly Palette[] = [
  pair("sunday", "#f8b913", paper.ink, "#0f7f7a", paper.cream),
  pair("sherbet", "#ea3d25", paper.cream, "#ef5aa5", paper.ink),
  pair("limeade", "#bfdc1e", paper.ink, "#5a34b3", paper.cream),
  pair("highway", "#f2661f", paper.ink, "#1a7fc4", paper.cream),
  pair("orchard", "#d81f63", paper.cream, "#1f9d57", paper.cream),
  pair("midnight", "#f0d21a", paper.ink, "#2b3fb8", paper.cream),
  pair("final", "#d3211c", paper.cream, "#f2a900", paper.ink),
];

/** Rounds count from 1. Round 0 is the cover. */
export const paletteFor = (round: number): Palette => (round < 1 ? COVER_PALETTE : ROUND_PALETTES[(round - 1) % ROUND_PALETTES.length] as Palette);
