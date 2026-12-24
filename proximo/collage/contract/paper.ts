import type { BufferGeometry, IUniform, Object3D, Texture, Vector3 } from "three";
import type { Palette } from "./palettes";
import type { StageClock } from "./engine";
import type { Quality } from "./views";

export type Point = readonly [number, number];
export type Stock = "cream" | "news" | "black" | "kraft" | "wood";

/** A cut shape in fractions of its picture: x to the right, y down, 0 to 1. */
export interface CutShape {
  /** Picture width over height. */
  aspect: number;
  outline: readonly Point[];
  holes?: readonly (readonly Point[])[];
}

/** What is printed on a piece of paper. Any of it can change at any time without rebuilding the piece. */
export interface Print {
  /** Tint of the bare paper. */
  paper: string;
  stock: Stock;
  /** Greyscale plate, white paper to black ink. */
  ink: Texture | null;
  /** Region plate: green alone is the first spot, blue alone the second, both together skin. */
  key: Texture | null;
  spots: readonly [string, string, string];
  /** A photograph with transparency. */
  photo: Texture | null;
  /** 0 is full colour, 1 is black-and-white newsprint. */
  news: number;
  /** 0 is the normal print, 1 covers it in black paper (the mystery player). */
  blackout: number;
  /** How far the colour plates sit off the ink, 0 to 1. */
  slip: number;
  /** 0 to 1, brightens the print when it is chosen, reached or celebrated. */
  lift: number;
  /** Colour of the ink plate. Default is the ink black of the palettes. */
  inkTone?: string;
  /** Flat colours of a figure made in code, ready mixed print values. Alpha 1: natural colour (skin), turns black and white with `news`. Alpha 0: spot ink, stays. */
  flats?: Texture | null;
  /** Goes with `flats`. Red: ink line, 0 none to 1 black. Green: shade, 0 lit to 1 black, printed as dots. Alpha: the figure without its cream border. */
  plate?: Texture | null;
  /** 1 keeps its colours while the rest of the stage is hushed. */
  loud?: number;
}

export interface PieceOptions {
  /** Leave out for a plain rectangle. */
  shape?: CutShape;
  height: number;
  /** Only for rectangles. Cut shapes take their width from the picture. */
  width?: number;
  /** The point of the picture that sits at the piece's origin. Default is the middle of the bottom edge. */
  origin?: Point;
  /** World units. Default is a thick card you can see from the side. */
  thickness?: number;
  back?: Stock;
  /** Edges ripped by hand, with pale fibre showing. */
  torn?: readonly ("top" | "right" | "bottom" | "left")[];
  /** Rows and columns for bending. 0 is flat and cheapest. */
  flex?: number;
  print?: Partial<Print>;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Distance between two print dots in world units. Default 0.042 on pieces, 0.075 on covers. */
  dots?: number;
  /** 0 is a flat, new sheet, 1 was folded and crumpled and smoothed out again. */
  crease?: number;
}

/** One piece of paper with a front, a back and an edge. */
export interface Piece {
  readonly object: Object3D;
  readonly width: number;
  readonly height: number;
  print(next: Partial<Print>): void;
  /** Curl around the horizontal and vertical middle, and twist, in radians. Cheap enough for every step. */
  bend(across: number, along: number, twist?: number): void;
  /**
   * Cut this piece again from another picture, such as the next held pose. Same paper and print settings, no new material, cheap enough for
   * twelve times a second. `width` and `height` follow. Not for pieces made with `cover`.
   */
  recut(shape: CutShape, size: { height: number; origin?: Point }): void;
  dispose(): void;
}

/** One sheet that takes part in a rip. */
export interface TearPart {
  shape: CutShape;
  height: number;
  origin?: Point;
  /** Its alpha says where the paper goes, for a sheet that leaves the cream border of a cut-out alone. The figure's `plate`, or its photo. */
  mask?: Texture | null;
  /** Place of its origin, for a head that sits on a body. World units, y up. */
  at?: Point;
  /** Lean of the covered card on its origin, in radians, the way `rotation.z` counts. For a head that is tilted on its neck. */
  turn?: number;
  /** How far in front of the origin the covered card stands. */
  depth?: number;
}

