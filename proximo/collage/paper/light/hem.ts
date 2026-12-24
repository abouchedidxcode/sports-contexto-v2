import { BufferAttribute, DataTexture, DoubleSide, DynamicDrawUsage, FloatType, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Mesh, NearestFilter, RGBAFormat, ShaderMaterial, Vector2 } from "three";
import type { IUniform, Object3D, Vector3, Vector4, WebGLRenderer } from "three";
import { LINE } from "../cut/cutter";
import type { SharedInk } from "../press/material";
import type { Halo, HaloPiece } from "./halo";
import { HEM_FRAGMENT, HEM_VERTEX } from "./hemline";
import { isShown, ORDER } from "./order";

/** Colours of a piece, shared with its print. `press.w` is 1 for black paper, `more.z` how much higher a caster must be. */
export interface EdgeInk { readonly paper: Vector3; readonly back: Vector3; readonly press: Vector4; readonly more: Vector4; readonly loud: IUniform<number> }
export interface HemPiece {
  object: Object3D;
  bend: IUniform<Vector4>;
  ink: EdgeInk;
  half: number;
  /** 1 is solid paper, less is tape. */
  solid: number;
  /** Its own soft shadow, if it has one. */
  soft: HaloPiece | null;
  /** The outer line of the cut as it is now. */
  cut(): { readonly line: Float32Array; readonly lines: number };
}

/** Pixels of a row in the table: three for the place in the world, bend, make, front, back, two for its shadow in the atlas. */
const COLUMNS = 9;
const ROW = COLUMNS * 4;
/** Numbers for one bit of line: the line itself and the row of the piece it belongs to. */
const STRIDE = LINE + 1;
const NOBODY = -1;

interface Span { row: number; start: number; room: number }

/**
 * The soft line around everything that was cut out, one pixel wide. Phones draw without multisampling to save memory, and there a hard cut
 * edge is a staircase that crawls whenever something moves. One draw call for all pieces.
 */
export class Hem {
  readonly #pieces = new Map<HemPiece, Span>();
  readonly #free: number[] = [];
  readonly #pixel = new Vector2();
  readonly #uTable: IUniform<DataTexture>;
  readonly #mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  #rows: Float32Array;
  #lines: InstancedInterleavedBuffer;
  /** Bits of line in use, with the holes that pieces left behind. */
  #end = 0;
  #holes = 0;

