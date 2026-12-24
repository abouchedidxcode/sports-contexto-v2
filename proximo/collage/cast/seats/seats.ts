import type { Zone } from "@/lib/shared/types";
import { BASELINE_Z, COURT_HALF_WIDTH, MYSTERY_Z, rankDistance } from "../../contract";
import { hidden, outside, type Box, type Lens } from "./lens";
import { hoopBox, lyingOutline, mysteryOutline, standingOutline, type Build, type Outline } from "./shapes";

/** Somebody who needs a place. The rank fixes the distance to the mystery player, only the direction is free. */
export interface Sitter extends Build {
  id: string;
  rank: number;
  zone: Zone;
  /** 1 for the first guess of the round. */
  order: number;
}

export interface Seat {
  x: number;
  z: number;
  /** Where the tag hangs: -1 left of the figure, 1 right. */
  side: -1 | 1;
}
export interface Seated extends Sitter { seat: Seat; standing: boolean; newest: boolean }

export interface Room { lens: Lens; /** Height of the mystery player. */ mystery: number; /** Size of a sticker, 1 is normal. */ sticker?: number; /** Paper of the interface that hangs over the court. */ covered?: readonly Box[] }

const STEPS = 60;
/** Degrees either side of the line from the hoop to half court. Nobody ever stands behind the board. */
const SWING: Record<Zone, number> = { target: 0, rim: 104, paint: 96, midrange: 88, three: 78, deep: 62, far: 52 };
const GOLDEN = 0.618034;

const WEIGHT = {
  outside: 60, covered: 24, mysteryHead: 26, mysteryBody: 12, hoop: 2.2,
  head: 9, tag: 6, body: 1.6, newest: 1.7,
  stickerHead: 1.5, stickerTag: 1, stickerOverSticker: 3.2, underSomebody: 2.6,
  variety: 0.3, middle: 0.22, edge: 0.5,
} as const;

export function seatAt(rank: number, zone: Zone, degrees: number, side: Seat["side"]): Seat {
  const distance = rankDistance(rank, zone);
  const angle = (degrees * Math.PI) / 180;
  return { x: Math.sin(angle) * distance, z: MYSTERY_Z + Math.cos(angle) * distance, side };
}

const onCourt = ({ x, z }: Seat): boolean => Math.abs(x) < COURT_HALF_WIDTH - 0.5 && z > BASELINE_Z + 0.6 && (Math.abs(x) > 1.25 || z > 0.3);

/** How much of somebody's face, tag and body one figure takes away from another. */
const taken = (over: Outline, under: Outline, head: number, tag: number, body: number): number => {
  let cost = 0;
  for (const part of [over.body, over.head, over.tag] as const) cost += hidden(part, under.head) * head + hidden(part, under.tag) * tag + hidden(part, under.body) * body;
  return cost;
};

const outlineOf = (room: Room, sitter: Build & Pick<Seated, "standing">, seat: Seat): Outline =>
  sitter.standing ? standingOutline(room.lens, seat.x, seat.z, sitter, seat.side) : lyingOutline(room.lens, seat.x, seat.z, room.sticker);

interface Fixed { mystery: Outline; hoop: Box; others: readonly { outline: Outline; standing: boolean; newest: boolean }[] }

function costOf(room: Room, fixed: Fixed, standing: boolean, newest: boolean, outline: Outline): number {
  let cost = (outside(outline.head, room.lens.free) + outside(outline.tag, room.lens.free) + outside(outline.body, room.lens.free) * 0.6) * WEIGHT.outside;
  for (const paper of room.covered ?? []) cost += (hidden(paper, outline.head) + hidden(paper, outline.tag) * 0.6) * WEIGHT.covered;
  if (outline.z > fixed.mystery.z || !standing) cost += taken(outline, fixed.mystery, WEIGHT.mysteryHead, 0, WEIGHT.mysteryBody);
  else cost += taken(fixed.mystery, outline, WEIGHT.head, WEIGHT.tag, WEIGHT.body);
  if (standing) cost += (hidden(outline.head, fixed.hoop) + hidden(outline.body, fixed.hoop)) * WEIGHT.hoop;
  for (const other of fixed.others) {
    const care = newest || other.newest ? WEIGHT.newest : 1;
    if (standing && other.standing) cost += care * (outline.z >= other.outline.z ? taken(outline, other.outline, WEIGHT.head, WEIGHT.tag, WEIGHT.body) : taken(other.outline, outline, WEIGHT.head, WEIGHT.tag, WEIGHT.body));
    else if (standing) { if (outline.z > other.outline.z - 0.4) cost += taken(outline, other.outline, WEIGHT.stickerHead, WEIGHT.stickerTag, 0); }
    else if (other.standing) { if (other.outline.z > outline.z - 0.4) cost += care * taken(other.outline, outline, WEIGHT.underSomebody, WEIGHT.underSomebody * 0.6, 0); }
    else cost += (hidden(outline.body, other.outline.head) + hidden(outline.body, other.outline.tag) * 0.7 + hidden(other.outline.body, outline.head)) * WEIGHT.stickerOverSticker;
  }
  return cost;
}

