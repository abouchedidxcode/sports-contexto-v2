import { costumeOf } from "./costumes";

export { COSTUMES, costumeOf, type Costume } from "./costumes";

/** `NEXT_PUBLIC_COLLAGE_SET=1` plays the example set only. Without it the game is the full game. */
export const exampleSet = (): boolean => process.env["NEXT_PUBLIC_COLLAGE_SET"] === "1";

/** The names a player may pick from: everybody, or the example set. */
export const pickable = <Item extends { id: string }>(items: Item[]): Item[] => (exampleSet() ? items.filter((item) => costumeOf(item.id) !== null) : items);
