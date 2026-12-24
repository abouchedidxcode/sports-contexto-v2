import type { Bones, Vec3 } from "../contract";
import { arm, headed, plant, swing, type BallGoal, type Foot, type FootGoal, type Ground, type Hand, type HandGoal } from "./goals";
import { clamp } from "./math";

/** How the time between the key before and this one is spent. */
export type Pace = "even" | "in" | "out" | "both" | "burst" | "hold";
const PACES: Record<Pace, (share: number) => number> = {
  even: (t) => t,
  /** Slow away, fast into the key. */
  in: (t) => t * t,
  /** Fast away, soft into the key. */
  out: (t) => 1 - (1 - t) * (1 - t),
  both: (t) => t * t * (3 - 2 * t),
  burst: (t) => 1 - (1 - t) ** 3,
  /** Stay, then be there. */
  hold: (t) => (t < 1 ? 0 : 1),
};

export interface Mark<T> { at: number; pace: Pace; value: T }
export type Line<T> = Mark<T>[];

/** Everything a body part can be asked for, each on its own line of time, so arms may lead and the head may follow. */
export interface Track {
  hips: Line<Vec3>;
  lift: Line<number>;
  pelvis: Line<Vec3>;
  chest: Line<Vec3>;
  head: Line<Vec3>;
  shrug: Line<Vec3>;
  footL: Line<FootGoal>;
  footR: Line<FootGoal>;
  handL: Line<HandGoal>;
  handR: Line<HandGoal>;
  ball: Line<BallGoal | null>;
}

/** The two marks around a step and how far it is between them. One object per line, reused. */
export interface Between<T> { from: T; to: T; share: number; line: Line<T>; index: number }

export function look<T>(line: Line<T>, step: number, into: Between<T>): Between<T> {
  const last = line.length - 1;
  let index = line === into.line && into.index <= last && (line[into.index] as Mark<T>).at <= step ? into.index : 0;
  while (index < last && (line[index + 1] as Mark<T>).at <= step) index++;
  const from = line[index] as Mark<T>;
  const to = line[Math.min(index + 1, last)] as Mark<T>;
  into.line = line;
  into.index = index;
  into.from = from.value;
  into.to = to.value;
  into.share = to === from ? 0 : PACES[to.pace](clamp((step - from.at) / (to.at - from.at), 0, 1));
  return into;
}

/** One moment of a move, in body units. What is left out is not touched, so it glides from its last mark to its next one. */
export interface Key {
  /** [side, height, front]: side and front from the root in leg lengths (front is the heading), height in leg lengths above the ankles. 1 is a straight leg. */
  hips?: Vec3;
  /** Metres off the floor. */
  lift?: number;
  /** Degrees [twist to the right of the picture, lean to the viewer, tilt to the right of the picture]. */
  pelvis?: Vec3;
  chest?: Vec3;
  head?: Vec3;
  /** Degrees the shoulders are pulled up [left, right]. */
  shrug?: readonly [number, number];
  footL?: Foot;
  footR?: Foot;
  L?: Hand;
  R?: Hand;
  ball?: BallGoal | null;
}

/** A ball changes hands in the last step before its next key, never slowly, and hands that hold it together stay on it until then. */
function handOver(track: Track): void {
  const { ball } = track;
  for (let i = ball.length - 1; i > 0; i--) {
    const [before, after] = [ball[i - 1] as Mark<BallGoal | null>, ball[i] as Mark<BallGoal | null>];
    if (before.value?.on === after.value?.on) continue;
    const at = after.at - 1;
    if (at > before.at) ball.splice(i, 0, { at, pace: "even", value: before.value });
    if (before.value?.on !== "both") continue;
    for (const line of [track.handL, track.handR]) {
      const next = line.findIndex((mark) => mark.at > at);
      const last = line[next < 0 ? line.length - 1 : next - 1];
      if (next > 0 && last && last.at < at && last.value.on === "ball" && line[next]?.value.on !== "ball") line.splice(next, 0, { at, pace: "even", value: last.value });
    }
  }
}

/** What `nudge` adds: like a `Key`, for the trunk only. */
export type Nudge = Partial<Record<"hips" | "pelvis" | "chest" | "head", Vec3> & { shrug: readonly [number, number] }>;
const ZERO: Vec3 = [0, 0, 0];

/** Collects keys for one body and turns body units into metres. */
export class Sheet implements Ground {
  readonly track: Track = { hips: [], lift: [], pelvis: [], chest: [], head: [], shrug: [], footL: [], footR: [], handL: [], handR: [], ball: [] };
  root: readonly [number, number] = [0, 0];
  heading = 0;
  readonly leg: number;
  readonly arm: number;
  constructor(readonly bones: Bones) {
    this.leg = bones.thigh + bones.shin;
    this.arm = bones.upperArm + bones.forearm;
  }

  /** Write the next keys from this place on the court, in metres from the starting place. */
  from(x: number, z: number): this { this.root = [x, z]; return this; }
  /** What `front` means from now on: 0 to the viewer, 90 to the right of the picture, -90 to the left. */
  head(degrees: number): this { this.heading = degrees; return this; }

