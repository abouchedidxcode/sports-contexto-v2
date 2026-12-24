import { Matrix4, Quaternion, Vector3 } from "three";
import type { TearOptions } from "../../contract/paper";
import { RIP } from "../../contract/paper";
import type { Random } from "../seed";
import type { Sector } from "./cracks";
import type { Strip } from "./strips";

type Manner = TearOptions["manner"];

/** Stage seconds that the three acts of a rip are made for. Somebody who drives it slower gets slow motion. */
const ACTS: Record<Manner, { crack: number; rip: number; fall: number }> = {
  hit: { crack: 0.3, rip: 0.85, fall: 1.05 },
  peel: { crack: 0.06, rip: 1.35, fall: 0.9 },
};
const GRAVITY = 8.5;

const clamp = (value: number): number => Math.min(1, Math.max(0, value));
export const smooth = (value: number): number => { const share = clamp(value); return share * share * (3 - 2 * share); };

/** Seconds since the first crack at this amount of progress. */
export function secondsAt(manner: Manner, amount: number): number {
  const act = ACTS[manner];
  if (amount <= RIP.cracked) return (amount / RIP.cracked) * act.crack;
  if (amount <= RIP.open) return act.crack + ((amount - RIP.cracked) / (RIP.open - RIP.cracked)) * act.rip;
  return act.crack + act.rip + clamp((amount - RIP.open) / (RIP.landed - RIP.open)) * act.fall;
}

/** What a strip will do, rolled once when the sheet is made. */
export interface Course {
  /** When it starts to open, how long that takes and how long its last fibres hold, in seconds. */
  start: number;
  length: number;
  hold: number;
  /** Seconds after its start until it comes off. */
  free: number;
  /** Tightness of the curl while it tears and when it lies on the floor, as a radius. */
  curl: number;
  rest: number;
  /** It rolls no further than this and is straight from there on, as if somebody held the end. */
  most: number;
  /** Thrown this fast, slowed down by this much air. */
  drift: Vector3;
  drag: number;
  axis: Vector3;
  spin: number;
  /** Where it is in its swaying as it floats down. */
  sway: number;
  /** How it comes to lie: which side up and which way round. */
  lie: number;
  faceUp: boolean;
}

/** Up, but mostly to the side: nothing may float down again in front of the face. */
function outward(strip: Strip, random: Random): readonly [number, number] {
  const away = Math.hypot(strip.middleX, strip.middleY) || 1;
  const [x, y] = [strip.middleX / away, strip.middleY / away];
  const side = Math.abs(x) > 0.12 ? Math.sign(x) : random() < 0.5 ? -1 : 1;
  const [wide, high] = [x + side * 0.75, Math.max(y * 0.75, -0.12) + 0.2];
  const size = Math.hypot(wide, high);
  return [wide / size, high / size];
}

/** The last fibres sit this far inside the end of a strip. */
const LAST = 0.04;
/** The cream border of a cut-out stays as it is, so a hand that starts there would show nothing for this long a way. */
const BORDER = 0.09;
const wayOf = (strip: Strip): readonly [number, number] => [strip.first + BORDER, Math.max(strip.last - strip.first - BORDER, 0.01)];
/** A hand tears in jerks: it sticks, then gives. Never backwards. */
const jerks = (share: number): number => clamp(smooth(share) * 0.35 + share * 0.65 + Math.sin(share * Math.PI * 6) * 0.022);
/** The share of the time after which a hand has come this far. */
function shareFor(way: number): number {
  let [low, high] = [0, 1];
  for (let i = 0; i < 14; i++) { const middle = (low + high) / 2; if (jerks(middle) < way) low = middle; else high = middle; }
  return high;
}

export function courseOf(strip: Strip, manner: Manner, sector: Pick<Sector, "order" | "length" | "aside">, random: Random): Course {
  const long = strip.far - Math.max(strip.near, 0);
  const shared = {
    lie: random() * Math.PI * 2, faceUp: random() < 0.45, sway: random() * Math.PI * 2,
    axis: new Vector3(-strip.wayY + (random() - 0.5) * 0.6, strip.wayX + (random() - 0.5) * 0.6, (random() - 0.5) * 0.9).normalize(),
  };
  if (manner === "hit") {
    const force = 1.25 / (0.85 + strip.area * 1.4);
    const [outX, outY] = outward(strip, random);
    const speed = (6.4 + random() * 3.4) * force;
    const [length, hold] = [0.2 + long * 0.04, 0.02 + random() * 0.1];
    return {
      ...shared, start: sector.order * 0.05, length, hold, free: length + hold, curl: 0.1 + random() * 0.07, rest: long / (0.35 + random() * 0.6), most: 2.35 + random() * 0.55,
      drift: new Vector3(outX * speed, outY * speed, (1.4 + random() * 4.6) * force), drag: 2.9 + random() * 0.8, spin: 8 + random() * 6,
    };
  }
  const { rip } = ACTS.peel;
  const length = Math.max(sector.length, 0.04) * rip;
  const [first, way] = wayOf(strip);
  const free = length * shareFor((strip.near + (strip.far - strip.near) * (1 - LAST) - first) / way);
  return {
    ...shared, start: sector.order * rip, length, hold: 0, free, curl: 0.15 + random() * 0.05, rest: long / (0.4 + random() * 0.5), most: 2.45 + random() * 0.35,
    drift: new Vector3(sector.aside * (3 + random() * 2), 0.8 + random() * 0.8, 2.2 + random() * 1.2), drag: 2.4, spin: 3 + random() * 2,
  };
}

