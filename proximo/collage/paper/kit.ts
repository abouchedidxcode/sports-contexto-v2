import { Mesh, Vector2, Vector3 } from "three";
import type { BufferGeometry, Object3D, WebGLRenderer } from "three";
import type { Assets, StageClock } from "../contract/engine";
import type { BurstKind, CoverOptions, PaperKit, Piece, Print } from "../contract/paper";
import type { Quality } from "../contract/views";
import { createFlock } from "./burst/flock";
import type { Flock } from "./burst/flock";
import { tapeShape } from "./cut/outline";
import { createLetters, createTag, jerseyPlate, rewriteTag } from "./letter/words";
import type { PressRoom } from "./piece";
import { createPiece } from "./piece";
import { defaultPrint, printMaterial } from "./press/material";
import type { SharedInk } from "./press/material";
import { createTear } from "./rip/tear";

/** What the kit needs from the stage. */
export interface PaperStage {
  renderer: WebGLRenderer;
  /** Flying paper is added here. */
  scene: Object3D;
  quality: Quality;
  calm: boolean;
  /** Repeatable randomness, 0 to 1. */
  random(): number;
  /** For the scanned paper in `art/props`. The kit works without it. */
  assets?: Assets;
}

/** Direction to the key light: high on the left, a little in front of the page. */
export const KEY_LIGHT = new Vector3(-0.52, 0.72, 0.46).normalize();
const SHARE: Record<Quality, number> = { low: 0.4, mid: 0.7, high: 1 };

export function createPaperKit(stage: PaperStage): PaperKit {
  const shared: SharedInk = { uLight: { value: KEY_LIGHT.clone() } };
  const geometries = new Map<string, { geometry: BufferGeometry; users: number }>();
  const pieces = new Set<Piece>();
  const room: PressRoom = {
    shared,
    random: () => stage.random(),
    geometry(key, build) {
      let held = geometries.get(key);
      if (!held) { held = { geometry: build(), users: 0 }; geometries.set(key, held); }
      held.users++;
      return held.geometry;
    },
    release(key) {
      const held = geometries.get(key);
      if (held && --held.users <= 0) { held.geometry.dispose(); geometries.delete(key); }
    },
    track: (piece) => { pieces.add(piece); },
    untrack: (piece) => { pieces.delete(piece); },
  };
  const flocks = new Map<BurstKind, Flock>();
  const plates = new Map<string, ReturnType<typeof jerseyPlate>>();

  const cover = (geometry: BufferGeometry, options: CoverOptions): Piece => {
    const print: Print = { ...defaultPrint(options.print?.stock ?? "cream"), ...options.print };
    const ink = printMaterial(shared, print, options.back ?? "news", new Vector2(stage.random() * 40, stage.random() * 40), true);
    const object = new Mesh(geometry, ink.material);
    object.castShadow = options.castShadow ?? true;
    object.receiveShadow = options.receiveShadow ?? true;
    const piece: Piece = {
      object, width: options.width, height: options.height,
      print: (next) => ink.print(next),
      bend: (across, along, twist = 0) => ink.bend(along / options.width, across / options.height, twist / options.height, 0),
      dispose: () => { object.removeFromParent(); ink.material.dispose(); pieces.delete(piece); },
    };
    pieces.add(piece);
    return piece;
  };

  return {
    piece: (options) => createPiece(room, options),
    cover,
    tear: (options) => createTear(room, options),
    tape(length, options = {}) {
      const width = options.width ?? 0.2;
      return createPiece(room, { shape: tapeShape(length, width, stage.random() * 1e9), height: width, origin: [0.5, 0.5], thickness: 0, castShadow: false, flex: 0, print: { paper: options.tint ?? "#e3d6ac" } });
    },
    tag: (text, options) => createTag(room, text, options),
    rewrite: rewriteTag,
    letters: (word, options) => createLetters(room, word, options),
    jerseyText(code) {
      let plate = plates.get(code);
      if (!plate) { plate = jerseyPlate(code); plates.set(code, plate); }
      return plate;
    },
    burst(kind, at, options = {}) {
      let flock = flocks.get(kind);
      if (!flock) { flock = createFlock(kind, shared, () => stage.random(), SHARE[stage.quality]); flocks.set(kind, flock); stage.scene.add(flock.mesh); }
      flock.throwUp(at, options);
    },
    update(clock: StageClock) { for (const flock of flocks.values()) flock.update(clock); },
    dispose() {
      for (const piece of [...pieces]) piece.dispose();
      for (const flock of flocks.values()) flock.dispose();
      for (const plate of plates.values()) plate.dispose();
      for (const held of geometries.values()) held.geometry.dispose();
      geometries.clear();
      flocks.clear();
      plates.clear();
    },
  };
}
