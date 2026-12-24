import { Group, Mesh, Vector4, type BufferGeometry, type Object3D } from "three";
import type { Palette, StageClock, StageContext } from "../../contract";
import { follow, Leaf } from "../book/leaf";
import type { Shade } from "../print/shade";
import { arenaInk } from "./print";
import { drawSpread } from "./spread";

export interface Arena {
  readonly root: Object3D;
  dress(palette: Palette, round: number): void;
  readonly ready: boolean;
  hurry(): void;
  bind(floor: Leaf, wall: Leaf): void;
  rise(share: number): void;
  heat(level: number): void;
  update(clock: StageClock): void;
  dispose(): void;
}

interface Edition {
  readers: number;
  steps: ReturnType<typeof drawSpread>;
  sheets?: BufferGeometry[];
  printed: boolean;
  warming?: { root: Group };
}
const shelves = new WeakMap<StageContext, Map<string, Edition>>();

/** Only on a forced opening. The regular path gives this job to the engine. */
function printNow(stage: StageContext, root: Group): void {
  const { renderer } = stage;
  const scissor = renderer.getScissor(new Vector4());
  const clipped = renderer.getScissorTest(), clear = renderer.autoClear;
  try {
    renderer.autoClear = false;
    renderer.setScissorTest(true);
    renderer.setScissor(0,0,1,1);
    for (const sheet of root.children) renderer.render(sheet, stage.rig.camera);
  } finally {
    renderer.setScissor(scissor);
    renderer.setScissorTest(clipped);
    renderer.autoClear = clear;
  }
}

export function createArena(stage: StageContext, shade: Shade): Arena {
  const root = new Group();
  root.name = "arena";
  const wallInk = arenaInk(shade,true), floorInk = arenaInk(shade,false);
  const bind = (floor: Leaf, wall: Leaf): void => {
    follow(floorInk.uniforms,floor,"Floor");
    follow(wallInk.uniforms,wall,"Wall");
  };
  bind(new Leaf(),new Leaf().upright());
  const shelf = shelves.get(stage) ?? new Map<string,Edition>();
  shelves.set(stage,shelf);
  let book: Edition | undefined;
  let key = "";
  let pressed = false;
  const release = (): void => {
    root.clear();
    pressed = false;
    if (book?.warming?.root === root) delete book.warming;
    if (book && --book.readers === 0) {
      book.sheets?.forEach(sheet => sheet.dispose());
      shelf.delete(key);
    }
    book = undefined;
  };
  const progress = (force: boolean): void => {
    const copy = book;
    if (!copy) return;
    while (!copy.sheets) {
      const step = copy.steps.next();
      if (step.done) copy.sheets = step.value;
      else if (!force) return;
    }
    if (!pressed) {
      for (const sheet of copy.sheets) {
        const mesh = new Mesh(sheet,sheet.name === "wall" ? wallInk : floorInk);
        mesh.name = "arena-"+sheet.name;
        // The wall tests against the desk (20) and all pop-ups already in the depth buffer.
        if (sheet.name === "wall") mesh.renderOrder = 21;
        mesh.frustumCulled = false;
        root.add(mesh);
      }
      pressed = true;
    }
    if (copy.printed) return;
    if (force) {
      printNow(stage,root);
      copy.printed = true;
    } else if (!copy.warming) {
      // Two readers can open the same page while the first draw is still queued.
      // If that reader leaves, only a draw of the remaining root can mark it ready.
      const job = { root };
      copy.warming = job;
      void stage.warm(root).then(() => {
        if (copy.warming !== job) return;
        delete copy.warming;
        copy.printed = true;
      });
    }
  };

  return {
    root, bind,
    get ready(): boolean { return pressed && !!book?.printed; },
    dress(palette, round) {
      const low = stage.quality === "low";
      const next = [round,palette.spot1,palette.spot2,low].join("/");
      if (key === next && book) return;
      release();
      key = next;
      book = shelf.get(key) ?? { readers: 0, steps: drawSpread(palette,round,low), printed: false };
      book.readers++;
      shelf.set(key,book);
    },
    hurry() { progress(true); },
    rise(share) { floorInk.uniforms.uRise!.value = share; },
    heat(level) {
      wallInk.uniforms.uHeat!.value = floorInk.uniforms.uHeat!.value = stage.calm ? 0 : level;
    },
    update(clock) {
      if (book && (!pressed || !book.printed)) progress(false);
      const { width, height } = stage.rig.frame;
      const narrow = Math.max(0,Math.min(1,(1.18-width/Math.max(1,height))/.59));
      wallInk.uniforms.uPortrait!.value = floorInk.uniforms.uPortrait!.value = narrow;
      wallInk.uniforms.uTime!.value = floorInk.uniforms.uTime!.value = stage.calm ? 0 : clock.step;
    },
    dispose() {
      release();
      wallInk.dispose();
      floorInk.dispose();
      root.removeFromParent();
    },
  };
}
