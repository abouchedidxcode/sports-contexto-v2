import { Vector3 } from "three";

/** "#rrggbb" as print values, 0 to 1, exactly as picked. */
export function rgb(css: string): [number, number, number] {
  const whole = Number.parseInt(css.slice(1), 16);
  return [((whole >> 16) & 255) / 255, ((whole >> 8) & 255) / 255, (whole & 255) / 255];
}
export const vectorOf = (css: string): Vector3 => new Vector3(...rgb(css));

const hex = (value: number): string => Math.round(Math.min(1, Math.max(0, value)) * 255).toString(16).padStart(2, "0");
const css = (r: number, g: number, b: number): string => `#${hex(r)}${hex(g)}${hex(b)}`;

/** Between two inks, 0 is the first. */
export function blend(from: string, to: string, share: number): string {
  const [a, b] = [rgb(from), rgb(to)];
  return css(a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share, a[2] + (b[2] - a[2]) * share);
}
/** One ink printed over another: both take light away. `share` is how solid the second one is. */
export function over(under: string, ink: string, share = 1): string {
  const [a, b] = [rgb(under), rgb(ink)];
  return css(a[0] * (1 - share + b[0] * share), a[1] * (1 - share + b[1] * share), a[2] * (1 - share + b[2] * share));
}
