import { BOARD_Z, HEAD_HEIGHT, MYSTERY_Z, RIM_HEIGHT } from "../../contract";
import { BUST_TALL, BUST } from "../stickers/busts";
import { TUNING } from "../tuning";
import type { Box, Lens } from "./lens";
import type { Build, Slab } from "./silhouette";

/** Everything somebody puts on the picture, as the camera sees it. */
export interface Outline {
  /** Parts that hide whatever is behind them. */
  solid: readonly Box[];
  face: Box;
  tag: Box;
  all: Box;
  /** Who is in front covers who is behind. */
  z: number;
}
/** Middle of a tag on the card of its owner. */
export interface TagSpot { x: number; y: number }

/** Radians a tag may hang crooked on its strip of tape. */
export const CROOKED = 0.07;
const [UPRIGHT, BACK] = [Math.cos(TUNING.lean), Math.sin(TUNING.lean)];

/** A box on a card that stands here and leans back a little. */
export function onCard(lens: Lens, x: number, z: number, { left, right, low, high }: Slab, out = 0): Box {
  const [under, over] = [lens.see(x, low * UPRIGHT, z - low * BACK + out), lens.see(x, high * UPRIGHT, z - high * BACK + out)];
  return { left: Math.min(under.x + left * under.scale, over.x + left * over.scale), right: Math.max(under.x + right * under.scale, over.x + right * over.scale), top: over.y, bottom: under.y };
}

export const union = (boxes: readonly Box[]): Box => boxes.reduce((all, box) => ({ left: Math.min(all.left, box.left), top: Math.min(all.top, box.top), right: Math.max(all.right, box.right), bottom: Math.max(all.bottom, box.bottom) }));
export const grown = (box: Box, by: number): Box => ({ left: box.left - by, top: box.top - by, right: box.right + by, bottom: box.bottom + by });

/** Without the tag, which can hang in several places. */
export function standingBody(lens: Lens, x: number, z: number, build: Build): Omit<Outline, "tag"> {
  const solid = build.slabs.map((slab) => onCard(lens, x, z, slab));
  return { solid, face: onCard(lens, x, z, build.face), all: union(solid), z };
}

export function tagOutline(lens: Lens, x: number, z: number, spot: TagSpot, wide: number): Box {
  const half = TUNING.tag.height / 2 + (wide / 2) * CROOKED;
  return onCard(lens, x, z, { left: spot.x - wide / 2, right: spot.x + wide / 2, low: spot.y - half, high: spot.y + half }, TUNING.tagDepth);
}

/** Where on a sticker the tag sticks, from the chin, and how large it may be before the edge of the sticker cuts into it. */
export const BADGE = { x: 0.02, y: -0.36, turn: 0.1, most: BUST.half * 2 - 0.06 } as const;
export const badgeScale = (wide: number): number => Math.min(1, BADGE.most / wide);

/** Head, chest and tag of somebody who lies on the floor, painted long, so they look right from the seats. */
export function lyingOutline(lens: Lens, x: number, z: number, size: number, turn: number, tag: number): Outline {
  const long = size * TUNING.sticker.stretch;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const flat = (left: number, right: number, low: number, high: number): Box => {
    const box: Box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const across of [left * size, right * size]) for (const y of [low, high]) {
      const along = (BUST_TALL / 2 - BUST.below - y) * long;
      const at = lens.see(x + across * cos + along * sin, 0, z + along * cos - across * sin);
      box.left = Math.min(box.left, at.x); box.right = Math.max(box.right, at.x); box.top = Math.min(box.top, at.y); box.bottom = Math.max(box.bottom, at.y);
    }
    return box;
  };
  const scale = badgeScale(tag);
  const [half, tall] = [(tag * scale) / 2, (TUNING.tag.height * scale) / 2];
  const solid = [flat(-0.3, 0.3, -0.06, HEAD_HEIGHT + 0.02), flat(-BUST.half, BUST.half, -BUST.below, -0.06)];
  return { solid, face: flat(-0.23, 0.23, 0.02, HEAD_HEIGHT - 0.04), tag: flat(BADGE.x - half, BADGE.x + half, BADGE.y - tall, BADGE.y + tall), all: union(solid), z };
}

/** The black figure under the rim. Its "?" is as holy as a tag. */
export function mysteryOutline(lens: Lens, build: Build): Outline {
  const chest = build.face.low - 0.1;
  return { ...standingBody(lens, 0, MYSTERY_Z, build), tag: onCard(lens, 0, MYSTERY_Z, { left: -0.36, right: 0.36, low: chest - TUNING.mark.height, high: chest }) };
}

export function hoopBox(lens: Lens): Box {
  const [left, right] = [lens.see(-0.5, RIM_HEIGHT + 0.6, BOARD_Z), lens.see(0.5, RIM_HEIGHT - 0.55, 0.42)];
  return { left: left.x, top: left.y, right: right.x, bottom: right.y };
}
