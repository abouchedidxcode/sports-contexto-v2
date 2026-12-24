/** Which rings belong to what. Fixed once, so one mesh serves every body and every pose. */
export interface Tube { first: number; rings: number; around: number; part: number }

/** Tubes of the player's right side carry this on top of their part. */
export const RIGHT = 16;
export const PART = { arm: 1, palm: 2, finger: 3, leg: 4, trunk: 5, neck: 6, jersey: 7, shorts: 8 } as const;

export interface Plan {
  arms: readonly [Tube, Tube];
  palms: readonly [Tube, Tube];
  /** Five for each hand, thumb last. */
  fingers: readonly (readonly Tube[])[];
  legs: readonly [Tube, Tube];
  trunk: Tube;
  neck: Tube;
  jersey: Tube;
  shorts: readonly [Tube, Tube];
  all: readonly Tube[];
  total: number;
}

export function planFor(detail: number): Plan {
  let next = 0;
  const all: Tube[] = [];
  const even = (value: number): number => Math.max(4, Math.round((value * detail) / 2) * 2);
  const tube = (rings: number, around: number, part: number): Tube => {
    const made = { first: next, rings: Math.max(4, Math.round(rings * detail)), around: even(around), part };
    next += made.rings;
    all.push(made);
    return made;
  };
  const arms = [tube(64, 36, PART.arm), tube(64, 36, PART.arm + RIGHT)] as const;
  const palms = [tube(16, 32, PART.palm), tube(16, 32, PART.palm + RIGHT)] as const;
  const fingers = [0, 1].map(() => [0, 1, 2, 3, 4].map(() => tube(18, 14, PART.finger)));
  const legs = [tube(64, 36, PART.leg), tube(64, 36, PART.leg + RIGHT)] as const;
  const trunk = tube(44, 64, PART.trunk);
  const neck = tube(16, 32, PART.neck);
  const jersey = tube(56, 96, PART.jersey);
  const shorts = [tube(40, 64, PART.shorts), tube(40, 64, PART.shorts + RIGHT)] as const;
  return { arms, palms, fingers, legs, trunk, neck, jersey, shorts, all, total: next };
}
