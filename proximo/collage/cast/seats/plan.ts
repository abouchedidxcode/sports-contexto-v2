import type { Zone } from "@/lib/shared/types";
import { BASELINE_Z, COURT_HALF_WIDTH, MYSTERY_Z, rankDistance, ZONE_BAND } from "../../contract";
import { randomOf } from "../../engine/random";
import { TUNING } from "../tuning";
import { hidden } from "./lens";
import { BADGE, lyingOutline, standingBody, tagOutline, union, type Outline, type TagSpot } from "./outlines";
import { clash, trespass, type Posture, type Room } from "./rules";
import type { Build } from "./silhouette";

/** Somebody who needs a place. The rank fixes the distance to the mystery player as far as the band of its zone allows, the direction is free. */
export interface Sitter {
  id: string;
  rank: number;
  zone: Zone;
  /** 1 for the first guess of the round. */
  order: number;
  build: Build;
}

export interface Seat {
  x: number;
  z: number;
  /** Where the tag hangs on somebody who stands. */
  tag: TagSpot;
  /** Size of somebody who lies on the floor. */
  size: number;
}
/** gone: no room is left on which face and number could be seen. The list of guesses still has them. */
export interface Seated extends Sitter { seat: Seat; posture: Posture | "gone"; newest: boolean }

/** Degrees either side of the line from the hoop to half court. Nobody ever stands behind the board. */
const SWING: Record<Zone, number> = { target: 0, rim: 106, paint: 98, midrange: 88, three: 78, deep: 62, far: 52 };
const GOLDEN = 0.618034;
/** Units between two places that are tried, along the line of a rank and across it. */
const GRID = { along: 0.34, across: 0.34 } as const;
/** Sizes a floor sticker may have, largest first. Below the last one nobody reads the number. */
const SIZES = [1, 0.88, 0.76] as const;

/** Places for a tag, best first. The price is what it costs to look less natural. */
const SPOTS: readonly { side: -1 | 0 | 1; high: number; price: number }[] = [
  { side: 1, high: 0.46, price: 0 }, { side: -1, high: 0.46, price: 0 },
  { side: 1, high: 0.26, price: 0.14 }, { side: -1, high: 0.26, price: 0.14 },
  { side: 1, high: 0.66, price: 0.16 }, { side: -1, high: 0.66, price: 0.16 },
  { side: 0, high: 0.17, price: 0.3 },
];
const PRICE = {
  /** For the newest one only: a face behind a clipping is bad, but a guess that does not land is worse. */
  trespass: 60, clash: 12, bodies: 0.5, mystery: 3, hoop: 1.2,
  off: 0.28, variety: 0.3, middle: 0.22, edge: 0.5, lying: 0.12,
} as const;

const onCourt = (x: number, z: number): boolean => Math.abs(x) < COURT_HALF_WIDTH - 0.5 && z > BASELINE_Z + 0.6 && (Math.abs(x) > 1.05 || z > MYSTERY_Z + 0.7);

export function spotsFor({ tall, tag, face }: Build): (TagSpot & { price: number })[] {
  return SPOTS.map(({ side, high, price }) => ({ x: side * (0.3 + tag * 0.34), y: tall * high, price })).filter((spot) => spot.y + TUNING.tag.height / 2 < face.low - 0.02 || Math.abs(spot.x) - tag / 2 > face.right + 0.03);
}

export const turnOf = (id: string): number => (randomOf(id, 44) - 0.5) * 2 * BADGE.turn;

/** The outline of somebody who already has a place. */
export function outlineOf(room: Room, { id, build, seat, posture }: Pick<Seated, "id" | "build" | "seat" | "posture">): Outline {
  if (posture === "lying") return lyingOutline(room.lens, seat.x, seat.z, seat.size, turnOf(id), build.tag);
  return { ...standingBody(room.lens, seat.x, seat.z, build), tag: tagOutline(room.lens, seat.x, seat.z, seat.tag, build.tag) };
}

interface Taken { outline: Outline; posture: Posture; /** How bad it is to get in their way. Infinity: never. */ worth: number }
interface Place { x: number; z: number; price: number }

