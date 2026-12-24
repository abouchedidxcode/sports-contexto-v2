import { TABLE } from "./print/sheet";

/** Every pose there is a picture of. The studio decides which outfits have the ones with props. */
export const POSES = [
  "rest", "crossed", "chin", "tellLeft", "tellRight", "lean", "tense", "apart", "together", "crown", "cheeks", "slump", "coil", "rise", "roar", "punch", "wide", "hug",
  "sideApart", "sideTogether", "cup", "sip", "camera", "finger", "banner", "swingLeft", "swingRight", "read",
] as const;
export type PoseName = (typeof POSES)[number];
export const POSE = Object.fromEntries(POSES.map((name, i) => [name, i])) as Readonly<Record<PoseName, number>>;
/** Where a head looks: `HEAD_VIEWS` by number. OWN is whatever suits the pose. */
export const VIEW = { court: 0, right: 1, left: 2, shout: 3, down: 4, own: 5 } as const;

const INSTEAD: Partial<Record<PoseName, PoseName>> = {
  cheeks: "crown", hug: "punch", cup: "rest", sip: "crossed", camera: "tense", finger: "punch", banner: "wide", swingLeft: "punch", swingRight: "punch", read: "rest",
  sideApart: "apart", sideTogether: "together",
};

/** For every body and pose: picture, neck x and y, whether the hands go over the head, and where the head looks. */
export const FITTINGS = Float32Array.from(TABLE.bodies.flatMap(({ poses }) => POSES.flatMap((name) => {
  const [cell, x, y, over, view] = poses[name] ?? poses[INSTEAD[name] ?? "rest"] ?? [0, 0, 0, 0, 0];
  return [cell, x / 1000, y / 1000, over, view];
})));
export const FITTING = 5;
export const has = (body: number, name: PoseName): boolean => TABLE.bodies[body]?.poses[name] !== undefined;

/** What one person shows during one held pose. One object is filled again and again. */
export interface Shown {
  pose: number;
  view: number;
  /** Units off the bench. */
  hop: number;
  tilt: number;
  nod: number;
  glow: number;
  flash: number;
  /** Units along the row, away from their own seat. */
  along: number;
}

/** Somebody, as far as acting is concerned. */
export interface Actor {
  body: number;
  /** 0 to 1, for life: how easily somebody gets going. */
  temper: number;
  /** 0 to 1, drawn anew for every act. */
  luck: number;
  /** 0 to 1, how much the moment is worth. */
  power: number;
  /** -1 when the neighbour they are with sits on the left, 1 on the right, 0 alone. */
  toward: number;
  /** Where the court is from here: `VIEW.court`, `right` or `left`. */
  gaze: number;
  /** How far off the bench they were when this act began. */
  from: number;
  child: boolean;
}

/** On their feet somebody is this much taller than on the bench. */
export const STANDING = 0.27;
const LEAP = [0.24, 0.4, 0.5, 0.53, 0.48, 0.37, 0.27, 0.22] as const;
const CHEERS = [POSE.roar, POSE.wide, POSE.punch, POSE.roar, POSE.wide] as const;
const SHAKE = [0, 0.09, 0, -0.09] as const;
const SWELL = [-0.04, -0.03, 0.14, 0.32, 0.4, 0.4, 0.32, 0.14] as const;

const reset = (shown: Shown, actor: Actor): void => {
  shown.pose = POSE.rest;
  shown.view = actor.gaze;
  shown.hop = shown.tilt = shown.nod = shown.glow = shown.flash = shown.along = 0;
};

/** Sitting, for a long while in the same way. */
export function watch(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const { temper, luck, body } = actor;
  const own = (temper * 0.7 + luck * 0.6) % 1;
  shown.pose = own < 0.3 ? POSE.rest : own < 0.6 ? POSE.crossed : own < 0.74 ? POSE.chin : own < 0.86 ? POSE.lean : has(body, "read") ? POSE.read : POSE.rest;
  if (shown.pose === POSE.read) shown.view = VIEW.own;
  /* Once in a while they shift their weight. */
  shown.tilt = (luck - 0.5) * 0.07 + (Math.floor((k + temper * 60) / 50) % 2 ? 0.035 : 0);
  shown.nod = (temper - 0.5) * 0.1;
}

