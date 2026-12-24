import type { Texture } from "three";
import { HEAD_HEIGHT, type Assets, type CutShape, type Point } from "../contract";
import { createBlankHead } from "./blankHead";
import { joinThroat } from "./throat";

/** A head to pin on a body: a real photo, or drawn paper when there is none. */
export interface Head {
  photo: Texture | null;
  /** Drawing on a blank head. */
  ink: Texture | null;
  shape: CutShape;
  /** Height of the whole picture on the court. Every face is the same size, whatever hair is around it. */
  height: number;
  /** The pin: middle of the lower end of the neck, as fractions of the picture. */
  pin: Point;
  /** From the pin to the chin, on the court. */
  reach: number;
  /** Width of the neck in the photo, on the court. */
  neck: number;
  /** How far the head leans in the photo, radians, clockwise. */
  tilt: number;
  /** Measured from the photo. Null when nobody can know. */
  skin: string | null;
  /** The photo itself is black and white. */
  grey: boolean;
}

/** One line of `faces.json`: width, height, neck x, neck y, neck width, eyes to chin, tilt in degrees, skin, outline, and what else is known. */
type FaceRow = readonly [number, number, number, number, number, number, number, string | null, string, { readonly mono: boolean }?];
interface FaceIndex { v: string; items: Record<string, FaceRow> }

/** Eyes to chin is half a head. The face pack cuts every photo to the same eyes to chin, so faces come out equal on the court. */
const FACE = HEAD_HEIGHT / 2;
/** The jaw ends this many face heights above the cut through the neck. */
const NECK_LENGTH = 0.3;
const RADIANS = Math.PI / 180;

const outlineOf = (packed: string): Point[] => {
  const bytes = Uint8Array.from(atob(packed), (letter) => letter.charCodeAt(0));
  return Array.from({ length: bytes.length >> 1 }, (_, i): Point => [(bytes[i * 2] as number) / 255, (bytes[i * 2 + 1] as number) / 255]);
};

function headOf(row: FaceRow, photo: Texture): Head {
  const [width, height, neckX, neckY, neckWidth, face, tilt, skin, outline, more] = row;
  const unit = FACE / face;
  const joined = joinThroat(outlineOf(outline), width, height, { x: neckX, y: neckY, width: neckWidth, face, tilt: tilt * RADIANS });
  return {
    photo, ink: null, shape: { aspect: width / height, outline: joined }, height: height * unit, pin: [neckX / width, neckY / height], reach: FACE * NECK_LENGTH,
    neck: neckWidth * unit, tilt: tilt * RADIANS, skin, grey: more?.mono ?? false,
  };
}

export interface HeadBook {
  /** Resolves when it is known who has a photo. */
  readonly ready: Promise<void>;
  /** Skin measured from the photo, before the photo itself is loaded. */
  skinOf(id: string): string | null;
  /** Width of the neck in the photo, on the court. Null without a photo. */
  neckOf(id: string): number | null;
  has(id: string): boolean;
  /** Load a head. Always answers: without a photo, or without a connection, it is the blank one. Give it back with `drop`. */
  take(id: string): Promise<Head>;
  drop(id: string): void;
  readonly blank: Head;
  dispose(): void;
}

const pathOf = (id: string, version: string): string => `faces/${id}.webp?v=${version}`;
/** Photos nobody shows any more stay this many deep, because the same names are guessed again round after round. */
const KEPT = 12;

export function createHeadBook(assets: Assets): HeadBook {
  const blank = createBlankHead(FACE);
  const users = new Map<string, number>();
  const idle: string[] = [];
  let index: FaceIndex | null = null;
  const ready = assets.json<FaceIndex>("faces/faces.json").then((found) => { index = found; });
  const row = (id: string): FaceRow | undefined => index?.items[id];

  return {
    ready, blank,
    has: (id) => row(id) !== undefined,
    skinOf: (id) => row(id)?.[7] ?? null,
    neckOf(id) { const found = row(id); return found ? (found[4] * FACE) / found[5] : null; },
    async take(id) {
      await ready;
      const found = row(id);
      if (!found || !index) return blank;
      users.set(id, (users.get(id) ?? 0) + 1);
      const at = idle.indexOf(id);
      if (at >= 0) idle.splice(at, 1);
      const photo = await assets.texture(pathOf(id, index.v), { colour: true });
      return photo ? headOf(found, photo) : blank;
    },
    drop(id) {
      const left = (users.get(id) ?? 0) - 1;
      if (left > 0) { users.set(id, left); return; }
      if (!users.delete(id) || !index) return;
      idle.push(id);
      while (idle.length > KEPT) assets.release(pathOf(idle.shift() as string, index.v));
    },
    dispose() { blank.ink?.dispose(); },
  };
}
