import type { Texture, WebGLRenderer } from "three";
import type { CutShape, Point } from "./paper";
import type { Quality } from "./views";

/**
 * Characters made in code. Facts about a player (`Look`) give bones: how long, how heavy. A move bends the bones (`Rig`).
 * The factory puts muscle, uniform and shoes on the rig, draws it in ink and shade and cuts it out of paper.
 *
 * Space: metres on the court. A figure faces the viewer, +x is the right side of the picture, +y is up, +z comes toward the viewer.
 * The origin is the floor under the hips. L and R are the player's own left and right, so L is on the right of the picture.
 */
export type Vec3 = readonly [number, number, number];
/** x, y, z, w. */
export type Quat = readonly [number, number, number, number];
export type Side = "L" | "R";

/** Uniforms by period. belted: satin and a belt, to 1965. short: tight and short, to 1989. loose: the 1990s. baggy: over the knee, 2000 to 2012. slim: since then. */
export type Cut = "belted" | "short" | "loose" | "baggy" | "slim";
/** How somebody plays, worked out from position, size and numbers. Picks poses and the finish after a solve. */
export type Style = "handler" | "shooter" | "slasher" | "flyer" | "stopper" | "post" | "tower";
/** Things worn on the body. Never anything on the head: the head is a photo and stays as it is. */
export type Gear = "wristbands" | "armSleeve" | "legSleeves" | "kneePads" | "longSocks" | "undershirt";

/** What the browser may know about the body of anybody on the search list. Facts, never guesses about today's answer. */
export interface Look {
  id: string;
  /** Centimetres. */
  height: number;
  /** Kilograms. */
  weight: number;
  /** profile: the project's own checked numbers. open: public-domain data. typical: the average for position and period. */
  source: "profile" | "open" | "typical";
  hand: Side;
  cut: Cut;
  style: Style;
  gear: readonly Gear[];
}

/** Print colours, "#rrggbb". */
export interface Paint {
  /** Measured from the photo, so neck and arms match the face. Null leaves bare paper. */
  skin: string | null;
  jersey: string;
  trim: string;
  piping: string;
  /** Franchise code on the chest, or null for a plain jersey. */
  code: string | null;
}

/** Lengths in metres on the court. `bonesFor` in collage/moves makes them from a Look. */
export interface Bones {
  /** Floor to chin, standing. The photo head sits on top. */
  body: number;
  /** Height of the photo head. Almost the same for everybody, so a small player is mostly head and a giant mostly legs. */
  head: number;
  neck: number;
  /** Chest joint to the base of the neck. */
  chest: number;
  /** Waist joint to chest joint. */
  spine: number;
  /** Middle of the hips to the waist joint. */
  waist: number;
  /** From shoulder joint to shoulder joint. */
  shoulders: number;
  /** From hip joint to hip joint. */
  hips: number;
  upperArm: number;
  forearm: number;
  hand: number;
  thigh: number;
  shin: number;
  /** Ankle joint to the floor. */
  ankle: number;
  foot: number;
  /** 0 as slight as players come, 0.5 typical, 1 as heavy as they come. From weight against height. */
  mass: number;
}

export const JOINTS = [
  "hips", "waist", "chest", "neck", "head",
  "shoulderL", "elbowL", "wristL", "shoulderR", "elbowR", "wristR",
  "hipL", "kneeL", "ankleL", "toeL", "hipR", "kneeR", "ankleR", "toeR",
] as const;
export type Joint = (typeof JOINTS)[number];

/** hold: around a ball with two hands. palm: a ball in one hand. grip: around the rim. flat: on a hip, a knee or the floor. */
export type HandShape = "relaxed" | "open" | "fist" | "hold" | "palm" | "point" | "grip" | "flat";

/** A posed skeleton. */
export interface Rig {
  bones: Bones;
  at: Record<Joint, Vec3>;
  /**
   * Turn of the bone that starts at this joint, in figure space. Identity is standing at attention: arms, hands and legs hang straight
   * down with palms to the thighs, spine, neck and head go straight up, feet point at the viewer.
   */
  turn: Record<Joint, Quat>;
  handL: HandShape;
  handR: HandShape;
  ball: { at: Vec3; turn: Quat; held: Side | "both" | null } | null;
}