  constructor(readonly stage: Object3D, shared: SharedInk, readonly halo: Halo, rows = 64, lines = 2048) {
    this.#rows = new Float32Array(rows * ROW);
    for (let row = rows - 1; row >= 0; row--) this.#free.push(row);
    this.#uTable = { value: this.#table() };
    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const material = new ShaderMaterial({ uniforms: { ...shared, uTable: this.#uTable, uPixel: { value: this.#pixel }, uAtlas: halo.atlas }, vertexShader: HEM_VERTEX, fragmentShader: HEM_FRAGMENT, transparent: true, premultipliedAlpha: true, side: DoubleSide });
    this.#mesh = new Mesh(geometry, material);
    this.#lines = this.#buffer(lines);
    this.#mesh.name = "paper-hem";
    this.#mesh.frustumCulled = false;
    this.#mesh.renderOrder = ORDER.hem;
    const size = new Vector2();
    this.#mesh.onBeforeRender = (renderer: WebGLRenderer) => {
      const target = renderer.getRenderTarget();
      if (target) size.set(target.width, target.height); else renderer.getDrawingBufferSize(size);
      this.#pixel.set(2 / Math.max(size.x, 1), 2 / Math.max(size.y, 1));
    };
    stage.add(this.#mesh);
  }

  /** For tests: how many bits of line are drawn, and how many of them belong to nobody. */
  get load(): { drawn: number; holes: number; pieces: number } { return { drawn: this.#end, holes: this.#holes, pieces: this.#pieces.size }; }

  add(piece: HemPiece): void {
    const row = this.#free.pop() ?? this.#moreRows();
    const span: Span = { row, start: 0, room: 0 };
    this.#pieces.set(piece, span);
    this.#lay(piece, span, piece.cut().lines);
  }

  /** The piece was cut again. */
  recut(piece: HemPiece): void {
    const span = this.#pieces.get(piece);
    if (!span) return;
    const { lines } = piece.cut();
    if (lines <= span.room) { this.#write(piece, span); return; }
    this.#clear(span);
    this.#lay(piece, span, Math.ceil(lines * 1.3));
  }

  remove(piece: HemPiece): void {
    const span = this.#pieces.get(piece);
    if (!span) return;
    this.#clear(span);
    this.#free.push(span.row);
    this.#pieces.delete(piece);
  }

  #table(): DataTexture {
    const texture = new DataTexture(this.#rows as Float32Array<ArrayBuffer>, COLUMNS, this.#rows.length / ROW, RGBAFormat, FloatType);
    texture.minFilter = NearestFilter;
    texture.magFilter = NearestFilter;
    return texture;
  }

  #moreRows(): number {
    const had = this.#rows.length / ROW;
    const rows = new Float32Array(this.#rows.length * 2);
    rows.set(this.#rows);
    this.#rows = rows;
    this.#uTable.value.dispose();
    this.#uTable.value = this.#table();
    for (let row = had * 2 - 1; row > had; row--) this.#free.push(row);
    return had;
  }

  #buffer(lines: number): InstancedInterleavedBuffer {
    const { geometry } = this.#mesh;
    geometry.dispose();
    const buffer = new InstancedInterleavedBuffer(new Float32Array(lines * STRIDE).fill(NOBODY), STRIDE, 1);
    buffer.setUsage(DynamicDrawUsage);
    geometry.setAttribute("ends", new InterleavedBufferAttribute(buffer, 4, 0));
    geometry.setAttribute("ways", new InterleavedBufferAttribute(buffer, 4, 4));
    geometry.setAttribute("who", new InterleavedBufferAttribute(buffer, 1, LINE));
    return buffer;
  }

  /** Find room for a piece. When there is none left everybody moves up, into a longer list if that is not enough. */
  #lay(piece: HemPiece, span: Span, room: number): void {
    const most = this.#lines.count;
    if (this.#end + room > most) {
      let need = room;
      for (const other of this.#pieces.values()) if (other !== span) need += other.room;
      this.#lines = this.#buffer(need * 1.25 > most ? Math.ceil(need * 1.6) : most);
      this.#end = 0;
      this.#holes = 0;
      for (const [other, place] of this.#pieces) if (other !== piece) { place.start = this.#end; this.#end += place.room; this.#write(other, place); }
    }
    span.start = this.#end;
    span.room = room;
    this.#end += room;
    this.#write(piece, span);
  }

  #write(piece: HemPiece, span: Span): void {
    const { line, lines } = piece.cut();
    const into = this.#lines.array as Float32Array;
    for (let i = 0; i < span.room; i++) {
      const at = (span.start + i) * STRIDE;
      if (i < lines) for (let k = 0; k < LINE; k++) into[at + k] = line[i * LINE + k] as number;
      into[at + LINE] = i < lines ? span.row : NOBODY;
    }
    this.#send(span);
  }

  #clear(span: Span): void {
    const into = this.#lines.array as Float32Array;
    for (let i = 0; i < span.room; i++) into[(span.start + i) * STRIDE + LINE] = NOBODY;
    this.#holes += span.room;
    this.#send(span);
    span.room = 0;
  }

  #send(span: Span): void {
    this.#lines.addUpdateRange(span.start * STRIDE, span.room * STRIDE);
    this.#lines.needsUpdate = true;
  }

  update(): void {
    const rows = this.#rows;
    let shown = 0;
    for (const [piece, span] of this.#pieces) {
      const at = span.row * ROW;
      const solid = isShown(piece.object, this.stage) ? piece.solid : 0;
      rows[at + 17] = solid;
      if (!solid) continue;
      shown++;
      const place = piece.object.matrixWorld.elements;
      for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) rows[at + i * 4 + k] = place[k * 4 + i] as number;
      const { paper, back, press, more, loud } = piece.ink;
      piece.bend.value.toArray(rows, at + 12);
      rows[at + 16] = piece.half;
      rows[at + 18] = loud.value;
      rows[at + 19] = press.w;
      paper.toArray(rows, at + 20);
      rows[at + 23] = more.z;
      back.toArray(rows, at + 24);
      if (piece.soft) this.halo.spot(piece.soft, rows, at + 28); else rows.fill(0, at + 28, at + 36);
    }
    this.#mesh.geometry.instanceCount = this.#end;
    this.#mesh.visible = shown > 0;
    this.#uTable.value.needsUpdate = true;
  }

  dispose(): void {
    this.#mesh.removeFromParent();
    this.#mesh.geometry.dispose();
    this.#mesh.material.dispose();
    this.#uTable.value.dispose();
    this.#pieces.clear();
  }
}
