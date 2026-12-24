import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, NoColorSpace, OrthographicCamera, PlaneGeometry, RedFormat, Scene, ShaderMaterial, WebGLRenderTarget } from "three";
import type { IUniform, Object3D, Texture, Vector4, WebGLRenderer } from "three";
import { BEND_BY } from "../press/bend";
import { HALO_TONE, isShown, ORDER } from "./order";

/** Tiles on one side of the atlas and dots on one side of a tile. */
const SIDE = 8;
export const ATLAS_SIDE = SIDE;
const DOTS = 128;
const ROOM = SIDE * SIDE;
/** Air around a silhouette inside its tile, in world units and as a share of the silhouette, so soft edges never run into the next one. */
const AIR = 0.075;
const AIR_SHARE = 0.03;
/** How soft the edge is and how far it falls away from the light, in world units, behind a thick card. Thin paper lies closer: half of it. */
const SOFT = 0.03;
const FALL = 0.042;
/** How far behind the back of the card the shadow lies. */
const BEHIND = 0.006;
const spot = new Float32Array(8);

/** How the soft shadow of a piece is found in the atlas. The line around a cut reads its own shadow the same way. */
export const HALO_PLACE = /* glsl */ `
float haloThick(float depth) { return mix(0.5, 1.0, smoothstep(0.012, 0.028, depth)); }
/* How far the shadow falls to the side, on the sheet. light: the way to the light as the sheet sees it. */
vec2 haloFall(vec3 light, float depth) { return clamp(light.xy / max(light.z, 0.3), vec2(-2.2), vec2(2.2)) * ${FALL} * haloThick(depth); }
/* Step to either side on the atlas, and how blurred. */
vec3 haloSoft(vec2 size, float depth) {
  vec2 soft = ${SOFT} * mix(0.75, 1.0, haloThick(depth)) / size * float(${DOTS});
  return vec3(max(soft, vec2(1.0)) * 0.8 / float(${SIDE * DOTS}), max(log2(min(soft.x, soft.y)), 0.0));
}`;
export const HALO_READ = /* glsl */ `
uniform sampler2D uAtlas;
float haloAt(vec2 at, vec3 soft) {
  float dark = textureLod(uAtlas, at + vec2(1.0, 0.4) * soft.xy, soft.z).r + textureLod(uAtlas, at + vec2(-0.4, 1.0) * soft.xy, soft.z).r;
  dark += textureLod(uAtlas, at + vec2(-1.0, -0.4) * soft.xy, soft.z).r + textureLod(uAtlas, at + vec2(0.4, -1.0) * soft.xy, soft.z).r;
  return smoothstep(0.03, 1.0, dark * 0.25);
}`;

const VERTEX = /* glsl */ `
attribute vec4 box;   // left, bottom, width, height of the tile on the sheet, in world units
attribute vec4 place; // corner of the tile in the atlas, distance behind the sheet, strength
attribute vec4 curl;
uniform vec3 pkToLight;
varying vec2 vUv;
varying vec3 vSoft;
varying float vStrength;
${BEND_BY}
${HALO_PLACE}
void main() {
  mat4 world = modelMatrix * instanceMatrix;
  vec3 light = normalize(pkToLight * mat3(world));
  vec3 p = vec3(box.xy + position.xy * box.zw, 0.0);
  p.xy -= haloFall(light, place.z);
  p.z = -place.z;
  vec3 n = vec3(0.0, 0.0, 1.0);
  p = bendBy(curl, p, n);
  vUv = place.xy + position.xy / float(${SIDE});
  vSoft = haloSoft(box.zw, place.z);
  vStrength = place.w;
  gl_Position = projectionMatrix * viewMatrix * world * vec4(p, 1.0);
}`;
const FRAGMENT = /* glsl */ `
${HALO_READ}
varying vec2 vUv;
varying vec3 vSoft;
varying float vStrength;
void main() { gl_FragColor = vec4(${HALO_TONE}, haloAt(vUv, vSoft) * vStrength); }`;

