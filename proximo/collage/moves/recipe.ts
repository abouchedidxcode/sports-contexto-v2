import { MYSTERY_Z, RIM_HEIGHT, type Bones, type Move, type MoveName, type MoveOptions, type Rig, type Side, type Vec3 } from "../contract";
import { BALL_RADIUS, SHOULDER_DROP } from "./bones";
import type { BallGoal, HandGoal } from "./goals";
import { mix, v3, type V3 } from "./math";
import { mirrorRig, openRig, type OpenRig } from "./rig";
import { palmPoint, solve, type Shift } from "./solve";
import { look, Sheet, type Between, type Track } from "./track";

/** Everything a move may want to know while it is written for one body. Always written for a right-hander; left-handers get the mirror picture. */
export interface Call {
  /** Middle of the rim from the starting place. */
  rim: Vec3;
  /** 0 to 1, the same for the same player. */
  seed: number;
  /** More repeatable numbers from the same seed. */
  dice(salt: number): number;
}

export interface Recipe {
  name: MoveName;
  steps: number;
  loop: boolean;
  beats?: Move["beats"];
  /** True when the cut-out moves over the court. Then it is carried by its hips. Otherwise only jumps move it. */
  travels?: boolean;
  /** The step of the drawing that stands for the whole move when only one is printed. Without it the first one. */
  still?: number;
  /** The plain move this one belongs to, for tables that do not know every name. */
  like?: MoveName;
  /** Has nothing to do with the shooting hand: the seed decides which way round it is. */
  either?: boolean;
  write(page: Page, call: Call): void;
}

