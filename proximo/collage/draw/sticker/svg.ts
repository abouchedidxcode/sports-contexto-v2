import { boundsOf, pathOf, simplify, turnOf } from "../geometry";
import type { Point } from "../geometry";
import type { Seed } from "../seed";
import { dotPaths } from "../tone/screen";
import type { ScreenLook } from "../tone/screen";
import { cutAround, inkOf } from "./cut";
import type { Art } from "./pen";
import { borderOf, inksOf, slipOf } from "./print";
import type { ArtColours } from "./print";

export interface ArtSvgOptions extends ScreenLook {
  colours: ArtColours;
  /** Height of the drawing without its border, in CSS pixels. */
  size: number;
  border?: number;
  slip?: number;
  seed?: Seed;
}

const hex = (rgb: readonly number[]): string => `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
const facing = (points: readonly Point[]): Point[] => (turnOf(points) < 0 ? [...points].reverse() : [...points]);

/** The drawing as SVG text: sharp at every size, without paper grain. For the interface, where a picture would be too heavy. */
export function artSvg(art: Art, options: ArtSvgOptions): string {
  const { colours, size, slip = 1, seed = art.name, pitch = 2.4, angle = 45 } = options;
  const border = options.border ?? borderOf(size);
  const grow = size / art.height;
  const place = (points: readonly Point[], [dx, dy]: Point = [0, 0]): Point[] => facing(points.map(([x, y]): Point => [x * grow + dx, y * grow + dy]));
  const write = (shapes: readonly (readonly Point[])[]): string => shapes.map((points) => pathOf(simplify([...points, points[0] as Point], 0.05).slice(0, -1), true, 2)).join("");
  const inks = inksOf(colours);
  const cut = border > 0 ? cutAround(inkOf(art).map((points) => place(points)), { border, seed, haste: 1.15 }) : [];
  const box = boundsOf(...(cut.length ? cut : inkOf(art).map((points) => place(points))));
  let body = cut.length ? `<path fill="${hex(inks.paper)}" d="${write(cut)}"/>` : "";
  for (const layer of art.layers) {
    if (layer.kind === "shade") {
      const tone = { from: [layer.from[0] * grow, layer.from[1] * grow] as Point, to: [layer.to[0] * grow, layer.to[1] * grow] as Point, low: layer.low, high: layer.high };
      const dots = dotPaths(layer.shapes.map((points) => place(points)), tone, { pitch, angle });
      body += `<g fill="none" stroke="${hex(inks.ink)}" stroke-linecap="round" opacity=".62">${dots.map(({ width, path }) => `<path stroke-width="${width}" d="${path}"/>`).join("")}</g>`;
    } else {
      const role = layer.kind === "line" ? "ink" : layer.ink;
      body += `<path fill="${hex(inks[role])}" d="${write(layer.shapes.map((points) => place(points, slipOf(role, size, slip))))}"/>`;
    }
  }
  const view = [box.x, box.y, box.width, box.height].map((value) => Math.round(value * 100) / 100);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(" ")}" width="${view[2]}" height="${view[3]}">${body}</svg>`;
}

/** SVG text as an address for `url(...)` or `src`, allowed by the strict headers of the real site. */
export const svgUrl = (svg: string): string => `data:image/svg+xml,${svg.replace(/"/g, "'").replace(/[%#<>?{}|\\^`]/g, (sign) => `%${sign.charCodeAt(0).toString(16).toUpperCase()}`)}`;
