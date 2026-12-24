import type { Bones, Move, Vec3 } from "../../contract";
import { BALL_RADIUS } from "../../ball";
import { dangle, onCourt, onHip, plant, type Foot, type Hand } from "../../moves/goals";
import { cook } from "../../moves/recipe";
import { DELAY, WAVE } from "../pen/ink";

/**
 * How the seven on the cover stand: each in a way of their own, all of them hand in hand. The first drawings are somebody breathing, the last
 * ones are the wave that comes in through one hand, lifts the body and leaves through the other.
 */

/** A place where two hands meet, in metres from the feet: x to the right of the picture, y up. */
export interface Grip { x: number; y: number }
/** What a hand does that nobody holds. ball: it dribbles. hip: it stays on the hip. hang: it hangs, and throws the wave away. */
export type Free = "ball" | "hip" | "hang";
/** The hands as we see them, left and right in the picture. */
export interface Hands { left: Grip | Free; right: Grip | Free }

export const BREATHS = 4;
/** Drawings of the wave for one body: from the first lift of one hand until the other one is down again. */
export const WAVES = WAVE.length - 2 + DELAY;
export const DRAWINGS = BREATHS + WAVES;
/** How far the wave lifts a joint, in metres. */
export const SWING = 0.46;

export const waveAt = (drawing: number): number => WAVE[Math.min(WAVE.length - 1, Math.max(0, drawing))] ?? 0;
/**
 * A dribble, one second long, twelfth by twelfth. hand: 0 pushed all the way down, 1 with the ball in it at the top. drawing: which breath shows
 * that hand. ball: 0 on the floor, 1 in the hand at the top.
 */
export const DRIBBLE = {
  hand: [1, 1, 0, 0, 0, 0, 0.55, 0.55, 0.55, 0.85, 0.85, 1], drawing: [0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 0], ball: [1, 0.93, 0.42, 0.14, 0, 0.2, 0.4, 0.58, 0.72, 0.82, 0.9, 0.97],
} as const;
const SHOWN = [0, 2, 6, 9] as const;

/** Where the palm that dribbles is, in metres from the feet, on the left of the picture. */
const palmAt = (bones: Bones, share: number): readonly [number, number] => {
  const leg = bones.thigh + bones.shin;
  return [-(bones.shoulders / 2 + (bones.upperArm + bones.forearm) * 0.6), leg * (0.72 + 0.28 * share)];
};
/** Middle of the ball at this twelfth of the dribble. */
export function ballAt(bones: Bones, twelfth: number): readonly [number, number] {
  const [x, top] = palmAt(bones, 1);
  const high = top - BALL_RADIUS * 1.12;
  return [x, BALL_RADIUS + (high - BALL_RADIUS) * (DRIBBLE.ball[twelfth % 12] ?? 0)];
}

interface Stance {
  /** Side, height and front, in leg lengths. */
  hips: Vec3;
  /** Degrees: turned to the right of the picture, leaning to the viewer, tipped to the right. */
  pelvis: Vec3; chest: Vec3; head: Vec3;
  shoulders?: number;
  /** Feet as we see them. */
  left: Foot; right: Foot;
}

