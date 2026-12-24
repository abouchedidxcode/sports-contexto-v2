import type { Cut } from "../../contract";

/** What a tailor of each period cuts. Lengths in shares of the thigh, room in shares of the thigh's or chest's thickness. */
export interface Pattern {
  /** Hem of the shorts: 1 is the knee. */
  hem: number;
  /** Room at the hip and at the hem, and how much the hem swings in waves. */
  room: number;
  flare: number;
  wave: number;
  /** Top of the shorts between hip joint (0) and waist joint (1). */
  rise: number;
  waistband: number;
  belt: boolean;
  /** Width of the band along the hem, and the notch at the side seam, in metres for a body of ordinary size. */
  hemBand: number;
  notch: number;
  stripe: number;
  /** Jersey: room, how much it blouses over the waistband, strap from the neck to its outer edge in shares of half the shoulders. */
  ease: number;
  blouse: number;
  neck: number;
  strap: number;
  /** Depth of the neckline and of the armhole in shares of the chest, and how pointed the neck is (1 a V, 3 a scoop). */
  scoop: number;
  armhole: number;
  round: number;
  trim: number;
  panel: number;
  /** Socks: how far up the shin, and stripes. */
  sock: number;
  stripes: number;
}

export const PATTERNS: Record<Cut, Pattern> = {
  belted: { hem: 0.42, room: 0.13, flare: 0.26, wave: 0.05, rise: 1.12, waistband: 0.042, belt: true, hemBand: 0.014, notch: 0.02, stripe: 0.03, ease: 0.1, blouse: 0.16, neck: 0.36, strap: 0.7, scoop: 0.5, armhole: 0.62, round: 2.6, trim: 0.018, panel: 0, sock: 0.42, stripes: 0 },
  short: { hem: 0.36, room: 0.08, flare: 0.2, wave: 0.03, rise: 1.02, waistband: 0.036, belt: false, hemBand: 0.018, notch: 0.05, stripe: 0.036, ease: 0.05, blouse: 0.05, neck: 0.44, strap: 0.6, scoop: 0.62, armhole: 0.68, round: 2.4, trim: 0.018, panel: 0.05, sock: 0.86, stripes: 3 },
  loose: { hem: 0.82, room: 0.2, flare: 0.5, wave: 0.075, rise: 1.06, waistband: 0.05, belt: false, hemBand: 0.024, notch: 0.075, stripe: 0.05, ease: 0.13, blouse: 0.2, neck: 0.4, strap: 0.72, scoop: 0.5, armhole: 0.74, round: 1.7, trim: 0.024, panel: 0.075, sock: 0.36, stripes: 0 },
  baggy: { hem: 1.16, room: 0.3, flare: 0.86, wave: 0.11, rise: 0.94, waistband: 0.05, belt: false, hemBand: 0.024, notch: 0.05, stripe: 0.062, ease: 0.22, blouse: 0.3, neck: 0.4, strap: 0.86, scoop: 0.46, armhole: 0.84, round: 1.6, trim: 0.024, panel: 0.085, sock: 0.4, stripes: 0 },
  slim: { hem: 0.74, room: 0.1, flare: 0.3, wave: 0.045, rise: 1.06, waistband: 0.046, belt: false, hemBand: 0.012, notch: 0.06, stripe: 0.03, ease: 0.055, blouse: 0.08, neck: 0.36, strap: 0.58, scoop: 0.42, armhole: 0.6, round: 2, trim: 0.014, panel: 0.04, sock: 0.3, stripes: 0 },
};