/** The best place for somebody among those who already have one. */
export function findSeat(room: Room, sitter: Sitter, standing: boolean, newest: boolean, others: readonly Seated[]): Seat {
  const fixed: Fixed = {
    mystery: mysteryOutline(room.lens, room.mystery), hoop: hoopBox(room.lens),
    others: others.filter((other) => other.id !== sitter.id).map((other) => ({ outline: outlineOf(room, other, other.seat), standing: other.standing, newest: other.newest })),
  };
  const swing = SWING[sitter.zone];
  const { free } = room.lens;
  const middle = (free.left + free.right) / 2;
  const half = Math.max((free.right - free.left) / 2, 1);
  /* A steady sequence that fills a line evenly, so a round never starts with everybody in one corner. */
  const wish = (((sitter.order * GOLDEN + sitter.rank * 0.137) % 1) * 2 - 1) * swing * 0.8;
  let best: Seat | null = null;
  let least = Infinity;
  for (let i = 0; i <= STEPS; i++) {
    const degrees = -swing + (2 * swing * i) / STEPS;
    for (const side of [1, -1] as const) {
      const seat = seatAt(sitter.rank, sitter.zone, degrees, side);
      if (!onCourt(seat)) continue;
      const outline = outlineOf(room, { ...sitter, standing }, seat);
      const at = (outline.body.left + outline.body.right) / 2;
      const off = Math.abs(at - middle) / half;
      const taste = (Math.abs(degrees - wish) / swing) * WEIGHT.variety + off * (newest ? WEIGHT.middle : 0) + Math.max(0, off - 0.72) * WEIGHT.edge;
      if (taste >= least) continue;
      const cost = taste + costOf(room, fixed, standing, newest, outline);
      if (cost < least) { least = cost; best = seat; }
    }
  }
  return best ?? seatAt(sitter.rank, sitter.zone, 0, 1);
}

/** Share of a face and of a tag that somebody in front may cover before they have to lie down. */
const PATIENCE = { head: 0.14, tag: 0.3 } as const;

/** Whoever stands so close in front of the newest guess that its face or its rank cannot be read. */
export function inTheWay(room: Room, newest: Seated, others: readonly Seated[]): ReadonlySet<string> {
  const under = outlineOf(room, newest, newest.seat);
  const covers = (other: Seated): boolean => {
    const over = outlineOf(room, other, other.seat);
    if (over.z < under.z) return false;
    return [over.body, over.head].some((part) => hidden(part, under.head) > PATIENCE.head || hidden(part, under.tag) > PATIENCE.tag);
  };
  return new Set(others.filter((other) => other.standing && other.id !== newest.id && covers(other)).map((other) => other.id));
}

/** Who stands: the newest guess and the closest few. Everybody else lies on the floor. */
export function whoStands(guesses: readonly Pick<Sitter, "id" | "rank" | "order">[], places: number): ReadonlySet<string> {
  const newest = guesses.reduce<(typeof guesses)[number] | null>((last, guess) => (last && last.order > guess.order ? last : guess), null);
  const closest = [...guesses].sort((first, second) => first.rank - second.rank).slice(0, places);
  return new Set([...closest.map((guess) => guess.id), ...(newest ? [newest.id] : [])]);
}

/** Seats a whole saved round at once: the closest first, because they have the least room, and the stickers around them last. */
export function seatEverybody(room: Room, guesses: readonly Sitter[], places: number): Seated[] {
  const up = whoStands(guesses, places);
  const last = guesses.reduce((order, guess) => Math.max(order, guess.order), 0);
  const line = [...guesses].sort((first, second) => Number(up.has(second.id)) - Number(up.has(first.id)) || first.rank - second.rank);
  const seated: Seated[] = [];
  for (const guess of line) {
    const [standing, newest] = [up.has(guess.id), guess.order === last];
    seated.push({ ...guess, standing, newest, seat: findSeat(room, guess, standing, newest, seated) });
  }
  return seated;
}
