/**
 * The factory shades a body with ink, so skin comes out darker than the colour it was given, while a photo comes out as it is. Giving the body
 * a lighter colour brings both to the same tone on paper. Measured on the printed page: arms against cheeks.
 */
const LIGHTER = { news: 1.32, colour: 1.24 } as const;
export type Tone = keyof typeof LIGHTER;

/** Skin measured from the photo, as the factory needs it so that arms and face look like one print. Null stays bare paper. */
export function skinFor(measured: string | null, tone: Tone): string | null {
  if (!measured || !/^#[0-9a-f]{6}$/i.test(measured)) return null;
  const parts = [1, 3, 5].map((at) => Number.parseInt(measured.slice(at, at + 2), 16) / 255);
  const top = Math.max(...parts);
  /* Never lighter than the paper it is printed on, and all three parts by the same factor so the tone stays the player's own. */
  const by = Math.min(LIGHTER[tone], 0.96 / Math.max(top, 0.01));
  return `#${parts.map((part) => Math.round(part * by * 255).toString(16).padStart(2, "0")).join("")}`;
}
