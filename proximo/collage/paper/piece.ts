import { Mesh, Vector4 } from "three";
import type { CutShape, Piece, PieceOptions, Point, Print } from "../contract/paper";
import { RECTANGLE, rippedSheet } from "./cut/outline";
import type { CutSize } from "./cut/cutter";
import { Sheet } from "./cut/store";
import type { SheetStore } from "./cut/store";
import { registerCaster } from "./light/sun";
import type { Sun } from "./light/sun";
import { defaultPrint, FINE_DOTS, PHOTO_DOTS, printMaterial } from "./press/material";
import type { SharedInk } from "./press/material";
import type { Random } from "./seed";

/** Thick enough to see from the side at the size a figure stands on a phone. */
export const CARD = 0.045;
const BEVEL = 0.022;
const BASE: Point = [0.5, 1];

export interface PressRoom {
  readonly shared: SharedInk;
  readonly random: Random;
  readonly sheets: SheetStore;
  readonly sun: Sun;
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

export function createPiece(room: PressRoom, options: PieceOptions): Piece {
  const thickness = options.thickness ?? CARD;
  const flex = options.flex ?? 0;
  const torn = options.torn ?? [];
  const seed = Math.floor(room.random() * 1e9);
  const sizeOf = (width: number, height: number, origin: Point): CutSize => ({ width, height, origin, thickness, flex, bevel: thickness > 0 ? Math.min(BEVEL, height * 0.035) : 0 });
  let height = options.height;
  let width = options.shape ? height * options.shape.aspect : options.width ?? height;
  let origin = options.origin ?? BASE;
  const small = Math.min(height, width);
  const shape: CutShape = options.shape ?? {
    aspect: width / height,
    outline: torn.length ? rippedSheet(width, height, torn, { swing: small * 0.05, bite: small * 0.02, pitch: small * 0.035 }, seed) : RECTANGLE,
  };
  let key: string | null = [options.shape ? keyOf(options.shape) : `sheet-${torn.length ? seed : "plain"}-${width}`, height, origin[0], origin[1], thickness, flex].join("|");
  let sheet = room.sheets.take(key, () => new Sheet(shape, sizeOf(width, height, origin), false));

  const print: Print = { ...defaultPrint(options.print?.stock ?? "cream"), ...options.print };
  const casts = options.castShadow ?? true;
  const ink = printMaterial(room.shared, print, { width, height, back: options.back ?? "kraft", seed: layOut(room.random), flat: thickness === 0, casts, receives: options.receiveShadow ?? true, pitch: options.dots ?? (print.photo ? PHOTO_DOTS : FINE_DOTS), crease: options.crease ?? 0.35, fibre: 0 });
  const object = new Mesh(sheet.geometry, ink.material);
  object.castShadow = casts;
  object.receiveShadow = options.receiveShadow ?? true;
  const dark = casts ? room.sun.casterMaterial(ink.bend) : null;
  if (dark) registerCaster(object, () => sheet.lean, dark);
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
      roll();
    },
    dispose() {
      if (gone) return;
      gone = true;
      object.removeFromParent();
      ink.material.dispose();
      dark?.dispose();
      if (key !== null) room.sheets.give(key); else sheet.dispose();
      room.untrack(piece);
    },
  };
  room.track(piece);
  return piece;
}
