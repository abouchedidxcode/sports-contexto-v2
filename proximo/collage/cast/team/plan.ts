import { Vector3 } from "three";
import { HEAD_HEIGHT, type Angle, type Shot, type StageFrame, type Vec3 } from "../../contract";
import { fitShot, freeHeight, freeWidth } from "../../engine/framing";
import { HEAD_RISE } from "../../moves";
import { lensOf, type Lens } from "./lens";

/**
 * Where everybody stands for the photo, worked out from how tall they are and how much of the window is free. No clock, no stage: the people,
 * the bench and the camera all read the same plan, so they always fit together.
 */

/** What the photographer has to know about somebody, in metres. */
export interface Sitter {
  /** From the floor to the hair. */
  tall: number;
  /** How much lower they are on one knee. */
  kneels: number;
}
export interface Seat {
  /** Place in the chain, from 0. */
  index: number;
  row: "front" | "back";
  /** Feet, seen from the middle of the photo. */
  x: number;
  y: number;
  z: number;
  /** On one knee. */
  low: boolean;
}
export interface Plan {
  /** One name for this arrangement, whatever the window around it does. */
  name: string;
  seats: readonly Seat[];
  /** Height of the bench the back row stands on, 0 without a bench. */
  bench: number;
  /** Pixels from chin to hair of the smallest face in the picture. */
  face: number;
}

/** Cut-outs lean back by this much, so that a camera that looks down a little sees them straight on. Radians. */
export const LEAN = 0.1;
/** From chin to hair. */
export const FACE = HEAD_HEIGHT * HEAD_RISE;
/** Half of a face, half of a head with its border, half of the shoulders. */
const HALF = { face: 0.2, head: 0.25, shoulders: 0.33 } as const;
/** Distance of the two rows from the middle. */
const DEEP = 0.4;
/** Low and with a long lens, like a photographer who went down on one knee as well. */
const ANGLE: Angle = { pitch: 7.5, yaw: 0, lens: 24 };
/** The two switches in the corner of a phone. */
const SWITCHES = { width: 98, height: 58 } as const;

/** How wide the printed border is, in pixels. */
export const borderOf = (frame: StageFrame): number => Math.min(Math.max(Math.min(freeWidth(frame), freeHeight(frame)) * 0.034, 9), 27);

const lowered = ({ tall, kneels }: Sitter, seat: Seat): number => (seat.low ? tall - kneels : tall);
/** Where the hair ends, or the chin (`below` hair), on a card that leans back. */
export function headAt(sitter: Sitter, seat: Seat, below = 0): Vec3 {
  const up = lowered(sitter, seat) - below;
  return [seat.x, seat.y + up * Math.cos(LEAN), seat.z - up * Math.sin(LEAN)];
}

interface Order { rows: 1 | 2; /** The first of the chain stands in the back. */ behind: boolean; mirrored: boolean; gap: number; bench: number }

/** In two rows the chain runs in a zigzag, so everybody is still beside the ones they are linked to. */
export function seat(count: number, { rows, behind, mirrored, gap, bench }: Order): Seat[] {
  return Array.from({ length: count }, (_, index): Seat => {
    const place = (index - (count - 1) / 2) * (rows === 2 ? gap / 2 : gap) * (mirrored ? -1 : 1);
    if (rows === 1) return { index, row: "back", x: place, y: 0, z: index % 2 ? 0.07 : -0.07, low: false };
    const back = (index % 2 === 0) === behind;
    return { index, row: back ? "back" : "front", x: place, y: back ? bench : 0, z: back ? -DEEP : DEEP, low: !back };
  });
}

/** Room around the seven, in pixels. Hair may stand in front of the upper edge of the border, everything else stays inside. */
const roomFor = (frame: StageFrame): { side: number; top: number; bottom: number } => {
  const border = borderOf(frame);
  return { side: border + 3, top: border * 0.45, bottom: border + 5 };
};

/** The picture for these seats in this window: as close as it goes, with the feet low and the air above. */
export function shotOf(sitters: readonly Sitter[], seats: readonly Seat[], frame: StageFrame, at: Vec3): Shot {
  const room = roomFor(frame);
  const edges: Vector3[] = [];
  for (const place of seats) {
    const sitter = sitters[place.index];
    if (!sitter) continue;
    const [x, hair, behind] = headAt(sitter, place);
    for (const side of [-1, 1]) {
      edges.push(new Vector3(at[0] + x + side * HALF.head, at[1] + hair + 0.05, at[2] + behind));
      edges.push(new Vector3(at[0] + x + side * 0.46, at[1] + place.y + lowered(sitter, place) * 0.55, at[2] + place.z));
      edges.push(new Vector3(at[0] + x + side * 0.4, at[1] + place.y - 0.04, at[2] + place.z + 0.08));
    }
  }
  let shot = fitShot(edges, ANGLE, frame, 0.02);
  let lens = lensOf(shot, frame);
  const roomy = edges.flatMap((edge) => [edge.clone(), edge.clone()]);
  for (let pass = 0; pass < 4; pass++) {
    const metre = lens.scaleAt(lens.see(...shot.target)[2]);
    edges.forEach((edge, i) => {
      const [rightX, , rightZ] = lens.right;
      const [upX, upY, upZ] = lens.up;
      const push = (corner: Vector3, across: number, above: number): void => { corner.set(edge.x + (rightX * across + upX * above) / metre, edge.y + (upY * above) / metre, edge.z + (rightZ * across + upZ * above) / metre); };
      push(roomy[i * 2] as Vector3, room.side, room.top);
      push(roomy[i * 2 + 1] as Vector3, -room.side, -room.bottom);
    });
    shot = fitShot(roomy, ANGLE, frame, 0);
    lens = lensOf(shot, frame);
  }
  /* Air that is left over belongs above the heads, not under the feet. */
  const metre = lens.scaleAt(lens.see(...shot.target)[2]);
  const lowest = roomy.reduce((low, corner) => Math.max(low, lens.see(corner.x, corner.y, corner.z)[1]), -Infinity);
  const spare = Math.max(frame.height - frame.bottom - lowest, 0) * 0.5;
  const [, upY, upZ] = lens.up;
  return { ...shot, target: [shot.target[0], shot.target[1] + (upY * spare) / metre, shot.target[2] + (upZ * spare) / metre] };
}

