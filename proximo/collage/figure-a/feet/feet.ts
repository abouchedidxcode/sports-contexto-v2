import { GLSL3, Matrix4, Mesh, RawShaderMaterial, Vector3, Vector4, type BufferGeometry } from "three";
import type { Paint, Rig } from "../../contract";
import { FOOT, TOE_HEIGHT } from "../../moves/bones";
import type { Frame } from "../body/frame";
import type { Skeleton } from "../body/skeleton";
import type { Printer, Uniforms } from "../print/printer";
import { rgb } from "../print/colour";
import { shoeGeometry } from "./build";
import { LASTS, type ShoeName } from "./last";
import { SHOE_FRAGMENT, SHOE_VERTEX } from "./shoe.glsl";

const NAMES = ["canvas", "court", "tower", "pump", "knit"] as const;
const PAPER = "#f4e9d0";
/** A shoe is drawn a little shorter than the foot of the bones, which are generous. */
export const SHOE_SIZE = 0.87;

/** Puts the frame of a bone into a matrix that takes points of a shoe (foot lengths, floor at 0) to figure space. */
function seat(out: Matrix4, frame: Frame, size: number, x: number, y: number, z: number, place: Frame = frame): void {
  const a = frame.axes; const o = place.at;
  const at = (axis: number): number => (o[axis] as number) - ((a[axis] as number) * x + (a[axis + 3] as number) * y + (a[axis + 6] as number) * z) * size;
  out.set(
    (a[0] as number) * size, (a[3] as number) * size, (a[6] as number) * size, at(0),
    (a[1] as number) * size, (a[4] as number) * size, (a[7] as number) * size, at(1),
    (a[2] as number) * size, (a[5] as number) * size, (a[8] as number) * size, at(2),
    0, 0, 0, 1,
  );
}

/** A pair of shoes on the feet of whoever is on the bench. */
export class Feet {
  private readonly made = new Map<ShoeName, BufferGeometry>();
  private readonly uniforms: Uniforms;
  private readonly material: RawShaderMaterial;
  private readonly mesh: Mesh;

  constructor(printer: Printer) {
    const share = printer.uniforms;
    this.uniforms = {
      uFrame: share.uFrame as Uniforms[string], uLens: share.uLens as Uniforms[string], uHull: share.uHull as Uniforms[string], uLine: share.uLine as Uniforms[string],
      uAnkle: { value: [new Matrix4(), new Matrix4()] }, uToe: { value: [new Matrix4(), new Matrix4()] }, uShin: { value: [new Matrix4(), new Matrix4()] },
      uUpper: { value: new Vector3() }, uPanel: { value: new Vector3() }, uRubber: { value: new Vector3() }, uLace: { value: new Vector3() }, uShoe: { value: new Vector4() },
    };
    this.material = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: SHOE_VERTEX, fragmentShader: SHOE_FRAGMENT, uniforms: this.uniforms });
    this.mesh = printer.add(this.shoe("tower"), this.material);
  }

  private shoe(name: ShoeName): BufferGeometry {
    let geometry = this.made.get(name);
    if (!geometry) { geometry = shoeGeometry(name); this.made.set(name, geometry); }
    return geometry;
  }

  wear(name: ShoeName, skeleton: Skeleton, rig: Rig, paint: Paint): void {
    this.mesh.geometry = this.shoe(name);
    const { ankle } = rig.bones; const foot = rig.bones.foot * SHOE_SIZE; const high = ankle / foot;
    [skeleton.left, skeleton.right].forEach((limb, at) => {
      const value = (key: string): Matrix4 => (this.uniforms[key]?.value as Matrix4[])[at] as Matrix4;
      seat(value("uAnkle"), limb.ankle, foot, 0, high, 0);
      seat(value("uToe"), limb.toe, foot, 0, high * TOE_HEIGHT, FOOT.ball / SHOE_SIZE);
      seat(value("uShin"), limb.knee, foot, 0, high, 0, limb.ankle);
    });
    /* White leather with the team's colours for most periods, the team's colour itself for knit ones, black for the big boots on dark teams. */
    const set = (key: string, colour: string): void => rgb(colour, this.uniforms[key]?.value as Vector3);
    const bright = name === "knit";
    const light = lightOf(paint.jersey) > 0.8;
    const team = light ? paint.trim : paint.jersey;
    set("uUpper", bright ? team : name === "tower" && lightOf(paint.trim) < 0.2 ? "#1c1a19" : PAPER);
    set("uPanel", bright ? (light ? "#1c1a19" : paint.trim) : name === "tower" && lightOf(paint.trim) < 0.2 ? team : team);
    set("uRubber", PAPER);
    set("uLace", bright ? PAPER : name === "tower" && lightOf(paint.trim) < 0.2 ? PAPER : PAPER);
    const model = NAMES.indexOf(name);
    (this.uniforms.uShoe?.value as Vector4).set(model, LASTS[name].laces, foot, name === "canvas" || name === "tower" ? 0.93 : 0.86);
  }

  dispose(): void { for (const geometry of this.made.values()) geometry.dispose(); this.material.dispose(); }
}

const lightOf = (hex: string): number => [0.299, 0.587, 0.114].reduce((sum, share, i) => sum + (share * parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)) / 255, 0);
