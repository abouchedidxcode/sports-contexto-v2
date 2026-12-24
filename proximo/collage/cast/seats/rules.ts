import { hidden, outside, type Box, type Lens } from "./lens";
import { grown, type Outline } from "./outlines";

/** The court as it is seen while somebody looks for a place. */
export interface Room {
  lens: Lens;
  /** The black figure. Its head and its "?" are as holy as anybody's face and number. */
  mystery: Outline;
  hoop: Box;
  /** Paper of the interface that hangs over the court. */
  clippings: readonly Box[];
}

/** Air in pixels between a face or a number and whatever stands next to it, and between them and the interface. */
const AIR = { people: 1.5, paper: 4, edge: 3 } as const;
/** Two people this close in depth can end up in front of each other either way, because cards lean and tags hang in front. */
const LEVEL = 0.14;

/** Share of a face and of a number that these parts take away. */
function takes(solid: readonly Box[], tag: Box, from: Outline): number {
  const [face, number] = [grown(from.face, AIR.people), grown(from.tag, AIR.people)];
  let share = hidden(tag, face) + hidden(tag, number);
  for (const part of solid) share += hidden(part, face) + hidden(part, number);
  return share;
}

export type Posture = "standing" | "lying";

/** How much two people take away from each other. 0 is what everybody wants. */
export function clash(first: Outline, one: Posture, second: Outline, other: Posture): number {
  if (one === "lying" && other === "lying") return takes(first.solid, first.tag, second) + takes(second.solid, second.tag, first);
  if (one === "lying") return takes(second.solid, second.tag, first);
  if (other === "lying") return takes(first.solid, first.tag, second);
  let share = 0;
  if (first.z > second.z - LEVEL) share += takes(first.solid, first.tag, second);
  if (second.z > first.z - LEVEL) share += takes(second.solid, second.tag, first);
  return share;
}

/** What the window, the interface and the mystery player take away from somebody, and what they take away from the mystery player. */
export function trespass(room: Room, one: Outline, posture: Posture): number {
  const { lens, mystery, clippings } = room;
  const free = grown(lens.free, -AIR.edge);
  let share = outside(one.face, free) + outside(one.tag, free) + (posture === "standing" ? outside(one.all, free) : 0);
  for (const paper of clippings) { const box = grown(paper, AIR.paper); share += hidden(box, one.face) + hidden(box, one.tag); }
  return share + clash(one, posture, mystery, "standing");
}
