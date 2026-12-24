import { TABLE } from "./print/sheet";

/** Every pose there is a picture of. The studio decides which outfits have the ones with props. */
export const POSES = [
  "rest", "crossed", "chin", "tellLeft", "tellRight", "lean", "tense", "apart", "together", "crown", "cheeks", "slump", "point", "coil", "rise", "roar", "punch", "wide", "hug",
  "highApart", "highTogether", "cup", "sip", "camera", "finger", "banner", "swingLeft", "swingRight", "read",
] as const;
export type PoseName = (typeof POSES)[number];
export const POSE = Object.fromEntries(POSES.map((name, i) => [name, i])) as Readonly<Record<PoseName, number>>;
/** Where a head looks: `HEAD_VIEWS` by number. OWN is whatever suits the pose. */
export const VIEW = { court: 0, right: 1, left: 2, shout: 3, down: 4, own: 5 } as const;

const INSTEAD: Partial<Record<PoseName, PoseName>> = { cheeks: "crown", hug: "punch", cup: "rest", sip: "crossed", camera: "tense", finger: "punch", banner: "wide", swingLeft: "punch", swingRight: "punch", read: "rest" };

/** For every body and pose: picture, neck x and y, whether the hands go over the head, and where the head looks. */
export const FITTINGS = Float32Array.from(TABLE.bodies.flatMap(({ poses }) => POSES.flatMap((name) => {
  const [cell, x, y, over, view] = poses[name] ?? poses[INSTEAD[name] ?? "rest"] ?? [0, 0, 0, 0, 0];
  return [cell, x / 1000, y / 1000, over, view];
})));
export const FITTING = 5;
export const has = (body: number, name: PoseName): boolean => TABLE.bodies[body]?.poses[name] !== undefined;

/** What one person shows during one held pose. One object is filled again and again. */
export interface Shown { pose: number; view: number; hop: number; tilt: number; nod: number; glow: number; flash: number }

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
  child: boolean;
}

/** On their feet somebody is this much taller than on the bench. */
const STANDING = 0.27;
const JUMP = [0.24, 0.4, 0.5, 0.53, 0.48, 0.37, 0.27, 0.22] as const;

const pick = <T>(list: readonly T[], share: number): T => list[Math.min(list.length - 1, Math.floor(share * list.length))] as T;
const reset = (shown: Shown, actor: Actor): void => { shown.pose = POSE.rest; shown.view = actor.gaze; shown.hop = 0; shown.tilt = 0; shown.nod = 0; shown.glow = 0; shown.flash = 0; };

/** Sitting, for a long while in the same way. */
export function watch(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const { temper, luck, body } = actor;
  const own = (temper * 0.7 + luck * 0.6) % 1;
  shown.pose = own < 0.3 ? POSE.rest : own < 0.55 ? POSE.crossed : own < 0.68 ? POSE.chin : own < 0.8 ? POSE.lean : own < 0.9 && has(body, "cup") ? POSE.cup : has(body, "read") && luck > 0.4 ? POSE.read : POSE.rest;
  if (shown.pose === POSE.cup && luck > 0.7 && k > 20 && k < 34) shown.pose = POSE.sip;
  if (shown.pose === POSE.read) shown.view = VIEW.own;
  shown.tilt = (luck - 0.5) * 0.07;
  shown.nod = (temper - 0.5) * 0.1;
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

/** Hands together on the beat. `beat` runs from 0 at one clap to 1 at the next. */
export function clap(shown: Shown, actor: Actor, k: number, beat: number): void {
  reset(shown, actor);
  const { power, temper, luck } = actor;
  const together = beat < 0.42;
  const up = power > 0.72 && temper + luck * 0.5 > 0.75;
  shown.pose = up ? (together ? POSE.highTogether : POSE.highApart) : together ? POSE.together : POSE.apart;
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
  const [landed, end] = [2 + jumps * 8, roarLength(actor)];
  shown.glow = 1;
  if (k < 2) { shown.pose = POSE.coil; shown.hop = -0.04; shown.view = VIEW.court; shown.glow = 0.3; return; }
  if (k >= end - 4) {
    const left = end - k;
    shown.pose = left > 2 ? POSE.apart : POSE.rest;
    shown.view = luck > 0.5 ? VIEW.shout : VIEW.court;
    shown.hop = STANDING * Math.max(0, left - 1) * 0.28;
    shown.glow = 0.45;
    return;
  }
  if (k >= landed) {
    const beat = Math.floor((k + Math.floor(luck * 4)) / 2) % 2;
    shown.pose = beat ? POSE.highTogether : POSE.highApart;
    if (has(body, "hug") && luck > 0.35 && actor.toward > 0) shown.pose = POSE.hug;
    shown.view = VIEW.own;
    shown.hop = STANDING + beat * 0.03;
    shown.tilt = (Math.floor(k / 6) % 2 ? 0.05 : -0.05) * temper;
    shown.glow = 0.75;
    return;
  }
  const [jump, phase] = [Math.floor((k - 2) / 8), (k - 2) % 8];
  const fresh = (luck + jump * 0.37) % 1;
  const swing = Math.floor(k / 2) % 2;
  shown.pose = phase === 0 || phase === 7 ? POSE.rise : pick([POSE.roar, POSE.wide, POSE.punch, POSE.roar, POSE.wide], fresh);
  if (has(body, "finger") && phase > 0) shown.pose = POSE.finger;
  if (has(body, "banner") && luck > 0.3 && jump > 0) shown.pose = POSE.banner;
  if (has(body, "swingLeft") && (jump > 0 || phase > 2)) shown.pose = swing ? POSE.swingLeft : POSE.swingRight;
  shown.view = VIEW.shout;
  shown.hop = (JUMP[phase] ?? 0) * (0.62 + power * 0.42) * (child ? 1.15 : 1) * (jump === 0 ? 1 : 0.92 - jump * 0.05);
  shown.tilt = (fresh - 0.5) * 0.22 + (shown.pose === POSE.finger ? (swing ? 0.12 : -0.08) : 0);
  shown.nod = (0.5 - fresh) * 0.14;
}

export const oohLength = ({ luck, temper }: Actor): number => 30 + Math.round((luck + temper) * 20);

/** So close: half up already, then both hands on the head, then down with a sigh. */
export function ooh(shown: Shown, actor: Actor, k: number): void {
  reset(shown, actor);
  const { body, luck, temper, power } = actor;
  const end = oohLength(actor);
  const height = STANDING * (0.35 + power * 0.65);
  if (k < 2) { shown.pose = POSE.coil; shown.hop = -0.03; shown.glow = 0.3; return; }
  if (k < 6) { shown.pose = POSE.rise; shown.view = VIEW.shout; shown.hop = height * Math.min(1.15, (k - 1) * 0.42); shown.glow = 0.75; return; }
  if (k < end - 14) {
    const shake = Math.floor((k - 6) / 4) % 4;
    shown.pose = has(body, "cheeks") && luck > 0.45 ? POSE.cheeks : POSE.crown;
    shown.view = k < 10 ? VIEW.shout : luck > 0.62 ? VIEW.court : VIEW.down;
    shown.hop = height * (k > end - 17 ? 0.5 : 0.92);
    shown.nod = [0, 0.09, 0, -0.09][shake] ?? 0;
    shown.tilt = (temper - 0.5) * 0.12;
    shown.glow = 0.5;
    return;
  }
  shown.pose = luck < 0.7 ? POSE.slump : POSE.chin;
  shown.view = VIEW.down;
  shown.hop = k < end - 12 ? height * 0.25 : 0;
  shown.tilt = actor.toward * 0.04;
  shown.glow = 0.15;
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
