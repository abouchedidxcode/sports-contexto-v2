import { DataTexture, DoubleSide, Float32BufferAttribute, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NearestFilter, RGBAFormat, ShaderMaterial, type IUniform } from "three";
import { FITTING, FITTINGS, POSES, VIEW, type Shown } from "./acts";
import { FOLK_WIDE, type Folk } from "./folk";
import { PARTS, VERTEX, fragmentOf } from "./print/ink";
import { TABLE, type Sheet } from "./print/sheet";
import type { Seats } from "./seats";

/** Everybody on the stands in one draw call. */
export interface Fans {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  seat(seats: Seats, folk: Folk): void;
  /** What one person shows from now on. Nothing is sent to the graphics card before `print`. */
  show(person: number, shown: Shown): void;
  print(): void;
  dispose(): void;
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
function printingOrder(seats: Seats, into: Float32Array): number {
  let at = 0;
  for (let from = 0; from < seats.count;) {
    let to = from + 1;
    while (to < seats.count && seats.row[to] === seats.row[from]) to++;
    for (const parts of [[0, 1], [2, 3]] as const) for (let i = from; i < to; i++) for (const part of parts) { into[at++] = i; into[at++] = part; }
    for (let i = from; i < to; i++) for (const part of [4, 5]) { into[at++] = i; into[at++] = part; }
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
    seat(seats, folkNow) {
      if (folkNow.count > MOST) throw new Error(`the stands hold ${MOST} people, not ${folkNow.count}`);
      people = folkNow;
      folk.data.set(folkNow.table);
      folk.texture.needsUpdate = true;
      geometry.instanceCount = printingOrder(seats, seat.array as Float32Array);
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
    print() { act.texture.needsUpdate = true; },
    dispose() {
      geometry.dispose();
      material.dispose();
      folk.texture.dispose();
      act.texture.dispose();
    },
  };
}
