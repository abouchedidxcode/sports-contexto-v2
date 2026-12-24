import { Color, ColorManagement, DoubleSide, FrontSide, ShaderMaterial, SRGBColorSpace, Vector2, Vector3, Vector4 } from "three";
import type { IUniform, Texture } from "three";
import type { Print, Stock } from "../../contract/paper";
import { PRINT_FRAGMENT, PRINT_VERTEX } from "./glsl";

/** Bare colour of each paper. */
export const STOCK_TINT: Record<Stock, string> = { cream: "#f4e9d0", news: "#ddd0b4", black: "#1b1917", kraft: "#c39a6b", wood: "#e6cfa4" };
export const INK = "#17120f";
const SKIN = "#a8714d";

export const defaultPrint = (stock: Stock = "cream"): Print => ({
  paper: STOCK_TINT[stock], stock, ink: null, key: null, spots: ["#f2661f", "#1a7fc4", SKIN], photo: null, news: 0, blackout: 0, slip: 0.5, lift: 0,
});

/** A printed colour is used as picked, never converted to light first. */
export function printColour(css: string, into: Vector3): Vector3 {
  const colour = new Color().set(css);
  if (ColorManagement.enabled) colour.convertLinearToSRGB();
  return into.set(colour.r, colour.g, colour.b);
}

export interface SharedInk { [name: string]: IUniform; uLight: IUniform<Vector3> }

export interface PrintMaterial {
  readonly material: ShaderMaterial;
  print(next: Partial<Print>): void;
  bend(perRight: number, perUp: number, twist: number, middle: number): void;
}

const isLight = (texture: Texture): number => (texture.colorSpace === SRGBColorSpace ? 1 : 0);

export function printMaterial(shared: SharedInk, print: Print, back: Stock, seed: Vector2, flat: boolean): PrintMaterial {
  const uniforms = {
    ...shared,
    uInk: { value: null as Texture | null }, uKey: { value: null as Texture | null }, uPhoto: { value: null as Texture | null },
    uFlats: { value: null as Texture | null }, uPlate: { value: null as Texture | null }, uFigure: { value: 0 }, uHas: { value: new Vector4() }, uMix: { value: new Vector4() }, uBend: { value: new Vector4() }, uSeed: { value: seed }, uFlat: { value: flat ? 1 : 0 },
    uPaper: { value: new Vector3() }, uBack: { value: printColour(STOCK_TINT[back], new Vector3()) }, uInkTone: { value: printColour(INK, new Vector3()) },
    uSpot1: { value: new Vector3() }, uSpot2: { value: new Vector3() }, uSpot3: { value: new Vector3() },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader: PRINT_VERTEX, fragmentShader: PRINT_FRAGMENT, side: flat ? DoubleSide : FrontSide });
  const apply = (next: Partial<Print>): void => {
    if (next.stock !== undefined && next.paper === undefined) printColour(STOCK_TINT[next.stock], uniforms.uPaper.value);
    if (next.paper !== undefined) printColour(next.paper, uniforms.uPaper.value);
    if (next.ink !== undefined) { uniforms.uInk.value = next.ink; uniforms.uHas.value.x = next.ink ? 1 : 0; }
    if (next.key !== undefined) { uniforms.uKey.value = next.key; uniforms.uHas.value.y = next.key ? 1 : 0; }
    if (next.photo !== undefined) { uniforms.uPhoto.value = next.photo; uniforms.uHas.value.z = next.photo ? 1 : 0; uniforms.uHas.value.w = next.photo ? isLight(next.photo) : 0; }
    if (next.flats !== undefined) uniforms.uFlats.value = next.flats;
    if (next.plate !== undefined) uniforms.uPlate.value = next.plate;
    uniforms.uFigure.value = uniforms.uFlats.value && uniforms.uPlate.value ? 1 : 0;
    if (next.spots !== undefined) { printColour(next.spots[0], uniforms.uSpot1.value); printColour(next.spots[1], uniforms.uSpot2.value); printColour(next.spots[2], uniforms.uSpot3.value); }
    if (next.news !== undefined) uniforms.uMix.value.x = next.news;
    if (next.blackout !== undefined) uniforms.uMix.value.y = next.blackout;
    if (next.slip !== undefined) uniforms.uMix.value.z = next.slip;
    if (next.lift !== undefined) uniforms.uMix.value.w = next.lift;
    if (next.inkTone !== undefined) printColour(next.inkTone, uniforms.uInkTone.value);
  };
  apply(print);
  return { material, print: apply, bend: (perRight, perUp, twist, middle) => { uniforms.uBend.value.set(perRight, perUp, twist, middle); } };
}