/** A drink, in no hurry. */
export const SIP_LENGTH = 96;
export function sip(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const drinks = (k > 9 && k < 24) || (k > 58 && k < 68);
  shown.pose = drinks ? POSE.sip : POSE.cup;
  shown.nod = k > 13 && k < 21 ? 0.05 : 0;
  shown.tilt = (actor.luck - 0.5) * 0.06;
}

/** Early on a Sunday. The head sinks lower and lower, then up with a start, and nobody saw it. */
export function doze(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const phase = (k + Math.floor(actor.luck * 40)) % 92;
  shown.pose = POSE.crossed;
  shown.view = phase < 78 ? VIEW.down : phase < 84 ? VIEW.shout : actor.gaze;
  shown.nod = phase < 78 ? Math.floor(phase / 13) * 0.045 : 0;
  shown.tilt = phase < 78 ? Math.floor(phase / 26) * 0.03 : phase < 81 ? -0.06 : 0;
  shown.hop = phase >= 78 && phase < 81 ? 0.03 : 0;
}

/** Telling the neighbour something, hands and all. */
export function talk(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const { luck, toward } = actor;
  const phrase = (k + Math.floor(luck * 9)) % 15;
  shown.view = toward < 0 ? VIEW.left : VIEW.right;
  shown.pose = phrase < 9 ? (toward < 0 ? POSE.tellLeft : POSE.tellRight) : luck > 0.5 ? POSE.rest : POSE.crossed;
  shown.tilt = -toward * (0.05 + (phrase < 4 ? 0.035 : 0));
  shown.nod = -toward * (phrase % 5 < 2 ? 0.07 : 0);
  shown.glow = 0.08;
}

/** Listening, now and then a nod. */
export function listen(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const { luck, toward } = actor;
  const nod = (k + Math.floor(luck * 20)) % 26;
  shown.view = toward < 0 ? VIEW.left : VIEW.right;
  shown.pose = luck < 0.45 ? POSE.crossed : luck < 0.7 ? POSE.chin : POSE.rest;
  shown.tilt = -toward * 0.045;
  shown.nod = nod < 2 || (nod > 3 && nod < 6) ? -toward * 0.08 : 0;
}

/** Both find it funny. */
export function laugh(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const bounce = Math.floor(k / 2) % 2;
  shown.view = VIEW.shout;
  shown.pose = actor.luck < 0.5 ? POSE.rest : POSE.crossed;
  shown.hop = bounce * 0.022;
  shown.tilt = actor.toward * (0.05 + bounce * 0.02);
  shown.glow = 0.2;
}

/** On the edge of the bench. */
export function attend(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const { luck, temper, power } = actor;
  const held = Math.floor((k + luck * 30) / 28) % 2;
  shown.pose = luck < 0.36 - power * 0.12 ? POSE.lean : luck < 0.7 + power * 0.1 ? POSE.tense : held ? POSE.chin : POSE.lean;
  shown.view = VIEW.court;
  shown.hop = k < 2 ? 0.02 : 0.045;
  shown.tilt = (temper - 0.5) * 0.09;
  shown.glow = 0.12 + power * 0.2;
}

/** A hush. Whatever somebody was doing stops half way, nobody breathes. Whoever was getting up stays there, and sinks back when nothing comes of it. */
export function hold(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const { luck, temper, body, power } = actor;
  const up = Math.min(actor.from, STANDING * 0.85);
  shown.pose = up > 0.08 ? POSE.coil : has(body, "cheeks") && luck > 0.4 ? POSE.cheeks : luck < 0.5 ? POSE.tense : luck < 0.8 ? POSE.lean : POSE.crossed;
  shown.view = VIEW.court;
  shown.hop = Math.max(0.03, up - Math.max(0, Math.floor((k - 16) / 3)) * 0.05);
  shown.tilt = (temper - 0.5) * 0.06;
  shown.glow = 0.1 + power * 0.14;
}