/** A sheet that can be looked at while it is being written. */
export class Page extends Sheet {
  readonly #rig: OpenRig;
  readonly #shift: Shift = { x: 0, y: 0, z: 0 };
  constructor(bones: Bones, private readonly travels: boolean) { super(bones); this.#rig = openRig(undefined, bones); }

  /** The body at this step, as far as it is written, in metres on the court. */
  pose(step: number): { rig: OpenRig; shift: Shift } {
    const track = this.view();
    shiftAt(track, step, this.travels, this.#shift);
    solve(track, step, this.bones, this.#shift, this.#rig);
    return { rig: this.#rig, shift: this.#shift };
  }

  /** How high the body has to be off the floor so that this hand reaches its goal (or the ball at a place on the court) with the arm `stretch` long (1 is straight). */
  liftFor(step: number, side: Side, stretch: number): number {
    const track = this.view();
    const { rig, shift } = this.pose(step);
    const goal = look(side === "L" ? track.handL : track.handR, step, probe).from;
    const ball = look(track.ball, step, thing).from;
    const at = goal.on === "court" ? goal.at : goal.on === "ball" && ball?.on === "court" ? beside(ball.at, goal.at, side) : null;
    if (!at) return shift.y;
    const [shoulder, wrist] = side === "L" ? [rig.at.shoulderL, this.#wish(at, goal.fingers, side)] : [rig.at.shoulderR, this.#wish(at, goal.fingers, side)];
    const aside = Math.hypot(wrist[0] - shoulder[0] - shift.x, wrist[2] - shoulder[2] - shift.z);
    const long = this.arm * stretch;
    return wrist[1] - Math.sqrt(Math.max(0, long * long - aside * aside)) - shoulder[1];
  }

  #wish(at: Vec3, fingers: Vec3 | null, side: Side): V3 {
    const [x, y, z] = fingers ?? [0, 1, 0];
    const long = Math.hypot(x, y, z) || 1;
    const by = (0.52 * this.bones.hand) / long;
    return v3(at[0] - (side === "L" ? x : -x) * by, at[1] - y * by, at[2] - z * by);
  }

  /** How high above the chest joint two hands can hold a ball between them, in shoulder widths, when the arms are `stretch` long. */
  over(stretch: number): number {
    const { shoulders, chest, hand } = this.bones;
    const [long, aside] = [this.arm * stretch + hand * 0.5, shoulders / 2 - BALL_RADIUS];
    return (chest * (1 - SHOULDER_DROP) + Math.sqrt(long * long - aside * aside)) / shoulders;
  }

  /** Middle of a ball in this palm at this step, in metres on the court. */
  palmAt(step: number, side: Side): V3 {
    const { rig, shift } = this.pose(step);
    const at = palmPoint(rig, side, v3());
    return v3(at[0] + shift.x, at[1] + shift.y, at[2] + shift.z);
  }
  /** The ball at this step, in metres on the court. */
  ballAt(step: number): V3 {
    const { rig, shift } = this.pose(step);
    const at = rig.ball?.at ?? [0, 0, 0];
    return v3(at[0] + shift.x, at[1] + shift.y, at[2] + shift.z);
  }
}
/** Where a palm lies on a ball at this place, seen from its middle. */
function beside(ball: Vec3, way: Vec3, side: Side): Vec3 {
  const by = BALL_RADIUS / (Math.hypot(way[0], way[1], way[2]) || 1);
  return [ball[0] + (side === "L" ? way[0] : -way[0]) * by, ball[1] + way[1] * by, ball[2] + way[2] * by];
}
const slot = <T>(): Between<T> => ({ from: null as T, to: null as T, share: 0, line: [], index: 0 });
const probe = slot<HandGoal>();
const thing = slot<BallGoal | null>();
const hips = slot<Vec3>();
const lift = slot<number>();

export function shiftAt(track: Track, step: number, travels: boolean, into: Shift): Shift {
  look(track.lift, step, lift);
  into.y = mix(lift.from, lift.to, lift.share);
  into.x = 0;
  into.z = 0;
  if (!travels) return into;
  look(track.hips, step, hips);
  into.x = mix(hips.from[0], hips.to[0], hips.share);
  into.z = mix(hips.from[2], hips.to[2], hips.share);
  return into;
}

const scatter = (seed: number, salt: number): number => { const wild = Math.sin((seed * 97.31 + salt * 12.9898 + 1.37) * 78.233) * 43758.5453; return wild - Math.floor(wild); };
export const DEFAULT_RIM: Vec3 = [0, RIM_HEIGHT, -MYSTERY_Z];

/** Turns a written recipe into the contract's `Move`. Each body gets its own track, written the first time it is seen. */
export function cook(recipe: Recipe, options: MoveOptions = {}): Move {
  const rim = options.rim ?? DEFAULT_RIM;
  const seed = options.seed ?? 0;
  const left = recipe.either ? scatter(seed, 9) > 0.5 : options.hand === "L";
  const call: Call = { rim: left ? [-rim[0], rim[1], rim[2]] : rim, seed, dice: (salt) => scatter(seed, salt) };
  const travels = recipe.travels ?? false;
  const tracks = new WeakMap<Bones, Track>();
  const trackOf = (bones: Bones): Track => {
    let track = tracks.get(bones);
    if (!track) {
      const page = new Page(bones, travels);
      recipe.write(page, call);
      track = page.done(recipe.steps, recipe.loop);
      tracks.set(bones, track);
    }
    return track;
  };
  const wrap = (step: number): number => {
    const safe = Number.isFinite(step) ? step : 0;
    return recipe.loop ? ((safe % recipe.steps) + recipe.steps) % recipe.steps : Math.min(Math.max(safe, 0), recipe.steps - 1);
  };
  const shift: Shift = { x: 0, y: 0, z: 0 };
  return {
    name: recipe.name, steps: recipe.steps, loop: recipe.loop, beats: recipe.beats ?? {},
    pose(step, bones, into) {
      const track = trackOf(bones);
      const at = wrap(step);
      const rig = openRig(into, bones);
      solve(track, at, bones, shiftAt(track, at, travels, shift), rig);
      if (left) mirrorRig(rig);
      return rig as Rig;
    },
    travel(step, bones) {
      shiftAt(trackOf(bones), wrap(step), travels, shift);
      return [left ? -shift.x : shift.x, shift.y, shift.z];
    },
  };
}
