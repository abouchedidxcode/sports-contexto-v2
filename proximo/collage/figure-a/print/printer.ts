import {
  BackSide, BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, GLSL3, LinearFilter, Matrix4, Mesh, NearestFilter, OrthographicCamera, RawShaderMaterial, RGBAFormat, Scene, UnsignedByteType,
  Vector2, Vector3, Vector4, WebGLRenderTarget, type IUniform, type Texture, type WebGLRenderer,
} from "three";
import { Flesh } from "../body/flesh";
import { tubeGeometry } from "../body/mesh";
import { planFor, type Plan } from "../body/plan";
import { Rings } from "../body/rings";
import { FOLD_LIMIT } from "../dress/folds";
import { CLOTH_FRAGMENT } from "./cloth.glsl";
import { PRESS_FRAGMENT, PRESS_VERTEX } from "./press.glsl";
import { TUBE_VERTEX } from "./tubes.glsl";

export type Uniforms = Record<string, IUniform>;

export const LIGHT = new Vector3(-0.56, 0.64, 0.52).normalize();

const KEEP = new Color();
const blank = new DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, RGBAFormat);
blank.needsUpdate = true;

/** Everything all shapes of one figure share. */
export function plateUniforms(flesh: Texture, rings: Texture): Uniforms {
  return {
    uFlesh: { value: flesh }, uRings: { value: rings }, uFrame: { value: new Vector4() }, uLens: { value: new Vector4(1 / 7, 1.1, 0.12, 0.002) }, uHull: { value: new Vector2() },
    uWave: { value: new Vector3(0.4, 1.9, 4.1) }, uFold: { value: new Float32Array(FOLD_LIMIT * 12) }, uFolds: { value: [0, 0] },
    uSkin: { value: new Vector3() }, uJersey: { value: new Vector3() }, uTrim: { value: new Vector3() }, uPiping: { value: new Vector3() }, uSock: { value: new Vector3() }, uPaper: { value: new Vector3(0.957, 0.914, 0.816) },
    uNeck: { value: new Vector4() }, uStrap: { value: [new Vector4(), new Vector4()] }, uChest: { value: new Matrix4() }, uChestSize: { value: new Vector4() },
    uTrims: { value: new Vector4() }, uLegs: { value: new Vector4() }, uBelt: { value: new Vector4() }, uDroop: { value: 0 }, uLetters: { value: blank }, uLettered: { value: 0 }, uLetter: { value: new Vector4() }, uLine: { value: 0.012 }, uSockRib: { value: new Vector4() }, uGear: { value: new Vector4() }, uBand: { value: new Vector3() }, uSleeve: { value: new Vector3() },
  };
}

/** The workshop all figures share: one mesh, one set of plates per size, one press. */
export class Printer {
  readonly plan: Plan;
  readonly flesh = new Flesh();
  readonly rings: Rings;
  readonly uniforms: Uniforms;
  readonly scene = new Scene();
  private readonly camera = new OrthographicCamera();
  private readonly press = new Scene();
  private readonly pressUniforms: Uniforms;
  private readonly plates = new Map<string, WebGLRenderTarget>();
  private readonly trash: { dispose(): void }[] = [];
  /** The plates of the newest print, for the lab. */
  last: WebGLRenderTarget | null = null;

