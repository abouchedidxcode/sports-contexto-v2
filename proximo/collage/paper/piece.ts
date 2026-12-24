import { Mesh, Vector2 } from "three";
import type { BufferGeometry } from "three";
import type { CutShape, Piece, PieceOptions, Point, Print } from "../contract/paper";
import { RECTANGLE, rippedSheet } from "./cut/outline";
import { sheetGeometry } from "./cut/sheet";
import { defaultPrint, printMaterial } from "./press/material";
import type { SharedInk } from "./press/material";
import type { Random } from "./seed";

/** Thick enough to see from the side at the size a figure stands on a phone. */
export const CARD = 0.035;
const BASE: Point = [0.5, 1];

export interface PressRoom {
  readonly shared: SharedInk;
  readonly random: Random;
  /** Cut-outs with the same outline and size share one geometry. */
  geometry(key: string, build: () => BufferGeometry): BufferGeometry;
  release(key: string): void;
  track(piece: Piece): void;
  untrack(piece: Piece): void;
}

const shapeKeys = new WeakMap<object, number>();
let nextShape = 1;
const keyOf = (shape: object): number => {
  let key = shapeKeys.get(shape);
  if (!key) { key = nextShape++; shapeKeys.set(shape, key); }
  return key;
};

export function createPiece(room: PressRoom, options: PieceOptions): Piece {
  const height = options.height;
  const width = options.shape ? height * options.shape.aspect : options.width ?? height;
  const origin = options.origin ?? BASE;
  const thickness = options.thickness ?? CARD;
  const flex = options.flex ?? 0;
  const torn = options.torn ?? [];
  const seed = Math.floor(room.random() * 1e9);
  const shape: CutShape = options.shape ?? {
    aspect: width / height,
    outline: torn.length ? rippedSheet(width, height, torn, { swing: Math.min(height, width) * 0.05, bite: Math.min(height, width) * 0.02, pitch: Math.min(height, width) * 0.035 }, seed) : RECTANGLE,
  };
  const key = [options.shape ? keyOf(options.shape) : `sheet-${torn.length ? seed : "plain"}-${width}`, height, origin[0], origin[1], thickness, flex].join("|");
  const geometry = room.geometry(key, () => sheetGeometry(shape, { width, height, origin, thickness, flex }));
  const paper = options.print?.stock ?? "cream";
  const print: Print = { ...defaultPrint(paper), ...options.print };
  const ink = printMaterial(room.shared, print, options.back ?? "kraft", new Vector2(room.random() * 40, room.random() * 40), thickness === 0);
  const object = new Mesh(geometry, ink.material);
  object.castShadow = options.castShadow ?? true;
  object.receiveShadow = options.receiveShadow ?? true;
  const middle = (0.5 - origin[0]) * width;
  let gone = false;
  const piece: Piece = {
    object, width, height,
    print: (next) => ink.print(next),
    bend: (across, along, twist = 0) => ink.bend(along / width, across / height, twist / height, middle),
    dispose: () => {
      if (gone) return;
      gone = true;
      object.removeFromParent();
      ink.material.dispose();
      room.release(key);
      room.untrack(piece);
    },
  };
  room.track(piece);
  return piece;
}
