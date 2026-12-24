import { Color, ColorManagement, DoubleSide, FrontSide, ShaderMaterial, SRGBColorSpace, Vector3, Vector4 } from "three";
import type { IUniform, Texture } from "three";
import type { Print, Stock } from "../../contract/paper";
import type { EdgeInk } from "../light/hem";
import { PRINT_FRAGMENT, PRINT_VERTEX } from "./print";

/** Bare colour of each paper. */
export const STOCK_TINT: Record<Stock, string> = { cream: "#f4e9d0", news: "#ddd0b4", black: "#1b1917", kraft: "#c39a6b", wood: "#e6cfa4" };
export const INK = "#17120f";
const SKIN = "#a8714d";
/** Distance between two print dots on a figure and on something as big as a floor, in world units. */
export const FINE_DOTS = 0.036;
export const COARSE_DOTS = 0.07;
/** Faces need more detail than bodies, and always keep some of the plain grey between the dots. */
export const PHOTO_DOTS = 0.026;
const PHOTO_HOLD = 0.4;

export const defaultPrint = (stock: Stock = "cream"): Print => ({
  paper: STOCK_TINT[stock], stock, ink: null, key: null, spots: ["#f2661f", "#1a7fc4", SKIN], photo: null, news: 0, blackout: 0, slip: 0.5, lift: 0,
});

const mixer = new Color();
/** A printed colour is used as picked, never converted to light first. */
export function printColour(css: string, into: Vector3): Vector3 {
  mixer.set(css);
  if (ColorManagement.enabled) mixer.convertLinearToSRGB();
  return into.set(mixer.r, mixer.g, mixer.b);
}

/** How much higher something must be, in world units, before its shadow counts: enough for a standing sheet not to catch its own. */
const OWN_SHADOW = 0.075;
const NO_SHADOW = 1000;

/** Uniforms that every sheet reads from the same place. */
export type SharedInk = Readonly<Record<string, IUniform>>;

export interface SheetLook {
  width: number;
  height: number;
  back: Stock;
  /** Where on the big sheet of paper this piece was cut, so no two have the same fibres. */
  seed: Vector4;
  /** No thickness: one layer of triangles seen from both sides. */
  flat: boolean;
  /** Gives off shadows itself, so it must not catch its own. */
  casts: boolean;
  receives: boolean;
  pitch: number;
  crease: number;
  /** Width of the pale fibre of ripped edges, 0 for clean cuts. */
  fibre: number;
  /** 1, or left out, is solid paper. Tape lets some of what lies under it through. */
  sheer?: number;
  /** The screen has no multisampling, so the ragged end of a rip is blended with what lies under it: this much of its own soft shadow. */
  blended?: number;
}

export interface PrintMaterial {
  readonly material: ShaderMaterial;
  readonly bend: IUniform<Vector4>;
  readonly edge: EdgeInk;
  print(next: Partial<Print>): void;
  size(width: number, height: number): void;
}

const isLight = (texture: Texture): number => (texture.colorSpace === SRGBColorSpace ? 1 : 0);

export function printMaterial(shared: SharedInk, print: Print, look: SheetLook): PrintMaterial {
  const sheer = (look.sheer ?? 1) < 1;
  const ragged = look.fibre > 0 && !sheer;
  const plate = (): IUniform<Texture | null> => ({ value: null });
  const tint = (): IUniform<Vector3> => ({ value: new Vector3() });
  const uniforms = {
    ...shared,
    uInk: plate(), uKey: plate(), uPhoto: plate(), uFlats: plate(), uPlate: plate(),
    uHas: { value: new Vector4() }, uMore: { value: new Vector4(0, look.flat ? 1 : 0, look.receives ? (look.casts ? OWN_SHADOW : 0.004) : NO_SHADOW, sheer ? look.sheer ?? 0 : 0) }, uMix: { value: new Vector4() },
    uPress: { value: new Vector4(look.pitch, look.crease, look.fibre, 0) }, uSize: { value: new Vector4(look.width, look.height, look.blended ?? 0, 0) }, uSeed: { value: look.seed }, uBend: { value: new Vector4() }, uHold: { value: 0 }, uLoud: { value: 0 },
    uPaper: tint(), uBack: tint(), uInkTone: tint(), uSpot1: tint(), uSpot2: tint(), uSpot3: tint(),
  };
  const material = new ShaderMaterial({ uniforms, vertexShader: PRINT_VERTEX, fragmentShader: PRINT_FRAGMENT, side: look.flat ? DoubleSide : FrontSide, transparent: sheer || (ragged && look.blended !== undefined), depthWrite: !sheer });
  material.alphaToCoverage = ragged && look.blended === undefined;
  printColour(STOCK_TINT[look.back], uniforms.uBack.value);
  printColour(INK, uniforms.uInkTone.value);
  const apply = (next: Partial<Print>): void => {
    const [has, mix] = [uniforms.uHas.value, uniforms.uMix.value];
    if (next.stock !== undefined) { uniforms.uPress.value.w = next.stock === "black" ? 1 : 0; if (next.paper === undefined) printColour(STOCK_TINT[next.stock], uniforms.uPaper.value); }
    if (next.paper !== undefined) printColour(next.paper, uniforms.uPaper.value);
    if (next.ink !== undefined) { uniforms.uInk.value = next.ink; has.x = next.ink ? 1 : 0; }
    if (next.key !== undefined) { uniforms.uKey.value = next.key; has.y = next.key ? 1 : 0; }
    if (next.photo !== undefined) { uniforms.uPhoto.value = next.photo; has.z = next.photo ? 1 : 0; uniforms.uMore.value.x = next.photo ? isLight(next.photo) : 0; uniforms.uHold.value = next.photo ? PHOTO_HOLD : 0; }
    if (next.flats !== undefined) uniforms.uFlats.value = next.flats;
    if (next.plate !== undefined) uniforms.uPlate.value = next.plate;
    has.w = uniforms.uFlats.value && uniforms.uPlate.value ? 1 : 0;
    if (next.spots !== undefined) { printColour(next.spots[0], uniforms.uSpot1.value); printColour(next.spots[1], uniforms.uSpot2.value); printColour(next.spots[2], uniforms.uSpot3.value); }
    if (next.news !== undefined) mix.x = next.news;
    if (next.blackout !== undefined) mix.y = next.blackout;
    if (next.slip !== undefined) mix.z = next.slip;
    if (next.lift !== undefined) mix.w = next.lift;
    if (next.loud !== undefined) uniforms.uLoud.value = next.loud;
    if (next.inkTone !== undefined) printColour(next.inkTone, uniforms.uInkTone.value);
  };
  apply(print);
  const edge: EdgeInk = { paper: uniforms.uPaper.value, back: uniforms.uBack.value, press: uniforms.uPress.value, more: uniforms.uMore.value, loud: uniforms.uLoud };
  return { material, bend: uniforms.uBend, edge, print: apply, size: (width, height) => { uniforms.uSize.value.x = width; uniforms.uSize.value.y = height; } };
}
