import { clamp01, mix, within } from "../../engine/ease";
import { PAGE_LENGTH } from "../layout";
import type { Leaf } from "./leaf";

const UPRIGHT = Math.PI / 2;
const smooth = (share: number): number => share * share * (3 - 2 * share);
const softer = (share: number): number => share * share * share * (share * (share * 6 - 15) + 10);

/** How a sheet is taken by its corner and thrown over to the back. All times are shares of the whole movement. */
export interface Throw {
  /** The corner is up. */
  corner: number;
  /** The fold starts running to the binding, and arrives there. */
  leave: number;
  arrive: number;
  /** How far over the free part leans on the way, radians from the desk. */
  over: number;
  /** Length of the curl in world units: small for thin paper, large for a stiff cover. */
  stiff: number;
  /** How much the free end trails behind and then whips past, radians. */
  loose: number;
}

export const PAGE_THROW: Throw = { corner: 0.17, leave: 0.09, arrive: 0.585, over: 2.02, stiff: 3.4, loose: 0.5 };
export const COVER_THROW: Throw = { corner: 0.1, leave: 0.005, arrive: 0.47, over: 1.86, stiff: 7, loose: 0.22 };
/** The direction a page curls in when it is taken by its near right corner, radians. */
export const CORNER_LEAN = 0.62;

/** Where the fold is, as a distance from the binding, and how much it is turned. */
export interface Fold { at: number; lean: number; lifted: number }

/** Shapes the page for this share of the throw and tells where its fold runs. At 1 it stands upright and still. `before`: how it lay there, it never drops below that. */
export function throwPage(leaf: Leaf, share: number, seconds: number, way: Throw, into: Fold, before?: (distance: number) => number): Fold {
  if (share >= 1) { leaf.upright(); into.at = -8; into.lean = 0; into.lifted = 1; return into; }
  const corner = smooth(within(share, 0, way.corner));
  const run = within(share, way.leave, way.arrive);
  /* Off slowly, fast through the middle, into the binding with speed left. */
  const gone = mix(smooth(run), run * run, 0.35);
  const lean = CORNER_LEAN * (1 - smooth(within(share, way.leave, way.leave + (way.arrive - way.leave) * 0.62)));
  const stiff = mix(way.stiff * 0.7, way.stiff * 1.5, gone);
  const start = mix(29, 21, corner);
  const at = mix(start, -stiff - 1.5, gone);
  const settle = within(share, way.arrive - 0.02, 1);
  const over = mix(way.over * corner, UPRIGHT, smooth(within(share, mix(way.leave, way.arrive, 0.5), way.arrive)));
  const trail = -way.loose * Math.sin(Math.PI * clamp01(run * 1.06)) * smooth(within(run, 0.05, 0.4));
  const later = settle * seconds * (1 - way.arrive);
  const whip = way.loose * 0.62 * smooth(within(settle, 0, 0.1)) * Math.exp(-later * 4.6) * (1 - softer(within(settle, 0.72, 1)));
  leaf.lean = lean;
  leaf.shape((distance) => {
    const bend = softer(clamp01((distance - at) / stiff));
    const free = clamp01((distance - at - stiff * 0.4) / 17);
    const tall = clamp01(distance / PAGE_LENGTH);
    const thrown = over * bend + trail * free * free * bend + whip * Math.pow(tall, 1.4) * Math.sin(later * 17 - tall * 2.6 + 0.4);
    return before && run < 0.6 ? Math.max(thrown, before(distance) * (1 - run / 0.6)) : thrown;
  });
  into.at = at;
  into.lean = lean;
  into.lifted = corner;
  return into;
}

/** Something hinged that is thrown up: it speeds up, hits its stop at `contact` and rocks there. */
export function swingUp(seconds: number, from: number, contact: number): number {
  if (seconds <= from) return 0;
  if (seconds < contact) return Math.pow((seconds - from) / (contact - from), 1.7);
  const after = seconds - contact;
  return 1 + 0.105 * Math.exp(-after * 7.5) * Math.sin(after * 21);
}
/** The same thing falling flat. */
export const fallDown = (seconds: number, from: number, contact: number): number => { const share = within(seconds, from, contact); return 1 - share * share; };
