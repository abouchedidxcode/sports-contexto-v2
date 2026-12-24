import type { Gear, Look, Paint } from "../../contract";
import { Color, type Vector3, type Vector4 } from "three";
import { jerseyFolds, jerseySpindles } from "../cloth/jersey";
import { layShorts, shortsFolds, shortsSpindles, trouser } from "../cloth/shorts";
import { PATTERNS, type Pattern } from "../cloth/tailor";
import type { Posed } from "../solid/body";
import { GRID } from "../solid/patches";
import { collarOf, layTrunk } from "../solid/trunk";
import { dot, smooth } from "../solid/vector";
import type { Plates } from "./plates";

export const INK = "#17120f";
const PAPER = "#f1e6cd";

export const tone = (colour: string, into: Vector3): void => {
  const mixed = new Color(colour).convertLinearToSRGB();
  into.set(mixed.r, mixed.g, mixed.b);
};

export interface ShoePaint { main: string; accent: string; second: string; rubber: string; tread: string; tongue: string }
const LEATHER = "#f4ecd8";
const GUM = "#c79a5e";
const luma = (colour: string): number => { const mixed = new Color(colour).convertLinearToSRGB(); return mixed.r * 0.3 + mixed.g * 0.55 + mixed.b * 0.15; };

/** Shoes in the colours of the shirt, as each period wore them: canvas, then suede or white leather with panels, then whole shoes in team colours. */
export function shoePaint(look: Look, paint: Paint): ShoePaint {
  const white = luma(paint.jersey) > 0.8;
  const [main, other] = white ? [LEATHER, paint.trim] : [paint.jersey, paint.trim];
  const nearlyBlack = luma(other) < 0.16;
  const dark = luma(paint.piping) < 0.16 || nearlyBlack ? INK : paint.piping;
  const rest = { rubber: LEATHER, tread: other, tongue: INK };
  switch (look.cut) {
    case "belted": return { ...rest, main: white ? paint.trim : paint.jersey, accent: LEATHER, second: LEATHER, tread: GUM };
    case "short": return look.gear.includes("longSocks") && !white
      ? { ...rest, main, accent: other, second: LEATHER, tongue: other, tread: GUM }
      : { ...rest, main: LEATHER, accent: white ? other : main, second: white ? dark : other, tongue: white ? other : main, tread: GUM };
    case "loose": return { ...rest, main, accent: nearlyBlack ? INK : other, second: nearlyBlack ? LEATHER : dark };
    default: return { ...rest, main, accent: nearlyBlack ? paint.piping : other, second: dark, tongue: nearlyBlack ? INK : dark };
  }
}

/** Jersey and shorts on this pose: solids, rails, folds and where the tailor cut. */
export function dressCloth(plates: Plates, body: Posed, cut: Pattern): void {
  const { solid, folds, uniforms } = plates;
  const { trunk, arms, legs, bones, girth } = body;
  const size = girth.chestDeep / 0.13;
  folds.clear();
  jerseyFolds(folds, trunk, arms, bones, girth, cut);
  const first = folds.count;
  solid.open("jersey", 4.6 / girth.chestDeep);
  solid.flesh.addAll(jerseySpindles(trunk, arms, bones, girth, cut));
  /* Tucked in behind the waistband. Somebody who bends over gets a longer shirt, or one could look into the shorts from above. */
  const bent = smooth(0.05, 0.25, 1 - dot(trunk.hips.y, trunk.chest.y));
  layTrunk(solid.rails, "jersey", GRID.jersey[0], trunk, bones, girth, girth.chestDeep * (cut.ease + cut.blouse) * 0.5, bones.waist * (cut.rise - 1 - 0.3 * bent) - 0.006);
  const trousers = [trouser(legs[0], bones, girth, cut), trouser(legs[1], bones, girth, cut)] as const;
  let long = 0;
  for (const patch of ["shortsL", "shortsR"] as const) {
    solid.open(patch, 5 / girth.thigh);
    solid.flesh.addAll(shortsSpindles(trunk, trousers, bones, girth, cut));
    long = layShorts(solid.rails, patch, GRID[patch][0], trunk, trousers, bones, girth, cut);
  }
  solid.close();
  shortsFolds(folds, trunk, trousers, bones, girth, cut);
  uniforms.uFoldRows.value.set(0, first, first, folds.count - first);
  uniforms.uHem.value.set(girth.thigh * cut.wave, 6, 0.7, 0);

  const { chest } = trunk;
  const inverse = uniforms.uChest.value;
  inverse.makeBasis({ ...vector(chest.x) } as Vector3, { ...vector(chest.y) } as Vector3, { ...vector(chest.z) } as Vector3).setPosition(chest.at[0], chest.at[1], chest.at[2]).invert();
  const half = bones.shoulders * 0.5;
  const rise = bones.chest;
  /* The neck is as wide as in the photos, so the opening follows the neck and the straps take what is left of the shoulder. */
  const opening = collarOf(bones) * (0.92 + cut.neck * 0.3);
  uniforms.uNeck.value.set(opening, rise * (1 - cut.scoop), rise * 0.93, cut.round);
  uniforms.uNeckTop.value = rise * 0.98;
  uniforms.uHemAt.value = Math.min(1, cut.hem);
  const strap = opening + (half + girth.shoulder * 0.35 - opening) * cut.strap;
  const bottom = rise * (0.8 - cut.armhole);
  uniforms.uArmhole.value.set(strap, bottom, Math.max(0.04, half + girth.shoulder * 0.6 - strap), rise * 1.35 - bottom);
  uniforms.uShorts.value.set(long, cut.notch * size, 0.55, 0);
  uniforms.uTrims.value.set(cut.trim * size, cut.hemBand * size, cut.stripe * size, cut.panel * size);
  uniforms.uBand.value.set(cut.waistband * size, cut.belt ? 1 : 0, (girth.chestDeep + girth.chestWide) * 0.5, 0);
  uniforms.uCodeAt.value.set(rise * (0.62 - cut.scoop) - 0.062 * size, girth.chestWide * 0.86, girth.chestWide * 0.43, 0.012 * size);
}
const vector = (axis: readonly number[]): { x: number; y: number; z: number } => ({ x: axis[0] as number, y: axis[1] as number, z: axis[2] as number });

