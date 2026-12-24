import { Field, relight } from "./field";
import { pulpOf } from "./pulp";

/** How much of the contrast sits in which size of grain, from single pixels up. Measured on flat paper in the approved pictures, brought to 3 pixels per CSS pixel. */
const SHARES = [0.58, 1, 0.68, 0.3, 0.1] as const;
const SIZES = [0.5, 1, 2, 4, 8] as const;

/**
 * The tooth every paper has: ends of short fibres in the light, each about half a CSS pixel. Average 0, spread 1.
 * It is a file of its own because any lossy picture format throws exactly this away, and without it paper looks like plastic.
 */
export function tooth(size: number): Field {
  const { height, tone, random } = pulpOf({ seed: "paper tooth", size, layers: 7, long: [3, 13], wide: [0.6, 1.05], press: 0.3, flock: 0.1, order: 0.15, tooth: 0.9 });
  const side = relight(height).normal();
  const grit = new Field(size).map(() => random() + random() + random()).blur(0.35).normal();
  const rough = height.copy().map((value, i) => value * 0.62 + (side.data[i] as number) * 0.8 + (tone.data[i] as number) * 0.4 + (grit.data[i] as number) * 0.7);
  // Take it apart by size, give every size its measured share, put it together again. Nothing larger survives, so the repeat has nothing to show.
  const out = new Field(size);
  let above = rough;
  SIZES.forEach((sigma, level) => {
    const below = rough.blur(sigma);
    const band = above.copy().map((value, i) => value - (below.data[i] as number)).normal();
    out.map((value, i) => value + (band.data[i] as number) * (SHARES[level] as number));
    above = below;
  });
  return out.normal();
}