  constructor(private readonly renderer: WebGLRenderer, detail: number) {
    this.plan = planFor(detail);
    this.rings = new Rings(this.plan.total);
    this.uniforms = plateUniforms(this.flesh.texture, this.rings.texture);
    const geometry = tubeGeometry(this.plan);
    const cloth = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: TUBE_VERTEX, fragmentShader: CLOTH_FRAGMENT, uniforms: this.uniforms, side: DoubleSide });
    this.add(geometry, cloth);
    this.trash.push(geometry, cloth);
    this.pressUniforms = {
      uFlatMap: { value: null }, uForm: { value: null }, uDepth: { value: null }, uSize: { value: new Vector4() }, uLens: this.uniforms.uLens as IUniform, uHead: { value: new Vector4() },
      uSeed: { value: 0 }, uLight: { value: LIGHT }, uLine: this.uniforms.uLine as IUniform,
    };
    const sheet = new BufferGeometry();
    sheet.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const press = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: PRESS_VERTEX, fragmentShader: PRESS_FRAGMENT, uniforms: this.pressUniforms, depthTest: false, depthWrite: false });
    const mesh = new Mesh(sheet, press);
    mesh.frustumCulled = false;
    this.press.add(mesh);
    this.trash.push(sheet, press);
  }

  /** Builds the programs ahead of time, so the first print does not make anybody wait. */
  async warm(): Promise<void> {
    await Promise.all([this.renderer.compileAsync(this.scene, this.camera), this.renderer.compileAsync(this.press, this.camera)]);
  }

  /** A shape that is printed with the figure. */
  add(geometry: BufferGeometry, material: RawShaderMaterial): Mesh {
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return mesh;
  }

  /** Two textures of exactly this size: flats, and ink with shade. */
  paper(width: number, height: number): WebGLRenderTarget {
    const target = new WebGLRenderTarget(width, height, { count: 2, format: RGBAFormat, type: UnsignedByteType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, stencilBuffer: false });
    return target;
  }

  private platesFor(width: number, height: number): WebGLRenderTarget {
    const key = `${width}x${height}`;
    let target = this.plates.get(key);
    if (!target) {
      target = new WebGLRenderTarget(width, height, { count: 3, format: RGBAFormat, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: true, stencilBuffer: false });
      this.plates.set(key, target);
    }
    return target;
  }

  /** Prints what the uniforms describe. `head` is the photo head on the picture, for its shadow. */
  print(target: WebGLRenderTarget, over: number, metresWide: number, metresTall: number, head: readonly [number, number, number, number], seed: number): void {
    const { renderer } = this;
    const plates = this.platesFor(Math.round(target.width * over), Math.round(target.height * over));
    this.last = plates;
    const before = renderer.getRenderTarget(); const auto = renderer.autoClear; const colour = renderer.getClearColor(KEEP); const alpha = renderer.getClearAlpha();
    const hull = this.uniforms.uHull?.value as Vector2;
    (this.uniforms.uLens?.value as Vector4).w = metresTall / plates.height;
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(plates);
    renderer.clear(true, true, false);
    hull.set(0, seed);
    this.sides(DoubleSide);
    renderer.render(this.scene, this.camera);
    hull.set((this.uniforms.uLine?.value as number), seed);
    this.sides(BackSide);
    renderer.render(this.scene, this.camera);
    const press = this.pressUniforms;
    (press.uFlatMap as IUniform).value = plates.textures[0]; (press.uForm as IUniform).value = plates.textures[1]; (press.uDepth as IUniform).value = plates.textures[2];
    ((press.uSize as IUniform).value as Vector4).set(metresWide, metresTall, plates.width, plates.height);
    ((press.uHead as IUniform).value as Vector4).set(...head);
    (press.uSeed as IUniform).value = seed;
    renderer.setRenderTarget(target);
    renderer.render(this.press, this.camera);
    renderer.setRenderTarget(before);
    renderer.autoClear = auto;
    renderer.setClearColor(colour, alpha);
  }

  /** Memory on the graphics card: three plates and a depth buffer for each size in use, and the two lists. */
  get bytes(): number { return [...this.plates.values()].reduce((sum, plate) => sum + plate.width * plate.height * 16, 0) + this.flesh.data.byteLength + this.rings.data.byteLength; }

  private sides(side: typeof DoubleSide | typeof BackSide): void {
    for (const child of this.scene.children) ((child as Mesh).material as RawShaderMaterial).side = side;
  }

  dispose(): void {
    for (const item of this.trash) item.dispose();
    for (const plate of this.plates.values()) plate.dispose();
    this.flesh.dispose(); this.rings.dispose();
  }
}