/** Every place on the line of a rank, and on lines beside it that are still in the band of its zone. */
function* placesFor({ rank, zone, order }: Sitter): Generator<Place> {
  const [near, far] = ZONE_BAND[zone];
  const exact = rankDistance(rank, zone);
  const swing = (SWING[zone] * Math.PI) / 180;
  /* A steady sequence that fills a line evenly, so a round never starts with everybody in one corner. */
  const wish = (((order * GOLDEN + rank * 0.137) % 1) * 2 - 1) * swing * 0.8;
  for (let k = 0; k < 11; k++) {
    const away = Math.ceil(k / 2) * (k % 2 ? 1 : -1) * GRID.across;
    const distance = exact + away;
    if (distance < near + 0.1 || distance > far - 0.05) continue;
    const step = GRID.along / distance;
    const count = Math.floor(swing / step);
    for (let i = -count; i <= count; i++) {
      const angle = i * step;
      const [x, z] = [Math.sin(angle) * distance, MYSTERY_Z + Math.cos(angle) * distance];
      if (onCourt(x, z)) yield { x, z, price: Math.abs(away) * PRICE.off + (Math.abs(angle - wish) / swing) * PRICE.variety };
    }
  }
}

function against(taken: readonly Taken[], outline: Outline, posture: Posture, least: number): number {
  let price = 0;
  for (const other of taken) {
    const share = clash(outline, posture, other.outline, other.posture);
    if (share > 0) { if (other.worth === Infinity) return Infinity; price += other.worth * (1 + share) * PRICE.clash; }
    else if (posture === other.posture) price += (hidden(outline.all, other.outline.all) + hidden(other.outline.all, outline.all)) * PRICE.bodies;
    if (price >= least) return Infinity;
  }
  return price;
}

/** The best place to stand. `strict`: rather none than one with a fault. */
function findStand(room: Room, sitter: Sitter, taken: readonly Taken[], strict: boolean, newest: boolean, from: Seat | null = null): Seat | null {
  const { lens, mystery, hoop } = room;
  const { free } = lens;
  const [middle, half] = [(free.left + free.right) / 2, Math.max((free.right - free.left) / 2, 1)];
  const spots = spotsFor(sitter.build);
  let [best, least]: [Seat | null, number] = [null, Infinity];
  for (const { x, z, price } of placesFor(sitter)) {
    const feet = lens.see(x, 0, z);
    if (feet.x < free.left || feet.x > free.right) continue;
    const off = Math.abs(feet.x - middle) / half;
    let base = (from ? Math.hypot(x - from.x, z - from.z) * 0.6 : price) + off * (newest ? PRICE.middle : 0) + Math.max(0, off - 0.72) * PRICE.edge;
    if (base >= least) continue;
    const body = standingBody(lens, x, z, sitter.build);
    base += hidden(body.all, mystery.all) * PRICE.mystery * (z > mystery.z ? 1 : 0.4) + hidden(body.face, hoop) * PRICE.hoop;
    if (base >= least) continue;
    for (const spot of spots) {
      if (base + spot.price >= least) continue;
      const outline: Outline = { ...body, tag: tagOutline(lens, x, z, spot, sitter.build.tag) };
      const bad = trespass(room, outline, "standing");
      if (bad > 0 && strict) continue;
      const cost = base + spot.price + (bad > 0 ? (0.3 + bad) * PRICE.trespass : 0);
      const total = cost + (cost < least ? against(taken, outline, "standing", least - cost) : 0);
      if (total < least) { least = total; best = { x, z, tag: { x: spot.x, y: spot.y }, size: 1 }; }
    }
  }
  return best;
}

/** The best place on the floor where nobody covers anybody. Smaller only where it does not fit otherwise. */
function findFloor(room: Room, sitter: Sitter, taken: readonly Taken[], from: Seat | null): Seat | null {
  const turn = turnOf(sitter.id);
  for (const share of SIZES) {
    const size = share * TUNING.sticker.size;
    let [best, least]: [Seat | null, number] = [null, Infinity];
    for (const { x, z, price } of placesFor(sitter)) {
      const base = from ? Math.hypot(x - from.x, z - from.z) * PRICE.lying + price * 0.3 : price;
      if (base >= least) continue;
      const outline = lyingOutline(room.lens, x, z, size, turn, sitter.build.tag);
      if (trespass(room, outline, "lying") > 0) continue;
      const total = base + against(taken, outline, "lying", least - base);
      if (total < least) { least = total; best = { x, z, tag: from?.tag ?? { x: 0, y: 0 }, size }; }
    }
    if (best) return best;
  }
  return null;
}

