import type { Cut, Look } from "../../contract";

/** What each period wears. Lengths are shares of the bone they cover, so the same cut fits everybody. */
export interface Outfit {
  shorts: {
    /** Hem along the thigh, 1 is the middle of the knee, more hangs over it. */
    hem: number;
    /** Hem radius against the radius of the thigh. */
    wide: number;
    /** How much the hem waves, 0 to 1. */
    flow: number;
    band: number; stripe: number; belt: boolean;
    /** Height of the round cut-out at the side seam, share of the thigh. */
    vent: number;
  };
  jersey: {
    /** Metres of air between cloth and body at the chest and above the waist. */
    air: number; blouse: number;
    /** Half the width of the neck opening and its depth, metres on a man of two metres. */
    neckWide: number; neckDeep: number;
    /** 0 round, 1 pointed. */
    vee: number;
    /** Where the shoulder strap ends, share of the way from neck to shoulder joint, and how far the arm hole drops. */
    strap: number; armDeep: number;
    trim: number;
  };
  socks: {
    /** Top of the sock, share of the shin from the ankle. */
    top: number; stripes: number; slouch: number; tint: "paper" | "jersey";
  };
  shoe: "canvas" | "court" | "tower" | "pump" | "knit";
}

export const OUTFITS: Record<Cut, Outfit> = {
  belted: {
    shorts: { hem: 0.56, wide: 1.17, flow: 0.35, band: 0.016, stripe: 0.026, belt: true, vent: 0.1 },
    jersey: { air: 0.006, blouse: 0.03, neckWide: 0.094, neckDeep: 0.1, vee: 0, strap: 0.76, armDeep: 0.15, trim: 0.017 },
    socks: { top: 0.42, stripes: 2, slouch: 0.1, tint: "paper" }, shoe: "canvas",
  },
  short: {
    shorts: { hem: 0.4, wide: 1.15, flow: 0.3, band: 0.017, stripe: 0.04, belt: false, vent: 0.14 },
    jersey: { air: 0.005, blouse: 0.026, neckWide: 0.09, neckDeep: 0.13, vee: 0.8, strap: 0.7, armDeep: 0.16, trim: 0.02 },
    socks: { top: 0.84, stripes: 3, slouch: 0, tint: "paper" }, shoe: "court",
  },
  loose: {
    shorts: { hem: 0.78, wide: 1.28, flow: 0.7, band: 0.022, stripe: 0.05, belt: false, vent: 0 },
    jersey: { air: 0.014, blouse: 0.042, neckWide: 0.09, neckDeep: 0.115, vee: 0.55, strap: 0.76, armDeep: 0.2, trim: 0.02 },
    socks: { top: 0.4, stripes: 0, slouch: 1, tint: "paper" }, shoe: "tower",
  },
  baggy: {
    shorts: { hem: 1.04, wide: 1.36, flow: 1, band: 0.026, stripe: 0.06, belt: false, vent: 0 },
    jersey: { air: 0.024, blouse: 0.05, neckWide: 0.092, neckDeep: 0.12, vee: 0.7, strap: 0.82, armDeep: 0.235, trim: 0.022 },
    socks: { top: 0.3, stripes: 0, slouch: 0.5, tint: "paper" }, shoe: "pump",
  },
  slim: {
    shorts: { hem: 0.8, wide: 1.18, flow: 0.45, band: 0.016, stripe: 0.034, belt: false, vent: 0.07 },
    jersey: { air: 0.007, blouse: 0.026, neckWide: 0.088, neckDeep: 0.1, vee: 0.35, strap: 0.6, armDeep: 0.17, trim: 0.013 },
    socks: { top: 0.5, stripes: 1, slouch: 0, tint: "paper" }, shoe: "knit",
  },
};

/** Things worn over the skin. `sleeve` is the arm that wears one: 0 nobody, 1 left, 2 right. */
export interface Worn { bands: boolean; sleeve: 0 | 1 | 2; pads: boolean; tights: boolean; shirt: boolean }
export const BARE: Worn = { bands: false, sleeve: 0, pads: false, tights: false, shirt: false };

export function wornBy(look: Look): Worn {
  const has = (name: Look["gear"][number]): boolean => look.gear.includes(name);
  return { bands: has("wristbands"), sleeve: has("armSleeve") ? (look.hand === "L" ? 1 : 2) : 0, pads: has("kneePads"), tights: has("legSleeves"), shirt: has("undershirt") };
}

/** The clothes of a period, with the socks of this player. */
export function outfitOf(look: Look): Outfit {
  const base = OUTFITS[look.cut];
  return look.gear.includes("longSocks") ? { ...base, socks: { ...base.socks, top: Math.max(base.socks.top, 0.9) } } : base;
}
