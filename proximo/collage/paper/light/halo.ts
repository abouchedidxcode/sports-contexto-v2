import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, NoColorSpace, OrthographicCamera, PlaneGeometry, RedFormat, Scene, ShaderMaterial, WebGLRenderTarget } from "three";
import type { IUniform, Object3D, Vector4, WebGLRenderer } from "three";
import { BEND_BY } from "../press/bend";

/** Tiles on one side of the atlas and dots on one side of a tile. */
const SIDE = 8;
const DOTS = 128;
const ROOM = SIDE * SIDE;
/** Air around a silhouette inside its tile, in world units and as a share of the silhouette, so soft edges never run into the next one. */
const AIR = 0.075;
const AIR_SHARE = 0.03;
/** How soft the edge is and how far it falls away from the light, in world units, behind a thick card. Thin paper lies closer: half of it. */
const SOFT = 0.03;
const FALL = 0.042;

const VERTEX = /* glsl */ `
attribute vec4 box;   // left, bottom, width, height of the tile on the sheet, in world units
attribute vec4 place; // corner of the tile in the atlas, distance behind the sheet, strength
attribute vec4 curl;
uniform vec3 pkToLight;
varying vec2 vUv;
varying vec3 vSoft; // step to either side on the atlas, and how blurred
varying float vStrength;
${BEND_BY}
void main() {
  mat4 world = modelMatrix * instanceMatrix;
  vec3 light = normalize(pkToLight * mat3(world));
  vec3 p = vec3(box.xy + position.xy * box.zw, 0.0);
  float thick = mix(0.5, 1.0, smoothstep(0.012, 0.028, place.z));
  p.xy -= clamp(light.xy / max(light.z, 0.3), vec2(-2.2), vec2(2.2)) * ${FALL} * thick;
  p.z = -place.z;
  vec3 n = vec3(0.0, 0.0, 1.0);
  p = bendBy(curl, p, n);
  vUv = place.xy + position.xy / float(${SIDE});
  vec2 soft = ${SOFT} * mix(0.75, 1.0, thick) / box.zw * float(${DOTS});
  vSoft = vec3(max(soft, vec2(1.0)) * 0.8 / float(${SIDE * DOTS}), max(log2(min(soft.x, soft.y)), 0.0));
  vStrength = place.w;
  gl_Position = projectionMatrix * viewMatrix * world * vec4(p, 1.0);
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uAtlas;
varying vec2 vUv;
varying vec3 vSoft;
varying float vStrength;
float at(float x, float y) { return textureLod(uAtlas, vUv + vec2(x, y) * vSoft.xy, vSoft.z).r; }
void main() {
  float dark = 0.25 * (at(1.0, 0.4) + at(-0.4, 1.0) + at(-1.0, -0.4) + at(0.4, -1.0));
  gl_FragColor = vec4(0.045, 0.028, 0.022, smoothstep(0.03, 1.0, dark) * vStrength);
}`;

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
    const material = new ShaderMaterial({ uniforms: { uAtlas: { value: this.#target.texture }, pkToLight: toLight }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false });
    this.#mesh = new InstancedMesh(plane, material, ROOM * 2);
    this.#mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.#mesh.frustumCulled = false;
    this.#mesh.renderOrder = -1;
    this.#mesh.count = 0;
    scene.add(this.#mesh);
    this.#wipe.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
    this.#table.matrixWorldAutoUpdate = false;
  }

  add(piece: HaloPiece): void { this.#pieces.set(piece, this.#take(piece.lean())); }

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

  #shown(object: Object3D): boolean {
    for (let node: Object3D | null = object; node; node = node.parent) { if (!node.visible) return false; if (node === this.scene) return true; }
    return false;
  }

  update(): void {
    this.#print();
    let count = 0;
    for (const [piece, tile] of this.#pieces) {
      if (!tile || count >= ROOM * 2 || !this.#shown(piece.object)) continue;
      this.#mesh.setMatrixAt(count, piece.object.matrixWorld);
      this.#box.setXYZW(count, ...tile.box);
      this.#place.setXYZW(count, (tile.slot % SIDE) / SIDE, Math.floor(tile.slot / SIDE) / SIDE, piece.half + 0.006, piece.strength);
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
