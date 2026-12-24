import { useId } from "react";

export type GlossKind = "calendar" | "ruler" | "shield" | "hall" | "people" | "college" | "pin" | "draft" | "star" | "trophy" | "crown" | "flame" | "bulb" | "speaker" | "speakerOff" | "magnifier" | "jersey" | "player" | "letter" | "lock";

const PATHS: Record<GlossKind, string> = {
  calendar: "M3 4h3V1h2v3h8V1h2v3h3v17H3zM6 9v9h12V9zM8 11h3v2H8zM13 11h3v2h-3zM8 14h3v2H8z",
  ruler: "M2 16L16 2l6 6L8 22zm4 0 2 2 1-1-2-2zm3-3 3 3 1-1-3-3zm3-3 2 2 1-1-2-2zm3-3 3 3 1-1-3-3z",
  shield: "M12 1.5L21 5v6q0 7-9 11.5Q3 18 3 11V5zM12 5v14q6-3.5 6-8V7z",
  hall: "M1 8L12 2l11 6v1H1zM4 10h3v8H4zM10.5 10h3v8h-3zM17 10h3v8h-3zM2 19h20v3H2z",
  people: "M9 3a4 4 0 1 0 .01 0zM1 21v-2a8 6 0 0 1 16 0v2zM14 4a4 4 0 1 1 0 7q3-3 0-7zM16 13q7 0 7 6v2h-4v-2q0-4-3-6z",
  college: "M1 9l11-6 11 6-11 6zM5 13l7 4 7-4v5q-7 5-14 0zM21 11h2v7h-2z",
  pin: "M12 23Q3 13 3 10a9 9 0 1 1 18 0q0 3-9 13zM12 6a3.5 3.5 0 1 0 .01 0z",
  draft: "M4 3h16v19H4zM8 8h8v2H8zM8 13h8v2H8zM8 18h5v1H8zM9 1h6v4H9z",
  star: "M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.2L12 17.8l-6.4 3.5L7 14.1l-5.3-5 7.2-.9z",
  trophy: "M6 2h12v2h3.5v2.6c0 3-2.1 5.4-5 5.9A6 6 0 0 1 13.4 15v3H17v3.4H7V18h3.6v-3a6 6 0 0 1-3.1-2.5c-2.9-.5-5-2.9-5-5.9V4H6zm0 4H4.5v.6c0 1.7 1 3.1 2.4 3.7A6 6 0 0 1 6 7.3zm12 0v1.3c0 1-.3 2-.9 2.9 1.4-.6 2.4-2 2.4-3.7V6z",
  crown: "M2 7l5 4.2L12 3l5 8.2L22 7l-2 12H4z",
  flame: "M12 1.5C13.6 6 19 8.6 19 14.2a7 7 0 0 1-14 0c0-3 1.6-5.1 3.3-6.5-.1 2 .6 3.6 2 4.4C10 8.7 10.6 4.7 12 1.5z",
  bulb: "M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2zM9 18.4h6v1.7H9zM10 21h4v1.5h-4z",
  speaker: "M3 9h4l5-4v14l-5-4H3z",
  speakerOff: "M3 9h4l5-4v14l-5-4H3z",
  jersey: "M6.5 1.5h3q2.5 4.5 5 0h3c0 4 .8 6.2 3 7.5V23h-17V9c2.2-1.3 3-3.5 3-7.5z",
  player: "M12 2a5 5 0 1 0 .01 0zM2 22v-2a10 7.5 0 0 1 20 0v2z",
  letter: "M9.5 3h5L21 21h-4.6l-1.2-3.6H8.8L7.6 21H3zM12 8l-2 6h4z",
  lock: "M6 10V7.5a6 6 0 0 1 12 0V10h1.5v12h-15V10zM9 10h6V7.5a3 3 0 0 0-6 0z",
  magnifier: "M10 1.8a8.2 8.2 0 0 1 6.6 13.1l5.6 5.6-2.4 2.4-5.6-5.6A8.2 8.2 0 1 1 10 1.8zm0 3.2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z",
};
/** Extra strokes drawn over the shape (sound waves, the mute cross). */
const STROKES: Partial<Record<GlossKind, string>> = {
  speaker: "M15.5 8.6a4.8 4.8 0 0 1 0 6.8M18.2 6a8.4 8.4 0 0 1 0 12",
  speakerOff: "M16 9.2l5 5.6M21 9.2l-5 5.6",
};
/** Fill stops per kind: gold by default, orange heat for the flame, warm white for the bulb. */
const TONES: Partial<Record<GlossKind, [string, string, string, string]>> = {
  flame: ["#fff1a8", "#ffb02e", "#ff7a1a", "#ff9a2e"],
  bulb: ["#ffffff", "#fff3b0", "#ffd62e", "#ffe680"],
  magnifier: ["#effdff", "#8eeaff", "#2cbfe8", "#7fe3ff"],
};
const GOLD: [string, string, string, string] = ["#fff7c2", "#ffd62e", "#f2a90a", "#ffcc33"];

/**
 * Rendered icons for the v3.0 look: a lit gradient fill, a dark rim and a specular sheen, instead of pixel sprites.
 * `plain` draws in currentColor for quiet UI chrome (the menu). Decorative only (aria-hidden); nearby text carries the meaning.
 */
export function GlossIcon({ kind, size = 24, className, plain = false }: { kind: GlossKind; size?: number; className?: string; plain?: boolean }): React.ReactElement {
  const id = useId().replace(/:/g, "");
  const tone = TONES[kind] ?? GOLD;
  const stroke = STROKES[kind];
  const cls = `gloss-icon${plain ? " is-plain" : ""}${className ? ` ${className}` : ""}`;
  if (plain) {
    return (
      <svg className={cls} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={PATHS[kind]} fill="currentColor" fillRule="evenodd" />
        {stroke && <path d={stroke} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
      </svg>
    );
  }
  return (
    <svg className={cls} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone[0]} />
          <stop offset="0.45" stopColor={tone[1]} />
          <stop offset="0.55" stopColor={tone[2]} />
          <stop offset="1" stopColor={tone[3]} />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}-top`}><rect x="0" y="0" width="24" height="11" /></clipPath>
      </defs>
      <path d={PATHS[kind]} fillRule="evenodd" fill={`url(#${id}-fill)`} stroke="#7a3f00" strokeWidth="1" strokeLinejoin="round" />
      <path d={PATHS[kind]} fillRule="evenodd" fill={`url(#${id}-sheen)`} clipPath={`url(#${id}-top)`} />
      {stroke && <path d={stroke} fill="none" stroke={tone[1]} strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
}
