import { BOARD_Z, FIGURE_HEIGHT, HEAD_HEIGHT, MYSTERY_Z, RIM_HEIGHT, type Rig, type StageFrame } from "../../contract";
import { TUNING } from "../tuning";
import type { Box, Lens } from "./lens";

/** What somebody takes up around the spot they stand on, in court units. */
export interface Build {
  /** Floor to hair. */
  tall: number;
  /** How far the pose reaches to both sides, cream border included. */
  left: number;
  right: number;
  /** Width of the scrap with the rank. */
  tag: number;
}

/** Sizes on the court of everything that must not be covered. Measured from the finished figures. */
export const SIZE = {
  head: { wide: HEAD_HEIGHT * 0.84, tall: HEAD_HEIGHT * 1.08 },
  sticker: { wide: 1.02, tall: 1.12, head: 0.62 },
  /** Figures lean back a little, so they face a camera that looks down. */
  lean: TUNING.lean,
} as const;
/** Flesh, sleeve and cream border around a joint. */
const FLESH = 0.17;
const BALL = 0.28;
/** Letters of a tag are about this wide against its height, with this much paper around them. */
const LETTER = { each: 0.52, room: 0.62 } as const;

/** Somebody nobody knows yet, with the arms a little away from the body. */
export const AVERAGE: Build = { tall: FIGURE_HEIGHT, left: 0.5, right: 0.5, tag: 0.95 };

export const tagWidth = (rank: number): number => TUNING.tag.height * (`#${rank.toLocaleString("en-US")}`.length * LETTER.each + LETTER.room);

/** Reads from a pose how much room it needs. */
export function buildOf(rig: Rig, tall: number, rank: number): Build {
  let [left, right] = [0, 0];
  for (const [x] of Object.values(rig.at)) { left = Math.max(left, -x); right = Math.max(right, x); }
  const ball = rig.ball?.held ? rig.ball.at[0] : null;
  return { tall, left: Math.max(left + FLESH, ball === null ? 0 : BALL - ball), right: Math.max(right + FLESH, ball === null ? 0 : ball + BALL), tag: tagWidth(rank) };
}

/** Middle of the tag, seen from the spot under the hips. */
export const tagSpot = (width: number, tall: number): { across: number; high: number } => ({ across: 0.3 + width * 0.34, high: tall * 0.5 + 0.16 - TUNING.tag.height * 0.52 });

/** The parts of somebody on the court as the camera sees them. */
export interface Outline {
  body: Box;
  head: Box;
  tag: Box;
  /** Distance from the camera line: who is in front covers who is behind. */
  z: number;
}

export function standingOutline(lens: Lens, x: number, z: number, build: Build, side: number): Outline {
  const { tall } = build;
  const feet = lens.see(x, 0, z);
  const top = lens.see(x, tall * Math.cos(SIZE.lean), z - tall * Math.sin(SIZE.lean));
  const scale = (feet.scale + top.scale) / 2;
  const headTall = SIZE.head.tall * scale * 0.96;
  const { across, high } = tagSpot(build.tag, tall);
  const [middle, centre] = [feet.y + (top.y - feet.y) * (high / tall), feet.x + side * across * scale];
  const [halfWide, halfTall] = [(build.tag / 2) * scale, (TUNING.tag.height / 2) * scale];
  return {
    body: { left: feet.x - build.left * scale, right: feet.x + build.right * scale, top: top.y + headTall * 0.9, bottom: feet.y + 0.06 * scale },
    head: { left: top.x - (SIZE.head.wide / 2) * scale, right: top.x + (SIZE.head.wide / 2) * scale, top: top.y, bottom: top.y + headTall },
    tag: { left: centre - halfWide, right: centre + halfWide, top: middle - halfTall, bottom: middle + halfTall },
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
  const outline = standingOutline(lens, 0, MYSTERY_Z, { ...AVERAGE, tall }, 0);
  return { ...outline, tag: outline.body };
}

export function hoopBox(lens: Lens): Box {
  const left = lens.see(-0.95, RIM_HEIGHT + 1, BOARD_Z);
  const right = lens.see(0.95, RIM_HEIGHT - 0.55, 0.42);
  return { left: left.x, top: left.y, right: right.x, bottom: right.y };
}

/** Pixels taken by the clock and by the clippings of each clue: first and third hang on the left, second and fourth on the right. */
const WALL = {
  tall: { wide: 158, clock: 128, first: 88, third: 84, far: 148, switches: 46, second: 108, fourth: 84 },
  wide: { wide: 285, clock: 170, first: 135, third: 90, far: 160, switches: 0, second: 160, fourth: 110 },
} as const;

/** Where paper of the interface hangs over the court. A face behind it is a face nobody sees. */
export function clippings(frame: StageFrame, clues: ReadonlySet<number>): Box[] {
  const wall = WALL[frame.width > frame.height ? "wide" : "tall"];
  const [left, right] = [frame.left, frame.width - frame.right];
  const near = wall.clock + (clues.has(1) ? wall.first : 0) + (clues.has(3) ? wall.third : 0);
  const far = wall.switches + (clues.has(2) ? wall.second : 0) + (clues.has(4) ? wall.fourth : 0);
  return [{ left, top: frame.top, right: left + wall.wide, bottom: frame.top + near }, ...(far > 0 ? [{ left: right - wall.far, top: frame.top, right, bottom: frame.top + far }] : [])];
}
