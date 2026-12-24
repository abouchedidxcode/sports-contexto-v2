import { COVER_PALETTE, type Palette } from "../../contract";
import { contrast, mix } from "../paper/ink";

/** A paper colour and the ink that can be read on it. */
export interface Tone { paper: string; ink: string }

const TONES = ["one", "two", "oneSmall", "twoSmall", "cream", "news", "night", "frame", "clip", "top", "under", "star"] as const;
/**
 * one, two: the loud spots, for large type. oneSmall, twoSmall: the same for small type, nudged darker only when no ink reaches 4.5 to 1.
 * frame: the clock's paper. clip: the clipping with the position. top, under: the two papers of the thing to press. star: solved players.
 */
export type ToneName = (typeof TONES)[number];

export type Theme = Readonly<Record<ToneName, Tone>> & {
  readonly id: string;
  /** Quieter writing on cream and newsprint, still at least 4.5 to 1. */
  readonly soft: string;
};

type Spot = "one" | "two";
interface Roles { frame: Spot; clip: Spot; /** The clipping is lettered in the other spot instead of cream or black. */ lettered?: boolean; top: Spot; star: Spot }

/** Which spot goes where, chosen by eye for every spread. The thing to press always carries black ink on the louder paper. */
const ROLES: Readonly<Record<string, Roles>> = {
  cover: { frame: "one", clip: "two", top: "one", star: "two" },
  sunday: { frame: "one", clip: "two", top: "one", star: "two" },
  sherbet: { frame: "two", clip: "one", top: "two", star: "two" },
  limeade: { frame: "two", clip: "one", lettered: true, top: "one", star: "one" },
  highway: { frame: "one", clip: "two", top: "one", star: "two" },
  orchard: { frame: "two", clip: "one", top: "two", star: "one" },
  midnight: { frame: "two", clip: "one", lettered: true, top: "one", star: "two" },
  final: { frame: "two", clip: "one", top: "two", star: "one" },
};

const BRIGHT = "#fffaf0";
const LARGE = 3;
const SMALL = 4.6;

const forLarge = (paper: string, ink: string, palette: Palette): Tone => ({ paper, ink: contrast(ink, paper) >= LARGE ? ink : palette.ink });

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
  const roles = ROLES[palette.id] ?? (ROLES["cover"] as Roles);
  const spots = { one: forLarge(palette.spot1, palette.on1, palette), two: forLarge(palette.spot2, palette.on2, palette) };
  const other = (spot: Spot): Spot => (spot === "one" ? "two" : "one");
  const top = spots[roles.top].paper;
  const theme: Theme = {
    id: palette.id,
    ...spots,
    oneSmall: forSmall(palette.spot1, palette),
    twoSmall: forSmall(palette.spot2, palette),
    cream: { paper: palette.cream, ink: palette.ink },
    news: { paper: palette.news, ink: palette.ink },
    night: { paper: palette.night, ink: palette.cream },
    frame: spots[roles.frame],
    clip: roles.lettered ? { paper: spots[roles.clip].paper, ink: spots[other(roles.clip)].paper } : spots[roles.clip],
    top: { paper: top, ink: palette.ink },
    under: spots[other(roles.top)],
    star: spots[roles.star],
    soft: "#554a3e",
  };
  known.set(palette.id, theme);
  return theme;
}

export const COVER_THEME = themeOf(COVER_PALETTE);

/** The palette as CSS variables, for everything the style sheets draw. */
export function themeVars(theme: Theme): React.CSSProperties {
  const vars: Record<string, string> = { "--soft": theme.soft };
  for (const name of TONES) {
    const key = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    vars[`--${key}`] = theme[name].paper;
    vars[`--on-${key}`] = theme[name].ink;
  }
  return vars as React.CSSProperties;
}
