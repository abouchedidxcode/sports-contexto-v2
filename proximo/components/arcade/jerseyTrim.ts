import { contrastRatio } from "./chipColors";
import { teamPalette } from "./teamColors";

/** Franchises whose jersey would otherwise match another team's exactly: their third colour leads instead of their second. */
const THIRD_COLOR_LEADS = new Set(["POR", "LAC"]);

/** Franchises that only appear in career paths (moved or renamed), as body, trim, piping. */
const HISTORIC: Record<string, [string, string, string]> = {
  SEA: ["#0b7a4b", "#ffc72c", "#ffffff"], BUF: ["#227ac6", "#ff933b", "#ffffff"], CIN: ["#21418d", "#de3244", "#ffffff"], SYR: ["#234cac", "#ffffff", "#ed3a42"],
};

const distance = (first: string, second: string): number => {
  const parts = (value: string): number[] => [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16));
  const other = parts(second);
  return Math.hypot(...parts(first).map((value, i) => value - (other[i] as number)));
};

export interface JerseyColors { body: string; trim: string; trim2: string }

/** Body, collar trim and side piping for a franchise. The trim is the second colour when it separates from the body, otherwise the third. */
export function franchiseJersey(franchise: string): JerseyColors {
  const [body, second, third] = HISTORIC[franchise] ?? teamPalette(franchise);
  const [lead, back] = THIRD_COLOR_LEADS.has(franchise) ? [third, second] : [second, third];
  const separates = contrastRatio(body, lead) >= 1.4 || distance(body, lead) >= 150;
  return separates ? { body, trim: lead, trim2: back } : { body, trim: back, trim2: lead };
}