export interface TearOptions extends TearPart {
  /** Where the rip starts, as a fraction of the picture. */
  from: Point;
  /** How many strips it comes off in. Default 8 for a hit, 4 for a peel. */
  strips?: number;
  stock?: Stock;
  paper?: string;
  back?: Stock;
  /** Several sheets that rip together, such as body and head. `from` then counts in the first one, and `shape` and `height` are not used. */
  parts?: readonly TearPart[];
  /** Same seed, same rip. */
  seed?: number;
  /** hit: blown off by an impact. peel: pulled off slowly by hand. */
  manner: "hit" | "peel";
}

/**
 * Where a rip is at some amounts of `progress`. Up to `cracked` the paper only splits and holds on (0.3 s for a hit). At `open` nothing hides
 * the player any more (0.85 s for a hit, 1.35 s for a peel). At `landed` every strip lies on the floor (about a second later): stay there to
 * leave them lying. 1 takes them away.
 */
export const RIP = { cracked: 0.15, open: 0.6, landed: 0.95 } as const;

/** A sheet lying over a shape that rips away in strips. Drive it forward from 0 (whole) to 1 (gone). */
export interface Tear {
  readonly object: Object3D;
  progress(amount: number): void;
  dispose(): void;
}

/** Paper wrapped over your own geometry. */
export interface CoverOptions {
  /** Real size of the whole picture in world units, so fibre and dots come out the right size. */
  width: number;
  height: number;
  back?: Stock;
  print?: Partial<Print>;
  castShadow?: boolean;
  receiveShadow?: boolean;
  dots?: number;
  crease?: number;
}

/**
 * The paper, light and shadows of the kit for shaders of your own. Put `glsl` in front of a fragment shader and spread `uniforms` into the
 * material. The functions are explained in `collage/paper/README.md`.
 */
export interface PaperShade {
  /** Shared by reference, the kit keeps them up to date. */
  readonly uniforms: Readonly<Record<string, IUniform>>;
  /** No precision lines, every name starts with `pk`. */
  readonly glsl: string;
}

export interface LetterOptions {
  /** Height of a letter in world units. */
  size: number;
  palette: Palette;
}

export type BurstKind = "dust" | "scraps" | "confetti" | "dots";

export interface PaperKit {
  piece(options: PieceOptions): Piece;
  tear(options: TearOptions): Tear;
  /**
   * Print on a shape you built yourself (a court band, a turning page, a hoop). Needs `position`, `normal` and `uv`; `uv` 0 to 1 is the
   * picture, y up. Paper fibre and dots follow `uv` scaled by `width` and `height` in world units. You keep the geometry and dispose it.
   */
  cover(geometry: BufferGeometry, options: CoverOptions): Piece;
  /** A strip of masking tape, origin in the middle. */
  tape(length: number, options?: { width?: number; tint?: string }): Piece;
  /** A torn scrap with handwriting on it, such as "#38". */
  tag(text: string, options?: { height?: number; tint?: string }): Piece;
  /** Replace the writing on a tag. */
  rewrite(tag: Piece, text: string): void;
  /** A word in letters cut from different magazines. Each letter is its own piece, so they can land one by one. */
  letters(word: string, options: LetterOptions): { object: Object3D; letters: Piece[] };
  /** Settles when the typefaces of tags and letters are here, or will not come. Nothing has to wait: plates are drawn again when they arrive. */
  readonly ready?: Promise<void>;
  /** Block lettering for a jersey chest, as an ink texture (franchise codes only). */
  jerseyText(code: string): Texture;
  /** Flying paper. Pooled and capped by quality. */
  burst(kind: BurstKind, at: Vector3, options?: { count?: number; power?: number; tints?: readonly string[]; up?: number; spread?: number }): void;
  /** For shaders of your own that should look like the same paper in the same light. */
  readonly shade?: PaperShade;
  /** 0 is the normal print. 1 turns everything on the stage into dark newsprint, except letters and pieces printed with `loud: 1`. */
  hush?(amount: number): void;
  /** After everything has moved and before the picture is drawn. Draws the shadows. */
  update(clock: StageClock): void;
  /** The device needs less, or can do more. */
  tune?(quality: Quality): void;
  /** Draw the kit's own textures again after a lost graphics context. */
  restore?(): void;
  dispose(): void;
}
