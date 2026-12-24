/**
 * How rows come up. A row is a card hinged at its feet line. At 0 it lies flat toward the court, face down, at 1 it stands.
 * Rows follow each other by their `beat`, and each has its own small bounce. Values above 1 lean everybody a little further, the spring in the paper.
 */
const LAG = 0.6;

export const FOLD = /* glsl */ `
uniform float uRise;
float rowAngle(float beat) {
  float s = clamp(uRise * ${(1 + LAG).toFixed(2)} - beat * ${LAG.toFixed(2)}, 0.0, 1.0);
  float up = s >= 1.0 ? 1.0 : 1.0 - exp(-4.6 * s) * cos(s * 7.4) * (1.0 - s * s * s);
  return (up + max(uRise - 1.0, 0.0) * 0.5) * 1.5707963;
}`;

/** The same curve for code: 0 flat, 1 standing. For tests and for anybody who lands a sound on a row. */
export function rowUp(rise: number, beat: number): number {
  const share = Math.min(1, Math.max(0, rise * (1 + LAG) - beat * LAG));
  const up = share >= 1 ? 1 : 1 - Math.exp(-4.6 * share) * Math.cos(share * 7.4) * (1 - share ** 3);
  return up + Math.max(rise - 1, 0) * 0.5;
}
