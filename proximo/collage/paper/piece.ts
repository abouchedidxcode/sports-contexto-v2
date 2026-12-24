import { Mesh, Vector4 } from "three";
import type { Vector3 } from "three";
import type { BurstKind, CutShape, Piece, PieceOptions, Point, Print } from "../contract/paper";
import type { Toss } from "./burst/flock";
import { RECTANGLE, rippedSheet } from "./cut/outline";
import type { CutSize } from "./cut/cutter";
import { Sheet } from "./cut/store";
import type { SheetStore } from "./cut/store";
import type { Halo, HaloPiece } from "./light/halo";
import type { Hem, HemPiece } from "./light/hem";
import { ORDER } from "./light/order";
import { registerCaster } from "./light/sun";
import type { Sun } from "./light/sun";
import { defaultPrint, FINE_DOTS, PHOTO_DOTS, printMaterial } from "./press/material";
import type { SharedInk } from "./press/material";
import type { Random } from "./seed";

/** Thick enough to see from the side at the size a figure stands on a phone. */
export const CARD = 0.045;
const BEVEL = 0.022;
const BASE: Point = [0.5, 1];
/** How dark the soft shadow right behind a thick card and behind thin paper is. */
const HALO = 0.62;
const HALO_THIN = 0.5;

/** Only the kit itself makes these. */
export interface SheetOptions extends PieceOptions {
  /** Lets some of what lies below shine through: 1 is solid, 0.7 is tape. */
  sheer?: number;
  halo?: number;
}

export interface PressRoom {
  readonly shared: SharedInk;
  readonly random: Random;
  readonly sheets: SheetStore;
  readonly sun: Sun;
  readonly halo: Halo;
  /** Draws the soft line around clean cuts. Not there when the screen smooths edges itself. */
  readonly hem: Hem | null;
  burst(kind: BurstKind, at: Vector3, options?: Toss): void;
  track(piece: Piece): void;
  untrack(piece: Piece): void;
}

/** A place on the big sheet of paper, and the way the colour plates slipped: mostly to the lower right, never twice the same. */
export function layOut(random: Random): Vector4 {
  const slipped = -0.75 + (random() - 0.5) * 1.5;
  return new Vector4(random() * 40, random() * 40, -Math.cos(slipped), -Math.sin(slipped));
}

const shapeKeys = new WeakMap<object, number>();
let nextShape = 1;
const keyOf = (shape: object): number => {
  let key = shapeKeys.get(shape);
  if (!key) { key = nextShape++; shapeKeys.set(shape, key); }
  return key;
};

/** The pale band of a rip: a hair on a small tag, as wide as a finger on a big sheet. */
const pulpWidth = (small: number): number => Math.min(0.15, 0.027 * Math.min(1, small / 0.42) + Math.max(0, small - 0.42) * 0.11);

export function createPiece(room: PressRoom, options: SheetOptions): Piece {
  const thickness = options.thickness ?? CARD;
  const flex = options.flex ?? 0;
  const torn = options.torn ?? [];
  const seed = Math.floor(room.random() * 1e9);
  let height = options.height;
  let width = options.shape ? height * options.shape.aspect : options.width ?? height;
  let origin = options.origin ?? BASE;
  const small = Math.min(height, width);
  const fibre = torn.length ? pulpWidth(small) : 0;
  const ripped = torn.length && !options.shape ? rippedSheet(width, height, torn, Math.max(fibre * 1.3, small * 0.06), seed) : null;
  const shape: CutShape = options.shape ?? { aspect: width / height, outline: ripped?.outline ?? RECTANGLE };
  const sizeOf = (wide: number, high: number, from: Point): CutSize => ({
    width: wide, height: high, origin: from, thickness, flex, bevel: thickness > 0 ? Math.min(BEVEL, thickness * 0.5, high * 0.035) : 0,
    ...(ripped ? { fibre, lift: fibre * 0.45, torn: (index: number): boolean => ripped.torn[index] === true } : {}),
  });
  let key: string | null = [options.shape ? keyOf(options.shape) : `sheet-${torn.length ? seed : "plain"}-${width}`, height, origin[0], origin[1], thickness, flex].join("|");
  let sheet = room.sheets.take(key, () => new Sheet(shape, sizeOf(width, height, origin), false));

  const print: Print = { ...defaultPrint(options.print?.stock ?? "cream"), ...options.print };
  const casts = options.castShadow ?? true;
  const strength = options.halo ?? (casts && thickness > 0 ? (thickness < CARD * 0.6 ? HALO_THIN : HALO) : 0);
  const ink = printMaterial(room.shared, print, { width, height, back: options.back ?? "kraft", seed: layOut(room.random), flat: thickness === 0, casts, receives: options.receiveShadow ?? true, pitch: options.dots ?? (print.photo ? PHOTO_DOTS : FINE_DOTS), crease: options.crease ?? 0.35, fibre, sheer: options.sheer, ...(room.hem ? { blended: strength } : {}) });
  const object = new Mesh(sheet.geometry, ink.material);
  object.renderOrder = (options.sheer ?? 1) < 1 ? ORDER.sheer : ink.material.transparent ? ORDER.torn : 0;
  object.castShadow = casts;
  object.receiveShadow = options.receiveShadow ?? true;
  const dark = casts ? room.sun.casterMaterial(ink.bend) : null;
  if (dark) registerCaster(object, () => sheet.lean, dark);
  const soft: HaloPiece | null = strength > 0 ? { object, bend: ink.bend, half: thickness / 2, strength, lean: () => sheet.lean } : null;
  if (soft) room.halo.add(soft);
  const hem: HemPiece | null = room.hem ? { object, bend: ink.bend, ink: ink.edge, half: thickness / 2, solid: options.sheer ?? 1, soft, cut: () => sheet } : null;
  if (hem) room.hem?.add(hem);
  const curl = { across: 0, along: 0, twist: 0 };
  const roll = (): void => { ink.bend.value.set(curl.along / width, curl.across / height, curl.twist / height, (0.5 - origin[0]) * width); if (dark) room.sun.touch(); };
  let gone = false;
  const piece: Piece = {
    object,
    get width() { return width; },
    get height() { return height; },
    print: (next) => ink.print(next),
    bend(across, along, twist = 0) { curl.across = across; curl.along = along; curl.twist = twist; roll(); },
    recut(next, size) {
      height = size.height;
      width = height * next.aspect;
      origin = size.origin ?? origin;
      if (key !== null) {
        /* From now on this piece has a sheet of its own that is cut again and again. */
        room.sheets.give(key);
        key = null;
        sheet = new Sheet(next, sizeOf(width, height, origin), true);
        object.geometry = sheet.geometry;
      } else sheet.recut(next, sizeOf(width, height, origin));
      ink.size(width, height);
      if (soft) room.halo.recut(soft);
      if (hem) room.hem?.recut(hem);
      roll();
    },
    dispose() {
      if (gone) return;
      gone = true;
      object.removeFromParent();
      ink.material.dispose();
      dark?.dispose();
      if (soft) room.halo.remove(soft);
      if (hem) room.hem?.remove(hem);
      if (key !== null) room.sheets.give(key); else sheet.dispose();
      room.untrack(piece);
    },
  };
  room.track(piece);
  return piece;
}
