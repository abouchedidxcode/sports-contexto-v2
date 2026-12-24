import type { Cut, Look, Side, Style } from "../../contract";

const person = (id: string, inches: number, pounds: number, cut: Cut, style: Style, hand: Side = "R", gear: Look["gear"] = []): Look =>
  ({ id, height: inches * 2.54, weight: pounds * 0.45359237, source: "profile", hand, cut, style, gear });

/** The seven bodies of the line-up, sizes as given to all three makers. */
export const PEOPLE = {
  bogues: person("muggsy-bogues", 63, 136, "loose", "handler"),
  iverson: person("allen-iverson", 72, 165, "baggy", "handler", "R", ["armSleeve"]),
  jordan: person("michael-jordan", 78, 216, "loose", "flyer", "R", ["wristbands"]),
  durant: person("kevin-durant", 83, 240, "slim", "shooter"),
  oneal: person("shaquille-o-neal", 85, 325, "baggy", "tower"),
  yao: person("yao-ming", 90, 310, "baggy", "tower"),
  bol: person("manute-bol", 91, 200, "short", "stopper"),
} as const;
