import {
  BackSide, BufferGeometry, Color, DepthTexture, DoubleSide, FrontSide, GLSL3, LessEqualCompare, Matrix4, Mesh, OrthographicCamera, RawShaderMaterial, Scene, SphereGeometry,
  UnsignedIntType, Vector3, Vector4, WebGLRenderTarget, type IUniform, type Side as Facing, type WebGLRenderer,
} from "three";
import type { Cut, Look, Paint, Rig, Vec3 } from "../../contract";
import { PATTERNS } from "../cloth/tailor";
import { CLOTH_FRAGMENT, CLOTH_HULL_FRAGMENT, CLOTH_HULL_VERTEX, CLOTH_VERTEX, CLOTH_SHADOW_FRAGMENT } from "../glsl/cloth";
import { SHOE_FRAGMENT, SHOE_HULL_FRAGMENT, SHOE_HULL_VERTEX, SHOE_VERTEX } from "../glsl/shoe";
import { HULL_FRAGMENT, HULL_VERTEX, SHADOW_FRAGMENT, SKIN_FRAGMENT, SKIN_VERTEX } from "../glsl/skin";
import { SHOES, shoeGeometry } from "../shoe/last";
import { aboveOf } from "../shoe/view";
import type { Posed } from "../solid/body";
import { BALL_RADIUS, FOOT, TOE_HEIGHT } from "../solid/girth";
import { CLOTH, PATCHES, type Patch } from "../solid/patches";
import { cross, dot, frame, unit, type Frame } from "../solid/vector";
import { Copier } from "./copy";
import { dressCloth, dressLimbs, dressPaint, shoePaint, tone } from "./dress";
import { Leather } from "./leather";
import { lampFor } from "./lamp";
import { Plates } from "./plates";
import { sheetGeometry } from "./sheets";

/** Shoes are drawn a little larger than the foot, so a big body stands firmly. */
const SHOE_SIZE = 1.2;

/** A window on the figure's plane, in metres. */
export interface Window { left: number; bottom: number; width: number; height: number }

/** How finely the sheets are laid: share of the angles, every how many-th ring. The lamp only needs the coarse one. */
export type Grain = "fine" | "middle" | "coarse";
const GRAINS: Record<Grain, readonly [number, number]> = { fine: [1, 1], middle: [0.72, 1], coarse: [0.5, 2] };

interface ShoeParts { group: Mesh[]; uniforms: Record<string, IUniform> }

/** Draws one posed player into a pair of plates. Shared by all figures of a factory. */
export class Press {
  private readonly plates = new Plates();
  private readonly scene = new Scene();
  private readonly dark = new Scene();
  private readonly ground = new Color();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly shadow: WebGLRenderTarget;
  private readonly lasts = new Map<Cut, BufferGeometry>();
  private readonly shoes: [ShoeParts, ShoeParts];
  private readonly head: Mesh;
  private readonly leather: Leather;
  private readonly materials: RawShaderMaterial[] = [];
  readonly copier: Copier;
  /** Skin first, then cloth, for every grain that was needed. */
  private readonly sheets = new Map<Grain, readonly [BufferGeometry, BufferGeometry]>();
  private readonly laid: readonly [Mesh[], Mesh[]];

  constructor(private readonly renderer: WebGLRenderer) {
    this.copier = new Copier(renderer);
    const depth = new DepthTexture(640, 640, UnsignedIntType);
    depth.compareFunction = LessEqualCompare;
    this.shadow = new WebGLRenderTarget(640, 640, { depthTexture: depth });
    const shared = { ...this.plates.uniforms, uShadow: { value: depth } };
    const [skin, cloth] = this.sheet("coarse");
    const skins = this.lay(skin, shared, SKIN_VERTEX, SKIN_FRAGMENT, HULL_VERTEX, HULL_FRAGMENT, SHADOW_FRAGMENT);
    const cloths = this.lay(cloth, shared, CLOTH_VERTEX, CLOTH_FRAGMENT, CLOTH_HULL_VERTEX, CLOTH_HULL_FRAGMENT, CLOTH_SHADOW_FRAGMENT, DoubleSide);
    this.laid = [skins, cloths];
    this.shoes = [this.cobble(shared, false), this.cobble(shared, true)];
    /* The photo head is not ours to draw, but it throws a shadow on neck and chest, so that it sits on them. */
    this.head = new Mesh(new SphereGeometry(1, 20, 14), this.make(shared,
      "precision highp float; in vec3 position; uniform mat4 uLamp; uniform mat4 modelMatrix; void main() { gl_Position = uLamp * modelMatrix * vec4(position, 1.0); }", SHADOW_FRAGMENT, DoubleSide));
    this.head.frustumCulled = false;
    this.dark.add(this.head);
    this.leather = new Leather(shared, (...given) => this.make(...given), this.scene, this.dark);
  }