/** Socks, bands, sleeves and pads as thicker skin. Limb places run 0 to 1 on the upper bone and 1 to 2 on the lower one. */
export function dressLimbs(plates: Plates, look: Look, body: Posed): void {
  const { uniforms } = plates;
  const cut = PATTERNS[look.cut];
  const covers = uniforms.uCovers.value;
  for (const cover of covers) cover.set(0, 0, 0, 0);
  const has = (gear: Gear): boolean => look.gear.includes(gear);
  const long = has("longSocks");
  const strong = look.hand === "L" ? 0 : 1;
  for (const side of [0, 1]) {
    const arm = side * 3;
    const leg = 6 + side * 3;
    const put = (index: number, from: number, to: number, thick: number, kind: number): void => { (covers[index] as Vector4).set(from, to, thick, kind); };
    if (has("wristbands")) put(arm, 1.8, 1.97, 0.008, 2);
    if (has("armSleeve") && side === strong) put(arm + 1, 0.5, 1.94, 0.0025, 3);
    put(leg, 2 - (long ? 0.86 : cut.sock), 2.6, 0.006, 1);
    if (has("legSleeves")) put(leg + 1, 0, 2 - (long ? 0.86 : cut.sock), 0.002, 4);
    if (has("kneePads")) put(leg + 2, 0.84, 1.15, 0.012, 5);
  }
  uniforms.uStripes.value = long || cut.stripes > 0 ? Math.max(cut.stripes, 3) : 0;
  uniforms.uLimbs.value.set((body.bones.upperArm + body.bones.forearm) / 2, (body.bones.thigh + body.bones.shin) / 2);
}

export function dressPaint(plates: Plates, paint: Paint): void {
  const { uniforms } = plates;
  tone(paint.skin ?? PAPER, uniforms.uSkin.value);
  tone(paint.jersey, uniforms.uJersey.value);
  tone(paint.trim, uniforms.uTrim.value);
  tone(paint.piping, uniforms.uPiping.value);
  /* Letters in whichever colour stands out most on this jersey, the other one around them. */
  const [jersey, trim, piping] = [uniforms.uJersey.value, uniforms.uTrim.value, uniforms.uPiping.value];
  const trimWins = jersey.distanceTo(trim) > (trim.length() < 0.3 && jersey.z > jersey.x ? 9 : 0.5);
  uniforms.uFill.value.copy(trimWins ? trim : piping);
  uniforms.uRim.value.copy(trimWins ? piping : trim);
  uniforms.uCode.value = plates.letters.of(paint.code ?? "");
  if (!paint.code) uniforms.uCodeAt.value.y = 0;
  tone(PAPER, uniforms.uCloth.value);
}
