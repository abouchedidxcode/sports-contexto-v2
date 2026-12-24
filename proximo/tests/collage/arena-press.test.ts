import { describe, expect, it, vi } from "vitest";
import type { BufferGeometry, Mesh, ShaderMaterial } from "three";
import type { StageClock, StageContext } from "@/collage/contract/engine";
import { paletteFor } from "@/collage/contract/palettes";
import { towardCourt } from "@/collage/crowd/seats";
import { createArena, type Arena } from "@/collage/world/arena";
import { drawSpread } from "@/collage/world/arena/spread";
import { Leaf } from "@/collage/world/book/leaf";
import { PAGE_LENGTH, WING_X } from "@/collage/world/layout";
import type { Shade } from "@/collage/world/print/shade";
import { HIDDEN, seatsFor } from "@/collage/world/stands";

const rounds = [1, 2, 3, 4, 5, 6, 7];
const shade: Shade = { uniforms: {}, glsl: "", restore: () => undefined, dispose: () => undefined };
const clock = { step: 5 / 12 } as StageClock;
const stage = (warm: StageContext["warm"]): StageContext => ({
  warm, calm: false, quality: "high", rig: { frame: { width: 390, height: 844 } },
} as unknown as StageContext);

function cut(round: number, low = false): BufferGeometry[] {
  const press = drawSpread(paletteFor(round), round, low);
  for (let step = 0; step < 64; step++) {
    const next = press.next();
    if (next.done) return next.value;
  }
  throw new Error("Too many frames to prepare the stands");
}

function print(arena: Arena): void {
  for (let i = 0; i < 64 && !arena.root.children.length; i++) arena.update(clock);
  expect(arena.root.children).toHaveLength(5);
}

function mesh(arena: Arena, name: string): Mesh<BufferGeometry, ShaderMaterial> {
  return arena.root.getObjectByName("arena-" + name) as Mesh<BufferGeometry, ShaderMaterial>;
}