  private sheet(grain: Grain): readonly [BufferGeometry, BufferGeometry] {
    const known = this.sheets.get(grain);
    if (known) return known;
    const [share, stride] = GRAINS[grain];
    const cover = (cloth: boolean): readonly Patch[] => PATCHES.filter((patch) => CLOTH.has(patch) === cloth);
    const made = [sheetGeometry(cover(false), share, stride), sheetGeometry(cover(true), share, stride)] as const;
    this.sheets.set(grain, made);
    return made;
  }

  /** Everything the card has to know before the first print. */
  async warm(): Promise<void> {
    for (const scene of [this.dark, this.scene, ...this.copier.scenes]) await this.renderer.compileAsync(scene, this.camera);
  }

  private make(uniforms: Record<string, IUniform>, vertexShader: string, fragmentShader: string, side: Facing, shadow = false): RawShaderMaterial {
    const material = new RawShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader, fragmentShader, side, defines: shadow ? { SHADOW: 1 } : {} });
    if (shadow) { material.colorWrite = false; material.polygonOffset = true; material.polygonOffsetFactor = 2; material.polygonOffsetUnits = 4; }
    this.materials.push(material);
    return material;
  }

  private lay(geometry: BufferGeometry, uniforms: Record<string, IUniform>, vertex: string, fragment: string, hullVertex: string, hullFragment: string, shadowFragment: string, side: Facing = FrontSide): Mesh[] {
    const meshes = [
      new Mesh(geometry, this.make(uniforms, vertex, fragment, side)),
      new Mesh(geometry, this.make(uniforms, hullVertex, hullFragment, BackSide)),
      new Mesh(geometry, this.make(uniforms, vertex, shadowFragment, DoubleSide, true)),
    ];
    meshes.forEach((mesh, index) => { mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; (index === 2 ? this.dark : this.scene).add(mesh); });
    return meshes;
  }

  /** The right shoe is the left one in a mirror, so its outside is the other side of the triangles. */
  private cobble(shared: Record<string, IUniform>, mirrored: boolean): ShoeParts {
    const uniforms: Record<string, IUniform> = {
      ...shared, uFoot: { value: new Matrix4() }, uToe: { value: new Matrix4() }, uAnkle: { value: new Vector4() }, uFootLong: { value: 0.4 }, uDesign: { value: 0 }, uAbove: { value: 0 },
      uMain: { value: new Vector3() }, uAccent: { value: new Vector3() }, uSecond: { value: new Vector3() }, uRubber: { value: new Vector3() }, uTread: { value: new Vector3() }, uTongue: { value: new Vector3() },
    };
    const group = this.lay(this.last("loose"), uniforms, SHOE_VERTEX, SHOE_FRAGMENT, SHOE_HULL_VERTEX, SHOE_HULL_FRAGMENT, SHADOW_FRAGMENT, mirrored ? BackSide : FrontSide);
    (group[1]?.material as RawShaderMaterial).side = mirrored ? FrontSide : BackSide;
    return { group, uniforms };
  }

  private last(cut: Cut): BufferGeometry {
    let geometry = this.lasts.get(cut);
    if (!geometry) { geometry = shoeGeometry(SHOES[cut], 34); this.lasts.set(cut, geometry); }
    return geometry;
  }

  private lace(rig: Rig, look: Look, paint: Paint): void {
    const { bones } = rig;
    this.shoes.forEach((shoe, index) => {
      const side = index === 0 ? "L" : "R";
      const mirror = index === 0 ? 1 : -1;
      const { uniforms } = shoe;
      const long = bones.foot * SHOE_SIZE;
      const foot = frame(rig.at[`ankle${side}`], rig.turn[`ankle${side}`]);
      const toe = frame(rig.at[`toe${side}`], rig.turn[`toe${side}`]);
      const put = (matrix: Matrix4, base: Frame, y: number, z: number): void => {
        const x = [base.x, base.y, base.z] as const;
        matrix.set(
          x[0][0] * long * mirror, x[1][0] * long, x[2][0] * long, base.at[0] - (x[1][0] * y + x[2][0] * z) * long,
          x[0][1] * long * mirror, x[1][1] * long, x[2][1] * long, base.at[1] - (x[1][1] * y + x[2][1] * z) * long,
          x[0][2] * long * mirror, x[1][2] * long, x[2][2] * long, base.at[2] - (x[1][2] * y + x[2][2] * z) * long, 0, 0, 0, 1);
      };
      put(uniforms.uFoot?.value as Matrix4, foot, bones.ankle / long, 0);
      put(uniforms.uToe?.value as Matrix4, toe, (bones.ankle * TOE_HEIGHT) / long, FOOT.ball / SHOE_SIZE);
      const rim = (SHOES[look.cut].collar - 0.03) * long - bones.ankle;
      this.plates.uniforms.uCuffs.value[index]?.set(foot.y[0], foot.y[1], foot.y[2], dot(foot.at, foot.y) + rim);
      (uniforms.uAnkle?.value as Vector4).set(foot.at[0], foot.at[1], foot.at[2], 0);
      (uniforms.uFootLong as IUniform<number>).value = long;
      (uniforms.uAbove as IUniform<number>).value = aboveOf(foot, bones.ankle);
      (uniforms.uDesign as IUniform<number>).value = SHOES[look.cut].design;
      const { main, accent, second, rubber, tread, tongue } = shoePaint(look, paint);
      for (const [name, colour] of [["uMain", main], ["uAccent", accent], ["uSecond", second], ["uRubber", rubber], ["uTread", tread], ["uTongue", tongue]] as const) tone(colour, uniforms[name]?.value as Vector3);
      const geometry = this.last(look.cut);
      for (const mesh of shoe.group) mesh.geometry = geometry;
    });
  }

  /** The lamp's own picture of the figure: a square around the body, seen from the light. */
  private aim(body: Posed, rig: Rig): void {
    const back = lampFor(body.trunk.chest.z);
    this.plates.uniforms.uSun.value.set(...back);
    const right = unit(cross([0, 1, 0], back));
    const up = cross(back, right);
    let [l, r, b, t, n, f] = [9, -9, 9, -9, 9, -9];
    const hold = (at: Vec3, room: number): void => {
      const x = dot(at, right), y = dot(at, up), z = dot(at, back);
      l = Math.min(l, x - room); r = Math.max(r, x + room); b = Math.min(b, y - room); t = Math.max(t, y + room); n = Math.min(n, z - room); f = Math.max(f, z + room);
    };
    for (const at of Object.values(rig.at)) hold(at, 0);
    for (const { lower, hand } of body.arms) { hold(lower.at, 0); hold(hand.at, 0); }
    if (body.ball) hold(body.ball.at, BALL_RADIUS * 0.6);
    const hand = body.bones.hand + 0.12;
    const width = Math.max(r - l + hand * 2, 0.5), height = t - b + hand * 2 + 0.2, deep = f - n + 1.4;
    const [cx, cy, cz] = [(l + r) / 2, (b + t) / 2 + 0.1, (n + f) / 2];
    this.plates.uniforms.uLamp.value.set(
      (right[0] * 2) / width, (right[1] * 2) / width, (right[2] * 2) / width, (-cx * 2) / width,
      (up[0] * 2) / height, (up[1] * 2) / height, (up[2] * 2) / height, (-cy * 2) / height,
      (-back[0] * 2) / deep, (-back[1] * 2) / deep, (-back[2] * 2) / deep, (cz * 2) / deep, 0, 0, 0, 1);
    const { head } = body.trunk;
    const tall = body.bones.head;
    const { matrix } = this.head;
    this.head.matrixAutoUpdate = false;
    matrix.makeBasis(new Vector3(...head.x), new Vector3(...head.y), new Vector3(...head.z)).scale(new Vector3(tall * 0.35, tall * 0.5, tall * 0.36))
      .setPosition(head.at[0] + head.y[0] * tall * 0.44, head.at[1] + head.y[1] * tall * 0.44, head.at[2] + head.y[2] * tall * 0.44);
    this.head.matrixWorldNeedsUpdate = true;
  }

  print(rig: Rig, body: Posed, look: Look, paint: Paint, target: WebGLRenderTarget, view: Window, grain: Grain): void {
    const { plates, renderer } = this;
    this.sheet(grain).forEach((geometry, kind) => { for (const mesh of this.laid[kind as 0 | 1].slice(0, 2)) mesh.geometry = geometry; });
    plates.solid.begin();
    plates.solid.fill(body);
    dressCloth(plates, body, PATTERNS[look.cut]);
    dressLimbs(plates, look, body);
    dressPaint(plates, paint);
    this.lace(rig, look, paint);
    this.aim(body, rig);
    this.leather.put(body.ball);
    plates.uniforms.uDefined.value = 1.75 - rig.bones.mass * 0.9;
    plates.uniforms.uView.value.set(2 / view.width, 2 / view.height, view.left + view.width / 2, view.bottom + view.height / 2);
    plates.send();
    const before = renderer.getRenderTarget();
    const veil = renderer.getClearAlpha();
    renderer.getClearColor(this.ground);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(this.shadow);
    renderer.clear();
    renderer.render(this.dark, this.camera);
    const sheet = this.copier.sheet(target);
    renderer.setRenderTarget(sheet);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    this.copier.copy(sheet, target);
    renderer.setRenderTarget(before);
    renderer.setClearColor(this.ground, veil);
  }

  dispose(): void {
    this.plates.dispose();
    this.copier.dispose();
    this.shadow.dispose();
    this.leather.dispose();
    for (const pair of this.sheets.values()) for (const geometry of pair) geometry.dispose();
    for (const material of this.materials) material.dispose();
    for (const geometry of this.lasts.values()) geometry.dispose();
  }
}
