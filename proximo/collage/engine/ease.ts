import type { Ease } from "../contract";

/** Easing for paper. Each takes and returns a share from 0 to 1; some pass 1 on the way because paper overshoots. */

const { cos, exp, max, min, PI, pow, sin } = Math;

export const linear: Ease = (share) => share;
/** The camera: leaves and arrives without a jolt. */
export const glide: Ease = (share) => share * share * share * (share * (share * 6 - 15) + 10);
/** Quick off the mark, soft landing. */
export const arrive: Ease = (share) => (share >= 1 ? 1 : 1 - pow(2, -9 * share));
/** Falls like a thing with weight: slow, then all at once. */
export const drop: Ease = (share) => share * share * share;
/** Thrown up, slowing against gravity. */
export const rise: Ease = (share) => 1 - (1 - share) * (1 - share);

/** Pulls back a little before it goes. */
export const windUp: Ease = (share) => share * share * (2.4 * share - 1.4);

/** Share of `slap` at which the paper touches. Sound, dust and shake belong on this moment. */
export const SLAP_CONTACT = 0.46;
/** Accelerates into the surface, presses past it, then settles with one small rebound. */
export const slap: Ease = (share) => {
  if (share >= 1) return 1;
  if (share < SLAP_CONTACT) { const fall = share / SLAP_CONTACT; return fall * fall * fall; }
  const after = (share - SLAP_CONTACT) / (1 - SLAP_CONTACT);
  return 1 + 0.12 * exp(-4.2 * after) * sin(after * PI * 2.6) * (1 - after);
};

/** Out with a flick and one overshoot, for things that pop up on a fold. */
export const snap: Ease = (share) => {
  const back = share - 1;
  return 1 + 2.4 * back * back * back + 1.4 * back * back;
};

/** Pops up on a hinge: overshoots, rocks back, comes to rest. */
export const unfold: Ease = (share) => (share >= 1 ? 1 : 1 - exp(-6.2 * share) * cos(share * PI * 2.4) * (1 - share * share));

/** A loose sheet falling: gets there in sways instead of a straight line. */
export const flutter: Ease = (share) => min(1, max(0, share + sin(share * PI * 5) * 0.055 * (1 - share)));

/** Tape or paper that gives in small jerks. */
export const jerk: Ease = (share) => {
  if (share >= 1) return 1;
  const pieces = 5;
  const whole = Math.floor(share * pieces);
  const part = share * pieces - whole;
  return (whole + pow(part, 0.38)) / pieces;
};

/**
 * Time bent for a jump: quick off the floor, nearly still at the top, quick down again. Feed the result to an ordinary arc
 * (`height * 4 * t * (1 - t)`). `stillness` is how much of the flight is spent near the top, 0 to 0.9.
 */
export const hang = (stillness = 0.62): Ease => (share) => {
  const side = share * 2 - 1;
  const bent = side * (1 - stillness) + side * side * side * stillness;
  return (bent + 1) / 2;
};

/** There and back again, 0 to 1 to 0. */
export const pulse: Ease = (share) => sin(min(max(share, 0), 1) * PI);

export const clamp01 = (value: number): number => min(1, max(0, value));
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;
/** Share of the way through a window of a longer motion, held at 0 before it and 1 after it. */
export const within = (share: number, from: number, to: number): number => clamp01((share - from) / (to - from));
