import type { Texture } from "three";
import { HEAD_HEIGHT, type Point } from "../../contract";
import { curved, grown, mirrored, SHARP, type Line } from "../pen/curve";

/** Something flat on a head: its corners, and what it is. ink: black paper. chalk: a pale line on it. band: a strip of cream. */
export interface Patch { points: Line; stuff: "ink" | "chalk" | "band" }
/** A head to put on a body, in units of the court, y up. */
export interface HeadArt {
  /** Where the scissors went. */
  cut: Line;
  patches: readonly Patch[];
  photo: { texture: Texture; left: number; bottom: number; width: number; height: number } | null;
  /** What its origin is: the chin, or the root of the neck where the photo heads have their pin. */
  at: "chin" | "neck";
  /** How far the head leans by itself, radians, clockwise. */
  tilt: number;
}

/** Seven ways to wear hair, the only thing a black silhouette can say about a face. */
export type Hair = "flat" | "short" | "afro" | "bald" | "braids" | "curls" | "knot";

/** From chin to crown is 1. Right half, from the top down to the ear. */
const CROWNS: Record<Hair, Line> = {
  flat: [[0, 1.34], [0.2, 1.345], [0.37, 1.33], SHARP, [0.405, 1.16], [0.392, 0.94], [0.375, 0.72], [0.372, 0.6]],
  short: [[0, 1.035], [0.17, 1.015], [0.3, 0.945], [0.372, 0.82], [0.382, 0.68], [0.37, 0.58]],
  afro: [[0, 1.3], [0.2, 1.275], [0.4, 1.17], [0.545, 0.99], [0.59, 0.79], [0.555, 0.59], [0.47, 0.46], [0.41, 0.42]],
  bald: [[0, 0.995], [0.16, 0.975], [0.283, 0.905], [0.35, 0.79], [0.362, 0.67], [0.356, 0.58]],
  braids: [[0, 1.04], [0.17, 1.02], [0.31, 0.95], [0.39, 0.82], [0.415, 0.66], [0.44, 0.44], [0.47, 0.16], [0.5, -0.1], [0.468, -0.2], SHARP, [0.4, -0.18], [0.372, 0.02], [0.35, 0.2]],
  curls: [[0, 1.17], [0.09, 1.2], [0.17, 1.13], [0.26, 1.15], [0.32, 1.06], [0.41, 1.03], [0.42, 0.92], [0.475, 0.83], [0.44, 0.73], [0.455, 0.64], [0.38, 0.58]],
  knot: [[0, 1.3], [0.075, 1.29], [0.115, 1.23], [0.1, 1.15], [0.055, 1.09], SHARP, [0.19, 1.045], [0.32, 0.955], [0.378, 0.82], [0.382, 0.68], [0.37, 0.58]],
};
const EAR: Line = [SHARP, [0.405, 0.592], [0.436, 0.54], [0.424, 0.45], [0.39, 0.372], [0.35, 0.37], SHARP];
const JAW: Line = [[0.34, 0.28], [0.296, 0.145], [0.205, 0.04], [0.1, -0.005], [0, -0.012]];
const HEADBAND: Line = [[-0.395, 0.735], [0, 0.785], [0.395, 0.735], [0.39, 0.845], [0, 0.9], [-0.39, 0.845]];

/** What is drawn on the black paper in chalk. */
const LINES: Record<Hair, readonly Line[]> = {
  flat: [[[-0.345, 0.72], [-0.32, 0.86], [-0.12, 0.88], [0.12, 0.88], [0.32, 0.86], [0.345, 0.72]]],
  short: [[[-0.335, 0.66], [-0.3, 0.8], [-0.12, 0.845], [0.12, 0.845], [0.3, 0.8], [0.335, 0.66]]],
  afro: [[[-0.34, 0.52], [-0.33, 0.72], [-0.2, 0.86], [0, 0.89], [0.2, 0.86], [0.33, 0.72], [0.34, 0.52]]],
  bald: [[[-0.22, 0.86], [-0.13, 0.915], [-0.03, 0.93]]],
  braids: [[[-0.2, 1.0], [-0.24, 0.8]], [[-0.07, 1.03], [-0.08, 0.8]], [[0.07, 1.03], [0.08, 0.8]], [[0.2, 1.0], [0.24, 0.8]], [[0.45, 0.3], [0.41, 0.26]], [[0.47, 0.14], [0.42, 0.1]], [[-0.45, 0.3], [-0.41, 0.26]], [[-0.47, 0.14], [-0.42, 0.1]]],
  curls: [],
  knot: [[[-0.335, 0.66], [-0.31, 0.82], [-0.12, 0.91], [0, 0.93], [0.12, 0.91], [0.31, 0.82], [0.335, 0.66]], [[-0.07, 1.115], [0, 1.1], [0.07, 1.115]]],
};
const EARS: Line = [[0.395, 0.545], [0.408, 0.49], [0.385, 0.425]];
const CHIN: Line = [[-0.21, 0.075], [-0.1, 0.03], [0, 0.022], [0.1, 0.03], [0.21, 0.075]];

/** Chin to crown on the court. */
const SIZE = HEAD_HEIGHT * 0.86;
const sized = (line: Line): Point[] => line.map(([x, y]): Point => [x * SIZE, y * SIZE]);

/** A line as a narrow shape, thin at both ends. */
function ribbon(line: Line, width: number): Point[] {
  const side = (sign: 1 | -1): Point[] => line.map(([x, y], i): Point => {
    const [from, to] = [line[Math.max(0, i - 1)] as Point, line[Math.min(line.length - 1, i + 1)] as Point];
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const half = (width / 2) * (0.35 + 0.65 * Math.sin((Math.PI * i) / (line.length - 1))) * sign;
    return [x - ((to[1] - from[1]) / long) * half, y + ((to[0] - from[0]) / long) * half];
  });
  return [...side(1), ...side(-1).reverse()];
}

/** A head without a face, cut from black paper. `border` is what the scissors leave around it. */
export function blackHead(hair: Hair, border: number): HeadArt {
  const long = hair === "braids";
  const skull = mirrored(curved([...CROWNS[hair], ...(long || hair === "afro" ? [] : EAR), ...JAW]));
  const chalk = [...LINES[hair], CHIN, ...(long || hair === "afro" ? [] : [EARS, EARS.map(([x, y]): Point => [-x, y])])];
  return {
    cut: grown(sized(skull), border), photo: null, at: "chin", tilt: 0,
    patches: [
      { points: sized(skull), stuff: "ink" },
      ...(hair === "curls" ? [{ points: sized(HEADBAND), stuff: "band" as const }] : []),
      ...chalk.map((line): Patch => ({ points: ribbon(sized(curved(line)), 0.013), stuff: "chalk" })),
    ],
  };
}
