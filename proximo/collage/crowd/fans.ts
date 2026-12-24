import { DataTexture, DoubleSide, Float32BufferAttribute, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NearestFilter, RGBAFormat, ShaderMaterial, type IUniform } from "three";
import { FITTING, FITTINGS, POSES, VIEW, type Shown } from "./acts";
import { FOLK_WIDE, type Folk } from "./folk";
import { PARTS, VERTEX, fragmentOf } from "./print/ink";
import { TABLE, type Sheet } from "./print/sheet";
import type { Seats } from "./seats";

/** Everybody on the stands in one draw call. */
export interface Fans {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  seat(seats: Seats, folk: Folk, guests: GuestPlaces): void;
  /** What one person shows from now on. Nothing is sent to the graphics card before `print`. */
  show(person: number, shown: Shown): void;
  /** The same for one picture of a guest, all twelve numbers of the act table as they are. */
  lay(slot: number, card: Float32Array): void;
  print(): void;
  dispose(): void;
}

/** Pictures that belong to guests, printed after everybody else because guests stand in front. */
export interface GuestPlaces {
  readonly count: number;
  /** As in the folk table. */
  readonly table: Float32Array;
  /** Pictures with the same number share one piece of paper. */
  readonly paper: Uint8Array;
}

/** More people than any round has. */
const MOST = 640;
const ACT_WIDE = 3;

function numbers(wide: number): { texture: DataTexture; data: Float32Array } {
  const data = new Float32Array(MOST * wide * 4);
  const texture = new DataTexture(data, wide, MOST, RGBAFormat, FloatType);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return { texture, data };
}

/** Row by row from the back: paper edges of the whole row, its black paper, then its people. */
function printingOrder(count: number, sheetOf: Uint8Array, first: number, into: Float32Array, start: number): number {
  let at = start * 2;
  for (let from = 0; from < count;) {
    let to = from + 1;
    while (to < count && sheetOf[to] === sheetOf[from]) to++;
    for (const parts of [[0, 1], [2, 3], [4, 5]] as const) for (let i = from; i < to; i++) for (const part of parts) { into[at++] = first + i; into[at++] = part; }
    from = to;
  }
  return at / 2;
}

export function createFans(sheet: Sheet, uniforms: Record<string, IUniform>, glsl: string): Fans {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const seat = new InstancedBufferAttribute(new Float32Array(MOST * PARTS * 2), 2);
  geometry.setAttribute("seat", seat);
  geometry.instanceCount = 0;
  const [folk, act] = [numbers(FOLK_WIDE), numbers(ACT_WIDE)];
  const material = new ShaderMaterial({
    uniforms: { ...uniforms, uSheet: { value: sheet.grey }, uCells: { value: sheet.cells }, uFolk: { value: folk.texture }, uAct: { value: act.texture } },
    vertexShader: VERTEX, fragmentShader: fragmentOf(glsl), transparent: true, depthWrite: false, side: DoubleSide,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "crowd";
  mesh.frustumCulled = false;
  let people: Folk | null = null;
  return {
    mesh,
    seat(seats, folkNow, guests) {
      if (folkNow.count + guests.count > MOST) throw new Error(`the stands hold ${MOST} people, not ${folkNow.count + guests.count}`);
      people = folkNow;
      folk.data.set(folkNow.table);
      folk.data.set(guests.table, folkNow.count * FOLK_WIDE * 4);
      folk.texture.needsUpdate = true;
      const order = seat.array as Float32Array;
      geometry.instanceCount = printingOrder(guests.count, guests.paper, folkNow.count, order, printingOrder(folkNow.count, seats.row, 0, order, 0));
      seat.needsUpdate = true;
    },
    show(person, shown) {
      const fitting = ((people?.body[person] ?? 0) * POSES.length + shown.pose) * FITTING;
      const view = shown.view === VIEW.own ? (FITTINGS[fitting + 4] ?? 0) : shown.view;
      const at = person * ACT_WIDE * 4;
      act.data[at] = FITTINGS[fitting] ?? 0;
      act.data[at + 1] = TABLE.heads[people?.head[person] ?? 0]?.views[view] ?? 0;
      act.data[at + 2] = FITTINGS[fitting + 3] ?? 0;
      act.data[at + 3] = shown.hop;
      act.data[at + 4] = shown.tilt;
      act.data[at + 5] = shown.glow;
      act.data[at + 6] = shown.flash;
      act.data[at + 7] = shown.nod;
      act.data[at + 8] = FITTINGS[fitting + 1] ?? 0;
      act.data[at + 9] = FITTINGS[fitting + 2] ?? 0;
      act.data[at + 10] = shown.along;
    },
    lay(slot, card) { act.data.set(card, ((people?.count ?? 0) + slot) * ACT_WIDE * 4); },
    print() { act.texture.needsUpdate = true; },
    dispose() {
      geometry.dispose();
      material.dispose();
      folk.texture.dispose();
      act.texture.dispose();
    },
  };
}
