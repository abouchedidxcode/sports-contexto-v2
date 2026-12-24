import { useId } from "react";
import { contrastRatio } from "./chipColors";
import { layOut } from "./jerseyLettering";

const hex = (value: string): [number, number, number] => {
  const raw = value.replace("#", "");
  const full = raw.length === 3 ? [...raw].map((c) => c + c).join("") : raw;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
};
const toHex = (rgb: number[]): string => `#${rgb.map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0")).join("")}`;
/** Darken (factor < 1) or lift toward white (lift 0-1). */
export const shade = (color: string, factor: number): string => toHex(hex(color).map((c) => c * factor));
const lift = (color: string, amount: number): string => toHex(hex(color).map((c) => c + (255 - c) * amount));

/** Every jersey is 11 by 13 units, whatever its label, so a row of them always lines up. */
export const JERSEY_COLS = 11;
export const JERSEY_ROWS = 13;
const WIDTH = JERSEY_COLS * 10;
const HEIGHT = JERSEY_ROWS * 10;

/* The Watch My Sports basketball cut, on its own 64-unit grid. */
const BODY = "M19 4H25Q32 14.5 39 4H45Q46 17 55 21V57.5Q32 60 9 57.5V21Q18 17 19 4Z";
const COLLAR = "M25 4Q32 14.5 39 4";
const ARMHOLES = "M19 4Q18 17 9 21M45 4Q46 17 55 21";
const CHEST = { x: 32, y: 38.5, width: 35, cap: { 1: 22, 2: 18, 3: 15 } as Record<number, number> };
const SLANT = -9;

export interface JerseyLook { body: string; trim?: string; trim2?: string; label?: string }

/** The jersey drawing itself, for use inside any svg with a 110 by 130 viewBox. `bold` drops the fine detail for small sizes. */
export function JerseyArt({ body, trim, trim2, label = "", bold = false }: JerseyLook & { bold?: boolean }): React.ReactElement {
  const id = useId().replace(/:/g, "");
  /* Big outlined lettering needs 3:1, so white stays on greens and oranges the way a real uniform would have it. */
  const light = contrastRatio("#ffffff", body) >= 3;
  const ink = light ? "#ffffff" : "#0a1646";
  const piping = trim ?? (light ? lift(body, 0.62) : shade(body, 0.5));
  const side = trim2 ?? piping;
  const edge = light ? shade(body, 0.32) : lift(body, 0.55);
  const text = label.slice(0, 3);
  const { glyphs, width } = layOut(text);
  const cap = (CHEST.cap[text.length] ?? 15) / 10;
  const stretch = Math.min(cap, CHEST.width / Math.max(width, 1));
  const place = `translate(${CHEST.x} ${CHEST.y}) skewX(${SLANT}) scale(${stretch.toFixed(3)} ${cap.toFixed(3)}) translate(${(-width / 2).toFixed(2)} -5)`;
  const letters = glyphs.map((glyph, i) => <path key={i} transform={`translate(${glyph.x.toFixed(2)} 0)`} d={glyph.d} />);
  return (
    <g transform="translate(-17 -5) scale(2.25)">
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lift(body, 0.24)} />
          <stop offset="0.5" stopColor={body} />
          <stop offset="1" stopColor={shade(body, 0.62)} />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.34" />
          <stop offset="0.24" stopColor="#000" stopOpacity="0" />
          <stop offset="0.76" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.38" />
        </linearGradient>
        <clipPath id={`${id}c`}><path d={BODY} /></clipPath>
      </defs>
      <path d={BODY} fill={body} />
      <path d={BODY} fill={`url(#${id}f)`} />
      <g clipPath={`url(#${id}c)`}>
        <path d="M9 20H14.5Q12.5 40 15 60H9ZM55 20H49.5Q51.5 40 49 60H55Z" fill={piping} />
        {!bold && <path d="M15.6 20Q13.6 40 16.1 60M48.4 20Q50.4 40 47.9 60" fill="none" stroke={side} strokeWidth="1.3" />}
        <rect x="0" y="0" width="64" height="64" fill={`url(#${id}s)`} />
        <path d="M9 21Q30 17 46 21Q32 31 14 33Q10 33 9 34Z" fill="#fff" opacity="0.14" />
        <path d={COLLAR} fill="none" stroke={piping} strokeWidth={bold ? 5.5 : 4.6} />
        <path d={ARMHOLES} fill="none" stroke={piping} strokeWidth={bold ? 5.5 : 4.6} />
        {!bold && <path d="M27.4 4Q32 11 36.6 4" fill="none" stroke={side} strokeWidth="1.2" />}
      </g>
      <g strokeLinejoin="round">
        {!bold && <g transform={`translate(1 1.4) ${place}`} fill="#040a26" stroke="#040a26" strokeWidth="1.5" opacity="0.6">{letters}</g>}
        <g transform={place} fill={edge} stroke={edge} strokeWidth={bold ? 1.5 : 1.7}>{letters}</g>
        <g transform={place} fill={ink} fillRule="evenodd">{letters}</g>
      </g>
      <path d={BODY} fill="none" stroke="#040a26" strokeOpacity="0.7" strokeWidth="1.3" strokeLinejoin="round" />
    </g>
  );
}

/**
 * The jersey used on every Proximo screen: the Watch My Sports basketball cut and block lettering, rendered with arcade
 * lighting (lit fabric, hard outline, slanted numbers with a drop edge). Original art: the label is a number, "?",
 * initials or a franchise code, never a team mark. Letters are paths, so they never join the text of the name beside it.
 * Decorative; the parent supplies any accessible name.
 */
export function Jersey({ scale = 4, label = "", ...look }: JerseyLook & { scale?: number }): React.ReactElement {
  const text = label.slice(0, 3).toUpperCase();
  const [width, height] = [JERSEY_COLS * scale, JERSEY_ROWS * scale].map((size) => Math.round(size * 100) / 100) as [number, number];
  return (
    <span className="sprite jersey-r" aria-hidden="true" data-label={text || undefined} style={{ "--jw": `${width}px`, "--jh": `${height}px` } as React.CSSProperties}>
      <svg width={width} height={height} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} focusable="false">
        <JerseyArt {...look} label={text} bold={scale < 3.2} />
      </svg>
    </span>
  );
}