/** Hands together on the beat. `beat` runs from 0 at one clap to 1 at the next. */
export function clap(shown: Shown, actor: Actor, k: number, beat: number): void {
  reset(shown, actor);
  const { power, temper, luck } = actor;
  const together = beat < 0.42;
  const up = power > 0.72 && temper + luck * 0.5 > 0.75;
  const aside = luck > 0.45;
  shown.pose = together ? (aside ? POSE.sideTogether : POSE.together) : aside ? POSE.sideApart : POSE.apart;
  shown.view = up || (luck > 0.6 && together) ? VIEW.shout : VIEW.court;
  shown.hop = up ? Math.min(STANDING, k * 0.09) + (together ? 0.03 : 0) : together ? 0.02 : 0;
  shown.tilt = (Math.floor(k / 12) % 2 ? 0.03 : -0.03) * luck;
  shown.glow = 0.1 + power * 0.42;
}

/** How many held poses somebody stays up after a basket. */
export const roarLength = ({ temper, luck, power, child }: Actor): number => 2 + 8 * jumpsOf(temper, power, child) + Math.round((4 + (temper * 0.6 + luck * 0.6) * 22) * power) + 4;
const jumpsOf = (temper: number, power: number, child: boolean): number => 1 + Math.floor(power * 1.5 + temper * 1.2 + (child ? 0.9 : 0));

/** Up. A crouch, the leap, another and another, then clapping on their feet, then down again when it suits them. */
export function roar(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const { body, temper, luck, power, child } = actor;
  const jumps = jumpsOf(temper, power, child);
  const landed = 2 + jumps * 8;
  const end = roarLength(actor);
  shown.glow = 1;
  if (k < 2) { shown.pose = POSE.coil; shown.hop = Math.max(-0.04, actor.from - 0.08); shown.view = VIEW.court; shown.glow = 0.3; return; }
  if (k >= end - 4) {
    const left = end - k;
    shown.pose = left > 2 ? POSE.apart : POSE.rest;
    shown.view = luck > 0.5 ? VIEW.shout : VIEW.court;
    shown.hop = STANDING * Math.max(0, left - 1) * 0.28;
    shown.glow = 0.45;
    return;
  }
  if (k >= landed) { rejoice(shown, actor, k, k - landed); return; }
  const jump = Math.floor((k - 2) / 8);
  const phase = (k - 2) % 8;
  const fresh = (luck + jump * 0.37) % 1;
  const swing = Math.floor(k / 2) % 2;
  shown.pose = phase === 0 || phase === 7 ? POSE.rise : CHEERS[Math.min(CHEERS.length - 1, Math.floor(fresh * CHEERS.length))] ?? POSE.roar;
  if (has(body, "finger") && phase > 0) shown.pose = POSE.finger;
  if (has(body, "banner") && luck > 0.3 && jump > 0) shown.pose = POSE.banner;
  if (has(body, "swingLeft") && (jump > 0 || phase > 2)) shown.pose = swing ? POSE.swingLeft : POSE.swingRight;
  shown.view = VIEW.shout;
  shown.hop = (LEAP[phase] ?? 0) * (0.62 + power * 0.42) * (child ? 1.15 : 1) * (jump === 0 ? 1 : 0.92 - jump * 0.05);
  shown.tilt = (fresh - 0.5) * 0.22 + (shown.pose === POSE.finger ? (swing ? 0.12 : -0.08) : 0);
  shown.nod = (0.5 - fresh) * 0.14;
}

