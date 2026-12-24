import { COVER_PALETTE, type Palette } from "../../contract";
import { contrast, mix } from "../paper/ink";

/** A paper colour and the ink that can be read on it. */
export interface Tone { paper: string; ink: string }

export interface Theme {
  id: string;
  /** Loud papers with big type on them. */
  one: Tone;
  two: Tone;
  /** The same papers for small type: nudged darker only when no ink reaches 4.5 to 1. */
  oneSmall: Tone;
  twoSmall: Tone;
  cream: Tone;
  news: Tone;
  night: Tone;
  /** Quieter writing on cream and newsprint, still at least 4.5 to 1. */
  soft: string;
}

const BRIGHT = "#fffaf0";
const SMALL = 4.6;

function forSmall(paper: string, palette: Palette): Tone {
  const inks = [palette.cream, BRIGHT, palette.ink];
  const ready = inks.find((ink) => contrast(ink, paper) >= SMALL);
  if (ready) return { paper, ink: ready };
  for (let share = 0.04; share < 0.5; share += 0.04) {
    const deeper = mix(paper, palette.ink, share);
    if (contrast(palette.cream, deeper) >= SMALL) return { paper: deeper, ink: palette.cream };
  }
  return { paper, ink: palette.ink };
}

const known = new Map<string, Theme>();

export function themeOf(palette: Palette): Theme {
  const ready = known.get(palette.id);
  if (ready) return ready;
  const theme: Theme = {
    id: palette.id,
    one: { paper: palette.spot1, ink: palette.on1 },
    two: { paper: palette.spot2, ink: palette.on2 },
    oneSmall: forSmall(palette.spot1, palette),
    twoSmall: forSmall(palette.spot2, palette),
    cream: { paper: palette.cream, ink: palette.ink },
    news: { paper: palette.news, ink: palette.ink },
    night: { paper: palette.night, ink: palette.cream },
    soft: "#554a3e",
  };
  known.set(palette.id, theme);
  return theme;
}

export const COVER_THEME = themeOf(COVER_PALETTE);

export type ToneName = "one" | "two" | "oneSmall" | "twoSmall" | "cream" | "news" | "night";

/** The palette as CSS variables, for everything the style sheets draw. */
export function themeVars(theme: Theme): React.CSSProperties {
  const vars: Record<string, string> = { "--soft": theme.soft };
  for (const name of ["one", "two", "oneSmall", "twoSmall", "cream", "news", "night"] as const) {
    const key = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    vars[`--${key}`] = theme[name].paper;
    vars[`--on-${key}`] = theme[name].ink;
  }
  return vars as React.CSSProperties;
}
