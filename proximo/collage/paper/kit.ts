import { Mesh } from "three";
import type { BufferGeometry, Object3D, WebGLRenderer } from "three";
import type { Assets, StageClock } from "../contract/engine";
import type { BurstKind, CoverOptions, PaperKit, PaperShade, Piece, Print } from "../contract/paper";
import type { Quality } from "../contract/views";
import { createFlock } from "./burst/flock";
import type { Flock } from "./burst/flock";
import { tapeShape } from "./cut/outline";
import { SheetStore } from "./cut/store";
import { loadFaces } from "./letter/faces";
import { createTag, rewriteTag } from "./letter/tag";
import { createLetters, jerseyPlate } from "./letter/words";
import { Halo } from "./light/halo";
import { Hem } from "./light/hem";
import { createSun, registerCaster } from "./light/sun";
import type { PressRoom } from "./piece";
import { createPiece, layOut } from "./piece";
import { COARSE_DOTS, defaultPrint, printMaterial } from "./press/material";
import type { SharedInk } from "./press/material";
import { PK } from "./press/pk";
import { createStock } from "./press/stock";
import { createTear } from "./rip/tear";

/** What the kit needs from the stage. */
export interface PaperStage {
  renderer: WebGLRenderer;
  /** Flying paper is added here, and everything in it can cast a shadow on paper. */
  scene: Object3D;
  quality: Quality;
  calm: boolean;
  /** Repeatable randomness, 0 to 1. */
  random(): number;
  assets?: Assets;
}

const SHARE: Record<Quality, number> = { low: 0.4, mid: 0.7, high: 1 };
/** How strong the tooth of the paper is with two pixels to a point. With one pixel its grains would be twice as large, so there it is weaker. */
const BITE = 0.125;

export function createPaperKit(stage: PaperStage): PaperKit {
  const stock = createStock(stage.renderer);
  const sun = createSun(stage.renderer);
  const hush = { value: 0 };
  const bite = { value: BITE };
  const shared: SharedInk = { pkStock: { value: stock.texture }, pkTeeth: { value: stock.teeth }, pkBite: bite, pkHush: hush, ...sun.uniforms };
  const shade: PaperShade = { uniforms: shared, glsl: PK };
  const halo = new Halo(stage.renderer, stage.scene, sun.uniforms.pkToLight);
  const hem = stage.renderer.getContextAttributes()?.antialias === true ? null : new Hem(stage.scene, shared, halo);
  const sheets = new SheetStore();
  const pieces = new Set<Piece>();
  const flocks = new Map<BurstKind, Flock>();
  const plates = new Map<string, ReturnType<typeof jerseyPlate>>();
  let quality = stage.quality;
  let now = 0;
  const burst: PressRoom["burst"] = (kind, at, options = {}) => {
    let flock = flocks.get(kind);
    if (!flock) { flock = createFlock(kind, shared, sun, () => stage.random(), SHARE[quality]); flocks.set(kind, flock); stage.scene.add(flock.mesh); }
    flock.throwUp(at, options, now);
  };
  const room: PressRoom = {
    shared,
    random: () => stage.random(),
    sheets,
    sun,
    halo,
    hem,
    burst,
    track: (piece) => { pieces.add(piece); },
    untrack: (piece) => { pieces.delete(piece); },
  };

  const cover = (geometry: BufferGeometry, options: CoverOptions): Piece => {
    const print: Print = { ...defaultPrint(options.print?.stock ?? "cream"), ...options.print };
    const { width, height } = options;
    const casts = options.castShadow ?? true;
    const receives = options.receiveShadow ?? true;
    const ink = printMaterial(shared, print, { width, height, back: options.back ?? "news", seed: layOut(room.random), flat: true, casts, receives, pitch: options.dots ?? COARSE_DOTS, crease: options.crease ?? 0.8, fibre: 0 });
    const object = new Mesh(geometry, ink.material);
    object.castShadow = casts;
    object.receiveShadow = receives;
    const dark = casts ? sun.casterMaterial(ink.bend) : null;
    if (dark) registerCaster(object, () => geometry, dark);
    const piece: Piece = {
      object, width, height,
      print: (next) => ink.print(next),
      bend: (across, along, twist = 0) => { ink.bend.value.set(along / width, across / height, twist / height, 0); if (dark) sun.touch(); },
      recut: () => undefined,
      dispose: () => { object.removeFromParent(); ink.material.dispose(); dark?.dispose(); pieces.delete(piece); },
    };
    pieces.add(piece);
    return piece;
  };

  return {
    shade,
    ready: loadFaces(),
    piece: (options) => createPiece(room, options),
    cover,
    tear: (options) => createTear(room, options),
    tape(length, options = {}) {
      const width = options.width ?? 0.2;
      return createPiece(room, { shape: tapeShape(length, width, stage.random() * 1e9), height: width, origin: [0.5, 0.5], thickness: 0, castShadow: false, flex: 0, sheer: 0.74, halo: 0.3, crease: 0, print: { paper: options.tint ?? "#dccfae" } });
    },
    tag: (text, options) => createTag(room, text, options),
    rewrite: rewriteTag,
    letters: (word, options) => createLetters(room, word, options),
    jerseyText(code) {
      let plate = plates.get(code);
      if (!plate) { plate = jerseyPlate(code); plates.set(code, plate); }
      return plate.texture;
    },
    burst,
    hush(amount) { hush.value = Math.min(1, Math.max(0, amount)); },
    update(clock: StageClock) {
      now = clock.now;
      bite.value = BITE * Math.min(1, Math.max(0.5, stage.renderer.getPixelRatio() / 2));
      for (const flock of flocks.values()) flock.update(clock);
      stage.scene.updateMatrixWorld();
      sun.update(stage.scene, quality);
      halo.update();
      hem?.update();
    },
    tune(next) { quality = next; },
    restore() { stock.restore(); sun.restore(); halo.restore(); },
    dispose() {
      for (const piece of [...pieces]) piece.dispose();
      for (const flock of flocks.values()) flock.dispose();
      for (const plate of plates.values()) plate.dispose();
      sheets.clear();
      flocks.clear();
      plates.clear();
      halo.dispose();
      hem?.dispose();
      sun.dispose();
      stock.dispose();
    },
  };
}
