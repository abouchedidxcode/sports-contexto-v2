import type { StageFrame } from "../../contract";
import { freeHeight, freeWidth } from "../../engine/framing";
import { FREE_Z, PAGE_LENGTH, SPINE_Z, WING_X } from "../layout";
import { FREE, type Size } from "./people";
import type { Grip, Hands } from "./stance";

/** Somebody in the row: feet on the page, page units to a metre, and what their hands hold. */
export interface Place { x: number; y: number; size: number; row: number; hands: Hands }
/** Two hands and a strip of tape. `after` is how many hands the wave has gone through before it gets here. */
export interface Joint { x: number; y: number; size: number; row: number; after: number; turn: number }
export interface CoverPlan {
  /** Half the width of the closed magazine. */
  half: number;
  people: readonly Place[];
  joints: readonly Joint[];
  /** Page units to a metre. */
  size: number;
  /** Where the feet in front are, and where the floor of the picture begins. */
  feet: number;
  floor: number;
  /** Middle of the big ball. */
  ball: { x: number; y: number; radius: number };
}

const MIDDLE = (FREE_Z + SPINE_Z) / 2;
/** Black desk seen around the magazine, as a share of its size. */
const AROUND = { wide: 1.075, tall: 1.05 } as const;

/** Half the width of the closed magazine. On a phone it is folded to the shape of the screen, on a desk it lies there in its full width. */
export const closedHalf = (frame: StageFrame): number => Math.min(WING_X, Math.max(5.2, (PAGE_LENGTH * freeWidth(frame)) / Math.max(frame.height, 1) / 2));

/** World units to a pixel while the whole magazine fills the window. */
export const unitsFor = (frame: StageFrame, half: number): number => Math.max((half * 2 * AROUND.wide) / freeWidth(frame), (PAGE_LENGTH * AROUND.tall) / Math.max(frame.height, 1));

/** The part of the page that no title and no button covers, from top to bottom. */
export function openPart(frame: StageFrame, half: number): { top: number; bottom: number } {
  const units = unitsFor(frame, half);
  const at = (pixel: number): number => MIDDLE + (pixel - frame.height / 2) * units;
  return { top: Math.max(SPINE_Z + 1, at(frame.top)), bottom: Math.min(FREE_Z - 1, at(frame.height - frame.bottom)) };
}

/** An arm that hangs away from the body by this angle, and is never quite straight. */
const OPEN = { near: 0.27, wide: 0.4 } as const;
const BENT = 0.955;

/** One row, hand in hand, in metres from the feet of the first. */
interface Row { feet: number[]; hands: Hands[]; joints: Grip[]; left: number; right: number }

function line(sizes: readonly Size[], first: number, open: number): Row {
  const row: Row = { feet: [0], hands: [], joints: [], left: 0, right: 0 };
  const free = sizes.map((_, i) => FREE[first + i] ?? "hang");
  let left: Hands["left"] = free[0] ?? "hang";
  sizes.forEach((own, i) => {
    const next = sizes[i + 1];
    const x = row.feet[i] ?? 0;
    if (!next) { row.hands.push({ left, right: free[i] ?? "hang" }); return; }
    const low = (size: Size): number => size.shoulder - size.reach * BENT * Math.cos(open);
    /* Half way between what is easy for both. The taller one bends, but no arm grows. */
    const y = Math.max((low(own) + low(next)) / 2, own.shoulder - own.reach * 0.985, next.shoulder - next.reach * 0.985);
    const out = (size: Size): number => Math.min(size.reach * Math.sin(open), Math.sqrt(Math.max(0.01, (size.reach * BENT) ** 2 - (size.shoulder - y) ** 2)));
    const [mine, theirs] = [own.right + out(own), next.left - out(next)];
    row.hands.push({ left, right: { x: mine, y } });
    row.joints.push({ x: x + mine, y });
    row.feet.push(x + mine - theirs);
    left = { x: theirs, y };
  });
  const [start, end] = [sizes[0], sizes[sizes.length - 1]];
  row.left = (start?.left ?? 0) - (free[0] === "ball" ? 0.8 : 0.42);
  row.right = (row.feet[row.feet.length - 1] ?? 0) + (end?.right ?? 0) + 0.42;
  return row;
}

/** The second row stands this much further back, in metres on the page, and this much to the right, where its hands show between the heads in front. */
const BACK = 1.32;
const BESIDE = 0.34;
/** From the palm to the middle of a hand that hangs, where the tape goes. */
const FINGERS = 0.07;

/** Seven in a row where they get as big that way, otherwise four in front and three behind them. */
export function planCover(frame: StageFrame, sizes: readonly Size[]): CoverPlan {
  const half = closedHalf(frame);
  const { top, bottom } = openPart(frame, half);
  const room = Math.max(bottom - top, 5);
  const wide = half * 2;
  const fits = (rows: readonly Row[], tall: number): number => Math.min((wide * 0.965) / Math.max(...rows.map(({ left, right }) => right - left)), room / tall);
  const tallest = (part: readonly Size[]): number => Math.max(...part.map(({ tall }) => tall)) + 0.12;
  const single = [line(sizes, 0, OPEN.wide)];
  const [front, back] = [sizes.slice(0, 4), sizes.slice(4)];
  const double = [line(front, 0, OPEN.near), line(back, 4, OPEN.near)];
  const doubleTall = Math.max(tallest(front), BACK + tallest(back)) + 0.1;
  const deep = fits(double, doubleTall) > fits(single, tallest(sizes)) * 1.15;
  const rows = deep ? double : single;
  const size = fits(rows, deep ? doubleTall : tallest(sizes) + 0.1);
  const tall = size * (deep ? doubleTall : tallest(sizes));
  const feet = bottom - Math.max(0, room - tall) * 0.45 - size * 0.1;

  const people: Place[] = [];
  const joints: Joint[] = [];
  let hands = 0;
  rows.forEach((row, which) => {
    /* The second row looks through the gaps of the first one. */
    const from = -((row.left + row.right) / 2) * size + (which ? size * BESIDE : 0);
    const y = feet - which * BACK * size;
    row.feet.forEach((x, i) => {
      people.push({ x: from + x * size, y, size, row: which, hands: row.hands[i] as Hands });
      const joint = row.joints[i];
      hands++;
      if (joint) joints.push({ x: from + joint.x * size, y: y - (joint.y - FINGERS) * size, size, row: which, after: hands, turn: ((hands * 37) % 11) * 0.06 - 0.3 });
    });
  });
  const ball = deep ? { x: 0, y: feet - tall * 0.52, radius: Math.min(half * 0.94, room * 0.56) } : { x: 0, y: feet - tall * 0.6, radius: Math.min(half * 0.94, tall * 0.86) };
  return { half, people, joints, size, feet, floor: feet - size * 0.42, ball };
}
