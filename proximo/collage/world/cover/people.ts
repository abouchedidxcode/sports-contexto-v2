import { HEAD_HEIGHT, type Bones, type Cut, type Gear, type Look, type Paint, type Side, type StageContext } from "../../contract";
import { blackHead, type Hair, type HeadArt } from "./heads";
import { linked, type Free } from "./stance";

/** How somebody is printed: black paper as long as nobody knows them, colour when they were found, newsprint when they were passed. */
export type Manner = "black" | "colour" | "news";

/** Somebody on the cover. */
export interface Member {
  readonly id: string;
  readonly look: Look;
  readonly bones: Bones;
  readonly paint: Paint;
  readonly manner: Manner;
  readonly head: HeadArt;
  readonly size: Size;
}

/** What the row has to know about a body: metres, seen from the front, from the floor between the feet. */
export interface Size {
  /** Crown, without hair. */
  tall: number;
  /** Shoulder joints, left and right in the picture. */
  left: number; right: number; shoulder: number;
  /** From a shoulder to the palm of a straight arm. */
  reach: number;
}

interface Extra { height: number; weight: number; cut: Cut; hand: Side; gear: readonly Gear[]; hair: Hair }

/**
 * Seven people who exist nowhere but on this cover, from a small guard to a giant, one of them as wide as a door, in the shorts of every
 * decade. The same seven every day, so nothing about them can tell anything about today's answers.
 */
const EXTRAS: readonly Extra[] = [
  { height: 188, weight: 84, cut: "loose", hand: "R", gear: ["wristbands"], hair: "flat" },
  { height: 163, weight: 63, cut: "slim", hand: "R", gear: [], hair: "short" },
  { height: 203, weight: 96, cut: "short", hand: "R", gear: ["longSocks"], hair: "afro" },
  { height: 197, weight: 132, cut: "loose", hand: "L", gear: ["kneePads"], hair: "bald" },
  { height: 229, weight: 108, cut: "short", hand: "R", gear: ["wristbands"], hair: "curls" },
  { height: 198, weight: 97, cut: "baggy", hand: "R", gear: ["armSleeve"], hair: "braids" },
  { height: 213, weight: 121, cut: "slim", hand: "L", gear: ["legSleeves"], hair: "knot" },
];
export const SEVEN = EXTRAS.length;
/** What the hands at the end of a row do. */
export const FREE: readonly Free[] = ["ball", "hang", "hang", "hang", "hip", "hang", "hang"];

const BLACK = "#1b1917";
const DARK: Paint = { skin: null, jersey: BLACK, trim: BLACK, piping: BLACK, code: null };
/** Paper left around a drawing, the same share as the figures leave. */
const border = (bones: Bones): number => 0.031 * (bones.body + bones.head * 0.86);

function sizeOf(place: number, bones: Bones): Size {
  const { at } = linked(place, { left: "hang", right: "hang" }).pose(0, bones);
  return {
    tall: at.head[1] + HEAD_HEIGHT * 0.86, left: at.shoulderR[0], right: at.shoulderL[0], shoulder: (at.shoulderL[1] + at.shoulderR[1]) / 2,
    reach: bones.upperArm + bones.forearm + bones.hand * 0.52,
  };
}

/** Whoever stands in this place until a player is found for it. */
export function stranger(stage: StageContext, place: number): Member {
  const { height, weight, cut, hand, gear, hair } = EXTRAS[place % SEVEN] as Extra;
  const look: Look = { id: `cover ${place}`, height, weight, source: "typical", hand, cut, style: "slasher", gear };
  const bones = stage.moves.bonesFor(look);
  return { id: look.id, look, bones, paint: DARK, manner: "black", head: blackHead(hair, border(bones)), size: sizeOf(place, bones) };
}
