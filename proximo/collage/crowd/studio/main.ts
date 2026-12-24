import { createDarkroom } from "./darkroom";
import { BODY } from "./glsl/body";
import { CLOTHES } from "./glsl/clothes";
import { FACE } from "./glsl/face";
import { FIELD } from "./glsl/field";
import { FRAME } from "./glsl/frame";
import { HAIR } from "./glsl/hair";
import { HATS } from "./glsl/hats";
import { HEAD } from "./glsl/head";
import { LIGHT } from "./glsl/light";
import { HELD } from "./glsl/props";
import { lookAtBodies, lookAtGuests, lookAtHeads } from "./look";
import { printSheet } from "./sheet";

/** The door to the studio for `tools/bake.mjs`. */
const room = createDarkroom();
room.load("head", [FIELD, FACE, HAIR, HATS, HEAD, LIGHT].join("\n"));
room.load("body", [FIELD, FRAME, CLOTHES, HELD, BODY, LIGHT].join("\n"));

/** Bytes as text, because that is what a hidden browser hands over. */
function packed(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
}

export const studio = {
  heads: (options: Parameters<typeof lookAtHeads>[1]): string => lookAtHeads(room, options),
  bodies: (options: Parameters<typeof lookAtBodies>[1]): string => lookAtBodies(room, options),
  guests: (options: Parameters<typeof lookAtGuests>[1]): string => lookAtGuests(room, options),
  sheet: (): { table: string; grey: string; filled: number } => {
    const { table, grey, filled } = printSheet(room);
    return { table: JSON.stringify(table), grey: packed(grey), filled };
  },
};
export type Studio = typeof studio;

(window as unknown as { studio: Studio }).studio = studio;