interface Box { left: number; right: number; top: number; bottom: number }
const shared = (one: Box, two: Box): number => Math.max(0, Math.min(one.right, two.right) - Math.max(one.left, two.left)) * Math.max(0, Math.min(one.bottom, two.bottom) - Math.max(one.top, two.top));

export interface Portrait { index: number; face: Box; head: Box; body: Box; depth: number }
/** What everybody fills in the window: the face, the head around it, and everything from the shoulders down. */
export function portraits(sitters: readonly Sitter[], seats: readonly Seat[], lens: Lens, at: Vec3): Portrait[] {
  return seats.map((place) => {
    const sitter = sitters[place.index] as Sitter;
    const spot = (below: number): readonly [number, number, number] => { const [x, y, z] = headAt(sitter, place, below); return lens.see(at[0] + x, at[1] + y, at[2] + z); };
    const [x, top, depth] = spot(0);
    const metre = lens.scaleAt(depth);
    const chin = spot(FACE)[1];
    const box = (half: number, from: number, to: number): Box => ({ left: x - half * metre, right: x + half * metre, top: from, bottom: to });
    const floor = lens.see(at[0] + place.x, at[1] + place.y, at[2] + place.z)[1];
    return { index: place.index, face: box(HALF.face, top, chin), head: box(HALF.head, top - 0.03 * metre, chin + 0.03 * metre), body: box(HALF.shoulders, chin + 0.09 * metre, floor), depth };
  });
}

/** How much of all faces is hidden, 0 to the number of players: by somebody in front, by the switches in the corner, by the edge of the window. */
export function hidden(people: readonly Portrait[], frame: StageFrame): number {
  let lost = 0;
  const corner: Box = { left: frame.width - SWITCHES.width, right: frame.width, top: 0, bottom: SWITCHES.height };
  for (const { face, depth, index } of people) {
    const area = Math.max((face.right - face.left) * (face.bottom - face.top), 1);
    for (const other of people) if (other.index !== index && other.depth < depth + 0.3) lost += (shared(face, other.head) + (other.depth < depth ? shared(face, other.body) : 0)) / area;
    if (frame.right === 0 && frame.width < 900) lost += shared(face, corner) / area;
  }
  return lost;
}

const GAPS = { 1: [0.76, 0.84, 0.92, 1], 2: [0.88, 0.96, 1.04, 1.12] } as const;
const BENCHES = { 1: [0], 2: [0.16, 0.24, 0.32, 0.4, 0.48] } as const;

/** The arrangement that shows the largest faces, all of them whole, with the giants standing up if that costs little. */
export function planPhoto(sitters: readonly Sitter[], frame: StageFrame, at: Vec3): Plan {
  let best: Plan | null = null;
  let most = -Infinity;
  const giant = sitters.reduce((tallest, { tall }, i) => (tall > (sitters[tallest]?.tall ?? 0) ? i : tallest), 0);
  for (const rows of [2, 1] as const) for (const behind of rows === 2 ? [true, false] : [true]) for (const mirrored of [false, true]) for (const gap of GAPS[rows]) for (const bench of BENCHES[rows]) {
    const seats = seat(sitters.length, { rows, behind, mirrored, gap, bench });
    const lens = lensOf(shotOf(sitters, seats, frame, at), frame);
    const people = portraits(sitters, seats, lens, at);
    const face = people.reduce((least, person) => Math.min(least, person.face.bottom - person.face.top), Infinity);
    const score = face * (1 - Math.min(hidden(people, frame) * 1.6, 0.9)) * (seats[giant]?.low ? 0.86 : 1) * (1 + gap * 0.03) * (mirrored ? 0.995 : 1);
    if (score <= most) continue;
    most = score;
    best = { name: [rows, behind ? "back" : "front", mirrored ? "mirrored" : "plain", gap, bench].join(" "), seats, bench, face };
  }
  return best ?? { name: "nobody", seats: [], bench: 0, face: 0 };
}
