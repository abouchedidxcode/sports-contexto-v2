import type { Art } from "../pen";
import { arrowSign, ball, bolt, burst, crown, flame, iceCube, star } from "./bold";
import { card, sneaker, stopwatch, ticket, whistle } from "./play";
import { medal, trophy } from "./prizes";
import { magnifier, markerPen, scissors, tapeRoll } from "./tools";

/** Every drawing by name. They are made when you call them. */
export const ART = {
  star, burst, bolt, flame, crown, arrow: arrowSign, ice: iceCube, ball, whistle, sneaker, stopwatch, card, ticket, trophy, medal, magnifier,
  scissorsOpen: (seed?: number): Art => scissors(58, seed),
  scissorsHalf: (seed?: number): Art => scissors(28, seed),
  scissorsShut: (seed?: number): Art => scissors(3, seed),
  tape: tapeRoll, marker: markerPen,
} satisfies Record<string, (seed?: number) => Art>;
export type ArtName = keyof typeof ART;
