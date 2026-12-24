import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Matrix4, Sphere, Vector3, type Object3D } from "three";
import type { Piece, StageContext } from "../../contract";
import { TUNING } from "../tuning";
import { BUST, BUST_TALL, BUST_WIDE, type Patch } from "./busts";
import type { Cell, StickerSheet } from "./sheet";

/** One guess lying on the floor. */
export interface Laid {
  readonly id: string;
  readonly cell: Cell;
  readonly patches: readonly Patch[];
  x: number;
  y: number;
  z: number;
  size: number;
  /** Radians on the floor. */
  turn: number;
  /** Peeled up at its far edge, 0 flat to 1 upright. */
  peel: number;
  /** Higher ones lie on top. */
  order: number;
}

/** The thin dark line a sticker presses into the floor, down and to the right. */
const SHADOW = { across: 0.035, along: 0.03 } as const;
const LAYER = 0.0022;
/** The frame of a lifting page at a point of the old floor. */
export type Carry = (x: number, z: number, into: Matrix4) => Matrix4;

const corner = new Vector3();
const page = new Matrix4();

/** Every sticker on the floor in one mesh. */
export class Carpet {
  readonly #piece: Piece;
  readonly #geometry = new BufferGeometry();
  readonly #laid = new Map<string, Laid>();
  #room = 0;
  #stale = false;
  #carry: Carry | null = null;

  constructor(stage: StageContext, sheet: StickerSheet) {
    this.#grow(600);
    this.#geometry.boundingSphere = new Sphere(new Vector3(0, 0, 6), 20);
    /* Where a cell is empty the mesh shows its own paper, so black paper makes the shadow and the pressed edge for free. */
    this.#piece = stage.paper.cover(this.#geometry, {
      width: BUST_WIDE * 8, height: BUST_TALL * 6, dots: 0.036, crease: 0.2, castShadow: false, print: { photo: sheet.texture, paper: "#17120f", lift: 0.35 },
    });
    this.#piece.object.visible = false;
  }

  get object(): Object3D { return this.#piece.object; }
  get size(): number { return this.#laid.size; }
  get(id: string): Laid | undefined { return this.#laid.get(id); }
  all(): IterableIterator<Laid> { return this.#laid.values(); }
  lay(sticker: Laid): void { this.#laid.set(sticker.id, sticker); this.#stale = true; }
  lift(id: string): Laid | undefined { const sticker = this.#laid.get(id); if (this.#laid.delete(id)) this.#stale = true; return sticker; }
  touch(): void { this.#stale = true; }
  /** The page under the stickers is being turned. */
  ride(carry: Carry | null): void { this.#carry = carry; this.#stale = true; }
  clear(): Laid[] { const all = [...this.#laid.values()]; this.#laid.clear(); this.#stale = true; return all; }

  /** Writes the mesh again if anything has moved. Forty stickers are a few thousand corners. */
  update(): void {
    if (!this.#stale) return;
    this.#stale = false;
    const line = [...this.#laid.values()].sort((first, second) => first.order - second.order);
    const count = line.reduce((sum, { patches }) => sum + patches.reduce((all, { triangles }) => all + triangles.length * 6, 0), 0);
    this.#piece.object.visible = count > 0;
    if (count > this.#room) this.#grow(Math.ceil(count * 1.3));
    const position = this.#geometry.getAttribute("position") as BufferAttribute;
    const uv = this.#geometry.getAttribute("uv") as BufferAttribute;
    let at = 0;
    line.forEach((sticker, layer) => {
      const base = sticker.y + 0.012 + layer * LAYER;
      this.#carry?.(sticker.x, sticker.z, page);
      for (const shade of [true, false]) for (const patch of sticker.patches) for (const triangle of patch.triangles) for (const corner of triangle) {
        const [x, y] = patch.corners[corner] as readonly [number, number];
        this.#place(sticker, x, y, shade, base, position, at);
        const { cell } = sticker;
        if (shade) uv.setXY(at, cell.u + cell.wide * 0.004, cell.v + cell.tall * 0.996);
        else uv.setXY(at, cell.u + ((x + BUST.half) / BUST_WIDE) * cell.wide, cell.v + ((y + BUST.below) / BUST_TALL) * cell.tall);
        at += 1;
      }
    });
    for (const attribute of [position, uv]) { attribute.clearUpdateRanges(); attribute.addUpdateRange(0, at * attribute.itemSize); attribute.needsUpdate = true; }
    this.#geometry.setDrawRange(0, at);
  }

  /** Lying flat it is stretched away from the camera. Peeled up it swings on its near edge and gets its real shape back. */
  #place(sticker: Laid, x: number, y: number, shade: boolean, base: number, into: BufferAttribute, at: number): void {
    const { size, turn, peel } = sticker;
    const angle = shade ? 0 : peel * 1.15;
    const stretch = 1 + (TUNING.sticker.stretch - 1) * (1 - (shade ? 0 : peel));
    const long = (y + BUST.below) * size * stretch;
    const across = x * size + (shade ? SHADOW.across + peel * 0.12 : 0);
    const along = (BUST_TALL / 2) * size * TUNING.sticker.stretch - long * Math.cos(angle) + (shade ? SHADOW.along : 0);
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    corner.set(across * cos + along * sin, base + long * Math.sin(angle) - (shade ? LAYER * 0.5 : 0), along * cos - across * sin);
    if (this.#carry) corner.applyMatrix4(page); else corner.set(corner.x + sticker.x, corner.y, corner.z + sticker.z);
    into.setXYZ(at, corner.x, corner.y, corner.z);
  }

  #grow(room: number): void {
    this.#room = room;
    this.#geometry.dispose();
    for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]] as const) {
      const attribute = new BufferAttribute(new Float32Array(room * size), size);
      attribute.setUsage(DynamicDrawUsage);
      if (name === "normal") for (let i = 0; i < room; i++) attribute.setXYZ(i, 0, 1, 0);
      this.#geometry.setAttribute(name, attribute);
    }
  }

  dispose(): void { this.#piece.dispose(); this.#geometry.dispose(); }
}