/** Seven people wait for a photo, and no two of them wait the same way. */
const STANCES: readonly Stance[] = [
  { hips: [0.03, 0.9, -0.03], pelvis: [8, 9, 3], chest: [-10, 13, -4], head: [8, -4, 5], left: plant(0.4, 0.04, 34), right: plant(0.27, 0.1, 20) },
  { hips: [0, 0.985, 0], pelvis: [0, -2, 0], chest: [0, -7, 0], head: [0, -9, -5], left: plant(0.14, 0, 22), right: plant(0.14, 0.02, 22) },
  { hips: [0.13, 0.965, 0], pelvis: [10, -1, -8], chest: [-12, -3, 7], head: [0, -2, -4], left: plant(0.38, 0.12, 40), right: plant(0.12, -0.04, 14) },
  { hips: [0, 0.94, 0], pelvis: [0, -2, 0], chest: [4, -5, 0], head: [-4, -3, 3], shoulders: 6, left: plant(0.42, 0, 32), right: plant(0.42, 0.04, 32) },
  { hips: [-0.04, 0.985, 0], pelvis: [-6, 0, 2], chest: [8, 5, -2], head: [-4, 9, 6], shoulders: 3, left: plant(0.13, -0.02, 16), right: plant(0.24, 0.05, 26) },
  { hips: [-0.1, 0.97, 0], pelvis: [-8, 0, 6], chest: [12, -3, -6], head: [0, -1, 5], left: plant(0.1, -0.05, 16), right: plant(-0.1, 0.16, 26, 26) },
  { hips: [0.09, 0.975, 0], pelvis: [12, 0, -6], chest: [-10, -4, 5], head: [-4, -4, -5], left: plant(0.34, 0.2, 30, 24), right: plant(0.12, -0.04, 18) },
];

/** A little up and down for every drawing of a breath: shoulders, hips, head. */
const BREATH = [[0, 0, 0], [2, 0.003, -1.2], [4, 0.005, -1.6], [2, 0.003, 0.8]] as const;

/** Somebody in the row, for this body and these hands. Step 0 to `BREATHS` are breathing, the rest is the wave. */
export function linked(place: number, { left, right }: Hands): Move {
  const stance = STANCES[place % STANCES.length] as Stance;
  const still = place % 2 ? 1 : -1;
  return cook({
    name: "stand", steps: DRAWINGS, loop: false,
    write(page) {
      const hand = (hold: Grip | Free, lift: number, twelfth: number): Hand => {
        if (hold === "hip") return onHip();
        if (hold === "hang") return dangle(6 + lift * 44, 17 + lift * 30, 14 + lift * 40);
        if (hold === "ball") {
          const [x, y] = palmAt(page.bones, DRIBBLE.hand[twelfth % 12] ?? 1);
          return onCourt([x, y, page.arm * 0.3], { fingers: [0.5, -0.25, 0.8], palm: [0, -1, 0.1], shape: "open", elbow: [1, 0.2, -0.6] });
        }
        return onCourt([hold.x, hold.y + lift * SWING, 0.05], { shape: "hold" });
      };
      for (let i = 0; i < DRAWINGS; i++) {
        const wave = i - BREATHS + 1;
        const [came, goes] = wave > 0 ? [waveAt(wave), waveAt(wave - DELAY)] : [0, 0];
        const [shrug, up, nod] = wave > 0 ? BREATH[0] : BREATH[i % BREATHS] as readonly [number, number, number];
        /* The body goes up with its hands, and leans away from the one that is high. */
        const rise = Math.max(came, goes);
        const lean = came - goes;
        const raise = (foot: Foot): Foot => (side, ground) => { const goal = foot(side, ground); return { ...goal, heel: Math.max(goal.heel, rise * 26) }; };
        const add = (base: Vec3, by: Vec3): Vec3 => [base[0] + by[0], base[1] + by[1], base[2] + by[2]];
        const twelfth = wave > 0 ? wave - 1 : SHOWN[i] ?? 0;
        page.key(i, {
          hips: add(stance.hips, [lean * 0.045, up + rise * 0.06, 0]), pelvis: add(stance.pelvis, [0, 0, -lean * 3]),
          chest: add(stance.chest, [lean * 6, -shrug * 0.4 - rise * 4, lean * 5]), head: add(stance.head, [lean * -16, nod - rise * 5, nod * still - lean * 7]),
          shrug: [(stance.shoulders ?? 0) + shrug, (stance.shoulders ?? 0) + shrug],
          footR: raise(stance.left), footL: raise(stance.right),
          R: hand(left, came, twelfth), L: hand(right, goes, twelfth),
        });
      }
    },
  });
}