/** Back on the ground but nowhere near sitting down: clapping, hugging whoever sits there, telling them, one fist going up and down. */
function rejoice(shown: Shown, actor: Actor, k: number, since: number): void {
  const { body, temper, luck, toward } = actor;
  const beat = Math.floor((k + Math.floor(luck * 4)) / 2) % 2;
  const mine = (luck * 3.7 + temper) % 1;
  shown.view = VIEW.shout;
  shown.hop = STANDING + beat * 0.03;
  shown.tilt = (Math.floor(k / 6) % 2 ? 0.05 : -0.05) * temper;
  shown.glow = 0.75;
  if (has(body, "hug") && toward > 0 && luck > 0.3) { shown.pose = POSE.hug; shown.view = VIEW.own; return; }
  if (toward !== 0 && mine < 0.3) { shown.pose = toward < 0 ? POSE.tellLeft : POSE.tellRight; shown.view = toward < 0 ? VIEW.left : VIEW.right; shown.tilt = -toward * 0.07; return; }
  if (mine < 0.48) { shown.pose = beat ? POSE.punch : POSE.rise; return; }
  if (mine < 0.58 && since < 12) { shown.pose = POSE.crown; return; }
  shown.pose = mine < 0.8 ? (beat ? POSE.sideTogether : POSE.sideApart) : beat ? POSE.together : POSE.apart;
}

export const oohLength = ({ luck, temper }: Actor): number => 30 + Math.round((luck + temper) * 20);

/** So close: half up already, then both hands on the head, then down with a sigh. */
export function ooh(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const { body, luck, temper, power } = actor;
  const end = oohLength(actor);
  const height = STANDING * (0.35 + power * 0.65);
  if (k < 2) { shown.pose = POSE.coil; shown.hop = Math.max(-0.03, actor.from - 0.06); shown.glow = 0.3; return; }
  if (k < 6) { shown.pose = POSE.rise; shown.view = VIEW.shout; shown.hop = height * Math.min(1.15, (k - 1) * 0.42); shown.glow = 0.75; return; }
  if (k < end - 14) {
    shown.pose = has(body, "cheeks") && luck > 0.45 ? POSE.cheeks : POSE.crown;
    shown.view = k < 10 ? VIEW.shout : luck > 0.62 ? VIEW.court : VIEW.down;
    shown.hop = height * (k > end - 17 ? 0.5 : 0.92);
    shown.nod = SHAKE[Math.floor((k - 6) / 4) % 4] ?? 0;
    shown.tilt = (temper - 0.5) * 0.12 + (Math.floor(k / 9) % 2 ? 0.035 : -0.035) * luck;
    shown.glow = 0.5;
    return;
  }
  shown.pose = luck < 0.7 ? POSE.slump : POSE.chin;
  shown.view = VIEW.down;
  shown.hop = k < end - 12 ? height * 0.25 : 0;
  shown.tilt = actor.toward * 0.04;
  shown.glow = 0.15;
}

/** The wave comes by: down, up with both arms, down. */
export const SWELL_LENGTH = SWELL.length + 2;
export function swell(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const lift = SWELL[k] ?? 0;
  shown.pose = k < 2 ? POSE.coil : lift > 0.3 ? POSE.wide : k < SWELL.length ? POSE.rise : POSE.rest;
  shown.view = VIEW.shout;
  shown.hop = lift * (0.9 + actor.temper * 0.2);
  shown.tilt = (actor.luck - 0.5) * 0.12;
  shown.glow = k < 2 ? 0.3 : 0.95;
}

/** Somebody squeezes past: knees in, a look up at whoever it is. */
export const ASIDE_LENGTH = 9;
export function aside(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const side = actor.from < 0 ? -1 : 1;
  shown.pose = POSE.crossed;
  shown.view = side < 0 ? VIEW.left : VIEW.right;
  shown.hop = k < ASIDE_LENGTH - 2 ? 0.05 : 0.02;
  shown.tilt = side * (k < ASIDE_LENGTH - 2 ? 0.1 : 0.04);
}

/** The camera comes up, one flash, and down again. */
export const SNAP_LENGTH = 22;
export function snap(shown: Shown, actor: Actor, k: number, mayFlash: boolean): void {
  reset(shown, actor);
  shown.pose = k > 1 && k < SNAP_LENGTH - 2 ? POSE.camera : POSE.rest;
  shown.view = VIEW.court;
  shown.flash = mayFlash && k === 9 ? 1 : 0;
  shown.glow = shown.flash ? 0.6 : 0;
}