/** Who may stand: the newest guess and the closest few. */
export function whoStands(guesses: readonly Pick<Sitter, "id" | "rank" | "order">[], places: number): ReadonlySet<string> {
  const newest = guesses.reduce<(typeof guesses)[number] | null>((last, guess) => (last && last.order > guess.order ? last : guess), null);
  const closest = [...guesses].sort((first, second) => first.rank - second.rank).slice(0, places);
  return new Set([...closest.map((guess) => guess.id), ...(newest ? [newest.id] : [])]);
}

/**
 * Places for everybody, so that no face and no number is ever covered: not by another figure, not by a tag, not by the interface. The newest one
 * chooses first, then the closest. Whoever is in the way hangs the tag on the other side, steps aside, lies down or, when there is really no room
 * left, leaves the court. `before` is where they were. Nobody who lies on the floor gets up again.
 */
export function arrange(room: Room, sitters: readonly Sitter[], before: ReadonlyMap<string, Seated>, places: number): Seated[] {
  const up = whoStands(sitters, places);
  const last = sitters.reduce((order, sitter) => Math.max(order, sitter.order), 0);
  const line = [...sitters].sort((first, second) => Number(second.order === last) - Number(first.order === last) || Number(up.has(second.id)) - Number(up.has(first.id)) || first.rank - second.rank);
  const taken: Taken[] = [];
  const seated: Seated[] = [];
  const keep = (sitter: Sitter, seat: Seat, posture: Posture): void => {
    const one: Seated = { ...sitter, seat, posture, newest: sitter.order === last };
    seated.push(one);
    taken.push({ outline: outlineOf(room, one), posture, worth: Infinity });
  };
  const fits = (sitter: Sitter, seat: Seat, posture: Posture): boolean => {
    const outline = outlineOf(room, { ...sitter, seat, posture });
    return trespass(room, outline, posture) === 0 && against(taken, outline, posture, Infinity) < Infinity;
  };
  for (const sitter of line) {
    const old = before.get(sitter.id);
    if (old?.posture === "gone") { seated.push({ ...sitter, seat: old.seat, posture: "gone", newest: false }); continue; }
    if (sitter.order === last && !old) {
      const others = [...before.values()].filter((one) => one.posture !== "gone").map((one): Taken => ({
        outline: outlineOf(room, one), posture: one.posture as Posture, worth: one.posture === "lying" ? 0.15 : up.has(one.id) ? 1 : 0.1,
      }));
      keep(sitter, findStand(room, sitter, others, false, true) ?? { x: 0, z: MYSTERY_Z + rankDistance(sitter.rank, sitter.zone), tag: { x: 0.5, y: 1.1 }, size: 1 }, "standing");
      continue;
    }
    if (up.has(sitter.id) && old?.posture !== "lying") {
      if (old && fits(sitter, old.seat, "standing")) { keep(sitter, old.seat, "standing"); continue; }
      const again = old && spotsFor(sitter.build).map(({ x, y }): Seat => ({ ...old.seat, tag: { x, y } })).find((seat) => fits(sitter, seat, "standing"));
      const seat = again ?? findStand(room, sitter, taken, true, false, old?.seat ?? null);
      if (seat) { keep(sitter, seat, "standing"); continue; }
    }
    if (old?.posture === "lying" && fits(sitter, old.seat, "lying")) { keep(sitter, old.seat, "lying"); continue; }
    const floor = findFloor(room, sitter, taken, old?.seat ?? null);
    if (floor) keep(sitter, floor, "lying");
    else seated.push({ ...sitter, seat: old?.seat ?? { x: 0, z: 0, tag: { x: 0, y: 0 }, size: 1 }, posture: "gone", newest: false });
  }
  return seated;
}

/** Everything of somebody that is in the picture, for a camera that wants all of it. */
export const roomOf = (outline: Outline): ReturnType<typeof union> => union([...outline.solid, outline.tag]);
