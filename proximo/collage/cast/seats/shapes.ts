import { BOARD_Z, HEAD_HEIGHT, MYSTERY_Z, RIM_HEIGHT } from "../../contract";
import { TUNING } from "../tuning";
import type { Box, Lens } from "./lens";

/** Sizes on the court of everything that must not be covered. Measured from the finished figures. */
export const SIZE = {
  /** Half the width of a standing body, arms included, for a body 2.35 tall. */
  body: 0.46,
  head: { wide: HEAD_HEIGHT * 0.84, tall: HEAD_HEIGHT * 1.08 },
  tag: { wide: 0.74, tall: 0.44, high: 0.46, off: 0.62 },
  sticker: { wide: 1.02, tall: 1.12, head: 0.62 },
  /** Figures lean back a little, so they face a camera that looks down. */
  lean: TUNING.lean,
} as const;

/** The parts of somebody on the court as the camera sees them. */
export interface Outline {
  body: Box;
  head: Box;
  tag: Box;
  /** Distance from the camera line: who is in front covers who is behind. */
  z: number;
}

const around = (x: number, y: number, halfWide: number, halfTall: number): Box => ({ left: x - halfWide, right: x + halfWide, top: y - halfTall, bottom: y + halfTall });

export function standingOutline(lens: Lens, x: number, z: number, tall: number, side: number, lift = 0): Outline {
  const feet = lens.see(x, lift, z);
  const top = lens.see(x, lift + tall * Math.cos(SIZE.lean), z - tall * Math.sin(SIZE.lean));
  const scale = (feet.scale + top.scale) / 2;
  const half = SIZE.body * (tall / 2.35) * scale;
  const headTall = SIZE.head.tall * scale * 0.96;
  const middle = feet.y + (top.y - feet.y) * SIZE.tag.high;
  return {
    body: { left: feet.x - half, right: feet.x + half, top: top.y + headTall * 0.9, bottom: feet.y + 0.06 * scale },
    head: { left: top.x - (SIZE.head.wide / 2) * scale, right: top.x + (SIZE.head.wide / 2) * scale, top: top.y, bottom: top.y + headTall },
    tag: around(feet.x + side * SIZE.tag.off * scale, middle, (SIZE.tag.wide / 2) * scale, (SIZE.tag.tall / 2) * scale),
    z,
  };
}

/** A guess that lies on the floor as a sticker: head and shoulders with the tag across the chest. */
export function lyingOutline(lens: Lens, x: number, z: number, size = 1): Outline {
  const far = lens.see(x, 0, z - (SIZE.sticker.tall / 2) * size);
  const near = lens.see(x, 0, z + (SIZE.sticker.tall / 2) * size);
  const half = (SIZE.sticker.wide / 2) * size * ((far.scale + near.scale) / 2);
  const neck = far.y + (near.y - far.y) * SIZE.sticker.head;
  const all: Box = { left: far.x - half, right: far.x + half, top: far.y, bottom: near.y };
  return { body: all, head: { ...all, left: far.x - half * 0.66, right: far.x + half * 0.66, bottom: neck }, tag: { ...all, top: neck }, z };
}

/** What nobody may stand in front of: the mystery player with the "?" and, a little less strictly, the hoop. */
export function mysteryOutline(lens: Lens, tall: number): Outline {
  const outline = standingOutline(lens, 0, MYSTERY_Z, tall, 0);
  return { ...outline, tag: outline.body };
}

export function hoopBox(lens: Lens): Box {
  const left = lens.see(-0.95, RIM_HEIGHT + 1, BOARD_Z);
  const right = lens.see(0.95, RIM_HEIGHT - 0.55, 0.42);
  return { left: left.x, top: left.y, right: right.x, bottom: right.y };
}