  key(at: number, key: Key, pace: Pace = "both"): this {
    const { track, bones, leg, root } = this;
    const put = <T>(line: Line<T>, value: T | undefined): void => { if (value !== undefined) this.#put(line, at, pace, value); };
    if (key.hips) {
      const way = headed([key.hips[0], 0, key.hips[2]], "L", this.heading);
      put(track.hips, [root[0] + way[0] * leg, bones.ankle + key.hips[1] * leg, root[1] + way[2] * leg] as const);
    }
    put(track.lift, key.lift);
    put(track.pelvis, key.pelvis);
    put(track.chest, key.chest);
    put(track.head, key.head);
    put(track.shrug, key.shrug && ([key.shrug[0], key.shrug[1], 0] as const));
    put(track.footL, key.footL?.("L", this));
    put(track.footR, key.footR?.("R", this));
    put(track.handL, key.L?.("L", this));
    put(track.handR, key.R?.("R", this));
    put(track.ball, key.ball);
    return this;
  }

  /** This foot stands where it stood last, only the heel comes up (minus: the toes) and the toes may turn. */
  stay(at: number, name: "footL" | "footR", heel = 0, yaw?: number, pace: Pace = "both"): this {
    const last = this.track[name].filter((mark) => mark.at <= at && mark.value.floor).at(-1);
    if (last) this.#put(this.track[name], at, pace, { ...last.value, heel, yaw: yaw ?? last.value.yaw });
    return this;
  }

  /** Stay as it is at `at` until `until`: the named lines get the same value again. */
  hold(at: number, until: number, ...names: (keyof Track)[]): this {
    for (const name of names.length ? names : (Object.keys(this.track) as (keyof Track)[])) {
      const line = this.track[name] as Line<unknown>;
      const mark = line.filter((one) => one.at <= at).at(-1);
      if (mark) this.#put(line, until, "both", mark.value);
    }
    return this;
  }

  /** A small change from where the body is at `at`: degrees, leg lengths and metres are added to what is there. */
  nudge(at: number, by: Nudge, pace: Pace = "both"): this {
    const more = (name: "pelvis" | "chest" | "head" | "shrug" | "hips"): void => {
      const add = by[name];
      const line = this.track[name];
      if (!add || !line.length) return;
      const { from, to, share } = look(line, at, { from: ZERO, to: ZERO, share: 0, line: [], index: 0 });
      const size = name === "hips" ? this.leg : 1;
      const value: Vec3 = [0, 1, 2].map((i) => (from[i] as number) + ((to[i] as number) - (from[i] as number)) * share + (add[i] ?? 0) * size) as unknown as Vec3;
      this.#put(line, at, pace, value);
    };
    more("hips"); more("pelvis"); more("chest"); more("head"); more("shrug");
    return this;
  }
  /** Back to how it was at an earlier key. */
  back(at: number, as: number, pace: Pace = "both", ...names: (keyof Track)[]): this {
    for (const name of names.length ? names : (Object.keys(this.track) as (keyof Track)[])) {
      const line = this.track[name] as Line<unknown>;
      const mark = line.filter((one) => one.at <= as).at(-1);
      if (mark) this.#put(line, at, pace, mark.value);
    }
    return this;
  }
  #put<T>(line: Line<T>, at: number, pace: Pace, value: T): void {
    const next = line.findIndex((mark) => mark.at >= at);
    const mark = { at, pace, value };
    if (next < 0) line.push(mark);
    else line.splice(next, (line[next] as Mark<T>).at === at ? 1 : 0, mark);
  }

  /** The track as it stands, with a quiet value on every line that was never written. */
  view(): Track {
    const { track, leg, bones } = this;
    const or = <T>(line: Line<T>, value: T): Line<T> => (line.length ? line : [{ at: 0, pace: "both", value }]);
    const wide = (bones.hips * 0.62) / leg;
    const level: Vec3 = [0, 0, 0];
    const rest = arm(swing(4, 14), swing(16, 6));
    return {
      hips: or(track.hips, [this.root[0], bones.ankle + 0.985 * leg, this.root[1]]), lift: or(track.lift, 0),
      pelvis: or(track.pelvis, level), chest: or(track.chest, level), head: or(track.head, level), shrug: or(track.shrug, level),
      footL: or(track.footL, plant(wide, 0)("L", this)), footR: or(track.footR, plant(wide, 0)("R", this)),
      handL: or(track.handL, rest("L", this)), handR: or(track.handR, rest("R", this)), ball: or(track.ball, null),
    };
  }

  /** The finished track. A loop gets its first marks again at the end, so the circle closes. */
  done(steps: number, loop: boolean): Track {
    const track = this.view();
    handOver(track);
    if (loop) for (const line of Object.values(track) as Line<unknown>[]) {
      const first = line[0] as Mark<unknown>;
      const last = line[line.length - 1] as Mark<unknown>;
      if (line.length > 1 && last.at < first.at + steps) line.push({ at: first.at + steps, pace: first.pace, value: first.value });
    }
    return track;
  }
}