export const MOVE_NAMES = [
  "stand", "hips", "crossed", "bounce", "knees", "shrug", "wave", "spin", "think",
  "oneHip", "hero", "tug", "slouch", "behind", "onHead", "sleeve", "wipe", "overShoulder", "palmBall", "ballHip", "holdLow", "hug", "callIt", "whoMe",
  "dribble", "crossover", "threat", "run", "stance", "slide",
  "jumper", "setShot", "hook", "layup", "fingerRoll", "rebound", "block",
  "dunk", "slam", "tomahawk", "windmill", "reverse", "hang", "drop",
  "highJumper", "stepBack", "killerCross", "pullUp", "fadeaway", "oneLeg", "bank", "deepThree", "babyHook", "euroStep", "steal", "doubleClutch", "oneHander", "reach", "offTheGlass", "swat", "tiptoe",
  "fist", "armsUp", "flex", "point", "clap", "bow", "team", "wag", "rev",
  "roof", "silencer", "myHouse", "yap", "ear", "temple", "brush", "blow", "shimmy",
] as const;
export type MoveName = (typeof MOVE_NAMES)[number];

export interface MoveOptions {
  hand?: Side;
  /** Where the middle of the rim is, seen from the figure's starting place. Needed by everything that ends at the hoop. */
  rim?: Vec3;
  /** Repeatable variation, 0 to 1. */
  seed?: number;
}

/** A move in held poses, twelve to a second. */
export interface Move {
  readonly name: MoveName;
  readonly steps: number;
  readonly loop: boolean;
  /** Steps at which something happens: `leave` the floor, `release`, `contact`, `slam`, `land`. */
  readonly beats: Readonly<Partial<Record<"leave" | "release" | "contact" | "slam" | "land", number>>>;
  /** The body at this step. Feet stand on paper and hands reach what they reach for at every size. Writes into `into` when given. */
  pose(step: number, bones: Bones, into?: Rig): Rig;
  /** Run-up and jump height at this step, metres from the starting place. The cut-out as a whole moves by this, the rig itself stays home. */
  travel(step: number, bones: Bones): Vec3;
}

export interface Moves {
  bonesFor(look: Look): Bones;
  /** The body of everybody nobody knows yet. Always the same one. */
  readonly stranger: Bones;
  move(name: MoveName, options?: MoveOptions): Move;
  /** A pose on the way from one to another, for anticipation and settling. */
  between(from: Rig, to: Rig, share: number, into: Rig): Rig;
}

/** Blue of `FigurePicture.ink`, times 255: which garment a pixel belongs to. Flat values, no blending between neighbours, read with `texelFetch`. */
export const GARMENTS = { skin: 0, jersey: 51, shorts: 102, socks: 153, shoes: 204, bands: 255 } as const;

export type AnchorName = "neck" | "chest" | "handL" | "handR" | "footL" | "footR";

/** One printed pose. Points are fractions of the picture, x to the right, y down. */
export interface FigurePicture {
  /** The scissor cut around the figure, cream border included. */
  shape: CutShape;
  /** Metres. */
  width: number;
  height: number;
  /** Where the rig's origin (the floor under the hips) is. */
  origin: Point;
  /** Flat colours without line or shade. Alpha 1 marks what turns black and white while guessing (skin), alpha 0 marks spot inks that stay. */
  flats: Texture;
  /** Red: ink line. Green: shade, 0 lit paper to 1 black, which the paper kit prints as dots or hatching. Blue: the garment (GARMENTS), so the mystery player can be dressed piece by piece. Alpha: the figure without its border. */
  ink: Texture;
  /** The ball of this pose is part of the picture, with the fingers around it. Without this the cast lays a paper ball of its own on the card. */
  ball?: boolean;
  /**
   * `angle` in radians, clockwise as seen by the viewer. `size` is a share of the picture height: neck width, chest width, hand and foot length.
   * The photo head is pinned at `neck` and covers the top third of the neck, so draw the neck all the way up to the chin.
   */
  anchors: Readonly<Record<AnchorName, { at: Point; angle: number; size: number }>>;
}

/** One player's body. The same pictures are reused, so what `print` returned last is replaced by the next call. */
export interface Figure {
  readonly look: Look;
  readonly bones: Bones;
  print(rig: Rig): FigurePicture;
  dispose(): void;
}

export interface FigureTools {
  renderer: WebGLRenderer;
  quality: Quality;
  random(): number;
}

export interface FigureFactory {
  /** Resolves when figures can be printed. */
  readonly ready: Promise<void>;
  /** hero: the reveal and the finale. court: a guess. small: far away. */
  figure(look: Look, bones: Bones, paint: Paint, detail?: "hero" | "court" | "small"): Figure;
  /** The graphics card lost its memory and is back. */
  restore(): void;
  dispose(): void;
}
export type CreateFigureFactory = (tools: FigureTools) => FigureFactory;
