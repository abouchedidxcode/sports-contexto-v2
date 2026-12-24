import type { Zone } from "@/lib/shared/types";

/**
 * The court in world units, one unit to a metre. The floor is y = 0 and the rim hangs above the origin.
 * +z runs from the hoop toward the camera and half court, +x is to the right of the screen.
 */
export const RIM_HEIGHT = 3.05;
export const RIM_RADIUS = 0.42;
export const BOARD_Z = -0.62;
export const BASELINE_Z = -1.7;
export const HALF_COURT_Z = 13.4;
export const COURT_HALF_WIDTH = 7.6;
/** Where the mystery player stands. Distances on the court are measured from here. */
export const MYSTERY_Z = 0.95;
/** Height of a standing figure with its photo head. Centres are a little taller, guards a little shorter. */
export const FIGURE_HEIGHT = 2.5;
export const GROUP_SCALE: Record<"G" | "F" | "C", number> = { G: 0.94, F: 1, C: 1.08 };
/**
 * Height of the photo head in world units. Heads hardly differ between people, bodies do.
 * A little larger than life, so a face reads on a phone, and small enough that the body stays an athlete's: about five heads tall for a middling player,
 * with the waistband above the middle of the figure. Measured against the athletes of the approved picture.
 */
export const HEAD_HEIGHT = 0.59;
/** Height on the court, head included, for a real height in centimetres. Differences are drawn a little larger than life. Replaces GROUP_SCALE. */
export const statureFor = (centimetres: number): number => FIGURE_HEIGHT * (Math.min(Math.max(centimetres, 155), 235) / 200) ** 1.25;

/** Inner and outer distance of each paper band, hottest at the hoop. */
export const ZONE_BAND: Record<Zone, readonly [number, number]> = {
  target: [0, 0.7],
  rim: [0.9, 2.1],
  paint: [2.1, 3.9],
  midrange: [3.9, 5.9],
  three: [5.9, 8.1],
  deep: [8.1, 10.3],
  far: [10.3, 12.6],
};

const ZONE_RANK: Record<Zone, readonly [number, number]> = {
  target: [1, 1], rim: [2, 5], paint: [6, 15], midrange: [16, 40], three: [41, 120], deep: [121, 400], far: [401, 2435],
};

/** Distance from the mystery player for a rank. Always inside the band of its zone, closer ranks nearer. */
export function rankDistance(rank: number, zone: Zone): number {
  const [near, far] = ZONE_BAND[zone];
  const [first, last] = ZONE_RANK[zone];
  if (first === last) return 0;
  const share = (Math.log(Math.min(Math.max(rank, first), last)) - Math.log(first)) / (Math.log(last) - Math.log(first));
  const edge = (far - near) * 0.14;
  return near + edge + share * (far - near - edge * 2);
}
