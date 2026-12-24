import { teamPalette } from "./teamColors";
import type { RoundState } from "@/lib/client/gauntletState";

/** The old flow's jersey colours, reused by the compact chips, found card, clue lines and result strip. */
export const LOCKED_JERSEY = "#27418f";
export const CURRENT_JERSEY = "#ffd62e";
export const PASSED_JERSEY = "#8a96c8";
export const PANEL = "#11246b";
const WHITE = "#ffffff";
const NAVY = "#0a1646";

const channel = (value: number): number => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const rgb = (hex: string): [number, number, number] => {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? [...value].map((c) => c + c).join("") : value;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
};
const luminance = (hex: string): number => {
  const [red, green, blue] = rgb(hex).map((v) => channel(v / 255)) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** WCAG contrast ratio between two hex colours. */
export function contrastRatio(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

/** White or navy digits, whichever reads better on this fill (always at least about 4.2:1). */
export const digitOn = (fill: string): string => (contrastRatio(WHITE, fill) >= contrastRatio(NAVY, fill) ? WHITE : NAVY);

const toHex = (parts: number[]): string => `#${parts.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

/** The colour itself when it already reads on the card, otherwise lightened toward white until it does (default 4.5:1). */
export function legibleOn(hex: string, background: string = PANEL, minimum = 4.5): string {
  if (contrastRatio(hex, background) >= minimum) return hex;
  const base = rgb(hex);
  for (let step = 1; step <= 20; step++) {
    const mixed = toHex(base.map((v) => v + (255 - v) * (step / 20)));
    if (contrastRatio(mixed, background) >= minimum) return mixed;
  }
  return WHITE;
}

/** One jersey colour per round: the answer's franchise colour once finished (grey for a pass), yellow for the live round, dim blue for later rounds. */
export function roundJerseys(rounds: RoundState[], current: number): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const round = rounds[i];
    if (round && round.status !== "playing" && round.answer) return round.status === "passed" ? PASSED_JERSEY : teamPalette(round.answer.franchise)[0];
    return i + 1 === current ? CURRENT_JERSEY : LOCKED_JERSEY;
  });
}