/** Where a strip is right now. */
export interface Moment {
  /** The paper is still flat and fast beyond this line, measured along the strip. */
  hinge: number;
  radius: number;
  most: number;
  /** Seconds since it came off, negative while it hangs on. */
  loose: number;
}

export function momentOf(strip: Strip, course: Course, manner: Manner, seconds: number, into: Moment): Moment {
  const act = ACTS[manner];
  const long = strip.far - strip.near;
  /* The hall holds its breath: the star opens a little more with every pose, and the first colour shows. */
  const strain = manner === "hit" ? clamp(seconds / act.crack) ** 1.3 : 0;
  const breath = Math.min(0.3, long * 0.42) * strain;
  const share = clamp((seconds - act.crack - course.start) / course.length);
  into.loose = seconds - act.crack - course.start - course.free;
  const end = into.loose > 0 ? long : long * (1 - LAST);
  /* A blow throws all strips open at once. A hand runs along the whole strip, and every scrap comes off as it passes. */
  const run = manner === "hit" ? 1 - (1 - share) ** 2.3 : jerks(share);
  if (seconds <= 0) into.hinge = -99;
  else if (manner === "hit") into.hinge = strip.near + breath + (end - breath) * run;
  else {
    const [first, way] = wayOf(strip);
    into.hinge = into.loose > 0 ? strip.far : Math.min(Math.max(first + way * run, strip.near), strip.near + end);
  }
  const settle = smooth(into.loose / 0.7);
  const early = manner === "hit" ? 0.2 - 0.1 * strain + (course.curl - 0.1) * run : course.curl;
  into.radius = early + (course.rest - early) * settle;
  /* Folded wide open it still swings a little further on its last fibres. */
  into.most = course.most * (manner === "hit" ? 0.86 + 0.14 * clamp((seconds - act.crack - course.start) / (course.length + course.hold)) : 1);
  return into;
}

/** Seconds from the first crack until everything has to lie still. */
export const secondsInAll = (manner: Manner): number => ACTS[manner].crack + ACTS[manner].rip + ACTS[manner].fall;

/** How far a crack has run, from the start of the rip. The blow itself makes a star, then it runs on in jumps. */
export function crackFront(manner: Manner, seconds: number, speed: number, first: number, reach: number): number {
  if (manner === "peel") return first;
  const share = clamp((seconds * speed) / (ACTS.hit.crack * 0.8));
  return first + (reach - first) * (0.26 + 0.74 * (1 - (1 - share) ** 1.8));
}

const basis = new Matrix4();
const [sideways, onward, upward] = [new Vector3(), new Vector3(), new Vector3()];

/** How a loose strip lies on the floor. `up` is the way up, seen from the sheet. */
export function lying(strip: Strip, course: Course, up: Vector3, into: Quaternion): Quaternion {
  upward.copy(up).multiplyScalar(course.faceUp ? 1 : -1);
  onward.set(Math.cos(course.lie), 0.1, Math.sin(course.lie));
  onward.addScaledVector(upward, -onward.dot(upward)).normalize();
  sideways.crossVectors(upward, onward);
  /* Local axes of the strip: along it, across it, and out of the paper. */
  basis.makeBasis(onward, sideways, upward);
  into.setFromRotationMatrix(basis);
  basis.makeBasis(sideways.set(strip.wayX, strip.wayY, 0), onward.set(-strip.wayY, strip.wayX, 0), upward.set(0, 0, 1));
  flatWay.setFromRotationMatrix(basis).invert();
  return into.multiply(flatWay);
}
const flatWay = new Quaternion();

/** Way travelled after some time in the air: thrown, slowed down by the air, pulled down. */
export function flown(course: Course, up: Vector3, seconds: number, into: Vector3): Vector3 {
  const { drag, drift } = course;
  const slowed = (1 - Math.exp(-drag * seconds)) / drag;
  into.copy(drift).multiplyScalar(slowed).addScaledVector(up, -(GRAVITY / drag) * (seconds - slowed));
  into.x += (Math.sin(seconds * 5.2 + course.sway) - Math.sin(course.sway)) * 0.13 * smooth((seconds - 0.25) / 0.5);
  return into;
}

/** Tumbling that dies down, then the slow rocking of paper that floats. */
export function tumbled(course: Course, strip: Strip, seconds: number, into: Quaternion): Quaternion {
  into.setFromAxisAngle(course.axis, (course.spin * (1 - Math.exp(-2.6 * seconds))) / 2.6);
  rocking.setFromAxisAngle(sideways.set(strip.wayX, strip.wayY, 0), Math.sin(seconds * 5.2 + course.sway) * 0.55 * smooth((seconds - 0.2) / 0.5));
  return into.multiply(rocking);
}
const rocking = new Quaternion();

/** Seconds until something this high above the floor lands. */
export function landingTime(course: Course, up: Vector3, height: number, probe: Vector3): number {
  let [low, high] = [0, 6];
  for (let i = 0; i < 16; i++) { const middle = (low + high) / 2; if (height + flown(course, up, middle, probe).dot(up) > 0) low = middle; else high = middle; }
  return low;
}
