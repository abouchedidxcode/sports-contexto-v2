import { DataTexture, FloatType, Matrix4, NearestFilter, RGBAFormat, Vector2, Vector3, Vector4, type Texture } from "three";
import { FOLDS, Folds } from "../cloth/folds";
import { Letters } from "../cloth/letters";
import { Solid } from "../solid/body";
import { SPINDLES } from "../solid/flesh";
import { PATCHES } from "../solid/patches";

const floats = (data: Float32Array, width: number, height: number): DataTexture => {
  const texture = new DataTexture(data, width, height, RGBAFormat, FloatType);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
};

/** The numbers every shader reads. One set for the whole factory: a print fills them, draws, and the next print fills them again. */
export class Plates {
  readonly solid = new Solid();
  readonly folds = new Folds();
  readonly letters = new Letters();
  readonly fleshMap = floats(this.solid.flesh.data, 4, SPINDLES);
  readonly railMap = floats(this.solid.rails.data, this.solid.rails.width, this.solid.rails.height);
  readonly foldMap = floats(this.folds.data, 3, FOLDS);
  readonly uniforms = {
    uFlesh: { value: this.fleshMap }, uRails: { value: this.railMap }, uFolds: { value: this.foldMap },
    uTable: { value: PATCHES.map(() => new Vector4()) },
    uView: { value: new Vector4() }, uPunch: { value: 0.3 }, uPen: { value: 0.0122 }, uLit: { value: 0.85 }, uDefined: { value: 1.5 },
    uSun: { value: new Vector3(-0.5, 0.66, 0.56).normalize() }, uLamp: { value: new Matrix4() },
    uSkin: { value: new Vector3() }, uJersey: { value: new Vector3() }, uTrim: { value: new Vector3() }, uPiping: { value: new Vector3() }, uCloth: { value: new Vector3() },
    uStripes: { value: 0 }, uLimbs: { value: new Vector2() }, uCovers: { value: Array.from({ length: 12 }, () => new Vector4()) }, uCuffs: { value: [new Vector4(), new Vector4()] },
    uFoldRows: { value: new Vector4() }, uHem: { value: new Vector4() }, uChest: { value: new Matrix4() }, uNeck: { value: new Vector4() }, uNeckTop: { value: 0 }, uHemAt: { value: 0 }, uArmhole: { value: new Vector4() },
    uShorts: { value: new Vector4() }, uTrims: { value: new Vector4() }, uBand: { value: new Vector4() }, uRimAt: { value: new Vector4() }, uCode: { value: null as Texture | null }, uCodeAt: { value: new Vector4() }, uFill: { value: new Vector3() }, uRim: { value: new Vector3() },
  };

  /** The three small textures changed. */
  send(): void {
    this.fleshMap.needsUpdate = true;
    this.railMap.needsUpdate = true;
    this.foldMap.needsUpdate = true;
    this.uniforms.uTable.value.forEach((row, index) => row.fromArray(this.solid.table, index * 4));
  }

  dispose(): void { this.fleshMap.dispose(); this.railMap.dispose(); this.foldMap.dispose(); this.letters.dispose(); }
}