describe("the seven arenas", () => {
  it.each(rounds)("fits the geometry budget and repeats every cut for round %i", (round) => {
    const high = cut(round);
    const low = cut(round, true);
    expect(high.map(g => g.name)).toEqual(["wall", "back", "middle", "front", "sides"]);
    expect(low.map(g => g.name)).toEqual(["wall", "back", "middle", "front"]);
    let triangles = 0;
    for (const sheet of high) {
      const points = sheet.getAttribute("position");
      const index = sheet.getIndex()!;
      expect(points.count).toBeGreaterThan(0);
      sheet.computeBoundingBox();
      sheet.computeBoundingSphere();
      expect(Number.isFinite(sheet.boundingSphere!.radius)).toBe(true);
      expect(sheet.boundingBox!.min.y).toBeGreaterThanOrEqual(0);
      if (sheet.name === "wall") {
        expect(sheet.boundingBox!.max.y).toBeCloseTo(PAGE_LENGTH);
        expect(sheet.boundingBox!.min.x).toBe(-WING_X);
        expect(sheet.boundingBox!.max.x).toBe(WING_X);
      }
      expect(points.array.every(Number.isFinite)).toBe(true);
      expect(index.array.every(i => i < points.count)).toBe(true);
      expect(index.count % 3).toBe(0);
      triangles += index.count / 3;
      if (sheet.name === "sides") continue;
      const second = low.find(part => part.name === sheet.name)!;
      const copy = second.getAttribute("position").array;
      expect(copy.length).toBe(points.array.length);
      expect(points.array.every((n, i) => copy[i] === n)).toBe(true);
      expect(index.array.every((n, i) => second.index!.array[i] === n)).toBe(true);
    }
    expect(triangles).toBeLessThanOrEqual(14_000);
    for (const sheet of [...high, ...low]) sheet.dispose();
  });

  it.each(rounds)("puts each seat behind a lip at the matching height in round %i", (round) => {
    const sheets = cut(round);
    for (const row of seatsFor(round)) {
      const { side, from: [x, y, z], beat } = row;
      const [nx, nz] = towardCourt(row);
      const found = sheets.some(sheet => {
        if ((sheet.name === "sides") !== (side !== "back") || sheet.name === "wall") return false;
        const pos = sheet.getAttribute("position"), fold = sheet.getAttribute("fold");
        for (let i = 0; i < pos.count; i++) {
          if (Math.abs(pos.getX(i) - (x + nx * .12)) < .001 && Math.abs(pos.getZ(i) - (z + nz * .12)) < .001 &&
              Math.abs(pos.getY(i) - (y + HIDDEN)) < .01 && Math.abs(fold.getZ(i) - beat) < .001 &&
              Math.abs(fold.getX(i) - nx) < .001 && Math.abs(fold.getY(i) - nz) < .001) return true;
        }
        return false;
      });
      expect(found).toBe(true);
    }
    for (const sheet of sheets) sheet.dispose();
  });

  it("waits for a surviving reader when the first one leaves during upload", async () => {
    const releases: (() => void)[] = [];
    const warm = vi.fn(() => new Promise<void>(resolve => { releases.push(resolve); }));
    const context = stage(warm);
    const first = createArena(context, shade), next = createArena(context, shade);
    first.dress(paletteFor(2), 2);
    next.dress(paletteFor(2), 2);
    print(first);
    print(next);
    expect(warm).toHaveBeenCalledTimes(1);
    first.dispose();
    next.update(clock);
    expect(warm).toHaveBeenCalledTimes(2);
    releases[0]!();
    await Promise.resolve();
    expect(next.ready).toBe(false);
    releases[1]!();
    await Promise.resolve();
    expect(next.ready).toBe(true);
    next.dispose();
  });

  it("prepares a forced opening only once and keeps the renderer's clipping state", () => {
    const render = vi.fn(), setScissorTest = vi.fn(), setScissor = vi.fn();
    const renderer = {
      render, setScissorTest, setScissor, autoClear: true,
      getScissor: () => [4, 5, 6, 7], getScissorTest: () => false,
    };
    const context = { ...stage(vi.fn()), quality: "low", calm: true, renderer } as unknown as StageContext;
    const arena = createArena(context, shade);
    arena.dress(paletteFor(5), 5);
    arena.hurry();
    expect(arena.ready).toBe(true);
    expect(renderer.autoClear).toBe(true);
    expect(setScissorTest).toHaveBeenLastCalledWith(false);
    expect(setScissor).toHaveBeenLastCalledWith([4, 5, 6, 7]);
    const original = mesh(arena, "front").geometry;
    for (const rise of [1, .5, 0, .85, 1.12, 1]) {
      arena.rise(rise);
      arena.heat(1);
      arena.update(clock);
      expect(mesh(arena, "front").geometry).toBe(original);
    }
    arena.hurry();
    expect(render).toHaveBeenCalledTimes(4);
    expect(context.warm).not.toHaveBeenCalled();
    expect(mesh(arena, "wall").material.uniforms.uTime!.value).toBe(0);
    expect(mesh(arena, "front").material.uniforms.uHeat!.value).toBe(0);
    arena.dispose();
  });

  it("prints curved wall strokes in order behind the raised cards", () => {
    const arena = createArena(stage(async (): Promise<void> => undefined), shade);
    arena.dress(paletteFor(4), 4);
    print(arena);
    const wall = mesh(arena, "wall");
    expect(wall.material.depthTest).toBe(true);
    expect(wall.material.depthWrite).toBe(false);
    for (const layer of ["back", "middle", "front", "sides"]) {
      const card = mesh(arena, layer);
      expect(card.material.depthWrite).toBe(true);
      expect(card.renderOrder).toBeLessThan(wall.renderOrder);
    }
    arena.dispose();
  });

  it("shares the print while letting each spread fold and move on its own", async () => {
    let settle = (): void => undefined;
    const warm = vi.fn(() => new Promise<void>(resolve => { settle = resolve; }));
    const context = stage(warm);
    const first = createArena(context, shade), next = createArena(context, shade);
    const floor = new Leaf(), wall = new Leaf().upright();
    first.bind(floor, wall);
    first.dress(paletteFor(4), 4);
    expect(first.ready).toBe(false);
    print(first);
    expect(first.ready).toBe(false);
    settle();
    await Promise.resolve();
    expect(first.ready).toBe(true);
    next.dress(paletteFor(4), 4);
    next.update(clock);
    expect(next.ready).toBe(true);
    expect(warm).toHaveBeenCalledTimes(1);
    const front = mesh(first, "front");
    expect(mesh(next, "front").geometry).toBe(front.geometry);
    const freed = vi.fn();
    front.geometry.addEventListener("dispose", freed);
    first.rise(.3);
    first.heat(.7);
    const uniforms = front.material.uniforms;
    expect(uniforms.uCurlFloor).toBe(floor.uniforms.uCurl);
    expect(mesh(first, "wall").material.uniforms.uCurlWall).toBe(wall.uniforms.uCurl);
    expect(uniforms.uRise!.value).toBe(.3);
    expect(uniforms.uTime!.value).toBe(clock.step);
    expect(uniforms.uHeat!.value).toBe(.7);
    expect(uniforms.uPortrait!.value).toBe(1);
    expect(mesh(next, "front").material.uniforms.uRise!.value).toBe(1);
    first.dispose();
    expect(freed).not.toHaveBeenCalled();
    next.dispose();
    expect(freed).toHaveBeenCalledTimes(1);
  });
});