/** Silhouettes are drawn into the atlas up to the line of a rip, not out to where its last fibres could reach. */
const STAMP_VERTEX = /* glsl */ `
attribute vec2 rim;
varying float vFar;
void main() { vFar = rim.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const STAMP_FRAGMENT = /* glsl */ `
uniform float uFull;
varying float vFar;
void main() { if (vFar < -0.001) discard; gl_FragColor = vec4(uFull); }`;
const stampInk = (full: number): ShaderMaterial => new ShaderMaterial({ uniforms: { uFull: { value: full } }, vertexShader: STAMP_VERTEX, fragmentShader: STAMP_FRAGMENT, blending: NoBlending, depthTest: false, depthWrite: false, side: DoubleSide });

/** A silhouette in the atlas. Pieces that share a cut share the silhouette. */
interface Tile { slot: number; users: number; geometry: BufferGeometry; box: [number, number, number, number]; stale: boolean }
/** `strength` 0 to 1 is how dark the shadow is where it is darkest. */
export interface HaloPiece { object: Object3D; bend: IUniform<Vector4>; half: number; strength: number; lean(): BufferGeometry }

/**
 * The soft dark edge under everything that was cut out and stuck on: one draw call for all pieces, from a small atlas of silhouettes that is
 * only drawn again where a cut has changed.
 */
export class Halo {
  readonly #target = new WebGLRenderTarget(SIDE * DOTS, SIDE * DOTS, { format: RedFormat, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace });
  readonly atlas: IUniform<Texture> = { value: this.#target.texture };
  readonly #tiles = new Map<BufferGeometry, Tile>();
  readonly #free = Array.from({ length: ROOM }, (_, i) => ROOM - 1 - i);
  readonly #pieces = new Map<HaloPiece, Tile | null>();
  readonly #mesh: InstancedMesh<PlaneGeometry, ShaderMaterial>;
  readonly #box = new InstancedBufferAttribute(new Float32Array(ROOM * 2 * 4), 4);
  readonly #place = new InstancedBufferAttribute(new Float32Array(ROOM * 2 * 4), 4);
  readonly #curl = new InstancedBufferAttribute(new Float32Array(ROOM * 2 * 4), 4);
  readonly #table = new Scene();
  readonly #eye = new OrthographicCamera(0, SIDE, SIDE, 0, -1, 1);
  readonly #white = stampInk(1);
  readonly #empty = stampInk(0);
  readonly #wipe = new BufferGeometry();
  readonly #stamps: Mesh[] = [];

  constructor(readonly renderer: WebGLRenderer, readonly scene: Object3D, toLight: IUniform) {
    const plane = new PlaneGeometry(1, 1, 6, 6).translate(0.5, 0.5, 0);
    for (const attribute of [this.#box, this.#place, this.#curl]) attribute.setUsage(DynamicDrawUsage);
    plane.setAttribute("box", this.#box);
    plane.setAttribute("place", this.#place);
    plane.setAttribute("curl", this.#curl);
    const material = new ShaderMaterial({ uniforms: { uAtlas: this.atlas, pkToLight: toLight }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false });
    this.#mesh = new InstancedMesh(plane, material, ROOM * 2);
    this.#mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.#mesh.frustumCulled = false;
    this.#mesh.renderOrder = ORDER.halo;
    this.#mesh.count = 0;
    scene.add(this.#mesh);
    this.#wipe.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
    this.#table.matrixWorldAutoUpdate = false;
  }

  add(piece: HaloPiece): void { this.#pieces.set(piece, this.#take(piece.lean())); }

  /** Where the shadow of a piece lies, eight numbers: its box on the sheet, its corner in the atlas, distance behind the sheet, strength. */
  spot(piece: HaloPiece, into: Float32Array, at: number): void {
    const tile = this.#pieces.get(piece);
    if (!tile) { into.fill(0, at, at + 8); return; }
    into.set(tile.box, at);
    into[at + 4] = (tile.slot % SIDE) / SIDE;
    into[at + 5] = Math.floor(tile.slot / SIDE) / SIDE;
    into[at + 6] = piece.half + BEHIND;
    into[at + 7] = piece.strength;
  }

  /** The piece was cut again. */
  recut(piece: HaloPiece): void {
    const old = this.#pieces.get(piece);
    const geometry = piece.lean();
    if (old && old.geometry === geometry) { old.stale = true; return; }
    if (old) this.#give(old);
    this.#pieces.set(piece, this.#take(geometry));
  }

  remove(piece: HaloPiece): void {
    const tile = this.#pieces.get(piece);
    if (tile) this.#give(tile);
    this.#pieces.delete(piece);
  }

  #take(geometry: BufferGeometry): Tile | null {
    const kept = this.#tiles.get(geometry);
    if (kept) { kept.users++; return kept; }
    const slot = this.#free.pop();
    if (slot === undefined) return null;
    const tile: Tile = { slot, users: 1, geometry, box: [0, 0, 1, 1], stale: true };
    this.#tiles.set(geometry, tile);
    return tile;
  }

  #give(tile: Tile): void {
    if (--tile.users > 0) return;
    this.#tiles.delete(tile.geometry);
    this.#free.push(tile.slot);
  }

  #stamp(index: number): Mesh {
    let mesh = this.#stamps[index];
    if (!mesh) { mesh = new Mesh(); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; this.#stamps[index] = mesh; }
    this.#table.add(mesh);
    return mesh;
  }

  /** Draw the silhouettes that changed, all in one go. */
  #print(): void {
    let used = 0;
    for (const tile of this.#tiles.values()) {
      if (!tile.stale) continue;
      tile.stale = false;
      const bounds = tile.geometry.boundingBox;
      if (!bounds) continue;
      const [column, row] = [tile.slot % SIDE, Math.floor(tile.slot / SIDE)];
      const airy = (length: number): number => length + 2 * Math.max(AIR, length * AIR_SHARE);
      const [wide, high] = [airy(bounds.max.x - bounds.min.x), airy(bounds.max.y - bounds.min.y)];
      const [left, low] = [(bounds.min.x + bounds.max.x - wide) / 2, (bounds.min.y + bounds.max.y - high) / 2];
      tile.box = [left, low, wide, high];
      const wipe = this.#stamp(used++);
      [wipe.geometry, wipe.material, wipe.renderOrder] = [this.#wipe, this.#empty, 0];
      wipe.matrixWorld.makeTranslation(column, row, 0);
      const shape = this.#stamp(used++);
      [shape.geometry, shape.material, shape.renderOrder] = [tile.geometry, this.#white, 1];
      shape.matrixWorld.makeScale(1 / wide, 1 / high, 0).setPosition(column - left / wide, row - low / high, 0);
    }
    if (!used) return;
    const { renderer } = this;
    const [before, clearing] = [renderer.getRenderTarget(), renderer.autoClear];
    renderer.autoClear = false;
    renderer.setRenderTarget(this.#target);
    renderer.render(this.#table, this.#eye);
    renderer.setRenderTarget(before);
    renderer.autoClear = clearing;
    this.#table.clear();
  }

  update(): void {
    this.#print();
    let count = 0;
    for (const [piece, tile] of this.#pieces) {
      if (!tile || count >= ROOM * 2 || !isShown(piece.object, this.scene)) continue;
      this.#mesh.setMatrixAt(count, piece.object.matrixWorld);
      this.spot(piece, spot, 0);
      this.#box.set(spot.subarray(0, 4), count * 4);
      this.#place.set(spot.subarray(4), count * 4);
      const { x, y, z, w } = piece.bend.value;
      this.#curl.setXYZW(count, x, y, z, w);
      count++;
    }
    this.#mesh.count = count;
    this.#mesh.visible = count > 0;
    for (const attribute of [this.#mesh.instanceMatrix, this.#box, this.#place, this.#curl]) { attribute.clearUpdateRanges(); attribute.addUpdateRange(0, count * attribute.itemSize); attribute.needsUpdate = true; }
  }

  restore(): void { for (const tile of this.#tiles.values()) tile.stale = true; }

  dispose(): void {
    this.#mesh.removeFromParent();
    this.#mesh.geometry.dispose();
    this.#mesh.material.dispose();
    this.#mesh.dispose();
    this.#target.dispose();
    this.#white.dispose();
    this.#empty.dispose();
    this.#wipe.dispose();
    this.#pieces.clear();
    this.#tiles.clear();
  }
}
